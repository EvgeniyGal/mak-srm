// src/app/attendance/page.tsx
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
import { AttendanceDataTable } from './_components/attendance-data-table';
import { columns } from './_components/columns';
import { AddAttendanceDialog } from './_components/add-attendance-dialog';
import type { AttendanceRecord } from './types';
import type { Class } from '@/app/classes/types';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertTriangle, UserCheck } from 'lucide-react';
import { Loading } from '@/components/ui/loading';
import { Metadata } from 'next';
import { format } from 'date-fns'; // Import format

export const metadata: Metadata = {
  title: "Відвідуваність - МАК клуб",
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

async function getAttendanceRecords(): Promise<{ data: AttendanceRecord[], error: string | null }> {
    if (!db) {
        console.error("Firestore database instance is not available in getAttendanceRecords.");
        return { data: [], error: "Не вдалося підключитися до бази даних." };
    }
    try {
        const attendanceCol = collection(db, 'attendance');
        // Order only by date descending to avoid needing a composite index for now.
        // The ideal solution is to create the composite index in Firestore.
        const q = query(attendanceCol, orderBy('date', 'desc'));
        const attendanceSnapshot: QuerySnapshot<DocumentData> = await getDocs(q);

        const attendanceList = attendanceSnapshot.docs.map(doc => {
            const data = doc.data();

            // Ensure date is in YYYY-MM-DD format, handle potential Timestamp
            let dateString = data.date;
             if (data.date instanceof Timestamp) {
                 dateString = format(data.date.toDate(), 'yyyy-MM-dd');
            } else if (data.date instanceof Date) {
                 dateString = format(data.date, 'yyyy-MM-dd');
            } else if (typeof data.date === 'string' && data.date.includes('T')) {
                // Handle ISO string dates if they somehow occur
                 try {
                     dateString = format(new Date(data.date), 'yyyy-MM-dd');
                 } catch {
                     dateString = 'Invalid Date'; // Fallback
                 }
            } else if (typeof dateString !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
                 console.warn(`Invalid date format found for record ${doc.id}:`, data.date);
                 dateString = 'Invalid Date'; // Fallback for clearly invalid formats
            }


            const recordedAtString = formatTimestamp(data.recordedAt);

            return {
                id: doc.id,
                date: dateString,
                classId: data.classId || 'N/A',
                className: data.className || 'N/A',
                childId: data.childId || 'N/A',
                childName: data.childName || 'N/A',
                clientId: data.clientId || 'N/A',
                recordedAt: recordedAtString, // Pass serialized timestamp
            } satisfies AttendanceRecord;
        });
        return { data: attendanceList, error: null };
    } catch (error: any) {
        console.error("Error fetching attendance records:", error);
         if (error.code === 'permission-denied') {
            return { data: [], error: "Немає дозволу на читання даних відвідуваності." };
        }
        if (error.code === 'unauthenticated') {
             return { data: [], error: "Помилка автентифікації. Потрібно ввійти." };
        }
        if (error.code === 'failed-precondition' && error.message.includes('index')) {
             // This specific error code often means a required index is missing.
             return { data: [], error: "Помилка бази даних: відсутній необхідний індекс для сортування. Будь ласка, створіть індекс у консолі Firebase (посилання може бути у консолі помилок)." };
        }
        if (error.code === 'invalid-argument' && error.message.includes('index')) {
             return { data: [], error: "Помилка бази даних: відсутній необхідний індекс для сортування. Перевірте консоль Firebase." };
        }
        return { data: [], error: "Не вдалося завантажити дані відвідуваності. Спробуйте оновити сторінку." };
    }
}

// Fetch available classes for filtering dropdown
async function getAvailableClasses(): Promise<Pick<Class, 'id' | 'title'>[]> {
    if (!db) return [];
    try {
        const classesCol = collection(db, 'classes');
        const q = query(classesCol, orderBy('title'));
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ id: doc.id, title: doc.data().title }));
    } catch (error) {
        console.error("Error fetching available classes:", error);
        return [];
    }
}


export default async function AttendancePage() {
  const { data: attendanceRecords, error } = await getAttendanceRecords();
  const availableClasses = await getAvailableClasses();
  const dbConnectionFailed = !db;
  const isDataEmpty = !error && attendanceRecords.length === 0;

   const renderContent = () => {
         if (dbConnectionFailed) {
            return (
                <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Помилка конфігурації</AlertTitle>
                    <AlertDescription>
                        Не вдалося підключитися до бази даних. Перевірте конфігурацію Firebase.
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
        // Don't show "No data" immediately, wait for records to load
        // if (isDataEmpty && !error) {
        //      return (
        //          <Alert variant="default" className="border-yellow-500/50 text-yellow-700 dark:border-yellow-500 [&>svg]:text-yellow-700">
        //             <UserCheck className="h-4 w-4" />
        //             <AlertTitle>Немає даних</AlertTitle>
        //             <AlertDescription>Ще не записано жодної відвідуваності. Натисніть "Відмітити відвідуваність", щоб почати.</AlertDescription>
        //          </Alert>
        //      );
        // }

        // Always render the table, it will show "No data" message internally if needed
        // Pass attendanceRecords and availableClasses to the table
        return <AttendanceDataTable columns={columns} data={attendanceRecords} availableClasses={availableClasses} />;

        // Fallback loading state (less likely needed if table handles empty state)
        // if (!error && attendanceRecords.length === 0) {
        //    return <Loading message="Завантаження записів відвідуваності..."/>;
        // }

        // return <Loading />; // Default fallback
    }

   return (
    <div className="container mx-auto py-10">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Відвідуваність</h1>
        <AddAttendanceDialog />
      </div>
       {renderContent()}
    </div>
  );
};
