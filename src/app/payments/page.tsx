// src/app/payments/page.tsx
import {
  collection,
  getDocs,
  query,
  orderBy,
  Timestamp,
  QuerySnapshot,
  DocumentData,
} from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { PaymentsDataTable } from './_components/payments-data-table';
import { columns } from './_components/columns';
import { AddPaymentDialog } from './_components/add-payment-dialog';
import type { PaymentRecord } from './types';
import type { Class } from '@/app/classes/types';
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
    if (!value) return undefined;
    try {
      let date: Date | null = null;
      if (value instanceof Timestamp) {
        date = value.toDate();
      } else if (value instanceof Date) {
        date = value;
      } else if (typeof value === 'string') {
        date = new Date(value);
        if (isNaN(date.getTime())) date = null;
      }
      return date?.toISOString();
    } catch (e) {
      console.error("Error converting timestamp/date:", e);
      return undefined;
    }
};

async function getPaymentRecords(): Promise<{ data: PaymentRecord[], error: string | null }> {
    if (!db) {
        console.error("Firestore database instance is not available in getPaymentRecords.");
        return { data: [], error: "Не вдалося підключитися до бази даних." };
    }
    try {
        const paymentsCol = collection(db, 'payments');
        const q = query(paymentsCol, orderBy('paymentDate', 'desc')); // Order by payment date
        const paymentsSnapshot: QuerySnapshot<DocumentData> = await getDocs(q);

        const paymentsList = paymentsSnapshot.docs.map(doc => {
            const data = doc.data();

            // Ensure paymentDate is a valid YYYY-MM-DD string
            let paymentDateString = data.paymentDate;
            if (data.paymentDate instanceof Timestamp) {
                 paymentDateString = format(data.paymentDate.toDate(), 'yyyy-MM-dd');
            } else if (data.paymentDate instanceof Date) {
                 paymentDateString = format(data.paymentDate, 'yyyy-MM-dd');
            } else if (typeof data.paymentDate === 'string' && data.paymentDate.includes('T')) {
                 try {
                     paymentDateString = format(new Date(data.paymentDate), 'yyyy-MM-dd');
                 } catch { paymentDateString = 'Invalid Date'; }
            } else if (typeof paymentDateString !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(paymentDateString)) {
                 console.warn(`Invalid paymentDate format found for record ${doc.id}:`, data.paymentDate);
                 paymentDateString = 'Invalid Date';
            }

            const recordedAtString = formatTimestamp(data.recordedAt);

            return {
                id: doc.id,
                paymentDate: paymentDateString,
                classId: data.classId || 'N/A',
                className: data.className || 'N/A',
                childId: data.childId || 'N/A',
                childName: data.childName || 'N/A',
                clientId: data.clientId || 'N/A',
                clientFirstName: data.clientFirstName || 'Н/Д',
                clientLastName: data.clientLastName || '',
                amount: typeof data.amount === 'number' ? data.amount : 0,
                recordedAt: recordedAtString,
            } satisfies PaymentRecord;
        });
        return { data: paymentsList, error: null };
    } catch (error: any) {
        console.error("Error fetching payment records:", error);
         if (error.code === 'permission-denied') {
            return { data: [], error: "Немає дозволу на читання даних платежів." };
        }
        if (error.code === 'unauthenticated') {
             return { data: [], error: "Помилка автентифікації. Потрібно ввійти." };
        }
        if ((error.code === 'failed-precondition' || error.code === 'invalid-argument') && error.message.includes('index')) {
             return { data: [], error: "Помилка бази даних: відсутній необхідний індекс для сортування платежів. Будь ласка, створіть індекс у консолі Firebase." };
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
         if (isDataEmpty && !error) {
             return (
                 <Alert variant="default" className="border-yellow-500/50 text-yellow-700 dark:border-yellow-500 [&>svg]:text-yellow-700">
                    <CreditCard className="h-4 w-4" />
                    <AlertTitle>Немає даних</AlertTitle>
                    <AlertDescription>Ще не додано жодного платежу. Натисніть "Додати платіж", щоб почати.</AlertDescription>
                 </Alert>
             );
        }
        if (paymentRecords.length > 0) {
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
