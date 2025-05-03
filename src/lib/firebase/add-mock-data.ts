require('dotenv').config({ path: '.env.local' });
import { db, app } from "./config";
import { collection, addDoc, Firestore, FirestoreError, CollectionReference, DocumentData } from "firebase/firestore";
import * as dotenv from "dotenv";
import { faker } from "@faker-js/faker";



interface Parent{
  name: string;
}

interface Child {
  name: string;
  parentId: string;
}

async function addMockData() {
  if (!db) {
    console.error("Firestore not initialized. Cannot add mock data.");
    return;
  }
  const parentsCollection: CollectionReference<DocumentData> = collection(db, "parents");
  const childrenCollection: CollectionReference<DocumentData> = collection(db, "children");

  for (let i = 0; i < 3; i++) {
    try {
      const parentData: Parent = {
        name: faker.person.fullName(),
      }
      const parentDocRef = await addDoc(parentsCollection, parentData);
      console.log(`Added parent with ID: ${parentDocRef.id}`);
      for (let j = 0; j < 3; j++) {
        try {
          const childData: Child = {
            name: faker.person.fullName(),
            parentId: parentDocRef.id,
          };
          await addDoc(childrenCollection, childData);
        } catch (error) {
          console.error(`Error adding child for parent ID ${parentDocRef.id}:`, error);
        }
      }
    } catch (error) {
       if (isFirestoreError(error)) {
        if (error.code === 'already-exists') {
           console.warn("Collection already exists");
        } else{
          console.error("Error adding parent:", error);
        }
       }else{
        console.error("Error adding parent:", error);
       }
    }
  }
  
   console.log("Mock data added successfully!");
}
function isFirestoreError(error: unknown): error is FirestoreError {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof (error as FirestoreError).code === 'string'
  );
}

addMockData();
