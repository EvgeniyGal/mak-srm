// src/app/parents/page.tsx
import {
  collection,
  getDocs,
  query,
  orderBy,
  Firestore,
  QuerySnapshot,
  DocumentData,
  Timestamp,
} from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { ParentsDataTable } from './_components/parents-data-table';
import { columns } from './_components/columns';
import { AddParentDialog } from './_components/add-parent-dialog';
import type { Parent, Child } from './types'; // Correctly import Parent and Child
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertTriangle } from 'lucide-react';
import { Loading } from '@/components/ui/loading';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: "Батьки - МАК клуб", // Updated title
};

// Helper to safely convert Firestore Timestamp or Date to ISO string or return undefined
const formatTimestamp = (value: Timestamp | Date | undefined): string | undefined => {
  if (!value) return undefined;
  try {
    const date = value instanceof Timestamp ? value.toDate() : value;
    return date.toISOString(); // Convert to ISO string for serialization
  } catch (e) {
    console.error("Error converting timestamp:", e);
    return undefined;
  }
};

// Helper to process children array, ensuring DOB is serialized if needed
const processChildren = (childrenData: any[] | undefined): Child[] => {
  if (!childrenData || !Array.isArray(childrenData)) {
    return [];
  }
  return childrenData.map((child: any) => ({
    id: child.id || '', // Ensure id exists
    firstName: child.firstName || 'N/A',
    // If DOB is a Timestamp, convert it. Otherwise, keep it as is (assuming string)
    dob: formatTimestamp(child.dob instanceof Timestamp ? child.dob : undefined) ?? child.dob ?? undefined,
    comment: child.comment || '',
  }));
};


async function getParents(): Promise<{ data: Parent[], error: string | null }> {
    if (!db) {
        console.error("Firestore database instance is not available in getParents.");
        return { data: [], error: "Не вдалося підключитися до бази даних." };
    }
    try {
        const parentsCol = collection(db, 'parents');
        // Order by first name, case-insensitive might require more complex querying or client-side sort
        const q = query(parentsCol, orderBy('firstName', 'asc')); // Order by firstName
        const parentsSnapshot: QuerySnapshot<DocumentData> = await getDocs(q);

        const parentsList = parentsSnapshot.docs.map(doc => {
            const data = doc.data();

            // Convert timestamps to strings for client component compatibility
            const createdAtString = formatTimestamp(data.createdAt);
            const updatedAtString = formatTimestamp(data.updatedAt);

            // Process the embedded children array
            const childrenArray = processChildren(data.children);


            return {
                id: doc.id,
                firstName: data.firstName || 'N/A',
                lastName: data.lastName || 'N/A',
                phone: data.phone || 'N/A',
                email: data.email || '', // Ensure email is string or empty string
                comment: data.comment || '',
                // Removed childrenIds and childrenCount
                children: childrenArray, // Include the processed children array
                createdAt: createdAtString, // Pass string version
                updatedAt: updatedAtString, // Pass string version
            } satisfies Parent; // Use satisfies for better type checking during assignment
        });
        return { data: parentsList, error: null };
    } catch (error: any) {
        console.error("Error fetching parents:", error);
         if (error.code === 'permission-denied') {
            return { data: [], error: "Немає дозволу на читання даних батьків." };
        }
        if (error.code === 'unauthenticated') {
             return { data: [], error: "Помилка автентифікації. Потрібно ввійти." };
        }
        // Check for 'invalid-argument' specifically which might relate to ordering/indexing
        if (error.code === 'invalid-argument' && error.message.includes('index')) {
             return { data: [], error: "Помилка бази даних: відсутній необхідний індекс для сортування. Перевірте консоль Firebase." };
        }
        return { data: [], error: "Не вдалося завантажити дані батьків. Спробуйте оновити сторінку." };
    }
}

export default async function ParentsPage() {
  const { data: parents, error } = await getParents();
  const dbConnectionFailed = !db; // Though getParents handles this, we double-check
  const isDataEmpty = !error && parents.length === 0;

   const renderContent = () => {
         if (dbConnectionFailed) {
            return (
                <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Помилка конфігурації</AlertTitle>
                    <AlertDescription>
                        Не вдалося підключитися до бази даних. Будь ласка, перевірте конфігурацію Firebase (зокрема projectId та apiKey в змінних середовища).
                    </AlertDescription>
                </Alert>
            );
        }
        if (error) {
             return (
                 <Alert variant="destructive">
                     <AlertTriangle className="h-4 w-4" />
                     <AlertTitle>Помилка завантаження даних</AlertTitle>
                     <AlertDescription>{error}</AlertDescription>
                 </Alert>
             );
         }
         if (isDataEmpty && !error) { // Ensure no error before showing "no data"
             return (
                 <Alert variant="default" className="border-yellow-500/50 text-yellow-700 dark:border-yellow-500 [&>svg]:text-yellow-700">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Немає даних</AlertTitle>
                    <AlertDescription>Ще не додано жодного батька. Натисніть "Додати батька", щоб почати.</AlertDescription>
                 </Alert>
             );
        }
        if (parents.length > 0) {
            // Pass parents data (with converted timestamps and children) to the table
            return <ParentsDataTable columns={columns} data={parents} />;
        }
        // Fallback for unexpected states, potentially show loading or different error
         // If not loading, not error, not empty, but still no parents, show loading as fallback
         if (!error && !isDataEmpty && parents.length === 0) {
            return <Loading />;
         }

         // Default fallback (should ideally not be reached if logic above is correct)
         return <Loading />;
    }

   return (
    <div className="container mx-auto py-10">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Батьки</h1>
        <AddParentDialog />
      </div>
       {renderContent()}
    </div>
  );
};
