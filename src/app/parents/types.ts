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
    // Removed childrenIds and childrenCount
    // childrenIds?: string[]; // Assuming children were referenced by ID in a separate collection initially
    // childrenCount?: number; // Calculated field for display
    children?: Child[]; // Array of child objects embedded in the parent document
    createdAt?: string; // Changed from Timestamp to string for client component compatibility
    updatedAt?: string; // Changed from Timestamp to string for client component compatibility
}
