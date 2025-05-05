// src/app/payments/types.ts
import { DocumentData, Timestamp } from "firebase/firestore";

// Stored in Firestore - only IDs for related entities
export interface PaymentRecord extends DocumentData {
    id: string; // Firestore document ID
    paymentDate: string; // ISO Date string (YYYY-MM-DD)
    classId: string;
    childId: string;
    clientId: string; // Parent client ID
    amount: number; // Payment amount
    recordedAt?: Timestamp | Date | string | null; // Timestamp when recorded
}

// Type used in the UI after fetching details - includes names/titles
export interface PaymentRecordWithDetails extends Omit<PaymentRecord, 'recordedAt'>{
    className: string;
    childName: string;
    clientFirstName: string;
    clientLastName: string;
    recordedAt?: string; // Store as ISO string for client components
}

// Specific type for adding/updating payment, date might be Date object initially
// This remains based on IDs as needed for the form logic
export interface PaymentInput {
    paymentDate: Date; // Use Date object for input
    classId: string;
    childId: string;
    clientId: string;
    amount: number;
}