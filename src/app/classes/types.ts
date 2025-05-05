// src/app/classes/types.ts
import { DocumentData, Timestamp } from "firebase/firestore";
// Import reference *input* types which contain only IDs
import type { ClassChildReferenceInput, ClassTeacherReferenceInput } from "@/lib/validators";

// Reference to a child enrolled in a class (Deprecated - Use ClassChildReferenceInput from validators)
// export interface ClassChildReference {
//     id: string; // Child's unique ID
//     firstName: string; // Child's first name (for display)
//     clientId: string; // ID of the parent client
// }

// Schedule Entry remains the same as it's embedded data, not a reference
export interface ScheduleEntry {
    id: string;
    day: string;
    time: string;
}

// Reference to a teacher assigned to a class (Deprecated - Use ClassTeacherReferenceInput from validators)
// export interface ClassTeacherReference {
//     id: string;
//     firstName: string;
//     lastName: string;
// }


// Main interface for a Class document - using reference input types for arrays
export interface Class extends DocumentData {
    id: string;
    title: string;
    capacity: number;
    latency: string;
    children: ClassChildReferenceInput[]; // Array of references (childId, clientId)
    schedule: ScheduleEntry[];
    teachers: ClassTeacherReferenceInput[]; // Array of references (teacherId)
    createdAt?: string | Date | Timestamp | null;
    updatedAt?: string | Date | Timestamp | null;
}