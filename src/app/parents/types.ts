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
    createdAt?: Timestamp;
    updatedAt?: Timestamp;
}
