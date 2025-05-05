import { z } from 'zod';

// Relaxed phone validation for 9-10 digits, allowing optional spaces/hyphens
const phoneRegex = /^[\d\s-]{9,12}$/; // Allows 9-10 digits plus potential separators

// Schema for individual child object within the client document
// Children are embedded directly in the client document, so they retain their full structure.
export const childSchema = z.object({
  id: z.string().min(1), // Require a unique ID for each child
  firstName: z.string().min(1, { message: "Ім'я дитини обов'язкове" }),
  dob: z.string().optional(), // Date of Birth - Keeping as optional string for now
  comment: z.string().optional(),
});

export type ChildInput = z.infer<typeof childSchema>;


export const clientSchema = z.object({ // Renamed from parentSchema
  firstName: z.string().min(1, { message: "Ім'я обов'язкове" }),
  lastName: z.string().min(1, { message: "Прізвище обов'язкове" }),
  phone: z.string()
           .min(9, { message: "Номер телефону повинен містити щонайменше 9 цифр" }) // Updated min length
           .regex(phoneRegex, { message: "Неправильний формат номера телефону (очікується 9-10 цифр)" }), // Updated message
  email: z.string().email({ message: "Неправильна адреса електронної пошти" }).optional().or(z.literal('')), // Optional but validated if provided
  comment: z.string().optional(),
  children: z.array(childSchema).optional().default([]), // Array of full child objects
});

export type ClientInput = z.infer<typeof clientSchema>; // Renamed from ParentInput


// --- Schemas for References ---

// Schema for a reference to a class stored within a Teacher document
export const teacherClassReferenceSchema = z.object({
    classId: z.string().min(1, { message: "ID заняття обов'язковий" }),
    // title: z.string().min(1, { message: "Назва заняття обов'язкова" }), // Removed title
});
export type TeacherClassReferenceInput = z.infer<typeof teacherClassReferenceSchema>;

// Schema for a reference to a teacher stored within a Class document
export const classTeacherReferenceSchema = z.object({
    teacherId: z.string().min(1, { message: "ID викладача обов'язковий" }),
    // Including names for easier display, though they might become stale if teacher name changes
    // firstName: z.string().min(1, { message: "Ім'я викладача обов'язкове" }), // Removed firstName
    // lastName: z.string().min(1, { message: "Прізвище викладача обов'язкове" }), // Removed lastName
});
export type ClassTeacherReferenceInput = z.infer<typeof classTeacherReferenceSchema>;

// Schema for a reference to a child stored within a Class document
export const classChildReferenceSchema = z.object({
  childId: z.string().min(1, { message: "ID дитини обов'язковий" }),
  // firstName: z.string().min(1, { message: "Ім'я дитини обов'язкове" }), // Removed firstName
  clientId: z.string().min(1, { message: "ID клієнта обов'язковий" }),
});
export type ClassChildReferenceInput = z.infer<typeof classChildReferenceSchema>;


// --- Schemas for Classes ---

// Schema for a schedule entry (remains the same)
export const scheduleEntrySchema = z.object({
  id: z.string().min(1),
  day: z.string().min(1, { message: "День тижня обов'язковий" }),
  time: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, { message: "Неправильний формат часу (HH:MM)" }),
});
export type ScheduleEntryInput = z.infer<typeof scheduleEntrySchema>;

// Main schema for the Class document
export const classSchema = z.object({
  title: z.string().min(1, { message: "Назва заняття обов'язкова" }),
  capacity: z.coerce.number().int().positive({ message: "Місткість повинна бути позитивним числом" }),
  latency: z.string().min(1, { message: "Тривалість обов'язкова (наприклад, '45 хвилин')" }),
  children: z.array(classChildReferenceSchema).optional().default([]), // Use reference schema
  schedule: z.array(scheduleEntrySchema).min(1, { message: "Потрібен хоча б один запис у розкладі" }),
  teachers: z.array(classTeacherReferenceSchema).optional().default([]), // Use reference schema
});
export type ClassInput = z.infer<typeof classSchema>;


// --- Schemas for Teachers ---

// Main schema for the Teacher document
export const teacherSchema = z.object({
    firstName: z.string().min(1, { message: "Ім'я обов'язкове" }),
    lastName: z.string().min(1, { message: "Прізвище обов'язкове" }),
    phone: z.string()
             .min(9, { message: "Номер телефону повинен містити щонайменше 9 цифр" }) // Updated min length
             .regex(phoneRegex, { message: "Неправильний формат номера телефону (очікується 9-10 цифр)" }) // Updated message
             .optional().or(z.literal('')), // Optional phone
    email: z.string().email({ message: "Неправильна адреса електронної пошти" }).optional().or(z.literal('')), // Optional email
    assignedClasses: z.array(teacherClassReferenceSchema).optional().default([]), // Use reference schema
});
export type TeacherInput = z.infer<typeof teacherSchema>;


// --- Schemas for Attendance ---

// Schema for an Attendance Record (as stored in Firestore) - Store only IDs
export const attendanceRecordSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { message: "Дата повинна бути у форматі YYYY-MM-DD" }),
  classId: z.string().min(1, { message: "ID заняття обов'язковий" }),
  // className: z.string().min(1, { message: "Назва заняття обов'язкова" }), // Removed
  childId: z.string().min(1, { message: "ID дитини обов'язковий" }),
  // childName: z.string().min(1, { message: "Ім'я дитини обов'язкове" }), // Removed
  clientId: z.string().min(1, { message: "ID клієнта обов'язковий" }),
  // clientFirstName: z.string().optional(), // Removed
  // clientLastName: z.string().optional(), // Removed
});
export type AttendanceRecordInput = z.infer<typeof attendanceRecordSchema>;

// Schema for the AddAttendanceDialog form (remains mostly the same, uses IDs)
export const addAttendanceFormSchema = z.object({
  date: z.date({ required_error: "Дата обов'язкова" }),
  classId: z.string().min(1, { message: "Необхідно обрати заняття" }),
  attendedChildren: z.record(z.boolean()).refine(
    (val) => Object.values(val).length > 0,
    { message: "У цьому класі немає дітей" }
  ).optional(),
});
export type AddAttendanceFormInput = z.infer<typeof addAttendanceFormSchema>;


// --- Schemas for Payments ---

// Schema for a Payment Record (as stored in Firestore) - Store only IDs
export const paymentRecordSchema = z.object({
  paymentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { message: "Дата платежу повинна бути у форматі YYYY-MM-DD" }),
  classId: z.string().min(1, { message: "ID заняття обов'язковий" }),
  // className: z.string().min(1, { message: "Назва заняття обов'язкова" }), // Removed
  childId: z.string().min(1, { message: "ID дитини обов'язковий" }),
  // childName: z.string().min(1, { message: "Ім'я дитини обов'язкове" }), // Removed
  clientId: z.string().min(1, { message: "ID клієнта обов'язковий" }),
  // clientFirstName: z.string().optional(), // Removed
  // clientLastName: z.string().optional(), // Removed
  amount: z.coerce.number().positive({ message: "Сума повинна бути позитивним числом" }),
});
export type PaymentRecordInput = z.infer<typeof paymentRecordSchema>;

// Schema for the Add Payment form (remains mostly the same, uses IDs)
export const addPaymentFormSchema = z.object({
  paymentDate: z.date({ required_error: "Дата платежу обов'язкова" }),
  classId: z.string().min(1, { message: "Необхідно обрати заняття" }),
  childId: z.string().min(1, { message: "Необхідно обрати дитину" }),
  amount: z.coerce.number().positive({ message: "Сума повинна бути позитивним числом" }),
});
export type AddPaymentFormInput = z.infer<typeof addPaymentFormSchema>;
