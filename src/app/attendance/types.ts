// src/app/attendance/types.ts
import { DocumentData, Timestamp } from "firebase/firestore";

// Stored in Firestore - only IDs for related entities
export interface AttendanceRecord extends DocumentData {
    id: string; // Firestore document ID
    date: string; // ISO Date string (YYYY-MM-DD) for easier filtering/querying by day
    classId: string;
    childId: string;
    clientId: string; // Parent client ID
    recordedAt?: Timestamp | Date | string | null; // Timestamp when recorded - keep Timestamp for querying
}

// Type used in the UI after fetching details - includes names/titles
export interface AttendanceRecordWithDetails extends Omit<AttendanceRecord, 'recordedAt'> {
    className: string;
    childName: string;
    clientFirstName: string;
    clientLastName: string;
    recordedAt?: string; // Store as ISO string for client components
}


// Specific type for adding/updating attendance, date might be Date object initially
// This remains based on IDs as needed for the form logic
export interface AttendanceInput {
    date: Date; // Use Date object for input
    classId: string;
    childId: string;
    clientId: string;
}