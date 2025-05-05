// src/app/attendance/types.ts
import { DocumentData, Timestamp } from "firebase/firestore";

export interface AttendanceRecord extends DocumentData {
    id: string; // Firestore document ID
    date: string; // ISO Date string (YYYY-MM-DD) for easier filtering/querying by day
    classId: string;
    className: string;
    childId: string;
    childName: string;
    clientId: string; // Parent client ID
    clientFirstName: string; // Added client's first name
    clientLastName: string; // Added client's last name
    recordedAt?: string | Date | Timestamp | null; // Timestamp when recorded
}

// Specific type for adding/updating attendance, date might be Date object initially
export interface AttendanceInput {
    date: Date; // Use Date object for input
    classId: string;
    className: string;
    childId: string;
    childName: string;
    clientId: string;
    clientFirstName: string; // Added
    clientLastName: string; // Added
}
