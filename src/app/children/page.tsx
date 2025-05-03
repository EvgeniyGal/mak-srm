import { collection, getDocs, query, orderBy, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase/config'; // Import db instance
import { ChildrenDataTable } from './_components/children-data-table';
import { columns } from './_components/columns';
import { AddChildDialog } from './_components/add-child-dialog';
import { format } from 'date-fns';
import { uk } from 'date-fns/locale';
import type { Child } from './types';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle } from "lucide-react";


async function getChildren(): Promise<Child[] | null> {
   // Check if db is initialized
   if (!db) {
     console.error("Firestore database instance is not available in getChildren.");
     return null; // Indicate error or inability to fetch data
   }
  try {
    const childrenCol = collection(db, 'children');
    const q = query(childrenCol, orderBy('firstName', 'asc')); // Order by first name
    const childrenSnapshot = await getDocs(q);
    const childrenList = childrenSnapshot.docs.map(doc => {
        const data = doc.data();
        // Convert Firestore Timestamp to JavaScript Date object
        const dobDate = data.dob instanceof Timestamp ? data.dob.toDate() : new Date(data.dob);

        // Check if dobDate is valid, provide a fallback if not
        const validDob = dobDate instanceof Date && !isNaN(dobDate.getTime()) ? dobDate : new Date(0); // Use epoch if invalid

        return {
            id: doc.id,
            firstName: data.firstName || '',
            dob: validDob, // Store as valid Date object
            rawDob: validDob, // Store raw Date object for editing
            comment: data.comment || null,
            // TODO: Fetch or count parents associated with the child
            parentCount: data.parentCount ?? 0, // Placeholder, adjust based on your data model
            parentIds: data.parentIds || [],
        } as Child;
    });
    return childrenList;
  } catch (error) {
    console.error("Error fetching children:", error);
    return null; // Return null on error
  }
}

export default async function ChildrenPage() {
  const children = await getChildren();
  const dbConnectionFailed = !db;

  // Handle the case where data fetching failed or DB connection failed
    if (children === null || dbConnectionFailed) {
    return (
       <div className="container mx-auto py-10">
         <div className="flex justify-between items-center mb-6">
           <h1 className="text-3xl font-bold">Діти</h1>
            {/* AddChildDialog internally checks if db is available */}
           <AddChildDialog />
         </div>
         <Alert variant="destructive">
           <AlertTriangle className="h-4 w-4" />
           <AlertTitle>Помилка конфігурації або завантаження даних</AlertTitle>
           <AlertDescription>
            {dbConnectionFailed
                ? "Не вдалося підключитися до бази даних. Будь ласка, перевірте конфігурацію Firebase (зокрема projectId та apiKey в змінних середовища)."
                : "Не вдалося завантажити список дітей. Перевірте ваше з'єднання з Інтернетом або спробуйте пізніше."}
           </AlertDescription>
         </Alert>
       </div>
     );
   }


   // Format data for the table, especially the date
   // Ensure date formatting happens only if children array is not null
   const formattedChildren = children.map(child => ({
     ...child,
     // Format the Date object into a string for display
     // Add a check for valid date before formatting
     dob: child.dob instanceof Date && !isNaN(child.dob.getTime())
        ? format(child.dob, 'PPP', { locale: uk })
        : 'Невідома дата', // Fallback for invalid dates
     // rawDob is already a Date object from getChildren
   }));


  return (
    <div className="container mx-auto py-10">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Діти</h1>
         <AddChildDialog />
      </div>
       <ChildrenDataTable columns={columns} data={formattedChildren} />
    </div>
  );
}
