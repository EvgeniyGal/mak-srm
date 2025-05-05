// src/lib/firebase/config.ts
import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app"; // Import FirebaseApp type
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth"; // Import getAuth

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Check if essential configuration is present
if (!firebaseConfig.projectId) {
  console.warn(
    "Firebase projectId is missing. Check NEXT_PUBLIC_FIREBASE_PROJECT_ID."
  );
}
if (!firebaseConfig.apiKey) {
   console.warn(
    "Firebase apiKey is missing. Check NEXT_PUBLIC_FIREBASE_API_KEY."
  );
}

// Initialize Firebase only if config seems plausible
let app: FirebaseApp | null = null; // Use FirebaseApp type
let db: ReturnType<typeof getFirestore> | null = null;
let auth: ReturnType<typeof getAuth> | null = null; // Declare auth variable

if (firebaseConfig.projectId && firebaseConfig.apiKey) { // Check for apiKey too
    try {
        app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
        db = getFirestore(app);
        auth = getAuth(app); // Initialize Auth
        console.log("Firebase initialized successfully with projectId:", firebaseConfig.projectId);
    } catch (error) {
        console.error("Firebase initialization failed:", error);
        app = null;
        db = null;
        auth = null;
    }
} else {
     console.error("Firebase could not be initialized due to missing projectId or apiKey.");
     app = null;
     db = null;
     auth = null;
}

// Export initialized services
export { app, db, auth }; // Export auth as well
