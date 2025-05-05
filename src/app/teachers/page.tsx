// src/app/teachers/page.tsx
import {
  collection,
  getDocs,
  query,
  orderBy,
  Timestamp,
  QuerySnapshot,
  DocumentData
} from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { TeachersDataTable } from './_components/teachers-data-table';
import { columns } from './_components/columns';
import { AddTeacherDialog } from './_components/add-teacher-dialog';
import type { Teacher } from './types'; // Import base Teacher type
import { TeacherClassReferenceInput } from '@/lib/validators'; // Import reference input type
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertTriangle, UserCog } from 'lucide-react';
import { Loading } from '@/components/ui/loading';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: "Викладачі - МАК клуб",
};

// Helper to safely convert Firestore Timestamp or Date to ISO string or return undefined
const formatTimestamp = (value: Timestamp | Date | string | undefined | null): string | undefined => {
    // ... (keep existing formatTimestamp function)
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

// Helper to process assigned classes references array - Store only class IDs and filter invalid ones
const processAssignedClasses = (assignedClassesData: any[] | undefined): TeacherClassReferenceInput[] => {
    if (!assignedClassesData || !Array.isArray(assignedClassesData)) {
        return [];
    }
    // Map to the reference input type (classId only) and filter out invalid ones
    return assignedClassesData
        .map((classRef: any) => ({
            classId: classRef?.classId || '', // Ensure classId exists, default to empty string if not
        }))
        .filter(ref => typeof ref.classId === 'string' && ref.classId.trim() !== ''); // Filter out invalid refs
};

async function getTeachers(): Promise<{ data: Teacher[], error: string | null }> {
    if (!db) {
        console.error("Firestore database instance is not available in getTeachers.");
        return { data: [], error: "Не вдалося підключитися до бази даних." };
    }
    try {
        const teachersCol = collection(db, 'teachers');
        const q = query(teachersCol, orderBy('lastName', 'asc'));
        const teachersSnapshot: QuerySnapshot<DocumentData> = await getDocs(q);

        const teachersList = teachersSnapshot.docs.map(doc => {
            const data = doc.data();

            const createdAtString = formatTimestamp(data.createdAt);
            const updatedAtString = formatTimestamp(data.updatedAt);
            // Process assignedClasses to store only valid IDs
            const assignedClassesArray = processAssignedClasses(data.assignedClasses);

            // Construct the Teacher object with only IDs for references
            return {
                id: doc.id,
                firstName: data.firstName || 'N/A',
                lastName: data.lastName || 'N/A',
                phone: data.phone || '',
                email: data.email || '',
                assignedClasses: assignedClassesArray, // Array of TeacherClassReferenceInput (filtered)
                createdAt: createdAtString,
                updatedAt: updatedAtString,
            } satisfies Teacher; // Use satisfies with the correct Teacher type definition
        });
        return { data: teachersList, error: null };
    } catch (error: any) {
        console.error("Error fetching teachers:", error);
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
        return { data: [], error: "Не вдалося завантажити дані викладачів. Спробуйте оновити сторінку." };
    }
}

export default async function TeachersPage() {
  // REMINDER: Ensure Firestore security rules allow authenticated and approved users
  // to read the 'teachers' collection.
  const { data: teachers, error } = await getTeachers();
  const dbConnectionFailed = !db;
  const isDataEmpty = !error && teachers.length === 0;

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
                    <UserCog className="h-4 w-4" />
                    <AlertTitle>Немає даних</AlertTitle>
                    <AlertDescription>Ще не додано жодного викладача. Натисніть "Додати викладача", щоб почати.</AlertDescription>
                 </Alert>
             );
        }
        if (teachers.length > 0) {
            return <TeachersDataTable columns={columns} data={teachers} />;
        }
         if (!error && !isDataEmpty && teachers.length === 0) {
            return <Loading message="Завантаження викладачів..."/>;
         }

         return <Loading />; // Default fallback
    }

   return (
    <div className="container mx-auto py-10">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Викладачі</h1>
        <AddTeacherDialog />
      </div>
       {renderContent()}
    </div>
  );
};
