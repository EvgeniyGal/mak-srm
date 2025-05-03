import type { Timestamp } from 'firebase/firestore';

export interface Child {
  id: string; // Unique identifier for the child
  firstName: string;
  // dob can be Date (from client/form) or Timestamp (from Firestore) or string (formatted)
  dob: Date | Timestamp | string;
  rawDob?: Date; // Always store the original Date object for editing
  comment?: string | null; // Comment is optional
  parentIds?: string[]; // Array of associated parent IDs (optional)
  parentCount?: number; // Derived or stored count of parents (optional for display)
  // Add any other relevant fields
}
