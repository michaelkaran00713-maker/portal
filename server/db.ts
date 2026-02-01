import { eq, and, desc, asc, gte, lte, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  users,
  customRoles,
  students,
  staff,
  classes,
  subjects,
  classSubjects,
  attendance,
  feeStructures,
  feeParticulars,
  feePayments,
  examinations,
  examSchedules,
  examResults,
  notices,
  transportRoutes,
  studentTransport,
  libraryBooks,
  bookIssues,
  calendarEvents,
  encryptionKeys,
  auditLogs,
  notifications,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

// In-memory storage for MVP without MySQL
const memoryStore = {
  users: [] as any[],
  classes: [] as any[],
  subjects: [] as any[],
  classSubjects: [] as any[],
  students: [] as any[],
  staff: [] as any[],
  attendance: [] as any[],
  feeStructures: [] as any[],
  feeParticulars: [] as any[],
  feePayments: [] as any[],
  examinations: [] as any[],
  examSchedules: [] as any[],
  examResults: [] as any[],
  notices: [] as any[],
  transportRoutes: [] as any[],
  studentTransport: [] as any[],
  libraryBooks: [] as any[],
  bookIssues: [] as any[],
  calendarEvents: [] as any[],
  encryptionKeys: [] as any[],
  auditLogs: [] as any[],
  notifications: [] as any[],
  customRoles: [] as any[],
  idCounters: {
    users: 1,
    classes: 1,
    subjects: 1,
    classSubjects: 1,
    students: 1,
    staff: 1,
    attendance: 1,
    feeStructures: 1,
    feeParticulars: 1,
    feePayments: 1,
    examinations: 1,
    examSchedules: 1,
    examResults: 1,
    notices: 1,
    transportRoutes: 1,
    studentTransport: 1,
    libraryBooks: 1,
    bookIssues: 1,
    calendarEvents: 1,
    encryptionKeys: 1,
    auditLogs: 1,
    notifications: 1,
    customRoles: 1,
  },
};

// Seed initial admin user
function seedInitialData() {
  if (memoryStore.users.length === 0) {
    memoryStore.users.push({
      id: memoryStore.idCounters.users++,
      openId: "admin",
      name: "System Administrator",
      email: "admin@school.com",
      password: "8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918", // admin
      loginMethod: "password",
      role: "admin",
      phone: "9999999999",
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    });
  }
}
seedInitialData();

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// Helper to use memory store
function useMemory() {
  return !process.env.DATABASE_URL || process.env.DATABASE_URL.includes('localhost');
}

/**
 * User Management
 */
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  if (useMemory()) {
    const existing = memoryStore.users.find(u => u.openId === user.openId);
    if (existing) {
      Object.assign(existing, { ...user, updatedAt: new Date() });
    } else {
      memoryStore.users.push({
        id: memoryStore.idCounters.users++,
        ...user,
        createdAt: new Date(),
        updatedAt: new Date(),
        lastSignedIn: new Date(),
      });
    }
    return;
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod", "phone", "password"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function createUser(data: any) {
  if (useMemory()) {
    const newUser = {
      id: memoryStore.idCounters.users++,
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    };
    memoryStore.users.push(newUser);
    return newUser;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(users).values(data);
  return result;
}

export async function getUserByOpenId(openId: string) {
  if (useMemory()) {
    return memoryStore.users.find(u => u.openId === openId);
  }

  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getUserByEmail(email: string) {
  if (useMemory()) {
    return memoryStore.users.find(u => u.email === email);
  }

  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getUserById(id: number) {
  if (useMemory()) {
    return memoryStore.users.find(u => u.id === id);
  }

  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateUser(id: number, data: any) {
  if (useMemory()) {
    const user = memoryStore.users.find(u => u.id === id);
    if (user) {
      Object.assign(user, { ...data, updatedAt: new Date() });
    }
    return user;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.update(users).set(data).where(eq(users.id, id));
}

export async function getAllUsers() {
  if (useMemory()) {
    return memoryStore.users;
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(users);
}

export async function getUsersByRole(role: string) {
  if (useMemory()) {
    return memoryStore.users.filter(u => u.role === role);
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(users).where(eq(users.role, role as any));
}

export async function deleteUser(id: number) {
  if (useMemory()) {
    const index = memoryStore.users.findIndex(u => u.id === id);
    if (index > -1) {
      memoryStore.users.splice(index, 1);
    }
    return true;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(users).where(eq(users.id, id));
  return true;
}

/**
 * Custom Roles Management
 */
export async function createCustomRole(data: any) {
  if (useMemory()) {
    const newRole = {
      id: memoryStore.idCounters.customRoles++,
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    memoryStore.customRoles.push(newRole);
    return newRole;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.insert(customRoles).values(data);
}

export async function getAllCustomRoles() {
  if (useMemory()) {
    return memoryStore.customRoles;
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(customRoles);
}

/**
 * Student Management
 */
export async function createStudent(data: any) {
  if (useMemory()) {
    const newStudent = {
      id: memoryStore.idCounters.students++,
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    memoryStore.students.push(newStudent);
    return newStudent;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.insert(students).values(data);
}

export async function getStudentById(id: number) {
  if (useMemory()) {
    return memoryStore.students.find(s => s.id === id);
  }

  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(students).where(eq(students.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getStudentByUserId(userId: number) {
  if (useMemory()) {
    return memoryStore.students.find(s => s.userId === userId);
  }

  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(students).where(eq(students.userId, userId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getStudentsByClassId(classId: number) {
  if (useMemory()) {
    return memoryStore.students.filter(s => s.classId === classId);
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(students).where(eq(students.classId, classId));
}

export async function getAllStudents() {
  if (useMemory()) {
    return memoryStore.students;
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(students);
}

export async function updateStudent(id: number, data: any) {
  if (useMemory()) {
    const student = memoryStore.students.find(s => s.id === id);
    if (student) {
      Object.assign(student, { ...data, updatedAt: new Date() });
    }
    return student;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.update(students).set(data).where(eq(students.id, id));
}

export async function deleteStudent(id: number) {
  if (useMemory()) {
    const index = memoryStore.students.findIndex(s => s.id === id);
    if (index > -1) {
      memoryStore.students.splice(index, 1);
    }
    return true;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(students).where(eq(students.id, id));
  return true;
}

/**
 * Staff Management
 */
export async function createStaff(data: any) {
  if (useMemory()) {
    const newStaff = {
      id: memoryStore.idCounters.staff++,
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    memoryStore.staff.push(newStaff);
    return newStaff;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.insert(staff).values(data);
}

export async function getAllStaff() {
  if (useMemory()) {
    return memoryStore.staff;
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(staff);
}

export async function updateStaff(id: number, data: any) {
  if (useMemory()) {
    const s = memoryStore.staff.find(s => s.id === id);
    if (s) {
      Object.assign(s, { ...data, updatedAt: new Date() });
    }
    return s;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.update(staff).set(data).where(eq(staff.id, id));
}

/**
 * Class Management
 */
export async function createClass(data: any) {
  if (useMemory()) {
    const newClass = {
      id: memoryStore.idCounters.classes++,
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    memoryStore.classes.push(newClass);
    return newClass;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.insert(classes).values(data);
}

export async function getClassById(id: number) {
  if (useMemory()) {
    return memoryStore.classes.find(c => c.id === id);
  }

  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(classes).where(eq(classes.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getAllClasses() {
  if (useMemory()) {
    return memoryStore.classes;
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(classes);
}

export async function updateClass(id: number, data: any) {
  if (useMemory()) {
    const c = memoryStore.classes.find(c => c.id === id);
    if (c) {
      Object.assign(c, { ...data, updatedAt: new Date() });
    }
    return c;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.update(classes).set(data).where(eq(classes.id, id));
}

export async function deleteClass(id: number) {
  if (useMemory()) {
    const index = memoryStore.classes.findIndex(c => c.id === id);
    if (index > -1) {
      memoryStore.classes.splice(index, 1);
    }
    return true;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(classes).where(eq(classes.id, id));
  return true;
}

/**
 * Subject Management
 */
export async function createSubject(data: any) {
  if (useMemory()) {
    const newSubject = {
      id: memoryStore.idCounters.subjects++,
      ...data,
      createdAt: new Date(),
    };
    memoryStore.subjects.push(newSubject);
    return newSubject;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.insert(subjects).values(data);
}

export async function getAllSubjects() {
  if (useMemory()) {
    return memoryStore.subjects;
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(subjects);
}

export async function updateSubject(id: number, data: any) {
  if (useMemory()) {
    const s = memoryStore.subjects.find(s => s.id === id);
    if (s) {
      Object.assign(s, data);
    }
    return s;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.update(subjects).set(data).where(eq(subjects.id, id));
}

export async function deleteSubject(id: number) {
  if (useMemory()) {
    const index = memoryStore.subjects.findIndex(s => s.id === id);
    if (index > -1) {
      memoryStore.subjects.splice(index, 1);
    }
    return true;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(subjects).where(eq(subjects.id, id));
  return true;
}

/**
 * Class-Subject Mapping
 */
export async function assignSubjectToClass(data: any) {
  if (useMemory()) {
    const newAssignment = {
      id: memoryStore.idCounters.classSubjects++,
      ...data,
      createdAt: new Date(),
    };
    memoryStore.classSubjects.push(newAssignment);
    return newAssignment;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.insert(classSubjects).values(data);
}

export async function getSubjectsByClassId(classId: number) {
  if (useMemory()) {
    return memoryStore.classSubjects.filter(cs => cs.classId === classId);
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(classSubjects).where(eq(classSubjects.classId, classId));
}

/**
 * Attendance Management
 */
export async function recordAttendance(data: any) {
  if (useMemory()) {
    const newRecord = {
      id: memoryStore.idCounters.attendance++,
      ...data,
      createdAt: new Date(),
    };
    memoryStore.attendance.push(newRecord);
    return newRecord;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.insert(attendance).values(data);
}

export async function recordBulkAttendance(records: any[]) {
  if (useMemory()) {
    for (const data of records) {
      const newRecord = {
        id: memoryStore.idCounters.attendance++,
        ...data,
        createdAt: new Date(),
      };
      memoryStore.attendance.push(newRecord);
    }
    return true;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(attendance).values(records);
  return true;
}

export async function getAttendanceByUserAndDate(userId: number, date: Date) {
  if (useMemory()) {
    const dateStr = date.toISOString().split('T')[0];
    return memoryStore.attendance.find(a => 
      a.userId === userId && 
      (a.date instanceof Date ? a.date.toISOString().split('T')[0] : a.date) === dateStr
    );
  }

  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(attendance)
    .where(and(eq(attendance.userId, userId), eq(attendance.date, date))).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getAttendanceByClassAndDate(classId: number, date: Date) {
  if (useMemory()) {
    const dateStr = date.toISOString().split('T')[0];
    return memoryStore.attendance.filter(a => 
      a.classId === classId && 
      (a.date instanceof Date ? a.date.toISOString().split('T')[0] : a.date) === dateStr
    );
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(attendance)
    .where(and(eq(attendance.classId, classId), eq(attendance.date, date)));
}

export async function getAttendanceReport(userId: number, startDate: Date, endDate: Date) {
  if (useMemory()) {
    return memoryStore.attendance.filter(a => a.userId === userId);
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(attendance).where(eq(attendance.userId, userId));
}

export async function getClassAttendanceStats(classId: number, date: string) {
  if (useMemory()) {
    const records = memoryStore.attendance.filter(a => 
      a.classId === classId && 
      (a.date instanceof Date ? a.date.toISOString().split('T')[0] : a.date) === date
    );
    return {
      total: records.length,
      present: records.filter(r => r.status === 'present').length,
      absent: records.filter(r => r.status === 'absent').length,
      late: records.filter(r => r.status === 'late').length,
      leave: records.filter(r => r.status === 'leave').length,
    };
  }

  const db = await getDb();
  if (!db) return { total: 0, present: 0, absent: 0, late: 0, leave: 0 };
  
  const dateObj = new Date(date);
  const records = await db.select().from(attendance)
    .where(and(eq(attendance.classId, classId), eq(attendance.date, dateObj)));
  
  return {
    total: records.length,
    present: records.filter(r => r.status === 'present').length,
    absent: records.filter(r => r.status === 'absent').length,
    late: records.filter(r => r.status === 'late').length,
    leave: records.filter(r => r.status === 'leave').length,
  };
}

/**
 * Fee Management
 */
export async function createFeeStructure(data: any) {
  if (useMemory()) {
    const newStructure = {
      id: memoryStore.idCounters.feeStructures++,
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    memoryStore.feeStructures.push(newStructure);
    return newStructure;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.insert(feeStructures).values(data);
}

export async function getFeeStructuresByClassId(classId: number) {
  if (useMemory()) {
    return memoryStore.feeStructures.filter(fs => fs.classId === classId);
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(feeStructures).where(eq(feeStructures.classId, classId));
}

export async function getAllFeeStructures() {
  if (useMemory()) {
    return memoryStore.feeStructures;
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(feeStructures);
}

export async function addFeeParticular(data: any) {
  if (useMemory()) {
    const newParticular = {
      id: memoryStore.idCounters.feeParticulars++,
      ...data,
      createdAt: new Date(),
    };
    memoryStore.feeParticulars.push(newParticular);
    return newParticular;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.insert(feeParticulars).values(data);
}

export async function getFeeParticularsByStructureId(structureId: number) {
  if (useMemory()) {
    return memoryStore.feeParticulars.filter(fp => fp.feeStructureId === structureId);
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(feeParticulars).where(eq(feeParticulars.feeStructureId, structureId));
}

export async function recordFeePayment(data: any) {
  if (useMemory()) {
    const newPayment = {
      id: memoryStore.idCounters.feePayments++,
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    memoryStore.feePayments.push(newPayment);
    return newPayment;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.insert(feePayments).values(data);
}

export async function getFeePaymentsByStudentId(studentId: number) {
  if (useMemory()) {
    return memoryStore.feePayments.filter(fp => fp.studentId === studentId);
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(feePayments).where(eq(feePayments.studentId, studentId));
}

export async function getAllFeePayments() {
  if (useMemory()) {
    return memoryStore.feePayments;
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(feePayments);
}

export async function updateFeePayment(id: number, data: any) {
  if (useMemory()) {
    const fp = memoryStore.feePayments.find(fp => fp.id === id);
    if (fp) {
      Object.assign(fp, { ...data, updatedAt: new Date() });
    }
    return fp;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.update(feePayments).set(data).where(eq(feePayments.id, id));
}

/**
 * Examination Management
 */
export async function createExamination(data: any) {
  if (useMemory()) {
    const newExam = {
      id: memoryStore.idCounters.examinations++,
      ...data,
      createdAt: new Date(),
    };
    memoryStore.examinations.push(newExam);
    return newExam;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.insert(examinations).values(data);
}

export async function getAllExaminations() {
  if (useMemory()) {
    return memoryStore.examinations;
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(examinations);
}

export async function getExaminationsByClassId(classId: number) {
  if (useMemory()) {
    return memoryStore.examinations.filter(e => e.classId === classId);
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(examinations).where(eq(examinations.classId, classId));
}

export async function createExamSchedule(data: any) {
  if (useMemory()) {
    const newSchedule = {
      id: memoryStore.idCounters.examSchedules++,
      ...data,
      createdAt: new Date(),
    };
    memoryStore.examSchedules.push(newSchedule);
    return newSchedule;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.insert(examSchedules).values(data);
}

export async function getExamSchedulesByExamId(examId: number) {
  if (useMemory()) {
    return memoryStore.examSchedules.filter(es => es.examId === examId);
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(examSchedules).where(eq(examSchedules.examId, examId));
}

export async function recordExamResult(data: any) {
  if (useMemory()) {
    const newResult = {
      id: memoryStore.idCounters.examResults++,
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    memoryStore.examResults.push(newResult);
    return newResult;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.insert(examResults).values(data);
}

export async function getExamResultsByStudentId(studentId: number) {
  if (useMemory()) {
    return memoryStore.examResults.filter(er => er.studentId === studentId);
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(examResults).where(eq(examResults.studentId, studentId));
}

export async function getExamResultsByExamId(examId: number) {
  if (useMemory()) {
    return memoryStore.examResults.filter(er => er.examId === examId);
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(examResults).where(eq(examResults.examId, examId));
}

/**
 * Notice Management
 */
export async function createNotice(data: any) {
  if (useMemory()) {
    const newNotice = {
      id: memoryStore.idCounters.notices++,
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    memoryStore.notices.push(newNotice);
    return newNotice;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.insert(notices).values(data);
}

export async function getNoticeById(id: number) {
  if (useMemory()) {
    return memoryStore.notices.find(n => n.id === id);
  }

  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(notices).where(eq(notices.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getSchoolNotices() {
  if (useMemory()) {
    return memoryStore.notices.filter(n => n.type === 'school' && n.isPublished)
      .sort((a, b) => new Date(b.publishDate).getTime() - new Date(a.publishDate).getTime());
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(notices)
    .where(and(eq(notices.type, "school"), eq(notices.isPublished, true)))
    .orderBy(desc(notices.publishDate));
}

export async function getClassNotices(classId: number) {
  if (useMemory()) {
    return memoryStore.notices.filter(n => 
      n.type === 'class' && n.classId === classId && n.isPublished
    ).sort((a, b) => new Date(b.publishDate).getTime() - new Date(a.publishDate).getTime());
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(notices)
    .where(and(eq(notices.type, "class"), eq(notices.classId, classId), eq(notices.isPublished, true)))
    .orderBy(desc(notices.publishDate));
}

export async function getAllNotices() {
  if (useMemory()) {
    return memoryStore.notices.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(notices).orderBy(desc(notices.createdAt));
}

export async function updateNotice(id: number, data: any) {
  if (useMemory()) {
    const n = memoryStore.notices.find(n => n.id === id);
    if (n) {
      Object.assign(n, { ...data, updatedAt: new Date() });
    }
    return n;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.update(notices).set(data).where(eq(notices.id, id));
}

export async function deleteNotice(id: number) {
  if (useMemory()) {
    const index = memoryStore.notices.findIndex(n => n.id === id);
    if (index > -1) {
      memoryStore.notices.splice(index, 1);
    }
    return true;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(notices).where(eq(notices.id, id));
  return true;
}

/**
 * Transport Management
 */
export async function createTransportRoute(data: any) {
  if (useMemory()) {
    const newRoute = {
      id: memoryStore.idCounters.transportRoutes++,
      ...data,
      createdAt: new Date(),
    };
    memoryStore.transportRoutes.push(newRoute);
    return newRoute;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.insert(transportRoutes).values(data);
}

export async function getAllTransportRoutes() {
  if (useMemory()) {
    return memoryStore.transportRoutes;
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(transportRoutes);
}

export async function assignStudentTransport(data: any) {
  if (useMemory()) {
    const newAssignment = {
      id: memoryStore.idCounters.studentTransport++,
      ...data,
      createdAt: new Date(),
    };
    memoryStore.studentTransport.push(newAssignment);
    return newAssignment;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.insert(studentTransport).values(data);
}

export async function getStudentTransportByStudentId(studentId: number) {
  if (useMemory()) {
    return memoryStore.studentTransport.filter(st => st.studentId === studentId);
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(studentTransport).where(eq(studentTransport.studentId, studentId));
}

/**
 * Library Management
 */
export async function createBook(data: any) {
  if (useMemory()) {
    const newBook = {
      id: memoryStore.idCounters.libraryBooks++,
      ...data,
      createdAt: new Date(),
    };
    memoryStore.libraryBooks.push(newBook);
    return newBook;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.insert(libraryBooks).values(data);
}

export async function getAllBooks() {
  if (useMemory()) {
    return memoryStore.libraryBooks;
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(libraryBooks);
}

export async function updateBook(id: number, data: any) {
  if (useMemory()) {
    const book = memoryStore.libraryBooks.find(b => b.id === id);
    if (book) {
      Object.assign(book, data);
    }
    return book;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.update(libraryBooks).set(data).where(eq(libraryBooks.id, id));
}

export async function issueBook(data: any) {
  if (useMemory()) {
    const newIssue = {
      id: memoryStore.idCounters.bookIssues++,
      ...data,
      createdAt: new Date(),
    };
    memoryStore.bookIssues.push(newIssue);
    // Update available copies
    const book = memoryStore.libraryBooks.find(b => b.id === data.bookId);
    if (book && book.availableCopies > 0) {
      book.availableCopies--;
    }
    return newIssue;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(bookIssues).values(data);
  await db.update(libraryBooks)
    .set({ availableCopies: sql`${libraryBooks.availableCopies} - 1` })
    .where(eq(libraryBooks.id, data.bookId));
  return data;
}

export async function returnBook(issueId: number) {
  if (useMemory()) {
    const issue = memoryStore.bookIssues.find(bi => bi.id === issueId);
    if (issue) {
      issue.status = 'returned';
      issue.returnDate = new Date();
      // Update available copies
      const book = memoryStore.libraryBooks.find(b => b.id === issue.bookId);
      if (book) {
        book.availableCopies++;
      }
    }
    return issue;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const issue = await db.select().from(bookIssues).where(eq(bookIssues.id, issueId)).limit(1);
  if (issue.length > 0) {
    await db.update(bookIssues)
      .set({ status: 'returned', returnDate: new Date() })
      .where(eq(bookIssues.id, issueId));
    await db.update(libraryBooks)
      .set({ availableCopies: sql`${libraryBooks.availableCopies} + 1` })
      .where(eq(libraryBooks.id, issue[0].bookId));
  }
  return issue[0];
}

export async function getBookIssuesByUserId(userId: number) {
  if (useMemory()) {
    return memoryStore.bookIssues.filter(bi => bi.userId === userId);
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(bookIssues).where(eq(bookIssues.userId, userId));
}

export async function getAllBookIssues() {
  if (useMemory()) {
    return memoryStore.bookIssues;
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(bookIssues);
}

/**
 * Calendar Events
 */
export async function createCalendarEvent(data: any) {
  if (useMemory()) {
    const newEvent = {
      id: memoryStore.idCounters.calendarEvents++,
      ...data,
      createdAt: new Date(),
    };
    memoryStore.calendarEvents.push(newEvent);
    return newEvent;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.insert(calendarEvents).values(data);
}

export async function getAllCalendarEvents() {
  if (useMemory()) {
    return memoryStore.calendarEvents;
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(calendarEvents);
}

export async function getCalendarEventsByMonth(year: number, month: number) {
  if (useMemory()) {
    return memoryStore.calendarEvents.filter(e => {
      const d = new Date(e.startDate);
      return d.getFullYear() === year && d.getMonth() === month;
    });
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(calendarEvents);
}

/**
 * Encryption Keys
 */
export async function storeEncryptionKey(userId: number, publicKey: string) {
  if (useMemory()) {
    const existing = memoryStore.encryptionKeys.find(ek => ek.userId === userId);
    if (existing) {
      existing.publicKey = publicKey;
      existing.updatedAt = new Date();
    } else {
      memoryStore.encryptionKeys.push({
        id: memoryStore.idCounters.encryptionKeys++,
        userId,
        publicKey,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }
    return true;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.insert(encryptionKeys).values({ userId, publicKey })
    .onDuplicateKeyUpdate({ set: { publicKey } });
}

export async function getEncryptionKeyByUserId(userId: number) {
  if (useMemory()) {
    return memoryStore.encryptionKeys.find(ek => ek.userId === userId);
  }

  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(encryptionKeys).where(eq(encryptionKeys.userId, userId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

/**
 * Audit Logging
 */
export async function logAudit(data: any) {
  if (useMemory()) {
    memoryStore.auditLogs.push({
      id: memoryStore.idCounters.auditLogs++,
      ...data,
      createdAt: new Date(),
    });
    return true;
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Audit] Cannot log: database not available");
    return;
  }

  try {
    await db.insert(auditLogs).values(data);
  } catch (error) {
    console.error("[Audit] Failed to log:", error);
  }
}

export async function getAuditLogs(userId?: number, limit: number = 100) {
  if (useMemory()) {
    let logs = memoryStore.auditLogs;
    if (userId) {
      logs = logs.filter(l => l.userId === userId);
    }
    return logs.slice(-limit).reverse();
  }

  const db = await getDb();
  if (!db) return [];

  if (userId) {
    return await db.select().from(auditLogs)
      .where(eq(auditLogs.userId, userId))
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit);
  }

  return await db.select().from(auditLogs)
    .orderBy(desc(auditLogs.createdAt))
    .limit(limit);
}

/**
 * Notifications
 */
export async function createNotification(data: any) {
  if (useMemory()) {
    const newNotification = {
      id: memoryStore.idCounters.notifications++,
      ...data,
      createdAt: new Date(),
    };
    memoryStore.notifications.push(newNotification);
    return newNotification;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.insert(notifications).values(data);
}

export async function getNotificationsByUserId(userId: number) {
  if (useMemory()) {
    return memoryStore.notifications.filter(n => n.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  const db = await getDb();
  if (!db) return [];
  return await db.select().from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt));
}

export async function markNotificationRead(id: number) {
  if (useMemory()) {
    const n = memoryStore.notifications.find(n => n.id === id);
    if (n) {
      n.isRead = true;
    }
    return n;
  }

  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.update(notifications).set({ isRead: true }).where(eq(notifications.id, id));
}

/**
 * Dashboard Statistics
 */
export async function getDashboardStats() {
  if (useMemory()) {
    const totalStudents = memoryStore.students.filter(s => s.isActive).length;
    const totalClasses = memoryStore.classes.length;
    const totalTeachers = memoryStore.users.filter(u => u.role === 'teacher').length;
    const totalStaff = memoryStore.staff.length;
    const pendingFees = memoryStore.feePayments.filter(fp => fp.status === 'pending').length;
    const recentNotices = memoryStore.notices.filter(n => n.isPublished).slice(-5);
    
    // Calculate fees collected this month
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const feesThisMonth = memoryStore.feePayments
      .filter(fp => fp.paidDate && new Date(fp.paidDate) >= monthStart)
      .reduce((sum, fp) => sum + (parseFloat(fp.amountPaid) || 0), 0);

    return {
      totalStudents,
      totalClasses,
      totalTeachers,
      totalStaff,
      pendingFees,
      feesThisMonth,
      recentNotices: recentNotices.length,
    };
  }

  // For MySQL implementation
  return {
    totalStudents: 0,
    totalClasses: 0,
    totalTeachers: 0,
    totalStaff: 0,
    pendingFees: 0,
    feesThisMonth: 0,
    recentNotices: 0,
  };
}
