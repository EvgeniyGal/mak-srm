import { Timestamp, DocumentData } from 'firebase/firestore';

export interface Child extends DocumentData {
  id: string;
  firstName: string;
  dob: Timestamp | Date | string; // Firestore returns Timestamp, form uses Date, table might use string
  rawDob?: Date; // Store the Date object after fetching for editing
  comment?: string;
  parentIds?: string[];
  parentCount?: number; // Calculated field for display
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}
