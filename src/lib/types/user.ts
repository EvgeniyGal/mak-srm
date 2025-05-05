// src/lib/types/user.ts
import type { Timestamp } from "firebase/firestore";

export interface UserProfile {
  id: string; // Corresponds to Firebase Auth UID
  email: string | null;
  displayName?: string | null;
  photoURL?: string | null;
  status: 'pending_approval' | 'approved' | 'rejected';
  createdAt: Timestamp;
  approvedAt?: Timestamp;
}
