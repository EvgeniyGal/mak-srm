require('dotenv').config({ path: '.env.local' });

// src/lib/firebase/test-db.ts
import { db } from "./config";

if (db) {
  console.log("Successfully connected to Firestore!");
} else {
  console.error("Failed to connect to Firestore.");
}