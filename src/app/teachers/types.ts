// src/app/teachers/types.ts
import { DocumentData, Timestamp } from "firebase/firestore";
// Import reference *input* type which contains only ID
import type { TeacherClassReferenceInput } from "@/lib/validators";

// Reference to a class assigned to a teacher (Deprecated - Use TeacherClassReferenceInput)
// export interface TeacherClassReference {
//     id: string; // Class's unique ID
//     title: string; // Class's title (for display)
// }

// Main interface for a Teacher document - using reference input type for array
export interface Teacher extends DocumentData {
    id: string;
    firstName: string;
    lastName: string;
    phone?: string;
    email?: string;
    assignedClasses: TeacherClassReferenceInput[]; // Array of references (classId only)
    createdAt?: string | Date | Timestamp | null;
    updatedAt?: string | Date | Timestamp | null;
}