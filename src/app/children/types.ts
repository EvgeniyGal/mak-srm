export interface Child {
  id: string; // Unique identifier for the child
  firstName: string;
  dob: Date | string; // Use Date for logic, string for formatted display
  rawDob?: Date; // Optional: Store the original Date object if needed elsewhere
  comment?: string | null; // Comment is optional
  parentIds?: string[]; // Array of associated parent IDs (optional)
  parentCount?: number; // Derived or stored count of parents (optional for display)
  // Add any other relevant fields
}
