// src/lib/firebase/config.ts
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
// import { getAuth } from "firebase/auth"; // If using Firebase Auth
// import { getStorage } from "firebase/storage"; // If using Firebase Storage

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  // measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID // Optional
};

// Check if essential configuration is present, especially projectId
if (!firebaseConfig.projectId) {
  console.warn(
    "Firebase projectId is missing. Please check your environment variables (NEXT_PUBLIC_FIREBASE_PROJECT_ID)."
  );
}
if (!firebaseConfig.apiKey) {
   console.warn(
    "Firebase apiKey is missing. Please check your environment variables (NEXT_PUBLIC_FIREBASE_API_KEY)."
  );
}


// Initialize Firebase only if config seems plausible
let app;
let db: ReturnType<typeof getFirestore> | null = null;
// let auth: ReturnType<typeof getAuth> | null = null; // If using Auth
// let storage: ReturnType<typeof getStorage> | null = null; // If using Storage


// Only initialize if projectId is present
if (firebaseConfig.projectId) {
    try {
        app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
        db = getFirestore(app);
        // auth = getAuth(app); // Initialize Auth if needed
        // storage = getStorage(app); // Initialize Storage if needed
        console.log("Firebase initialized successfully with projectId:", firebaseConfig.projectId);
    } catch (error) {
        console.error("Firebase initialization failed:", error);
         // You might want to throw the error or handle it depending on your app's needs
         // throw error;
    }
} else {
     console.error("Firebase could not be initialized due to missing projectId.");
     // Handle the case where Firebase is not initialized, e.g., show an error message to the user
     app = null; // Explicitly set app to null
}


export { app, db /*, auth, storage */ };
