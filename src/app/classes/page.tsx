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
import { ClassesDataTable } from './_components/classes-data-table';
import { columns } from './_components/columns';
import { AddClassDialog } from './_components/add-class-dialog';
import type { Class, ScheduleEntry, ClassChildReference, ClassTeacherReference } from './types';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertTriangle, BookOpen } from 'lucide-react';
import { Loading } from '@/components/ui/loading';
import { Metadata } from 'next';
import { ClassChildReferenceInput, ClassTeacherReferenceInput } from '@/lib/validators'; // Import reference input types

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

// Helper to process schedule array - Updated to handle missing IDs more safely on server
const processSchedule = (scheduleData: any[] | undefined, docId: string): ScheduleEntry[] => {
  if (!scheduleData || !Array.isArray(scheduleData)) {
    return [];
  }
  return scheduleData.map((entry: any, index: number) => {
    let id = entry.id;
    if (!id || typeof id !== 'string' || id.length === 0) {
        console.warn(`Missing or invalid schedule entry ID for class ${docId} at index ${index}. Using a placeholder.`);
        id = `missing-id-${index}`;
    }
    return {
      id: id,
      day: entry.day || 'N/A',
      time: entry.time || 'N/A',
    };
  });
};


// Helper to process children references array - Store only IDs
const processChildrenReferences = (childrenData: any[] | undefined): ClassChildReferenceInput[] => {
    if (!childrenData || !Array.isArray(childrenData)) {
        return [];
    }
    // Map to the reference input type (IDs only) and filter invalid refs
    return childrenData
        .map((childRef: any) => ({
            childId: childRef?.childId || '', // Ensure childId exists
            clientId: childRef?.clientId || '', // Ensure clientId exists
        }))
        .filter(ref => typeof ref.childId === 'string' && ref.childId.trim() !== '' &&
                       typeof ref.clientId === 'string' && ref.clientId.trim() !== '');
};

// Helper to process teacher references array - Store only IDs
const processTeacherReferences = (teacherData: any[] | undefined): ClassTeacherReferenceInput[] => {
    if (!teacherData || !Array.isArray(teacherData)) {
        return [];
    }
    // Map to the reference input type (IDs only) and filter invalid refs
    return teacherData
        .map((teacherRef: any) => ({
            teacherId: teacherRef?.teacherId || '', // Ensure teacherId exists
        }))
        .filter(ref => typeof ref.teacherId === 'string' && ref.teacherId.trim() !== '');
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
            const docId = doc.id;

            const createdAtString = formatTimestamp(data.createdAt);
            const updatedAtString = formatTimestamp(data.updatedAt);

            // Process arrays to store only reference IDs
            const scheduleArray = processSchedule(data.schedule, docId);
            const childrenRefsArray = processChildrenReferences(data.children);
            const teacherRefsArray = processTeacherReferences(data.teachers);

            // Construct the Class object with only IDs for references
            return {
                id: docId,
                title: data.title || 'N/A',
                capacity: typeof data.capacity === 'number' ? data.capacity : 0,
                latency: data.latency || 'N/A',
                children: childrenRefsArray, // Array of ClassChildReferenceInput (filtered)
                schedule: scheduleArray,
                teachers: teacherRefsArray, // Array of ClassTeacherReferenceInput (filtered)
                createdAt: createdAtString,
                updatedAt: updatedAtString,
            } satisfies Class; // Use satisfies with the correct Class type definition
        });
        return { data: classesList, error: null };
    } catch (error: any) {
        console.error("Error fetching classes:", error);
        // More specific error messages
        if (error.code === 'permission-denied' || error.message?.includes('permission-denied') || error.message?.includes('Permission denied')) {
            return { data: [], error: "Доступ заборонено. Перевірте правила безпеки Firestore або статус вашого облікового запису." };
        }
        if (error.code === 'unauthenticated') {
             return { data: [], error: "Помилка автентифікації. Необхідно ввійти в систему." };
        }
        if (error.code === 'invalid-argument' && error.message.includes('index')) {
             return { data: [], error: "Помилка бази даних: відсутній необхідний індекс для сортування. Перевірте консоль Firebase." };
        }
        return { data: [], error: "Не вдалося завантажити дані занять. Спробуйте оновити сторінку." };
    }
}

export default async function ClassesPage() {
   // REMINDER: Ensure Firestore security rules allow authenticated and approved users
  // to read the 'classes' collection.
  const { data: classes, error } = await getClasses();
  const dbConnectionFailed = !db;
  const isDataEmpty = !error && (!classes || classes.length === 0);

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
         if (!isDataEmpty && classes && classes.length > 0) {
            return <ClassesDataTable columns={columns} data={classes} />;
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
         return <Loading message="Завантаження занять..."/>;
    }

   return (
    <div className="container mx-auto py-10">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Заняття</h1>
        <AddClassDialog />
      </div>
       {renderContent()}
    </div>
  );
};
