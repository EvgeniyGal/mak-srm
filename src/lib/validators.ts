import { z } from 'zod';
import { isValid, parse } from 'date-fns';

// Relaxed phone validation for +380 and 9 digits
const phoneRegex = /^\+380\d{9}$/; // Requires +380 followed by 9 digits

// Schema for individual child object within the client document
// Children are embedded directly in the client document, so they retain their full structure.
export const childSchema = z.object({
  id: z.string().min(1), // Require a unique ID for each child
  firstName: z.string().min(1, { message: "Child's first name is required" }),
  dob: z.string().optional().refine(val => { // Validate DD.MM.YYYY format if present
    if (!val) return true;
    const parsedDate = parse(val, 'dd.MM.yyyy', new Date());
    return isValid(parsedDate);
  }, { message: "Invalid date format. Use DD.MM.YYYY" }),
  comment: z.string().optional(),
});

export type ChildInput = z.infer<typeof childSchema>;


export const clientSchema = z.object({ // Renamed from parentSchema
  firstName: z.string().min(1, { message: "First name is required" }),
  lastName: z.string().min(1, { message: "Last name is required" }),
  phone: z.string()
           .min(13, { message: "Phone number must be 13 characters (+380XXXXXXXXX)" }) // Updated min length
           .regex(phoneRegex, { message: "Invalid phone number format (expected +380XXXXXXXXX)" }), // Updated message
  email: z.string().email({ message: "Invalid email address" }).optional().or(z.literal('')), // Optional but validated if provided
  comment: z.string().optional(),
  children: z.array(childSchema).optional().default([]), // Array of full child objects
});

export type ClientInput = z.infer<typeof clientSchema>; // Renamed from ParentInput


// --- Schemas for References ---

// Schema for a reference to a class stored within a Teacher document
export const teacherClassReferenceSchema = z.object({
    classId: z.string().min(1, { message: "Class ID is required" }),
    // title: z.string().min(1, { message: "Назва заняття обов'язкова" }), // Removed title
});
export type TeacherClassReferenceInput = z.infer<typeof teacherClassReferenceSchema>;

// Schema for a reference to a teacher stored within a Class document
export const classTeacherReferenceSchema = z.object({
    teacherId: z.string().min(1, { message: "Teacher ID is required" }),
    // Including names for easier display, though they might become stale if teacher name changes
    // firstName: z.string().min(1, { message: "Ім'я викладача обов'язкове" }), // Removed firstName
    // lastName: z.string().min(1, { message: "Прізвище викладача обов'язкове" }), // Removed lastName
});
export type ClassTeacherReferenceInput = z.infer<typeof classTeacherReferenceSchema>;

// Schema for a reference to a child stored within a Class document
export const classChildReferenceSchema = z.object({
  childId: z.string().min(1, { message: "Child ID is required" }),
  // firstName: z.string().min(1, { message: "Ім'я дитини обов'язкове" }), // Removed firstName
  clientId: z.string().min(1, { message: "Client ID is required" }),
});
export type ClassChildReferenceInput = z.infer<typeof classChildReferenceSchema>;


// --- Schemas for Classes ---

// Schema for a schedule entry (remains the same)
export const scheduleEntrySchema = z.object({
  id: z.string().min(1),
  day: z.string().min(1, { message: "Day of week is required" }),
  time: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, { message: "Invalid time format (HH:MM)" }),
});
export type ScheduleEntryInput = z.infer<typeof scheduleEntrySchema>;

// Main schema for the Class document
export const classSchema = z.object({
  title: z.string().min(1, { message: "Class title is required" }),
  capacity: z.coerce.number().int().positive({ message: "Capacity must be a positive number" }),
  latency: z.string().min(1, { message: "Duration is required (e.g., '45 minutes')" }),
  children: z.array(classChildReferenceSchema).optional().default([]), // Use reference schema
  schedule: z.array(scheduleEntrySchema).min(1, { message: "At least one schedule entry is required" }),
  teachers: z.array(classTeacherReferenceSchema).optional().default([]), // Use reference schema
});
export type ClassInput = z.infer<typeof classSchema>;


// --- Schemas for Teachers ---

// Main schema for the Teacher document
export const teacherSchema = z.object({
    firstName: z.string().min(1, { message: "First name is required" }),
    lastName: z.string().min(1, { message: "Last name is required" }),
    phone: z.string()
             .min(13, { message: "Phone number must be 13 characters (+380XXXXXXXXX)" }) // Updated min length
             .regex(phoneRegex, { message: "Invalid phone number format (expected +380XXXXXXXXX)" }) // Updated message
             .optional().or(z.literal('')), // Optional phone
    email: z.string().email({ message: "Invalid email address" }).optional().or(z.literal('')), // Optional email
    assignedClasses: z.array(teacherClassReferenceSchema).optional().default([]), // Use reference schema
});
export type TeacherInput = z.infer<typeof teacherSchema>;


// --- Schemas for Attendance ---

// Schema for an Attendance Record (as stored in Firestore) - Store only IDs
export const attendanceRecordSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { message: "Date must be in YYYY-MM-DD format" }),
  classId: z.string().min(1, { message: "Class ID is required" }),
  // className: z.string().min(1, { message: "Назва заняття обов'язкова" }), // Removed
  childId: z.string().min(1, { message: "Child ID is required" }),
  // childName: z.string().min(1, { message: "Ім'я дитини обов'язкове" }), // Removed
  clientId: z.string().min(1, { message: "Client ID is required" }),
  // clientFirstName: z.string().optional(), // Removed
  // clientLastName: z.string().optional(), // Removed
});
export type AttendanceRecordInput = z.infer<typeof attendanceRecordSchema>;

// Schema for the AddAttendanceDialog form (remains mostly the same, uses IDs)
export const addAttendanceFormSchema = z.object({
  date: z.date({ required_error: "Date is required" }),
  classId: z.string().min(1, { message: "Please select a class" }),
  attendedChildren: z.record(z.boolean()).refine(
    (val) => Object.values(val).length > 0,
    { message: "This class has no children" }
  ).optional(),
});
export type AddAttendanceFormInput = z.infer<typeof addAttendanceFormSchema>;


// --- Schemas for Payments ---

// Schema for a Payment Record (as stored in Firestore) - Store only IDs
export const paymentRecordSchema = z.object({
  paymentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { message: "Payment date must be in YYYY-MM-DD format" }),
  classId: z.string().min(1, { message: "Class ID is required" }),
  // className: z.string().min(1, { message: "Назва заняття обов'язкова" }), // Removed
  childId: z.string().min(1, { message: "Child ID is required" }),
  // childName: z.string().min(1, { message: "Ім'я дитини обов'язкове" }), // Removed
  clientId: z.string().min(1, { message: "Client ID is required" }),
  // clientFirstName: z.string().optional(), // Removed
  // clientLastName: z.string().optional(), // Removed
  amount: z.coerce.number().positive({ message: "Amount must be a positive number" }),
});
export type PaymentRecordInput = z.infer<typeof paymentRecordSchema>;

// Schema for the Add Payment form (remains mostly the same, uses IDs)
export const addPaymentFormSchema = z.object({
  paymentDate: z.date({ required_error: "Payment date is required" }),
  classId: z.string().min(1, { message: "Please select a class" }),
  childId: z.string().min(1, { message: "Please select a child" }),
  amount: z.coerce.number().positive({ message: "Amount must be a positive number" }),
});
export type AddPaymentFormInput = z.infer<typeof addPaymentFormSchema>;

