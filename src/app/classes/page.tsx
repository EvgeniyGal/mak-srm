// src/app/classes/page.tsx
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
import { ClassesDataTable } from './_components/classes-data-table'; // To be created
import { columns } from './_components/columns'; // To be created
import { AddClassDialog } from './_components/add-class-dialog'; // To be created
import type { Class, ScheduleEntry, ClassChildReference, ClassTeacherReference } from './types';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertTriangle, BookOpen } from 'lucide-react';
import { Loading } from '@/components/ui/loading';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: "Заняття - МАК клуб",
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
        // Attempt to parse string dates (e.g., from previous serialization)
        const date = new Date(value);
        if (!isNaN(date.getTime())) {
          return date.toISOString();
        }
      }
      return undefined; // Return undefined if conversion fails or type is unexpected
    } catch (e) {
      console.error("Error converting timestamp/date:", e);
      return undefined;
    }
};

// Helper to process schedule array
const processSchedule = (scheduleData: any[] | undefined): ScheduleEntry[] => {
  if (!scheduleData || !Array.isArray(scheduleData)) {
    return [];
  }
  return scheduleData.map((entry: any) => ({
    id: entry.id || `${Date.now()}-${Math.random()}`, // Ensure id exists
    day: entry.day || 'N/A',
    time: entry.time || 'N/A',
  }));
};

// Helper to process children references array
const processChildrenReferences = (childrenData: any[] | undefined): ClassChildReference[] => {
    if (!childrenData || !Array.isArray(childrenData)) {
        return [];
    }
    return childrenData.map((childRef: any) => ({
        id: childRef.id || '',
        firstName: childRef.firstName || 'N/A', // Include name if stored, otherwise might need lookup
        clientId: childRef.clientId || '',
    }));
};

// Helper to process teacher references array
const processTeacherReferences = (teacherData: any[] | undefined): ClassTeacherReference[] => {
    if (!teacherData || !Array.isArray(teacherData)) {
        return [];
    }
    return teacherData.map((teacherRef: any) => ({
        id: teacherRef.id || '',
        firstName: teacherRef.firstName || 'N/A',
        lastName: teacherRef.lastName || '',
    }));
};


async function getClasses(): Promise<{ data: Class[], error: string | null }> {
    if (!db) {
        console.error("Firestore database instance is not available in getClasses.");
        return { data: [], error: "Не вдалося підключитися до бази даних." };
    }
    try {
        const classesCol = collection(db, 'classes');
        const q = query(classesCol, orderBy('title', 'asc'));
        const classesSnapshot: QuerySnapshot<DocumentData> = await getDocs(q);

        const classesList = classesSnapshot.docs.map(doc => {
            const data = doc.data();

            // Convert timestamps
            const createdAtString = formatTimestamp(data.createdAt);
            const updatedAtString = formatTimestamp(data.updatedAt);

            // Process arrays
            const scheduleArray = processSchedule(data.schedule);
            const childrenRefsArray = processChildrenReferences(data.children);
            const teacherRefsArray = processTeacherReferences(data.teachers); // Process teachers

            return {
                id: doc.id,
                title: data.title || 'N/A',
                capacity: typeof data.capacity === 'number' ? data.capacity : 0,
                latency: data.latency || 'N/A',
                children: childrenRefsArray,
                schedule: scheduleArray,
                teachers: teacherRefsArray, // Add teachers array
                createdAt: createdAtString,
                updatedAt: updatedAtString,
            } satisfies Class;
        });
        return { data: classesList, error: null };
    } catch (error: any) {
        console.error("Error fetching classes:", error);
         if (error.code === 'permission-denied') {
            return { data: [], error: "Немає дозволу на читання даних занять." };
        }
        if (error.code === 'unauthenticated') {
             return { data: [], error: "Помилка автентифікації. Потрібно ввійти." };
        }
        if (error.code === 'invalid-argument' && error.message.includes('index')) {
             return { data: [], error: "Помилка бази даних: відсутній необхідний індекс для сортування. Перевірте консоль Firebase." };
        }
        return { data: [], error: "Не вдалося завантажити дані занять. Спробуйте оновити сторінку." };
    }
}

export default async function ClassesPage() {
  const { data: classes, error } = await getClasses();
  const dbConnectionFailed = !db;
  const isDataEmpty = !error && classes.length === 0;

   const renderContent = () => {
         if (dbConnectionFailed) {
            return (
                <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Помилка конфігурації</AlertTitle>
                    <AlertDescription>
                        Не вдалося підключитися до бази даних. Будь ласка, перевірте конфігурацію Firebase.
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
         if (isDataEmpty && !error) {
             return (
                 <Alert variant="default" className="border-yellow-500/50 text-yellow-700 dark:border-yellow-500 [&>svg]:text-yellow-700">
                    <BookOpen className="h-4 w-4" />
                    <AlertTitle>Немає даних</AlertTitle>
                    <AlertDescription>Ще не додано жодного заняття. Натисніть "Додати заняття", щоб почати.</AlertDescription>
                 </Alert>
             );
        }
        if (classes.length > 0) {
            // Pass classes data to the table
            return <ClassesDataTable columns={columns} data={classes} />;
        }
         // Fallback loading state
         if (!error && !isDataEmpty && classes.length === 0) {
            return <Loading message="Завантаження занять..."/>;
         }

         return <Loading />; // Default fallback
    }

   return (
    <div className="container mx-auto py-10">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Заняття</h1>
        <AddClassDialog /> {/* To be created */}
      </div>
       {renderContent()}
    </div>
  );
};
