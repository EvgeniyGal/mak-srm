import { z } from 'zod';

// Relaxed phone validation to allow more formats including '+' and spaces/hyphens
const phoneRegex = /^\+?[0-9\s\-()]{10,}$/;

// Schema for individual child object within the client's children array
export const childSchema = z.object({
  id: z.string().min(1), // Require a unique ID for each child
  firstName: z.string().min(1, { message: "Ім'я дитини обов'язкове" }),
  // Keep DOB as string for simplicity, validation can be added if needed (e.g., regex)
  // Or use z.date() if input is converted to Date object before validation
  dob: z.string().optional(), // Date of Birth - Keeping as optional string for now
  comment: z.string().optional(),
});

export type ChildInput = z.infer<typeof childSchema>;


export const clientSchema = z.object({ // Renamed from parentSchema
  firstName: z.string().min(1, { message: "Ім'я обов'язкове" }),
  lastName: z.string().min(1, { message: "Прізвище обов'язкове" }),
  phone: z.string()
           .min(10, { message: "Номер телефону повинен містити щонайменше 10 символів" })
           .regex(phoneRegex, { message: "Неправильний формат номера телефону" }),
  email: z.string().email({ message: "Неправильна адреса електронної пошти" }).optional().or(z.literal('')), // Optional but validated if provided
  comment: z.string().optional(),
  // Validate children as an array of childSchema objects
  children: z.array(childSchema).optional().default([]), // Default to empty array
});

export type ClientInput = z.infer<typeof clientSchema>; // Renamed from ParentInput


// --- Schemas for Teachers ---

// Schema for a reference to a class assigned to a teacher
export const teacherClassReferenceSchema = z.object({
    id: z.string().min(1, { message: "ID заняття обов'язковий" }),
    title: z.string().min(1, { message: "Назва заняття обов'язкова" }),
});

export type TeacherClassReferenceInput = z.infer<typeof teacherClassReferenceSchema>;

// Schema for a reference to a teacher assigned to a class (used in both Class and Teacher)
export const classTeacherReferenceSchema = z.object({
    id: z.string().min(1, { message: "ID викладача обов'язковий" }),
    // Including names for easier display, though they might become stale if teacher name changes
    firstName: z.string().min(1, { message: "Ім'я викладача обов'язкове" }),
    lastName: z.string().min(1, { message: "Прізвище викладача обов'язкове" }),
});
export type ClassTeacherReferenceInput = z.infer<typeof classTeacherReferenceSchema>;


// --- Schemas for Classes ---

// Schema for a reference to a child enrolled in a class
export const classChildReferenceSchema = z.object({
  id: z.string().min(1, { message: "ID дитини обов'язковий" }),
  firstName: z.string().min(1, { message: "Ім'я дитини обов'язкове" }),
  clientId: z.string().min(1, { message: "ID клієнта обов'язковий" }),
});

export type ClassChildReferenceInput = z.infer<typeof classChildReferenceSchema>;

// Schema for a schedule entry
export const scheduleEntrySchema = z.object({
  // ID is required for Firestore updates and React keys, can be temporary initially
  id: z.string().min(1),
  day: z.string().min(1, { message: "День тижня обов'язковий" }), // e.g., "Пн", "Вівторок" etc.
  // Basic time format validation (HH:MM) using native time input's validation
  time: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, { message: "Неправильний формат часу (HH:MM)" }),
});

export type ScheduleEntryInput = z.infer<typeof scheduleEntrySchema>;

// Main schema for the Class document
export const classSchema = z.object({
  title: z.string().min(1, { message: "Назва заняття обов'язкова" }),
  capacity: z.coerce.number().int().positive({ message: "Місткість повинна бути позитивним числом" }),
  latency: z.string().min(1, { message: "Тривалість обов'язкова (наприклад, '45 хвилин')" }), // Added example
  children: z.array(classChildReferenceSchema).optional().default([]), // Array of child references
  // Ensure schedule is an array of valid schedule entries, with at least one entry
  schedule: z.array(scheduleEntrySchema).min(1, { message: "Потрібен хоча б один запис у розкладі" }),
  teachers: z.array(classTeacherReferenceSchema).optional().default([]), // Array of teacher references
});

export type ClassInput = z.infer<typeof classSchema>;


// --- Schemas for Teachers (Continued) ---

// Main schema for the Teacher document
export const teacherSchema = z.object({
    firstName: z.string().min(1, { message: "Ім'я обов'язкове" }),
    lastName: z.string().min(1, { message: "Прізвище обов'язкове" }),
    phone: z.string()
             .min(10, { message: "Номер телефону повинен містити щонайменше 10 символів" })
             .regex(phoneRegex, { message: "Неправильний формат номера телефону" })
             .optional().or(z.literal('')), // Optional phone
    email: z.string().email({ message: "Неправильна адреса електронної пошти" }).optional().or(z.literal('')), // Optional email
    assignedClasses: z.array(teacherClassReferenceSchema).optional().default([]), // Array of assigned class references
});

export type TeacherInput = z.infer<typeof teacherSchema>;


// --- Schemas for Attendance ---

// Schema for an Attendance Record (as stored in Firestore)
export const attendanceRecordSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { message: "Дата повинна бути у форматі YYYY-MM-DD" }), // Storing date as YYYY-MM-DD string
  classId: z.string().min(1, { message: "ID заняття обов'язковий" }),
  className: z.string().min(1, { message: "Назва заняття обов'язкова" }),
  childId: z.string().min(1, { message: "ID дитини обов'язковий" }),
  childName: z.string().min(1, { message: "Ім'я дитини обов'язкове" }),
  clientId: z.string().min(1, { message: "ID клієнта обов'язковий" }),
  clientFirstName: z.string().optional(), // Store for convenience
  clientLastName: z.string().optional(), // Store for convenience
  // recordedAt will be added server-side or via Timestamp.now()
});

export type AttendanceRecordInput = z.infer<typeof attendanceRecordSchema>;

// Schema specifically for the AddAttendanceDialog form
export const addAttendanceFormSchema = z.object({
  date: z.date({ required_error: "Дата обов'язкова" }), // Expecting a Date object from the picker
  classId: z.string().min(1, { message: "Необхідно обрати заняття" }),
  // Map where keys are child IDs and values are booleans indicating attendance
  attendedChildren: z.record(z.boolean()).refine(
    (val) => Object.values(val).length > 0, // At least one child in the class list
    { message: "У цьому класі немає дітей" } // Change error if needed
  ).optional(), // Optional for cases where the list is loading/empty initially
});


export type AddAttendanceFormInput = z.infer<typeof addAttendanceFormSchema>;


// --- Schemas for Payments ---

// Schema for a Payment Record (as stored in Firestore)
export const paymentRecordSchema = z.object({
  paymentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { message: "Дата платежу повинна бути у форматі YYYY-MM-DD" }),
  classId: z.string().min(1, { message: "ID заняття обов'язковий" }),
  className: z.string().min(1, { message: "Назва заняття обов'язкова" }),
  childId: z.string().min(1, { message: "ID дитини обов'язковий" }),
  childName: z.string().min(1, { message: "Ім'я дитини обов'язкове" }),
  clientId: z.string().min(1, { message: "ID клієнта обов'язковий" }),
  clientFirstName: z.string().optional(),
  clientLastName: z.string().optional(),
  amount: z.coerce.number().positive({ message: "Сума повинна бути позитивним числом" }),
  // recordedAt added server-side
});

export type PaymentRecordInput = z.infer<typeof paymentRecordSchema>;

// Schema for the Add Payment form
export const addPaymentFormSchema = z.object({
  paymentDate: z.date({ required_error: "Дата платежу обов'язкова" }),
  classId: z.string().min(1, { message: "Необхідно обрати заняття" }),
  childId: z.string().min(1, { message: "Необхідно обрати дитину" }),
  amount: z.coerce.number().positive({ message: "Сума повинна бути позитивним числом" }),
});

export type AddPaymentFormInput = z.infer<typeof addPaymentFormSchema>;
