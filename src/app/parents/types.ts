import { DocumentData, Timestamp } from "firebase/firestore";

export interface Parent extends DocumentData {
    id: string;
    firstName: string;
    lastName: string;
    phone: string;
    email?: string;
    comment?: string;
    childrenIds?: string[];
    childrenCount?: number; // Calculated field for display
    createdAt?: string; // Changed from Timestamp to string for client component compatibility
    updatedAt?: string; // Changed from Timestamp to string for client component compatibility
}
