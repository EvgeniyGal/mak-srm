import { DocumentData, Timestamp } from "firebase/firestore";

// Define the structure for a child object within the parent document
export interface Child {
    id: string; // Unique ID for the child within the parent's array
    firstName: string;
    // dob?: string | Date; // Date of Birth - Store as string after conversion if needed for serialization
    dob?: string; // Storing DOB as string for simplicity in serialization/deserialization
    comment?: string;
}


export interface Parent extends DocumentData {
    id: string;
    firstName: string;
    lastName: string;
    phone: string;
    email?: string;
    comment?: string;
    children?: Child[]; // Array of child objects embedded in the parent document
    // Allow both string (from server component serialization) and Date (after client-side fetch/conversion)
    createdAt?: string | Date | null;
    updatedAt?: string | Date | null;
}
