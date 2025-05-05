// src/app/clients/page.tsx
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
import { ClientsDataTable } from './_components/clients-data-table'; // Changed import
import { columns } from './_components/columns';
import { AddClientDialog } from './_components/add-client-dialog'; // Changed import
import type { Client, Child } from './types'; // Changed import from Parent to Client
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertTriangle } from 'lucide-react';
import { Loading } from '@/components/ui/loading';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: "Клієнти - МАК клуб", // Updated title
};

// Helper to safely convert Firestore Timestamp or Date to ISO string or return undefined
const formatTimestamp = (value: Timestamp | Date | string | undefined | null): string | undefined => {
    if (!value) return undefined;
    try {
      if (value instanceof Timestamp) {
        return value.toDate().toISOString();
      } else if (value instanceof Date) {
        return value.toISOString();
      } else if (typeof value === 'string') {
        const date = new Date(value);
        if (!isNaN(date.getTime())) {
          return date.toISOString();
        }
      }
      return undefined;
    } catch (e) {
      console.error("Error converting timestamp/date:", e);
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
    // If DOB is present, store it as string (YYYY-MM-DD format expected from form)
    dob: typeof child.dob === 'string' ? child.dob : undefined,
    comment: child.comment || '',
  }));
};


async function getClients(): Promise<{ data: Client[], error: string | null }> { // Renamed function, changed Parent to Client
    if (!db) {
        console.error("Firestore database instance is not available in getClients."); // Changed function name in log
        return { data: [], error: "Не вдалося підключитися до бази даних." };
    }
    try {
        const clientsCol = collection(db, 'clients'); // Changed collection name
        // Order by first name, case-insensitive might require more complex querying or client-side sort
        const q = query(clientsCol, orderBy('firstName', 'asc')); // Changed collection variable
        const clientsSnapshot: QuerySnapshot<DocumentData> = await getDocs(q); // Changed variable name

        const clientsList = clientsSnapshot.docs.map(doc => { // Changed variable name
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
                children: childrenArray, // Include the processed children array
                createdAt: createdAtString, // Pass string version
                updatedAt: updatedAtString, // Pass string version
            } satisfies Client; // Use satisfies for better type checking during assignment - Changed Parent to Client
        });
        return { data: clientsList, error: null }; // Changed variable name
    } catch (error: any) {
        console.error("Error fetching clients:", error); // Changed text
        // More specific error messages
        if (error.code === 'permission-denied' || error.message?.includes('permission-denied') || error.message?.includes('Permission denied')) {
            return { data: [], error: "Доступ заборонено. Перевірте правила безпеки Firestore або статус вашого облікового запису." }; // Changed text
        }
        if (error.code === 'unauthenticated') {
             return { data: [], error: "Помилка автентифікації. Необхідно ввійти в систему." };
        }
        // Check for 'invalid-argument' specifically which might relate to ordering/indexing
        if (error.code === 'invalid-argument' && error.message.includes('index')) {
             return { data: [], error: "Помилка бази даних: відсутній необхідний індекс для сортування. Перевірте консоль Firebase." };
        }
        return { data: [], error: "Не вдалося завантажити дані клієнтів. Спробуйте оновити сторінку." }; // Changed text
    }
}

export default async function ClientsPage() { // Renamed component
  // REMINDER: Ensure Firestore security rules allow authenticated and approved users
  // to read the 'clients' collection.
  const { data: clients, error } = await getClients(); // Renamed function and variable
  const dbConnectionFailed = !db; // Though getClients handles this, we double-check
  const isDataEmpty = !error && clients.length === 0; // Changed variable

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
                    <AlertDescription>Ще не додано жодного клієнта. Натисніть "Додати клієнта", щоб почати.</AlertDescription> {/* Changed text */}
                 </Alert>
             );
        }
        if (clients.length > 0) { // Changed variable
            // Pass clients data (with converted timestamps and children) to the table
            return <ClientsDataTable columns={columns} data={clients} />; // Changed component and variable
        }
        // Fallback for unexpected states, potentially show loading or different error
         // If not loading, not error, not empty, but still no clients, show loading as fallback
         if (!error && !isDataEmpty && clients.length === 0) { // Changed variable
            return <Loading />;
         }

         // Default fallback (should ideally not be reached if logic above is correct)
         return <Loading />;
    }

   return (
    <div className="container mx-auto py-10">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Клієнти</h1> {/* Changed text */}
        <AddClientDialog /> {/* Changed component */}
      </div>
       {renderContent()}
    </div>
  );
};
