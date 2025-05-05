// src/app/teachers/types.ts
import { DocumentData, Timestamp } from "firebase/firestore";

// Reference to a class assigned to a teacher
export interface TeacherClassReference {
    id: string; // Class's unique ID
    title: string; // Class's title (for display)
}

// Main interface for a Teacher document
export interface Teacher extends DocumentData {
    id: string;
    firstName: string;
    lastName: string;
    phone?: string; // Optional phone
    email?: string; // Optional email
    assignedClasses: TeacherClassReference[]; // Array of references to assigned classes
    createdAt?: string | Date | Timestamp | null;
    updatedAt?: string | Date | Timestamp | null;
}
