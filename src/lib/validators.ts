import { z } from 'zod';

export const parentSchema = z.object({
  firstName: z.string().min(1, { message: "First name is required" }),
  lastName: z.string().min(1, { message: "Last name is required" }),
  phone: z.string().min(10, { message: "Phone number must be at least 10 digits" }).regex(/^\+?[0-9\s\-()]+$/, { message: "Invalid phone number format" }),
  email: z.string().email({ message: "Invalid email address" }).optional().or(z.literal('')), // Optional but validated if provided
  comment: z.string().optional(),
  childrenIds: z.array(z.string()).optional(), // Assuming children are referenced by ID
});

export type ParentInput = z.infer<typeof parentSchema>;

export const childSchema = z.object({
  firstName: z.string().min(1, { message: "First name is required" }),
  dob: z.date({ required_error: "Date of birth is required" }),
  comment: z.string().optional(),
  parentIds: z.array(z.string()).optional(), // Assuming parents are referenced by ID
});

export type ChildInput = z.infer<typeof childSchema>;
