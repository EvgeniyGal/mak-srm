import { z } from 'zod';

// Relaxed phone validation to allow more formats including '+' and spaces/hyphens
const phoneRegex = /^\+?[0-9\s\-()]{10,}$/;

export const parentSchema = z.object({
  firstName: z.string().min(1, { message: "Ім'я обов'язкове" }),
  lastName: z.string().min(1, { message: "Прізвище обов'язкове" }),
  phone: z.string()
           .min(10, { message: "Номер телефону повинен містити щонайменше 10 символів" })
           .regex(phoneRegex, { message: "Неправильний формат номера телефону" }),
  email: z.string().email({ message: "Неправильна адреса електронної пошти" }).optional().or(z.literal('')), // Optional but validated if provided
  comment: z.string().optional(),
  childrenIds: z.array(z.string()).optional(), // Assuming children are referenced by ID
});

export type ParentInput = z.infer<typeof parentSchema>;

export const childSchema = z.object({
  firstName: z.string().min(1, { message: "Ім'я обов'язкове" }),
  // Ensure dob is a Date object for validation, conversion happens before Firestore save
  dob: z.date({
    required_error: "Дата народження обов'язкова",
    invalid_type_error: "Неправильний формат дати",
   }),
  comment: z.string().optional(),
  parentIds: z.array(z.string()).optional(), // Assuming parents are referenced by ID
});

export type ChildInput = z.infer<typeof childSchema>;
