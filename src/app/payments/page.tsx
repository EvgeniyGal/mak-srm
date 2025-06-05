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
import { enUS } from 'date-fns/locale'; // Import English locale

export const metadata: Metadata = {
  title: "Payments - MAK Club", // Translated
};

// Helper to safely convert Firestore Timestamp or Date to ISO string or return undefined
const formatTimestamp = (value: Timestamp | Date | string | undefined | null): string | undefined => {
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
    const uniqueValidIds = [...new Set(ids)].filter(id => typeof id === 'string' && id.trim() !== '');


    const chunkSize = 30;
    for (let i = 0; i < uniqueValidIds.length; i += chunkSize) {
        const chunkIds = uniqueValidIds.slice(i, i + chunkSize);
        if (chunkIds.length > 0) {
            const q = query(collection(db, collectionName), where('__name__', 'in', chunkIds));
            try {
                const snapshot = await getDocs(q);
                snapshot.forEach(doc => {
                    dataMap.set(doc.id, { id: doc.id, ...doc.data() } as T);
                });
            } catch (error: any) {
                console.error(`Error fetching ${collectionName} chunk:`, error);
                 if (error.code === 'permission-denied') {
                     throw new Error(`Permission denied while fetching ${collectionName}. Check Firestore rules.`);
                 }
            }
        }
    }
    return dataMap;
}

async function getPaymentRecords(): Promise<{ data: PaymentRecordWithDetails[], error: string | null }> {
    if (!db) {
        console.error("Firestore database instance is not available in getPaymentRecords.");
        return { data: [], error: "Could not connect to the database." }; // Translated
    }
    try {
        const paymentsCol = collection(db, 'payments');
        const q = query(paymentsCol, orderBy('paymentDate', 'desc'), orderBy('recordedAt', 'desc'));
        const paymentsSnapshot: QuerySnapshot<DocumentData> = await getDocs(q);

        const rawPaymentRecords = paymentsSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as PaymentRecord));

        const [clientsMap, classesMap] = await Promise.all([
            fetchDocsByIds<Client>('clients', rawPaymentRecords.map(r => r.clientId)),
            fetchDocsByIds<Class>('classes', rawPaymentRecords.map(r => r.classId))
        ]);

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
                className: classInfo?.title || 'Unknown Class', // Translated
                childId: record.childId,
                childName: child?.firstName || 'Unknown Child', // Translated
                clientId: record.clientId,
                clientFirstName: client?.firstName || 'Unknown', // Translated
                clientLastName: client?.lastName || 'Client', // Translated
                amount: typeof record.amount === 'number' ? record.amount : 0,
                recordedAt: recordedAtString,
            };
        });

        return { data: paymentsListWithDetails, error: null };
    } catch (error: any) {
        console.error("Error fetching payment records:", error);
        if (error.code === 'permission-denied' || error.message?.includes('permission-denied') || error.message?.includes('Permission denied')) {
            return { data: [], error: "Access denied. Check Firestore security rules or your account status." }; // Translated
        }
        if (error.code === 'unauthenticated') {
             return { data: [], error: "Authentication error. You need to be logged in." }; // Translated
         }
        if ((error.code === 'failed-precondition' || error.code === 'invalid-argument') && error.message.includes('index')) {
             return { data: [], error: "Database error: a required index for sorting payments (on 'paymentDate' and 'recordedAt') is missing. Please create the index in the Firebase console." }; // Translated
        }
        return { data: [], error: "Could not load payment data. Please try refreshing the page." }; // Translated
    }
}

async function getAvailableClasses(): Promise<Pick<Class, 'id' | 'title'>[]> {
    if (!db) return [];
    try {
        const classesCol = collection(db, 'classes');
        const q = query(classesCol, orderBy('title'));
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ id: doc.id, title: doc.data().title }));
    } catch (error: any) {
        console.error("Error fetching available classes:", error);
        if (error.code === 'permission-denied') {
            console.error("Permission denied fetching available classes. Check Firestore rules.");
        }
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
            return ( <Alert variant="destructive"><AlertTriangle className="h-4 w-4" /><AlertTitle>Configuration Error</AlertTitle><AlertDescription>Could not connect to the database. Please check Firebase configuration.</AlertDescription></Alert>); // Translated
        }
        if (error) {
             return ( <Alert variant="destructive"><AlertTriangle className="h-4 w-4" /><AlertTitle>Error Loading Data</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>); // Translated
         }
         if (isDataEmpty && !error) {
             return ( <Alert variant="default" className="border-yellow-500/50 text-yellow-700 dark:border-yellow-500 [&>svg]:text-yellow-700"><CreditCard className="h-4 w-4" /><AlertTitle>No Data</AlertTitle><AlertDescription>No payments have been added yet. Click "Add Payment" to get started.</AlertDescription></Alert>); // Translated
        }
        if (paymentRecords.length > 0) {
            return <PaymentsDataTable columns={columns} data={paymentRecords} availableClasses={availableClasses} />;
        }
         if (!error && !isDataEmpty && paymentRecords.length === 0) {
            return <Loading message="Loading payments..."/>; // Translated
         }

         return <Loading message="Loading..."/>; // Translated
    }

   return (
    <div className="container mx-auto py-10">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Payments</h1> {/* Translated */}
        <AddPaymentDialog />
      </div>
       {renderContent()}
    </div>
  );
};
