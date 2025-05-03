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

// Helper to safely convert Firestore Timestamp or string to Date
const ensureDate = (value: Timestamp | Date | string | undefined): Date | undefined => {
  if (!value) return undefined;
  if (value instanceof Date) return value;
  if (value instanceof Timestamp) return value.toDate();
  // Attempt to parse string, might need more robust parsing depending on format
  const date = new Date(value);
  return isNaN(date.getTime()) ? undefined : date;
};


async function getChildren(): Promise<{ data: Child[], error: string | null }> {
    if (!db) {
        console.error("Firestore database instance is not available in getChildren.");
        return { data: [], error: "Не вдалося підключитися до бази даних." };
    }
    try {
        const childrenCol = collection(db, 'children');
        // Order by first name, case-insensitive might require more complex querying or client-side sort
        const q = query(childrenCol, orderBy('firstName', 'asc'));
        const childrenSnapshot: QuerySnapshot<DocumentData> = await getDocs(q);

        const childrenList = childrenSnapshot.docs.map(doc => {
            const data = doc.data();
            const rawDob = ensureDate(data.dob); // Convert Timestamp to Date
            const dobFormatted = rawDob ? format(rawDob, 'PPP', { locale: uk }) : 'N/A'; // Format for display

            return {
                id: doc.id,
                firstName: data.firstName || 'N/A',
                dob: dobFormatted, // Formatted string for display in table
                rawDob: rawDob, // Raw Date object for editing
                comment: data.comment || '',
                parentIds: data.parentIds || [],
                parentCount: data.parentIds?.length || 0, // Calculate parent count
                createdAt: data.createdAt, // Keep original timestamps if needed
                updatedAt: data.updatedAt,
            } as Child; // Cast to Child, dob here is the formatted string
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
            // Pass children data (with formatted dob) to the table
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
