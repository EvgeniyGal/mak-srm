// src/app/payments/page.tsx
import {
  collection,
  getDocs,
  query,
  orderBy,
  Timestamp,
  QuerySnapshot,
  DocumentData,
  where,
  doc,
  getDoc,
} from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { PaymentsDataTable } from './_components/payments-data-table';
import { columns } from './_components/columns';
import { AddPaymentDialog } from './_components/add-payment-dialog';
import type { PaymentRecord, PaymentRecordWithDetails } from './types'; // Import updated types
import type { Class } from '@/app/classes/types';
import type { Client, Child } from '@/app/clients/types'; // Import Client/Child types
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertTriangle, CreditCard } from 'lucide-react';
import { Loading } from '@/components/ui/loading';
import { Metadata } from 'next';
import { format } from 'date-fns';

export const metadata: Metadata = {
  title: "Платежі - МАК клуб",
};

// Helper to safely convert Firestore Timestamp or Date to ISO string or return undefined
const formatTimestamp = (value: Timestamp | Date | string | undefined | null): string | undefined => {
    // ... (keep existing formatTimestamp function)
    if (!value) return undefined;
    try {
      let date: Date | null = null;
      if (value instanceof Timestamp) { date = value.toDate(); }
      else if (value instanceof Date) { date = value; }
      else if (typeof value === 'string') {
        date = new Date(value);
        if (isNaN(date.getTime())) date = null;
      }
      return date?.toISOString();
    } catch (e) {
      console.error("Error converting timestamp/date:", e);
      return undefined;
    }
};

// Helper to fetch multiple documents efficiently (can be moved to a utils file)
async function fetchDocsByIds<T>(collectionName: string, ids: string[]): Promise<Map<string, T>> {
    const dataMap = new Map<string, T>();
    if (!db || ids.length === 0) return dataMap;
    const uniqueIds = [...new Set(ids)]; // Ensure unique IDs

    const chunkSize = 30;
    for (let i = 0; i < uniqueIds.length; i += chunkSize) {
        const chunkIds = uniqueIds.slice(i, i + chunkSize);
        if (chunkIds.length > 0) {
            const q = query(collection(db, collectionName), where('__name__', 'in', chunkIds));
            try {
                const snapshot = await getDocs(q);
                snapshot.forEach(doc => {
                    dataMap.set(doc.id, { id: doc.id, ...doc.data() } as T);
                });
            } catch (error) {
                console.error(`Error fetching ${collectionName} chunk:`, error);
            }
        }
    }
    return dataMap;
}

async function getPaymentRecords(): Promise<{ data: PaymentRecordWithDetails[], error: string | null }> {
    if (!db) {
        console.error("Firestore database instance is not available in getPaymentRecords.");
        return { data: [], error: "Не вдалося підключитися до бази даних." };
    }
    try {
        const paymentsCol = collection(db, 'payments');
        const q = query(paymentsCol, orderBy('paymentDate', 'desc'), orderBy('recordedAt', 'desc')); // Added recordedAt
        const paymentsSnapshot: QuerySnapshot<DocumentData> = await getDocs(q);

        const rawPaymentRecords = paymentsSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as PaymentRecord)); // This now only contains IDs

        // --- Batch fetch related data ---
        const clientIds = rawPaymentRecords.map(r => r.clientId);
        const classIds = rawPaymentRecords.map(r => r.classId);
        // Child IDs are also needed if name isn't directly stored
        const childIds = rawPaymentRecords.map(r => r.childId);

        const clientsMap = await fetchDocsByIds<Client>('clients', clientIds);
        const classesMap = await fetchDocsByIds<Class>('classes', classIds);
        // No separate children collection, get child info from clientMap

        // --- Combine data ---
        const paymentsListWithDetails: PaymentRecordWithDetails[] = rawPaymentRecords.map(record => {
            const client = clientsMap.get(record.clientId);
            const classInfo = classesMap.get(record.classId);
            const child = client?.children?.find(c => c.id === record.childId);

            let paymentDateString = record.paymentDate;
             if (record.paymentDate instanceof Timestamp) { paymentDateString = format(record.paymentDate.toDate(), 'yyyy-MM-dd'); }
             else if (record.paymentDate instanceof Date) { paymentDateString = format(record.paymentDate, 'yyyy-MM-dd'); }
             else if (typeof record.paymentDate === 'string' && record.paymentDate.includes('T')) {
                 try { paymentDateString = format(new Date(record.paymentDate), 'yyyy-MM-dd'); } catch { paymentDateString = 'Invalid Date'; }
             } else if (typeof paymentDateString !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(paymentDateString)) {
                 console.warn(`Invalid paymentDate format for record ${record.id}:`, record.paymentDate);
                 paymentDateString = 'Invalid Date';
             }

            const recordedAtString = formatTimestamp(record.recordedAt);

            return {
                id: record.id,
                paymentDate: paymentDateString,
                classId: record.classId,
                className: classInfo?.title || 'Невідоме заняття',
                childId: record.childId,
                childName: child?.firstName || 'Невідома дитина',
                clientId: record.clientId,
                clientFirstName: client?.firstName || 'Невідомий',
                clientLastName: client?.lastName || 'Клієнт',
                amount: typeof record.amount === 'number' ? record.amount : 0,
                recordedAt: recordedAtString, // Pass as string
            };
        });

        return { data: paymentsListWithDetails, error: null };
    } catch (error: any) {
        console.error("Error fetching payment records:", error);
         if (error.code === 'permission-denied' || error.code === 'unauthenticated') {
            return { data: [], error: "Немає дозволу на читання даних платежів." };
        }
        if ((error.code === 'failed-precondition' || error.code === 'invalid-argument') && error.message.includes('index')) {
             return { data: [], error: "Помилка бази даних: відсутній необхідний індекс для сортування платежів (по полях 'paymentDate' та 'recordedAt'). Будь ласка, створіть індекс у консолі Firebase." };
        }
        return { data: [], error: "Не вдалося завантажити дані платежів. Спробуйте оновити сторінку." };
    }
}

// Fetch available classes for filtering dropdown (reused function)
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


export default async function PaymentsPage() {
  const { data: paymentRecords, error } = await getPaymentRecords();
  const availableClasses = await getAvailableClasses();
  const dbConnectionFailed = !db;
  const isDataEmpty = !error && paymentRecords.length === 0;

   const renderContent = () => {
         if (dbConnectionFailed) {
            return ( /* Error Alert */ <Alert variant="destructive"><AlertTriangle className="h-4 w-4" /><AlertTitle>Помилка конфігурації</AlertTitle><AlertDescription>Не вдалося підключитися до бази даних...</AlertDescription></Alert>);
        }
        if (error) {
             return ( /* Error Alert */ <Alert variant="destructive"><AlertTriangle className="h-4 w-4" /><AlertTitle>Помилка завантаження даних</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>);
         }
         if (isDataEmpty && !error) {
             return ( /* No Data Alert */ <Alert variant="default" className="..."><CreditCard className="h-4 w-4" /><AlertTitle>Немає даних</AlertTitle><AlertDescription>Ще не додано жодного платежу...</AlertDescription></Alert>);
        }
        if (paymentRecords.length > 0) {
            // Pass the data with details to the DataTable
            return <PaymentsDataTable columns={columns} data={paymentRecords} availableClasses={availableClasses} />;
        }
         if (!error && !isDataEmpty && paymentRecords.length === 0) {
            return <Loading message="Завантаження платежів..."/>;
         }

         return <Loading />; // Default fallback
    }

   return (
    <div className="container mx-auto py-10">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Платежі</h1>
        <AddPaymentDialog />
      </div>
       {renderContent()}
    </div>
  );
};