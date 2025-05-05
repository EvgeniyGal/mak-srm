// src/app/attendance/page.tsx
import {
  collection,
  getDocs,
  query,
  orderBy,
  Timestamp,
  QuerySnapshot,
  DocumentData,
  getDoc,
  doc,
  where,
  QueryDocumentSnapshot,
} from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { AttendanceDataTable } from './_components/attendance-data-table';
import { columns } from './_components/columns';
import { AddAttendanceDialog } from './_components/add-attendance-dialog';
import type { AttendanceRecord, AttendanceRecordWithDetails } from './types';
import type { Class } from '@/app/classes/types';
import type { Client, Child } from '@/app/clients/types'; // Import Client type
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

// Helper to fetch multiple documents efficiently
async function fetchDocsByIds<T>(collectionName: string, ids: string[]): Promise<Map<string, T>> {
    const dataMap = new Map<string, T>();
    if (!db || ids.length === 0) return dataMap;

    // Firestore 'in' query limit is 30 items per query as of latest docs
    const chunkSize = 30;
    for (let i = 0; i < ids.length; i += chunkSize) {
        const chunkIds = ids.slice(i, i + chunkSize);
        if (chunkIds.length > 0) {
            const q = query(collection(db, collectionName), where('__name__', 'in', chunkIds));
            try {
                const snapshot = await getDocs(q);
                snapshot.forEach(doc => {
                    dataMap.set(doc.id, { id: doc.id, ...doc.data() } as T);
                });
            } catch (error) {
                console.error(`Error fetching ${collectionName} chunk:`, error);
                // Handle error as needed, maybe return partial map or throw
            }
        }
    }
    return dataMap;
}


async function getAttendanceRecords(): Promise<{ data: AttendanceRecordWithDetails[], error: string | null }> {
    if (!db) {
        console.error("Firestore database instance is not available in getAttendanceRecords.");
        return { data: [], error: "Не вдалося підключитися до бази даних." };
    }
    try {
        const attendanceCol = collection(db, 'attendance');
        // Query requires an index on date (asc) and recordedAt (asc)
        const q = query(attendanceCol, orderBy('date', 'asc'), orderBy('recordedAt', 'asc'));
        const attendanceSnapshot: QuerySnapshot<DocumentData> = await getDocs(q);

        const rawAttendanceRecords = attendanceSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as AttendanceRecord));

        // --- Batch fetch related data ---
        const clientIds = [...new Set(rawAttendanceRecords.map(r => r.clientId))];
        const classIds = [...new Set(rawAttendanceRecords.map(r => r.classId))];
        // We need client data to find the specific child name within the client's children array
        const childIds = [...new Set(rawAttendanceRecords.map(r => r.childId))]; // Keep childIds for potential direct lookup if needed, though name is in Client

        const clientsMap = await fetchDocsByIds<Client>('clients', clientIds);
        const classesMap = await fetchDocsByIds<Class>('classes', classIds);
        // No separate 'children' collection, names are in the Client doc

        // --- Combine data ---
        const attendanceListWithDetails: AttendanceRecordWithDetails[] = rawAttendanceRecords.map(record => {
            const client = clientsMap.get(record.clientId);
            const classInfo = classesMap.get(record.classId);

             // Find the specific child within the client's children array
            const child = client?.children?.find(c => c.id === record.childId);

            let dateString = record.date;
             if (record.date instanceof Timestamp) {
                 dateString = format(record.date.toDate(), 'yyyy-MM-dd');
            } else if (record.date instanceof Date) {
                 dateString = format(record.date, 'yyyy-MM-dd');
            } else if (typeof record.date === 'string' && record.date.includes('T')) {
                 try { dateString = format(new Date(record.date), 'yyyy-MM-dd'); } catch { dateString = 'Invalid Date'; }
            } else if (typeof dateString !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
                 console.warn(`Invalid date format for record ${record.id}:`, record.date);
                 dateString = 'Invalid Date';
            }

            const recordedAtString = formatTimestamp(record.recordedAt);

            return {
                id: record.id,
                date: dateString,
                classId: record.classId,
                className: classInfo?.title || 'Невідоме заняття',
                childId: record.childId,
                childName: child?.firstName || 'Невідома дитина', // Get name from client's children array
                clientId: record.clientId,
                clientFirstName: client?.firstName || 'Невідомий',
                clientLastName: client?.lastName || 'Клієнт',
                recordedAt: recordedAtString,
            };
        });

        // Since the query is now ascending, reverse the results to show newest first in the UI
        attendanceListWithDetails.reverse();

        return { data: attendanceListWithDetails, error: null };
    } catch (error: any) {
        console.error("Error fetching attendance records:", error);
         if (error.code === 'permission-denied' || error.code === 'unauthenticated') {
            return { data: [], error: "Немає дозволу на читання даних відвідуваності." };
        }
        // Updated error message to reflect the correct required index (date ASC, recordedAt ASC)
        if ((error.code === 'failed-precondition' || error.code === 'invalid-argument') && error.message.includes('index')) {
             return { data: [], error: "Помилка бази даних: відсутній необхідний індекс для запиту відвідуваності (по полях 'date' (зростання) та 'recordedAt' (зростання)). Будь ласка, створіть індекс у консолі Firebase або перевірте поточний запит." };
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

        // Always render the table, it will show "No data" message internally if needed
        return <AttendanceDataTable columns={columns} data={attendanceRecords} availableClasses={availableClasses} />;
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
