import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase/config'; // Import db instance
import { ParentsDataTable } from './_components/parents-data-table';
import { columns } from './_components/columns';
import { AddParentDialog } from './_components/add-parent-dialog';
import type { Parent } from './types';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle } from "lucide-react";


// Fetch data on the server
async function getParents(): Promise<Parent[] | null> {
   // Check if db is initialized
  if (!db) {
    console.error("Firestore database instance is not available in getParents.");
    return null; // Indicate error or inability to fetch data
  }
  try {
    const parentsCol = collection(db, 'parents');
    const q = query(parentsCol, orderBy('lastName', 'asc'), orderBy('firstName', 'asc')); // Order by last name, then first name
    const parentSnapshot = await getDocs(q);
    const parentsList = parentSnapshot.docs.map(doc => {
        const data = doc.data();
        // Basic transformation, assuming Firestore data matches the Parent type structure
        // Handle potential Firestore Timestamp conversion if necessary
        // For simplicity, assuming direct mapping works for now
        return {
            id: doc.id,
            firstName: data.firstName || '',
            lastName: data.lastName || '',
            phone: data.phone || '',
            email: data.email || null,
            comment: data.comment || null,
            // TODO: Fetch or count children associated with the parent
            childrenCount: data.childrenCount ?? 0, // Placeholder, adjust based on your data model
            childrenIds: data.childrenIds || [],
        } as Parent;
    });
    return parentsList;
  } catch (error) {
    console.error("Error fetching parents:", error);
    // Consider how to inform the user about the error
    return null; // Indicate error
  }
}


export default async function ParentsPage() {
  const parents = await getParents();

  // Determine if the database connection itself failed vs. a data fetching error
  const dbConnectionFailed = !db;

  // Handle the case where data fetching failed or DB connection failed
    if (parents === null || dbConnectionFailed) {
    return (
      <div className="container mx-auto py-10">
         <div className="flex justify-between items-center mb-6">
           <h1 className="text-3xl font-bold">Батьки</h1>
           {/* AddParentDialog internally checks if db is available */}
           <AddParentDialog />
         </div>
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Помилка конфігурації або завантаження даних</AlertTitle>
          <AlertDescription>
             {dbConnectionFailed
                ? "Не вдалося підключитися до бази даних. Будь ласка, перевірте конфігурацію Firebase (зокрема projectId та apiKey в змінних середовища)."
                : "Не вдалося завантажити список батьків. Перевірте ваше з'єднання з Інтернетом або спробуйте пізніше."}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  // No need to format further if getParents returns the correct type
  // const formattedParents = parents.map(p => ({ ...p }));

  return (
    <div className="container mx-auto py-10">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Батьки</h1>
         <AddParentDialog />
      </div>
       {/* Pass the fetched and correctly typed parents data */}
      <ParentsDataTable columns={columns} data={parents} />
    </div>
  );
}
