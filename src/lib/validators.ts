import { z } from 'zod';

export const parentSchema = z.object({
  firstName: z.string().min(1, { message: "Ім'я обов'язкове" }),
  lastName: z.string().min(1, { message: "Прізвище обов'язкове" }),
  phone: z.string().min(10, { message: "Номер телефону повинен містити щонайменше 10 цифр" }).regex(/^\+?[0-9\s\-()]+$/, { message: "Неправильний формат номера телефону" }),
  email: z.string().email({ message: "Неправильна адреса електронної пошти" }).optional().or(z.literal('')), // Optional but validated if provided
  comment: z.string().optional(),
  childrenIds: z.array(z.string()).optional(), // Assuming children are referenced by ID
});

export type ParentInput = z.infer<typeof parentSchema>;

export const childSchema = z.object({
  firstName: z.string().min(1, { message: "Ім'я обов'язкове" }),
  dob: z.date({ required_error: "Дата народження обов'язкова" }),
  comment: z.string().optional(),
  parentIds: z.array(z.string()).optional(), // Assuming parents are referenced by ID
});

export type ChildInput = z.infer<typeof childSchema>;
