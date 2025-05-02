// Define the Parent type based on your data structure
// This should align with your database schema and the data table columns

export interface Parent {
  id: string; // Unique identifier for the parent
  firstName: string;
  lastName: string;
  phone: string;
  email?: string | null; // Email is optional
  comment?: string | null; // Comment is optional
  childrenIds?: string[]; // Array of associated child IDs (optional)
  childrenCount?: number; // Derived or stored count of children (optional for display)
  // Add any other relevant fields
}
