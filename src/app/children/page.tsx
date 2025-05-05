import { collection, getDocs, query, orderBy, Timestamp, QuerySnapshot, DocumentData } from 'firebase/firestore';
import { format } from 'date-fns';
import { uk } from 'date-fns/locale';
import { db } from '@/lib/firebase/config'; // Import db instance
import { ChildrenDataTable } from './_components/children-data-table';
import { columns } from './_components/columns';
import { AddChildDialog } from './_components/add-child-dialog';
import type { Child } from './types';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle, Loader } from "lucide-react";
import { Metadata } from 'next';
import { Loading } from '@/components/ui/loading'; // Assuming Loading component exists

export const metadata: Metadata = {
  title: "Діти - МАК клуб", // Updated title
};

// Helper to safely convert Firestore Timestamp or Date to Date object
const ensureDate = (value: Timestamp | Date | undefined): Date | undefined => {
  if (!value) return undefined;
  if (value instanceof Date) return value;
  if (value instanceof Timestamp) return value.toDate();
  return undefined; // Return undefined for invalid types or if conversion fails
};

// Helper to safely convert Firestore Timestamp or Date to ISO string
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


async function getChildren(): Promise<{ data: Child[], error: string | null }> {
    if (!db) {
        console.error("Firestore database instance is not available in getChildren.");
        return { data: [], error: "Не вдалося підключитися до бази даних." };
    }
    try {
        const childrenCol = collection(db, 'children');
        // Order by first name
        const q = query(childrenCol, orderBy('firstName', 'asc'));
        const childrenSnapshot: QuerySnapshot<DocumentData> = await getDocs(q);

        const childrenList = childrenSnapshot.docs.map(doc => {
            const data = doc.data();
            const rawDobDate = ensureDate(data.dob); // Convert Timestamp/Date to Date object for manipulation/editing
            const dobFormattedString = rawDobDate ? format(rawDobDate, 'PPP', { locale: uk }) : 'N/A'; // Format for display

            // Convert timestamps to strings for client component compatibility
            const createdAtString = formatTimestamp(data.createdAt);
            const updatedAtString = formatTimestamp(data.updatedAt);

            return {
                id: doc.id,
                firstName: data.firstName || 'N/A',
                // Pass both formatted string and Date object to client.
                // 'dob' for display, 'rawDob' for editing logic.
                dob: dobFormattedString, // Formatted string for display
                rawDob: rawDobDate, // Date object for editing/sorting
                comment: data.comment || '',
                parentIds: data.parentIds || [],
                parentCount: data.parentIds?.length || 0, // Calculate parent count
                createdAt: createdAtString, // Pass string version
                updatedAt: updatedAtString, // Pass string version
            } satisfies Child; // Use satisfies for better type checking
        });
        return { data: childrenList, error: null };
    } catch (error: any) {
        console.error("Error fetching children:", error);
         if (error.code === 'permission-denied') {
            return { data: [], error: "Немає дозволу на читання даних дітей." };
        }
        if (error.code === 'unauthenticated') {
             return { data: [], error: "Помилка автентифікації. Потрібно ввійти." };
        }
         if (error.code === 'invalid-argument' && error.message.includes('index')) {
             return { data: [], error: "Помилка бази даних: відсутній необхідний індекс для сортування. Перевірте консоль Firebase." };
        }
        return { data: [], error: "Не вдалося завантажити дані дітей. Спробуйте оновити сторінку." };
    }
}

export default async function ChildrenPage() {
    const { data: children, error } = await getChildren();
    const dbConnectionFailed = !db; // Though getChildren handles this, we double-check
    const isDataEmpty = !error && children.length === 0;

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
         if (isDataEmpty) {
             return (
                 <Alert variant="default" className="border-yellow-500/50 text-yellow-700 dark:border-yellow-500 [&>svg]:text-yellow-700">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Немає даних</AlertTitle>
                    <AlertDescription>Ще не додано жодної дитини. Натисніть "Додати дитину", щоб почати.</AlertDescription>
                 </Alert>
             );
        }
        if (children.length > 0) {
            // Pass children data (with formatted dob string and rawDob Date) to the table
            return <ChildrenDataTable columns={columns} data={children} />;
        }
        // Fallback for unexpected states, potentially show loading or different error
        return <Loading />; // Or some placeholder
    }


    return (
        <div className="container mx-auto py-10">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold">Діти</h1>
                {/* Disable Add button if DB connection failed */}
                <AddChildDialog />
            </div>
            {renderContent()}
        </div>
    );
}
