import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import * as db from "./db";
import * as encryption from "./encryption";
import * as auth from "./auth";
import { verifyFirebaseIdToken } from "./_core/firebaseAdmin";
import { storagePut, storageGet } from "./storage";
import { nanoid } from "nanoid";

/**
 * Role-based procedure definitions
 */
const adminProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  if (ctx.user.role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Admin access required" });
  }
  return next({ ctx });
});

const teacherProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  if (ctx.user.role !== "admin" && ctx.user.role !== "teacher") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Teacher access required" });
  }
  return next({ ctx });
});

const staffProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  if (ctx.user.role !== "admin" && ctx.user.role !== "teacher" && ctx.user.role !== "staff") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Staff access required" });
  }
  return next({ ctx });
});

export const appRouter = router({
  system: systemRouter,

  /**
   * JWT Authentication Routes
   */
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    
    login: publicProcedure
      .input(z.object({
        email: z.string().email(),
        password: z.string().min(1),
      }))
      .mutation(async ({ input, ctx }) => {
        const user = await db.getUserByEmail(input.email);
        
        if (!user) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid email or password" });
        }
        
        if (!user.password) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid login method" });
        }
        
        const isValid = auth.verifyPassword(input.password, user.password);
        if (!isValid) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid email or password" });
        }
        
        if (!user.isActive) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Account is deactivated" });
        }
        
        // Update last sign in
        await db.updateUser(user.id, { lastSignedIn: new Date() });
        
        // Generate JWT token
        const token = await auth.generateToken({
          userId: user.id,
          openId: user.openId,
          role: user.role,
          email: user.email || "",
          name: user.name || "",
        });
        
        // Set cookie
        const cookieOptions = getSessionCookieOptions(ctx.req);
        ctx.res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 });
        
        return {
          success: true,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
          },
        };
      }),

    /** Sign in with Firebase (e.g. Google Sign-In). Free OAuth – see https://firebase.google.com/docs/auth */
    loginWithFirebase: publicProcedure
      .input(z.object({ idToken: z.string().min(1) }))
      .mutation(async ({ input, ctx }) => {
        const decoded = await verifyFirebaseIdToken(input.idToken);
        if (!decoded) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Invalid or expired sign-in. Enable Firebase in project settings.",
          });
        }
        const openId = `firebase:${decoded.uid}`;
        await db.upsertUser({
          openId,
          name: decoded.name ?? null,
          email: decoded.email ?? null,
          loginMethod: "google",
          lastSignedIn: new Date(),
        });
        const user = await db.getUserByOpenId(openId);
        if (!user) {
          throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "User not found after sign-in" });
        }
        if (!user.isActive) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Account is deactivated" });
        }
        await db.updateUser(user.id, { lastSignedIn: new Date() });
        const token = await auth.generateToken({
          userId: user.id,
          openId: user.openId,
          role: user.role,
          email: user.email || "",
          name: user.name || "",
        });
        const cookieOptions = getSessionCookieOptions(ctx.req);
        ctx.res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 });
        return {
          success: true,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
          },
        };
      }),
    
    register: publicProcedure
      .input(z.object({
        name: z.string().min(2),
        email: z.string().email(),
        password: z.string().min(6),
        role: z.enum(["admin", "teacher", "student", "parent", "staff"]).optional(),
        phone: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        // Check if email already exists
        const existingUser = await db.getUserByEmail(input.email);
        if (existingUser) {
          throw new TRPCError({ code: "CONFLICT", message: "Email already registered" });
        }
        
        const hashedPassword = auth.hashPassword(input.password);
        const openId = auth.generateOpenId();
        
        const newUser = await db.createUser({
          openId,
          name: input.name,
          email: input.email,
          password: hashedPassword,
          loginMethod: "password",
          role: input.role || "student",
          phone: input.phone,
          isActive: true,
        });
        
        // Generate JWT token
        const token = await auth.generateToken({
          userId: newUser.id,
          openId: newUser.openId,
          role: newUser.role,
          email: newUser.email || "",
          name: newUser.name || "",
        });
        
        // Set cookie
        const cookieOptions = getSessionCookieOptions(ctx.req);
        ctx.res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 });
        
        // Log audit
        await db.logAudit({
          userId: newUser.id,
          action: "user_registered",
          entityType: "user",
          entityId: newUser.id,
        });
        
        return {
          success: true,
          user: {
            id: newUser.id,
            name: newUser.name,
            email: newUser.email,
            role: newUser.role,
          },
        };
      }),
    
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true };
    }),
    
    changePassword: protectedProcedure
      .input(z.object({
        currentPassword: z.string(),
        newPassword: z.string().min(6),
      }))
      .mutation(async ({ input, ctx }) => {
        const user = await db.getUserById(ctx.user.id);
        if (!user || !user.password) {
          throw new TRPCError({ code: "NOT_FOUND" });
        }
        
        const isValid = auth.verifyPassword(input.currentPassword, user.password);
        if (!isValid) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Current password is incorrect" });
        }
        
        const hashedPassword = auth.hashPassword(input.newPassword);
        await db.updateUser(ctx.user.id, { password: hashedPassword });
        
        return { success: true };
      }),
  }),

  /**
   * User Management Routes
   */
  users: router({
    getAll: adminProcedure.query(async () => {
      return await db.getAllUsers();
    }),

    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input, ctx }) => {
        if (ctx.user.id !== input.id && ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN" });
        }
        return await db.getUserById(input.id);
      }),
    
    getByRole: adminProcedure
      .input(z.object({ role: z.string() }))
      .query(async ({ input }) => {
        return await db.getUsersByRole(input.role);
      }),

    create: adminProcedure
      .input(z.object({
        name: z.string().min(2),
        email: z.string().email(),
        password: z.string().min(6),
        role: z.enum(["admin", "teacher", "student", "parent", "staff"]),
        phone: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const existingUser = await db.getUserByEmail(input.email);
        if (existingUser) {
          throw new TRPCError({ code: "CONFLICT", message: "Email already exists" });
        }
        
        const hashedPassword = auth.hashPassword(input.password);
        const openId = auth.generateOpenId();
        
        const newUser = await db.createUser({
          openId,
          name: input.name,
          email: input.email,
          password: hashedPassword,
          loginMethod: "password",
          role: input.role,
          phone: input.phone,
          isActive: true,
        });
        
        await db.logAudit({
          userId: ctx.user.id,
          action: "user_created",
          entityType: "user",
          entityId: newUser.id,
          changes: { name: input.name, email: input.email, role: input.role },
        });
        
        return { success: true, userId: newUser.id };
      }),

    updateRole: adminProcedure
      .input(z.object({ 
        userId: z.number(), 
        role: z.enum(["admin", "teacher", "student", "parent", "staff"]) 
      }))
      .mutation(async ({ input, ctx }) => {
        await db.updateUser(input.userId, { role: input.role });
        
        await db.logAudit({
          userId: ctx.user.id,
          action: "role_changed",
          entityType: "user",
          entityId: input.userId,
          changes: { role: input.role },
        });

        return { success: true };
      }),
    
    update: adminProcedure
      .input(z.object({
        id: z.number(),
        data: z.object({
          name: z.string().optional(),
          email: z.string().email().optional(),
          phone: z.string().optional(),
          isActive: z.boolean().optional(),
        }),
      }))
      .mutation(async ({ input, ctx }) => {
        await db.updateUser(input.id, input.data);
        
        await db.logAudit({
          userId: ctx.user.id,
          action: "user_updated",
          entityType: "user",
          entityId: input.id,
          changes: input.data,
        });

        return { success: true };
      }),
    
    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        if (input.id === ctx.user.id) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Cannot delete yourself" });
        }
        
        await db.deleteUser(input.id);
        
        await db.logAudit({
          userId: ctx.user.id,
          action: "user_deleted",
          entityType: "user",
          entityId: input.id,
        });

        return { success: true };
      }),
  }),

  /**
   * Custom Roles Management
   */
  roles: router({
    create: adminProcedure
      .input(z.object({
        name: z.string().min(2),
        description: z.string().optional(),
        permissions: z.array(z.string()).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        await db.createCustomRole({
          ...input,
          createdBy: ctx.user.id,
        });
        
        await db.logAudit({
          userId: ctx.user.id,
          action: "role_created",
          entityType: "customRole",
          changes: input,
        });

        return { success: true };
      }),
    
    getAll: adminProcedure.query(async () => {
      return await db.getAllCustomRoles();
    }),
  }),

  /**
   * Student Management Routes
   */
  students: router({
    create: adminProcedure
      .input(z.object({
        name: z.string().min(2),
        email: z.string().email(),
        password: z.string().min(6),
        classId: z.number(),
        rollNumber: z.string().optional(),
        dateOfBirth: z.string().optional(),
        gender: z.enum(["male", "female", "other"]).optional(),
        fatherName: z.string().optional(),
        motherName: z.string().optional(),
        guardianPhone: z.string().optional(),
        address: z.string().optional(),
        admissionDate: z.string(),
      }))
      .mutation(async ({ input, ctx }) => {
        // Create user first
        const hashedPassword = auth.hashPassword(input.password);
        const openId = auth.generateOpenId();
        
        const newUser = await db.createUser({
          openId,
          name: input.name,
          email: input.email,
          password: hashedPassword,
          loginMethod: "password",
          role: "student",
          phone: input.guardianPhone,
          isActive: true,
        });
        
        // Generate unique student ID
        const studentId = `STU-${new Date().getFullYear()}-${nanoid(6).toUpperCase()}`;

        await db.createStudent({
          userId: newUser.id,
          studentId,
          classId: input.classId,
          rollNumber: input.rollNumber,
          dateOfBirth: input.dateOfBirth,
          gender: input.gender,
          fatherName: input.fatherName,
          motherName: input.motherName,
          guardianPhone: input.guardianPhone,
          address: input.address,
          admissionDate: input.admissionDate,
          isActive: true,
        });

        await db.logAudit({
          userId: ctx.user.id,
          action: "student_created",
          entityType: "student",
          changes: { name: input.name, studentId },
        });

        // Send mock notification
        await db.createNotification({
          userId: newUser.id,
          title: "Welcome to Skoolint",
          message: `Your student account has been created. Student ID: ${studentId}`,
          type: "success",
        });

        return { studentId, success: true };
      }),

    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await db.getStudentById(input.id);
      }),

    getByClassId: teacherProcedure
      .input(z.object({ classId: z.number() }))
      .query(async ({ input }) => {
        return await db.getStudentsByClassId(input.classId);
      }),

    getAll: adminProcedure.query(async () => {
      return await db.getAllStudents();
    }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        data: z.any(),
      }))
      .mutation(async ({ input, ctx }) => {
        await db.updateStudent(input.id, input.data);

        await db.logAudit({
          userId: ctx.user.id,
          action: "student_updated",
          entityType: "student",
          entityId: input.id,
          changes: input.data,
        });

        return { success: true };
      }),
    
    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        await db.deleteStudent(input.id);
        
        await db.logAudit({
          userId: ctx.user.id,
          action: "student_deleted",
          entityType: "student",
          entityId: input.id,
        });

        return { success: true };
      }),

    uploadPhoto: adminProcedure
      .input(z.object({
        studentId: z.number(),
        fileBuffer: z.string(),
        fileName: z.string(),
      }))
      .mutation(async ({ input, ctx }) => {
        const buffer = Buffer.from(input.fileBuffer, "base64");
        const fileKey = `students/${input.studentId}/photo-${nanoid()}.jpg`;

        const { url } = await storagePut(fileKey, buffer, "image/jpeg");

        await db.updateStudent(input.studentId, {
          photoUrl: url,
          photoKey: fileKey,
        });

        await db.logAudit({
          userId: ctx.user.id,
          action: "student_photo_uploaded",
          entityType: "student",
          entityId: input.studentId,
        });

        return { url, success: true };
      }),
  }),

  /**
   * Staff Management Routes
   */
  staff: router({
    create: adminProcedure
      .input(z.object({
        name: z.string().min(2),
        email: z.string().email(),
        password: z.string().min(6),
        role: z.enum(["teacher", "staff"]),
        designation: z.string().optional(),
        department: z.string().optional(),
        dateOfJoining: z.string(),
        salary: z.string().optional(),
        qualification: z.string().optional(),
        experience: z.string().optional(),
        phone: z.string().optional(),
        address: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        // Create user first
        const hashedPassword = auth.hashPassword(input.password);
        const openId = auth.generateOpenId();
        
        const newUser = await db.createUser({
          openId,
          name: input.name,
          email: input.email,
          password: hashedPassword,
          loginMethod: "password",
          role: input.role,
          phone: input.phone,
          isActive: true,
        });
        
        // Generate employee ID
        const employeeId = `EMP-${new Date().getFullYear()}-${nanoid(6).toUpperCase()}`;

        await db.createStaff({
          userId: newUser.id,
          employeeId,
          designation: input.designation,
          department: input.department,
          dateOfJoining: input.dateOfJoining,
          salary: input.salary,
          qualification: input.qualification,
          experience: input.experience,
          address: input.address,
          isActive: true,
        });

        await db.logAudit({
          userId: ctx.user.id,
          action: "staff_created",
          entityType: "staff",
          changes: { name: input.name, employeeId },
        });

        return { employeeId, success: true };
      }),

    getAll: adminProcedure.query(async () => {
      return await db.getAllStaff();
    }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        data: z.any(),
      }))
      .mutation(async ({ input, ctx }) => {
        await db.updateStaff(input.id, input.data);

        await db.logAudit({
          userId: ctx.user.id,
          action: "staff_updated",
          entityType: "staff",
          entityId: input.id,
          changes: input.data,
        });

        return { success: true };
      }),
  }),

  /**
   * Class Management Routes
   */
  classes: router({
    create: adminProcedure
      .input(z.object({
        name: z.string(),
        section: z.string(),
        classNumber: z.string(),
        capacity: z.number().optional(),
        classTeacherId: z.number().optional(),
        academicYear: z.string(),
      }))
      .mutation(async ({ input, ctx }) => {
        await db.createClass(input);

        await db.logAudit({
          userId: ctx.user.id,
          action: "class_created",
          entityType: "class",
          changes: input,
        });

        return { success: true };
      }),

    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await db.getClassById(input.id);
      }),

    getAll: protectedProcedure.query(async () => {
      return await db.getAllClasses();
    }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        data: z.any(),
      }))
      .mutation(async ({ input, ctx }) => {
        await db.updateClass(input.id, input.data);

        await db.logAudit({
          userId: ctx.user.id,
          action: "class_updated",
          entityType: "class",
          entityId: input.id,
          changes: input.data,
        });

        return { success: true };
      }),
    
    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        await db.deleteClass(input.id);

        await db.logAudit({
          userId: ctx.user.id,
          action: "class_deleted",
          entityType: "class",
          entityId: input.id,
        });

        return { success: true };
      }),
  }),

  /**
   * Subject Management Routes
   */
  subjects: router({
    create: adminProcedure
      .input(z.object({
        name: z.string(),
        code: z.string(),
        description: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        await db.createSubject(input);

        await db.logAudit({
          userId: ctx.user.id,
          action: "subject_created",
          entityType: "subject",
        });

        return { success: true };
      }),

    getAll: protectedProcedure.query(async () => {
      return await db.getAllSubjects();
    }),

    assignToClass: adminProcedure
      .input(z.object({
        classId: z.number(),
        subjectId: z.number(),
        teacherId: z.number(),
      }))
      .mutation(async ({ input, ctx }) => {
        await db.assignSubjectToClass(input);

        await db.logAudit({
          userId: ctx.user.id,
          action: "subject_assigned",
          entityType: "classSubject",
          changes: input,
        });

        return { success: true };
      }),

    getByClassId: protectedProcedure
      .input(z.object({ classId: z.number() }))
      .query(async ({ input }) => {
        return await db.getSubjectsByClassId(input.classId);
      }),
    
    update: adminProcedure
      .input(z.object({
        id: z.number(),
        data: z.any(),
      }))
      .mutation(async ({ input, ctx }) => {
        await db.updateSubject(input.id, input.data);

        await db.logAudit({
          userId: ctx.user.id,
          action: "subject_updated",
          entityType: "subject",
          entityId: input.id,
        });

        return { success: true };
      }),
    
    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        await db.deleteSubject(input.id);

        await db.logAudit({
          userId: ctx.user.id,
          action: "subject_deleted",
          entityType: "subject",
          entityId: input.id,
        });

        return { success: true };
      }),
  }),

  /**
   * Attendance Management Routes
   */
  attendance: router({
    record: teacherProcedure
      .input(z.object({
        userId: z.number(),
        classId: z.number(),
        date: z.string(),
        status: z.enum(["present", "absent", "leave", "late"]),
        remarks: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        await db.recordAttendance({
          ...input,
          markedBy: ctx.user.id,
        });

        await db.logAudit({
          userId: ctx.user.id,
          action: "attendance_recorded",
          entityType: "attendance",
          changes: input,
        });

        return { success: true };
      }),
    
    recordBulk: teacherProcedure
      .input(z.object({
        classId: z.number(),
        date: z.string(),
        records: z.array(z.object({
          userId: z.number(),
          status: z.enum(["present", "absent", "leave", "late"]),
          remarks: z.string().optional(),
        })),
      }))
      .mutation(async ({ input, ctx }) => {
        const attendanceRecords = input.records.map(record => ({
          ...record,
          classId: input.classId,
          date: input.date,
          markedBy: ctx.user.id,
        }));
        
        await db.recordBulkAttendance(attendanceRecords);

        await db.logAudit({
          userId: ctx.user.id,
          action: "bulk_attendance_recorded",
          entityType: "attendance",
          changes: { classId: input.classId, date: input.date, count: input.records.length },
        });

        return { success: true };
      }),

    getByClassAndDate: teacherProcedure
      .input(z.object({
        classId: z.number(),
        date: z.string(),
      }))
      .query(async ({ input }) => {
        const dateObj = new Date(input.date);
        return await db.getAttendanceByClassAndDate(input.classId, dateObj);
      }),
    
    getStats: teacherProcedure
      .input(z.object({
        classId: z.number(),
        date: z.string(),
      }))
      .query(async ({ input }) => {
        return await db.getClassAttendanceStats(input.classId, input.date);
      }),

    getReport: protectedProcedure
      .input(z.object({
        userId: z.number(),
        startDate: z.string(),
        endDate: z.string(),
      }))
      .query(async ({ input, ctx }) => {
        if (ctx.user.id !== input.userId && ctx.user.role !== "admin" && ctx.user.role !== "teacher") {
          throw new TRPCError({ code: "FORBIDDEN" });
        }

        return await db.getAttendanceReport(input.userId, new Date(input.startDate), new Date(input.endDate));
      }),
  }),

  /**
   * Fee Management Routes
   */
  fees: router({
    createStructure: adminProcedure
      .input(z.object({
        name: z.string(),
        classId: z.number(),
        academicYear: z.string(),
        totalAmount: z.string(),
        description: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        await db.createFeeStructure(input);

        await db.logAudit({
          userId: ctx.user.id,
          action: "fee_structure_created",
          entityType: "feeStructure",
        });

        return { success: true };
      }),

    getStructuresByClassId: protectedProcedure
      .input(z.object({ classId: z.number() }))
      .query(async ({ input }) => {
        return await db.getFeeStructuresByClassId(input.classId);
      }),
    
    getAllStructures: adminProcedure.query(async () => {
      return await db.getAllFeeStructures();
    }),

    addParticular: adminProcedure
      .input(z.object({
        feeStructureId: z.number(),
        name: z.string(),
        amount: z.string(),
        description: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        await db.addFeeParticular(input);

        await db.logAudit({
          userId: ctx.user.id,
          action: "fee_particular_added",
          entityType: "feeParticular",
        });

        return { success: true };
      }),

    getParticularsByStructureId: protectedProcedure
      .input(z.object({ structureId: z.number() }))
      .query(async ({ input }) => {
        return await db.getFeeParticularsByStructureId(input.structureId);
      }),

    recordPayment: adminProcedure
      .input(z.object({
        studentId: z.number(),
        feeStructureId: z.number(),
        amountDue: z.string(),
        amountPaid: z.string(),
        dueDate: z.string().optional(),
        paidDate: z.string().optional(),
        paymentMethod: z.enum(["cash", "cheque", "online", "bank_transfer"]).optional(),
        remarks: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const receiptNumber = `RCP-${new Date().getFullYear()}-${nanoid(8).toUpperCase()}`;
        
        const amountDue = parseFloat(input.amountDue);
        const amountPaid = parseFloat(input.amountPaid);
        let status: "pending" | "partial" | "paid" = "pending";
        
        if (amountPaid >= amountDue) {
          status = "paid";
        } else if (amountPaid > 0) {
          status = "partial";
        }

        await db.recordFeePayment({
          ...input,
          receiptNumber,
          status,
          recordedBy: ctx.user.id,
        });

        await db.logAudit({
          userId: ctx.user.id,
          action: "fee_payment_recorded",
          entityType: "feePayment",
          changes: { ...input, receiptNumber },
        });

        // Send notification
        const student = await db.getStudentById(input.studentId);
        if (student) {
          await db.createNotification({
            userId: student.userId,
            title: "Fee Payment Recorded",
            message: `Payment of ₹${input.amountPaid} has been recorded. Receipt: ${receiptNumber}`,
            type: "success",
          });
        }

        return { receiptNumber, success: true };
      }),

    getPaymentsByStudentId: protectedProcedure
      .input(z.object({ studentId: z.number() }))
      .query(async ({ input, ctx }) => {
        if (ctx.user.role === "student") {
          const student = await db.getStudentById(input.studentId);
          if (student?.userId !== ctx.user.id) {
            throw new TRPCError({ code: "FORBIDDEN" });
          }
        }

        return await db.getFeePaymentsByStudentId(input.studentId);
      }),
    
    getAllPayments: adminProcedure.query(async () => {
      return await db.getAllFeePayments();
    }),
  }),

  /**
   * Examination Management Routes
   */
  examinations: router({
    create: adminProcedure
      .input(z.object({
        name: z.string(),
        type: z.enum(["unit_test", "mid_term", "final", "practical"]),
        classId: z.number(),
        academicYear: z.string(),
        startDate: z.string(),
        endDate: z.string(),
        totalMarks: z.number().optional(),
        passingMarks: z.number().optional(),
        gradingSystem: z.enum(["cbse", "icse", "percentage", "custom"]).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        await db.createExamination({
          ...input,
          createdBy: ctx.user.id,
        });

        await db.logAudit({
          userId: ctx.user.id,
          action: "examination_created",
          entityType: "examination",
          changes: input,
        });

        return { success: true };
      }),

    getAll: protectedProcedure.query(async () => {
      return await db.getAllExaminations();
    }),

    getByClassId: protectedProcedure
      .input(z.object({ classId: z.number() }))
      .query(async ({ input }) => {
        return await db.getExaminationsByClassId(input.classId);
      }),

    createSchedule: adminProcedure
      .input(z.object({
        examId: z.number(),
        subjectId: z.number(),
        examDate: z.string(),
        startTime: z.string().optional(),
        endTime: z.string().optional(),
        maxMarks: z.number().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        await db.createExamSchedule(input);

        await db.logAudit({
          userId: ctx.user.id,
          action: "exam_schedule_created",
          entityType: "examSchedule",
          changes: input,
        });

        return { success: true };
      }),

    getSchedulesByExamId: protectedProcedure
      .input(z.object({ examId: z.number() }))
      .query(async ({ input }) => {
        return await db.getExamSchedulesByExamId(input.examId);
      }),

    recordResult: teacherProcedure
      .input(z.object({
        examId: z.number(),
        studentId: z.number(),
        subjectId: z.number(),
        marksObtained: z.number(),
        grade: z.string().optional(),
        remarks: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        await db.recordExamResult({
          ...input,
          enteredBy: ctx.user.id,
        });

        await db.logAudit({
          userId: ctx.user.id,
          action: "exam_result_recorded",
          entityType: "examResult",
          changes: input,
        });

        return { success: true };
      }),

    getResultsByStudentId: protectedProcedure
      .input(z.object({ studentId: z.number() }))
      .query(async ({ input, ctx }) => {
        if (ctx.user.role === "student") {
          const student = await db.getStudentByUserId(ctx.user.id);
          if (student?.id !== input.studentId) {
            throw new TRPCError({ code: "FORBIDDEN" });
          }
        }
        return await db.getExamResultsByStudentId(input.studentId);
      }),

    getResultsByExamId: teacherProcedure
      .input(z.object({ examId: z.number() }))
      .query(async ({ input }) => {
        return await db.getExamResultsByExamId(input.examId);
      }),
  }),

  /**
   * Notice Board Routes
   */
  notices: router({
    create: adminProcedure
      .input(z.object({
        title: z.string(),
        content: z.string(),
        type: z.enum(["school", "class", "teacher", "parent"]),
        classId: z.number().optional(),
        attachmentUrl: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        await db.createNotice({
          ...input,
          createdBy: ctx.user.id,
          isPublished: true,
          publishDate: new Date(),
        });

        await db.logAudit({
          userId: ctx.user.id,
          action: "notice_created",
          entityType: "notice",
        });

        return { success: true };
      }),

    getSchoolNotices: protectedProcedure.query(async () => {
      return await db.getSchoolNotices();
    }),

    getClassNotices: protectedProcedure
      .input(z.object({ classId: z.number() }))
      .query(async ({ input }) => {
        return await db.getClassNotices(input.classId);
      }),
    
    getAll: protectedProcedure.query(async () => {
      return await db.getAllNotices();
    }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        data: z.any(),
      }))
      .mutation(async ({ input, ctx }) => {
        await db.updateNotice(input.id, input.data);

        await db.logAudit({
          userId: ctx.user.id,
          action: "notice_updated",
          entityType: "notice",
          entityId: input.id,
        });

        return { success: true };
      }),
    
    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        await db.deleteNotice(input.id);

        await db.logAudit({
          userId: ctx.user.id,
          action: "notice_deleted",
          entityType: "notice",
          entityId: input.id,
        });

        return { success: true };
      }),
  }),

  /**
   * Transport Management Routes
   */
  transport: router({
    createRoute: adminProcedure
      .input(z.object({
        routeName: z.string(),
        vehicleNumber: z.string().optional(),
        driverName: z.string().optional(),
        driverPhone: z.string().optional(),
        capacity: z.number().optional(),
        monthlyFee: z.string().optional(),
        stops: z.array(z.object({
          name: z.string(),
          time: z.string(),
        })).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        await db.createTransportRoute(input);

        await db.logAudit({
          userId: ctx.user.id,
          action: "transport_route_created",
          entityType: "transportRoute",
          changes: input,
        });

        return { success: true };
      }),

    getAllRoutes: protectedProcedure.query(async () => {
      return await db.getAllTransportRoutes();
    }),

    assignStudent: adminProcedure
      .input(z.object({
        studentId: z.number(),
        routeId: z.number(),
        stopName: z.string().optional(),
        startDate: z.string(),
        endDate: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        await db.assignStudentTransport(input);

        await db.logAudit({
          userId: ctx.user.id,
          action: "student_transport_assigned",
          entityType: "studentTransport",
          changes: input,
        });

        return { success: true };
      }),

    getStudentTransport: protectedProcedure
      .input(z.object({ studentId: z.number() }))
      .query(async ({ input }) => {
        return await db.getStudentTransportByStudentId(input.studentId);
      }),
  }),

  /**
   * Library Management Routes
   */
  library: router({
    createBook: staffProcedure
      .input(z.object({
        title: z.string(),
        author: z.string().optional(),
        isbn: z.string().optional(),
        category: z.string().optional(),
        publisher: z.string().optional(),
        publicationYear: z.number().optional(),
        totalCopies: z.number().optional(),
        availableCopies: z.number().optional(),
        shelfLocation: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        await db.createBook({
          ...input,
          availableCopies: input.availableCopies ?? input.totalCopies ?? 1,
        });

        await db.logAudit({
          userId: ctx.user.id,
          action: "book_created",
          entityType: "libraryBook",
          changes: input,
        });

        return { success: true };
      }),

    getAllBooks: protectedProcedure.query(async () => {
      return await db.getAllBooks();
    }),

    issueBook: staffProcedure
      .input(z.object({
        bookId: z.number(),
        userId: z.number(),
        dueDate: z.string(),
      }))
      .mutation(async ({ input, ctx }) => {
        await db.issueBook({
          ...input,
          issueDate: new Date().toISOString().split('T')[0],
          issuedBy: ctx.user.id,
        });

        await db.logAudit({
          userId: ctx.user.id,
          action: "book_issued",
          entityType: "bookIssue",
          changes: input,
        });

        // Send notification
        await db.createNotification({
          userId: input.userId,
          title: "Book Issued",
          message: `A book has been issued to you. Due date: ${input.dueDate}`,
          type: "info",
        });

        return { success: true };
      }),

    returnBook: staffProcedure
      .input(z.object({ issueId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        await db.returnBook(input.issueId);

        await db.logAudit({
          userId: ctx.user.id,
          action: "book_returned",
          entityType: "bookIssue",
          entityId: input.issueId,
        });

        return { success: true };
      }),

    getMyBooks: protectedProcedure.query(async ({ ctx }) => {
      return await db.getBookIssuesByUserId(ctx.user.id);
    }),

    getAllIssues: staffProcedure.query(async () => {
      return await db.getAllBookIssues();
    }),
  }),

  /**
   * Calendar Events Routes
   */
  calendar: router({
    create: adminProcedure
      .input(z.object({
        title: z.string(),
        description: z.string().optional(),
        eventType: z.enum(["holiday", "exam", "meeting", "event", "birthday"]),
        startDate: z.string(),
        endDate: z.string().optional(),
        isAllDay: z.boolean().optional(),
        color: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        await db.createCalendarEvent({
          ...input,
          createdBy: ctx.user.id,
        });

        await db.logAudit({
          userId: ctx.user.id,
          action: "calendar_event_created",
          entityType: "calendarEvent",
          changes: input,
        });

        return { success: true };
      }),

    getAll: protectedProcedure.query(async () => {
      return await db.getAllCalendarEvents();
    }),

    getByMonth: protectedProcedure
      .input(z.object({ year: z.number(), month: z.number() }))
      .query(async ({ input }) => {
        return await db.getCalendarEventsByMonth(input.year, input.month);
      }),
  }),

  /**
   * Notifications Routes
   */
  notifications: router({
    getMyNotifications: protectedProcedure.query(async ({ ctx }) => {
      return await db.getNotificationsByUserId(ctx.user.id);
    }),

    markAsRead: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.markNotificationRead(input.id);
        return { success: true };
      }),
  }),

  /**
   * Dashboard & Reports Routes
   */
  dashboard: router({
    getStats: adminProcedure.query(async () => {
      return await db.getDashboardStats();
    }),
  }),

  reports: router({
    attendanceReport: teacherProcedure
      .input(z.object({
        classId: z.number(),
        startDate: z.string(),
        endDate: z.string(),
      }))
      .query(async ({ input }) => {
        return {
          classId: input.classId,
          startDate: input.startDate,
          endDate: input.endDate,
          data: [],
        };
      }),

    feeCollectionReport: adminProcedure
      .input(z.object({
        classId: z.number().optional(),
        startDate: z.string(),
        endDate: z.string(),
      }))
      .query(async ({ input }) => {
        return {
          classId: input.classId,
          startDate: input.startDate,
          endDate: input.endDate,
          data: [],
        };
      }),
  }),

  /**
   * Encryption Routes
   */
  encryption: router({
    initializeKeys: protectedProcedure.mutation(async ({ ctx }) => {
      const keyPair = encryption.generateKeyPair();
      await db.storeEncryptionKey(ctx.user.id, keyPair.publicKey);
      return {
        publicKey: keyPair.publicKey,
        secretKey: keyPair.secretKey,
      };
    }),

    getPublicKey: protectedProcedure
      .input(z.object({ userId: z.number() }))
      .query(async ({ input }) => {
        const keyRecord = await db.getEncryptionKeyByUserId(input.userId);
        if (!keyRecord) {
          throw new TRPCError({ code: "NOT_FOUND", message: "User encryption key not found" });
        }
        return { publicKey: keyRecord.publicKey };
      }),
  }),

  /**
   * Audit Logs Routes
   */
  audit: router({
    getLogs: adminProcedure
      .input(z.object({ 
        userId: z.number().optional(),
        limit: z.number().optional(),
      }))
      .query(async ({ input }) => {
        return await db.getAuditLogs(input.userId, input.limit || 100);
      }),
  }),
});

export type AppRouter = typeof appRouter;
