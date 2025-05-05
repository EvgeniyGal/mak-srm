// src/app/payments/types.ts
import { DocumentData, Timestamp } from "firebase/firestore";

export interface PaymentRecord extends DocumentData {
    id: string; // Firestore document ID
    paymentDate: string; // ISO Date string (YYYY-MM-DD) for the payment date
    classId: string;
    className: string;
    childId: string;
    childName: string;
    clientId: string; // Parent client ID
    clientFirstName: string;
    clientLastName: string;
    amount: number; // Payment amount in UAH
    recordedAt?: string | Date | Timestamp | null; // Timestamp when recorded
}

// Specific type for adding/updating payment, date might be Date object initially
export interface PaymentInput {
    paymentDate: Date; // Use Date object for input
    classId: string;
    className: string; // To store className during creation
    childId: string;
    childName: string; // To store childName during creation
    clientId: string;
    clientFirstName: string;
    clientLastName: string;
    amount: number;
}
