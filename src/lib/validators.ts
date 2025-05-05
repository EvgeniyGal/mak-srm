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

// Note: The original childSchema (for a separate collection) is removed as children are now embedded.
