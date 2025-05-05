// src/services/user-service.ts
import { doc, setDoc, getDoc, Timestamp, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import type { UserProfile } from '@/lib/types/user';
import type { FirebaseUser } from '@/lib/firebase/auth'; // Import the renamed type

/**
 * Creates or updates a user profile document in Firestore.
 * Sets the status to 'pending_approval' by default.
 *
 * @param user The Firebase authenticated user object.
 * @returns A promise that resolves when the profile is created/updated.
 */
export async function createUserProfile(user: FirebaseUser): Promise<void> {
  if (!db) {
    throw new Error("Firestore is not initialized.");
  }
  if (!user) {
    throw new Error("User object is required.");
  }

  const userRef = doc(db, "users", user.uid);

  const profileData: Omit<UserProfile, 'id' | 'approvedAt'> & { createdAt: Timestamp } = {
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL,
    status: 'pending_approval', // Default status
    createdAt: Timestamp.now(), // Use client-side timestamp for creation
  };

  try {
    // Use setDoc with merge: true to avoid overwriting existing fields if profile partially exists
    await setDoc(userRef, profileData, { merge: true });
    console.log("User profile created/updated successfully for:", user.uid);
  } catch (error) {
    console.error("Error creating/updating user profile:", error);
    throw error; // Re-throw the error for handling in the calling function
  }
}

/**
 * Fetches a user profile document from Firestore.
 *
 * @param uid The user's unique ID (Firebase Auth UID).
 * @returns A promise that resolves with the UserProfile data or null if not found.
 */
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  if (!db) {
    throw new Error("Firestore is not initialized.");
  }
  if (!uid) {
    throw new Error("User ID is required.");
  }

  const userRef = doc(db, "users", uid);

  try {
    const docSnap = await getDoc(userRef);
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() } as UserProfile;
    } else {
      console.log("No user profile found for UID:", uid);
      return null;
    }
  } catch (error) {
    console.error("Error fetching user profile:", error);
    throw error; // Re-throw the error
  }
}

/**
 * Approves a user by updating their status in Firestore.
 * (Typically called from an admin context)
 *
 * @param uid The user's unique ID to approve.
 * @returns A promise that resolves when the profile is updated.
 */
export async function approveUser(uid: string): Promise<void> {
  if (!db) {
    throw new Error("Firestore is not initialized.");
  }
  if (!uid) {
    throw new Error("User ID is required.");
  }

  const userRef = doc(db, "users", uid);

  try {
    await setDoc(userRef, {
      status: 'approved',
      approvedAt: Timestamp.now(),
    }, { merge: true });
    console.log("User approved successfully:", uid);
  } catch (error) {
    console.error("Error approving user:", error);
    throw error;
  }
}

/**
 * Rejects a user by updating their status in Firestore.
 * (Typically called from an admin context)
 *
 * @param uid The user's unique ID to reject.
 * @returns A promise that resolves when the profile is updated.
 */
export async function rejectUser(uid: string): Promise<void> {
   if (!db) {
    throw new Error("Firestore is not initialized.");
  }
  if (!uid) {
    throw new Error("User ID is required.");
  }

  const userRef = doc(db, "users", uid);

  try {
    await setDoc(userRef, { status: 'rejected' }, { merge: true });
    console.log("User rejected successfully:", uid);
  } catch (error) {
    console.error("Error rejecting user:", error);
    throw error;
  }
}

// Example of how an admin might get pending users (needs server-side logic or Firestore rules)
// async function getPendingUsers(): Promise<UserProfile[]> {
//   const usersCol = collection(db, 'users');
//   const q = query(usersCol, where("status", "==", "pending_approval"));
//   const snapshot = await getDocs(q);
//   return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as UserProfile));
// }
