import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  decimal,
  date,
  boolean,
  longtext,
  json,
  float,
} from "drizzle-orm/mysql-core";

/**
 * Core user table with JWT authentication support
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }).unique(),
  password: varchar("password", { length: 256 }), // Hashed password for JWT auth
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["admin", "teacher", "student", "parent", "staff"]).default("student").notNull(),
  phone: varchar("phone", { length: 20 }),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

/**
 * Custom roles for flexible role management
 */
export const customRoles = mysqlTable("customRoles", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 50 }).notNull().unique(),
  description: text("description"),
  permissions: json("permissions"), // JSON array of permission strings
  isActive: boolean("isActive").default(true).notNull(),
  createdBy: int("createdBy").references(() => users.id),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/**
 * Academic Classes (e.g., Class 10-A, Class 12-B)
 */
export const classes = mysqlTable("classes", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 50 }).notNull(),
  section: varchar("section", { length: 10 }).notNull(),
  classNumber: varchar("classNumber", { length: 10 }).notNull(),
  capacity: int("capacity").default(40),
  classTeacherId: int("classTeacherId").references(() => users.id),
  academicYear: varchar("academicYear", { length: 20 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/**
 * Subjects offered in the school
 */
export const subjects = mysqlTable("subjects", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  code: varchar("code", { length: 20 }).unique().notNull(),
  description: text("description"),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

/**
 * Class-Subject mapping
 */
export const classSubjects = mysqlTable("classSubjects", {
  id: int("id").autoincrement().primaryKey(),
  classId: int("classId").notNull().references(() => classes.id),
  subjectId: int("subjectId").notNull().references(() => subjects.id),
  teacherId: int("teacherId").notNull().references(() => users.id),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

/**
 * Students with unique ID generation
 */
export const students = mysqlTable("students", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id),
  studentId: varchar("studentId", { length: 50 }).unique().notNull(),
  rollNumber: varchar("rollNumber", { length: 10 }),
  classId: int("classId").notNull().references(() => classes.id),
  dateOfBirth: date("dateOfBirth"),
  gender: mysqlEnum("gender", ["male", "female", "other"]),
  fatherName: varchar("fatherName", { length: 100 }),
  motherName: varchar("motherName", { length: 100 }),
  guardianPhone: varchar("guardianPhone", { length: 20 }),
  address: text("address"),
  photoUrl: varchar("photoUrl", { length: 500 }),
  photoKey: varchar("photoKey", { length: 500 }),
  admissionDate: date("admissionDate").notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/**
 * Staff/Employee records for HR module
 */
export const staff = mysqlTable("staff", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id),
  employeeId: varchar("employeeId", { length: 50 }).unique().notNull(),
  designation: varchar("designation", { length: 100 }),
  department: varchar("department", { length: 100 }),
  dateOfJoining: date("dateOfJoining").notNull(),
  salary: decimal("salary", { precision: 10, scale: 2 }),
  qualification: text("qualification"),
  experience: varchar("experience", { length: 50 }),
  address: text("address"),
  photoUrl: varchar("photoUrl", { length: 500 }),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/**
 * Attendance records
 */
export const attendance = mysqlTable("attendance", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id),
  classId: int("classId").references(() => classes.id),
  date: date("date").notNull(),
  status: mysqlEnum("status", ["present", "absent", "leave", "late"]).notNull(),
  remarks: text("remarks"),
  markedBy: int("markedBy").notNull().references(() => users.id),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

/**
 * Fee structures
 */
export const feeStructures = mysqlTable("feeStructures", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  classId: int("classId").notNull().references(() => classes.id),
  academicYear: varchar("academicYear", { length: 20 }).notNull(),
  totalAmount: decimal("totalAmount", { precision: 10, scale: 2 }).notNull(),
  description: text("description"),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/**
 * Fee particulars
 */
export const feeParticulars = mysqlTable("feeParticulars", {
  id: int("id").autoincrement().primaryKey(),
  feeStructureId: int("feeStructureId").notNull().references(() => feeStructures.id),
  name: varchar("name", { length: 100 }).notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  description: text("description"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

/**
 * Fee payments
 */
export const feePayments = mysqlTable("feePayments", {
  id: int("id").autoincrement().primaryKey(),
  studentId: int("studentId").notNull().references(() => students.id),
  feeStructureId: int("feeStructureId").notNull().references(() => feeStructures.id),
  amountDue: decimal("amountDue", { precision: 10, scale: 2 }).notNull(),
  amountPaid: decimal("amountPaid", { precision: 10, scale: 2 }).default("0").notNull(),
  status: mysqlEnum("status", ["pending", "partial", "paid", "overdue"]).default("pending").notNull(),
  dueDate: date("dueDate"),
  paidDate: date("paidDate"),
  receiptNumber: varchar("receiptNumber", { length: 50 }).unique(),
  paymentMethod: mysqlEnum("paymentMethod", ["cash", "cheque", "online", "bank_transfer"]),
  remarks: text("remarks"),
  recordedBy: int("recordedBy").notNull().references(() => users.id),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/**
 * Examinations
 */
export const examinations = mysqlTable("examinations", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  type: mysqlEnum("type", ["unit_test", "mid_term", "final", "practical"]).notNull(),
  classId: int("classId").notNull().references(() => classes.id),
  academicYear: varchar("academicYear", { length: 20 }).notNull(),
  startDate: date("startDate").notNull(),
  endDate: date("endDate").notNull(),
  totalMarks: int("totalMarks").default(100),
  passingMarks: int("passingMarks").default(33),
  gradingSystem: mysqlEnum("gradingSystem", ["cbse", "icse", "percentage", "custom"]).default("cbse"),
  isActive: boolean("isActive").default(true).notNull(),
  createdBy: int("createdBy").notNull().references(() => users.id),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

/**
 * Exam schedules for each subject
 */
export const examSchedules = mysqlTable("examSchedules", {
  id: int("id").autoincrement().primaryKey(),
  examId: int("examId").notNull().references(() => examinations.id),
  subjectId: int("subjectId").notNull().references(() => subjects.id),
  examDate: date("examDate").notNull(),
  startTime: varchar("startTime", { length: 10 }),
  endTime: varchar("endTime", { length: 10 }),
  maxMarks: int("maxMarks").default(100),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

/**
 * Student exam results/marks
 */
export const examResults = mysqlTable("examResults", {
  id: int("id").autoincrement().primaryKey(),
  examId: int("examId").notNull().references(() => examinations.id),
  studentId: int("studentId").notNull().references(() => students.id),
  subjectId: int("subjectId").notNull().references(() => subjects.id),
  marksObtained: float("marksObtained"),
  grade: varchar("grade", { length: 5 }),
  remarks: text("remarks"),
  enteredBy: int("enteredBy").notNull().references(() => users.id),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/**
 * Notice board
 */
export const notices = mysqlTable("notices", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 200 }).notNull(),
  content: longtext("content").notNull(),
  type: mysqlEnum("type", ["school", "class", "teacher", "parent"]).default("school").notNull(),
  classId: int("classId").references(() => classes.id),
  createdBy: int("createdBy").notNull().references(() => users.id),
  attachmentUrl: varchar("attachmentUrl", { length: 500 }),
  attachmentKey: varchar("attachmentKey", { length: 500 }),
  isPublished: boolean("isPublished").default(true).notNull(),
  publishDate: timestamp("publishDate").defaultNow().notNull(),
  expiryDate: timestamp("expiryDate"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/**
 * Transport routes and vehicles
 */
export const transportRoutes = mysqlTable("transportRoutes", {
  id: int("id").autoincrement().primaryKey(),
  routeName: varchar("routeName", { length: 100 }).notNull(),
  vehicleNumber: varchar("vehicleNumber", { length: 20 }),
  driverName: varchar("driverName", { length: 100 }),
  driverPhone: varchar("driverPhone", { length: 20 }),
  capacity: int("capacity").default(40),
  monthlyFee: decimal("monthlyFee", { precision: 10, scale: 2 }),
  stops: json("stops"), // Array of stop objects with name, time
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

/**
 * Student transport assignments
 */
export const studentTransport = mysqlTable("studentTransport", {
  id: int("id").autoincrement().primaryKey(),
  studentId: int("studentId").notNull().references(() => students.id),
  routeId: int("routeId").notNull().references(() => transportRoutes.id),
  stopName: varchar("stopName", { length: 100 }),
  startDate: date("startDate").notNull(),
  endDate: date("endDate"),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

/**
 * Library books
 */
export const libraryBooks = mysqlTable("libraryBooks", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 200 }).notNull(),
  author: varchar("author", { length: 100 }),
  isbn: varchar("isbn", { length: 20 }),
  category: varchar("category", { length: 50 }),
  publisher: varchar("publisher", { length: 100 }),
  publicationYear: int("publicationYear"),
  totalCopies: int("totalCopies").default(1),
  availableCopies: int("availableCopies").default(1),
  shelfLocation: varchar("shelfLocation", { length: 50 }),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

/**
 * Book issue/return records
 */
export const bookIssues = mysqlTable("bookIssues", {
  id: int("id").autoincrement().primaryKey(),
  bookId: int("bookId").notNull().references(() => libraryBooks.id),
  userId: int("userId").notNull().references(() => users.id),
  issueDate: date("issueDate").notNull(),
  dueDate: date("dueDate").notNull(),
  returnDate: date("returnDate"),
  status: mysqlEnum("status", ["issued", "returned", "overdue", "lost"]).default("issued").notNull(),
  fine: decimal("fine", { precision: 10, scale: 2 }).default("0"),
  issuedBy: int("issuedBy").notNull().references(() => users.id),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

/**
 * School calendar events
 */
export const calendarEvents = mysqlTable("calendarEvents", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description"),
  eventType: mysqlEnum("eventType", ["holiday", "exam", "meeting", "event", "birthday"]).notNull(),
  startDate: date("startDate").notNull(),
  endDate: date("endDate"),
  isAllDay: boolean("isAllDay").default(true).notNull(),
  color: varchar("color", { length: 20 }),
  createdBy: int("createdBy").notNull().references(() => users.id),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

/**
 * Encryption keys
 */
export const encryptionKeys = mysqlTable("encryptionKeys", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id).unique(),
  publicKey: longtext("publicKey").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/**
 * Audit log
 */
export const auditLogs = mysqlTable("auditLogs", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id),
  action: varchar("action", { length: 100 }).notNull(),
  entityType: varchar("entityType", { length: 50 }).notNull(),
  entityId: int("entityId"),
  changes: json("changes"),
  ipAddress: varchar("ipAddress", { length: 45 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

/**
 * Mock notifications (for MVP)
 */
export const notifications = mysqlTable("notifications", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id),
  title: varchar("title", { length: 200 }).notNull(),
  message: text("message").notNull(),
  type: mysqlEnum("type", ["info", "success", "warning", "error"]).default("info").notNull(),
  isRead: boolean("isRead").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// Type exports
export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export type CustomRole = typeof customRoles.$inferSelect;
export type InsertCustomRole = typeof customRoles.$inferInsert;

export type Class = typeof classes.$inferSelect;
export type InsertClass = typeof classes.$inferInsert;

export type Subject = typeof subjects.$inferSelect;
export type InsertSubject = typeof subjects.$inferInsert;

export type ClassSubject = typeof classSubjects.$inferSelect;
export type InsertClassSubject = typeof classSubjects.$inferInsert;

export type Student = typeof students.$inferSelect;
export type InsertStudent = typeof students.$inferInsert;

export type Staff = typeof staff.$inferSelect;
export type InsertStaff = typeof staff.$inferInsert;

export type Attendance = typeof attendance.$inferSelect;
export type InsertAttendance = typeof attendance.$inferInsert;

export type FeeStructure = typeof feeStructures.$inferSelect;
export type InsertFeeStructure = typeof feeStructures.$inferInsert;

export type FeeParticular = typeof feeParticulars.$inferSelect;
export type InsertFeeParticular = typeof feeParticulars.$inferInsert;

export type FeePayment = typeof feePayments.$inferSelect;
export type InsertFeePayment = typeof feePayments.$inferInsert;

export type Examination = typeof examinations.$inferSelect;
export type InsertExamination = typeof examinations.$inferInsert;

export type ExamSchedule = typeof examSchedules.$inferSelect;
export type InsertExamSchedule = typeof examSchedules.$inferInsert;

export type ExamResult = typeof examResults.$inferSelect;
export type InsertExamResult = typeof examResults.$inferInsert;

export type Notice = typeof notices.$inferSelect;
export type InsertNotice = typeof notices.$inferInsert;

export type TransportRoute = typeof transportRoutes.$inferSelect;
export type InsertTransportRoute = typeof transportRoutes.$inferInsert;

export type StudentTransport = typeof studentTransport.$inferSelect;
export type InsertStudentTransport = typeof studentTransport.$inferInsert;

export type LibraryBook = typeof libraryBooks.$inferSelect;
export type InsertLibraryBook = typeof libraryBooks.$inferInsert;

export type BookIssue = typeof bookIssues.$inferSelect;
export type InsertBookIssue = typeof bookIssues.$inferInsert;

export type CalendarEvent = typeof calendarEvents.$inferSelect;
export type InsertCalendarEvent = typeof calendarEvents.$inferInsert;

export type EncryptionKey = typeof encryptionKeys.$inferSelect;
export type InsertEncryptionKey = typeof encryptionKeys.$inferInsert;

export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = typeof auditLogs.$inferInsert;

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;
