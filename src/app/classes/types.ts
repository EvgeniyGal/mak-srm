// src/app/classes/types.ts
import { DocumentData, Timestamp } from "firebase/firestore";
import type { TeacherClassReference as TeacherRef } from "@/app/teachers/types"; // Import teacher reference type

// Reference to a child enrolled in a class
export interface ClassChildReference {
    id: string; // Child's unique ID
    firstName: string; // Child's first name (for display)
    clientId: string; // ID of the parent client
}

// Entry for the class schedule
export interface ScheduleEntry {
    id: string; // Unique ID for the schedule entry (e.g., timestamp or random string)
    day: string; // Day of the week (e.g., "Пн", "Вівторок")
    time: string; // Time (e.g., "10:00", "14:30")
}

// Reference to a teacher assigned to a class (re-using from teachers/types)
export type ClassTeacherReference = TeacherRef;


// Main interface for a Class document
export interface Class extends DocumentData {
    id: string;
    title: string;
    capacity: number; // Maximum number of children
    latency: string; // Duration (e.g., "45 хвилин")
    children: ClassChildReference[]; // Array of references to enrolled children
    schedule: ScheduleEntry[]; // Array of schedule entries
    teachers: ClassTeacherReference[]; // Array of references to assigned teachers
    createdAt?: string | Date | Timestamp | null; // Allow different types from Firestore/Serialization
    updatedAt?: string | Date | Timestamp | null;
}
