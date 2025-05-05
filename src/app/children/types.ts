import { Timestamp, DocumentData } from 'firebase/firestore';

export interface Child extends DocumentData {
  id: string;
  firstName: string;
  // dob is the formatted string for display in the table.
  dob: string;
  // rawDob is the actual Date object, passed from server to client for sorting and editing.
  rawDob?: Date;
  comment?: string;
  parentIds?: string[];
  parentCount?: number; // Calculated field for display
  createdAt?: string; // Changed to string for client component compatibility
  updatedAt?: string; // Changed to string for client component compatibility
}
