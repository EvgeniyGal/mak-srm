// src/lib/firebase/auth.ts
import {
    getAuth,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signInWithPopup,
    GoogleAuthProvider,
    signOut,
    onAuthStateChanged,
    sendEmailVerification, // Added sendEmailVerification
    type User as FirebaseUser, // Rename imported User type
    // connectAuthEmulator, // Uncomment for development with emulator
} from "firebase/auth";
import { app } from "./config"; // Import initialized app

// Check if Firebase app was initialized successfully
if (!app) {
  throw new Error("Firebase app is not initialized. Check your configuration.");
}

const auth = getAuth(app);

// Uncomment the following line to connect to the auth emulator during development
// if (process.env.NODE_ENV === 'development') {
//   connectAuthEmulator(auth, "http://localhost:9099"); // Default auth emulator port
// }

const googleProvider = new GoogleAuthProvider();

export {
  auth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  googleProvider,
  signOut,
  onAuthStateChanged,
  sendEmailVerification, // Export sendEmailVerification
  type FirebaseUser, // Export the renamed type
};
