import {
  collection,
  getDocs,
  query,
  orderBy,
  Firestore,
  QuerySnapshot,
  DocumentData,
} from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { ParentsDataTable } from './_components/parents-data-table';
import { columns } from './_components/columns';
import { AddParentDialog } from './_components/add-parent-dialog';
import type { Parent } from './types'; // Correctly import Parent
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertTriangle } from 'lucide-react';
import { Loading } from '@/components/ui/loading';
import { GetServerSideProps } from 'next';

interface ParentsPageProps {
  parents: Parent[] | null;
  dbConnectionFailed: boolean;
  error: string | null;
}
export const getServerSideProps: GetServerSideProps<ParentsPageProps> = async () => {
  let parents: Parent[] | null = null;
  let dbConnectionFailed = false;
  let error: string | null = null;
  if (db) {
    try {
      const parentsCol = collection(db, 'parents');
      const q = query(parentsCol, orderBy('name', 'asc'));
      const parentSnapshot: QuerySnapshot<DocumentData> = await getDocs(q);
      parents = parentSnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          id: doc.id,
          name: data.name || '',
        } as Parent;
      });
    } catch (e: any) {
      console.error('Error fetching parents:', e);
      error = 'Failed to load parents.';
    }
  } else {
    console.error('Firestore database instance is not available.');
    dbConnectionFailed = true;
    error =
      'Не вдалося підключитися до бази даних. Перевірте конфігурацію Firebase.';
  }
  return { props: { parents, dbConnectionFailed, error } };
};
export default function ParentsPage({
  parents,
  dbConnectionFailed,
  error,
}: ParentsPageProps) {
  if (dbConnectionFailed || error) {
    return (
      <div className="container mx-auto py-10">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Батьки</h1>
          <AddParentDialog />
        </div>
        {error ? (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Помилка конфігурації або завантаження даних</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : <Loading />}
      </div>
    );
  }

  // No need to format further if getParents returns the correct type
  // const formattedParents = parents.map(p => ({ ...p }));

   return (
    <div className="container mx-auto py-10">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Батьки</h1>
        <AddParentDialog />
      </div>
      <ParentsDataTable columns={columns} data={parents} />
    </div>
  );
};
