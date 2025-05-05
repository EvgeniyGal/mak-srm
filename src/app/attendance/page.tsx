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
  doc
} from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { AttendanceDataTable } from './_components/attendance-data-table';
import { columns } from './_components/columns';
import { AddAttendanceDialog } from './_components/add-attendance-dialog';
import type { AttendanceRecord } from './types';
import type { Class } from '@/app/classes/types';
import type { Client } from '@/app/clients/types'; // Import Client type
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
        // Fetch all clients first to avoid multiple reads inside the loop
        const clientsMap = new Map<string, Pick<Client, 'firstName' | 'lastName'>>();
        const clientsCol = collection(db, 'clients');
        const clientsSnapshot = await getDocs(clientsCol);
        clientsSnapshot.forEach(doc => {
            const data = doc.data() as Client;
            clientsMap.set(doc.id, { firstName: data.firstName, lastName: data.lastName });
        });


        const attendanceCol = collection(db, 'attendance');
        const q = query(attendanceCol, orderBy('date', 'desc'));
        const attendanceSnapshot: QuerySnapshot<DocumentData> = await getDocs(q);

        const attendanceList = attendanceSnapshot.docs.map(doc => {
            const data = doc.data();

            let dateString = data.date;
             if (data.date instanceof Timestamp) {
                 dateString = format(data.date.toDate(), 'yyyy-MM-dd');
            } else if (data.date instanceof Date) {
                 dateString = format(data.date, 'yyyy-MM-dd');
            } else if (typeof data.date === 'string' && data.date.includes('T')) {
                 try {
                     dateString = format(new Date(data.date), 'yyyy-MM-dd');
                 } catch {
                     dateString = 'Invalid Date';
                 }
            } else if (typeof dateString !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
                 console.warn(`Invalid date format found for record ${doc.id}:`, data.date);
                 dateString = 'Invalid Date';
            }

            const recordedAtString = formatTimestamp(data.recordedAt);

            // Get client names from the map
            const clientInfo = clientsMap.get(data.clientId) || { firstName: 'Н/Д', lastName: '' };

            return {
                id: doc.id,
                date: dateString,
                classId: data.classId || 'N/A',
                className: data.className || 'N/A',
                childId: data.childId || 'N/A',
                childName: data.childName || 'N/A',
                clientId: data.clientId || 'N/A',
                clientFirstName: clientInfo.firstName, // Add client first name
                clientLastName: clientInfo.lastName, // Add client last name
                recordedAt: recordedAtString,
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
        if ((error.code === 'failed-precondition' || error.code === 'invalid-argument') && error.message.includes('index')) {
             return { data: [], error: "Помилка бази даних: відсутній необхідний індекс для сортування. Будь ласка, створіть індекс у консолі Firebase (посилання може бути у консолі помилок)." };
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
