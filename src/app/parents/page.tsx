import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase/config'; // Import db instance
import { ParentsDataTable } from './_components/parents-data-table';
import { columns } from './_components/columns';
import { AddParentDialog } from './_components/add-parent-dialog';
import type { Parent } from './types';

// Fetch data on the server
async function getParents(): Promise<Parent[]> {
  try {
    const parentsCol = collection(db, 'parents');
    const q = query(parentsCol, orderBy('lastName', 'asc'), orderBy('firstName', 'asc')); // Order by last name, then first name
    const parentSnapshot = await getDocs(q);
    const parentsList = parentSnapshot.docs.map(doc => {
        const data = doc.data();
        // Basic transformation, assuming Firestore data matches the Parent type structure
        // Handle potential Firestore Timestamp conversion if necessary
        // For simplicity, assuming direct mapping works for now
        return {
            id: doc.id,
            firstName: data.firstName || '',
            lastName: data.lastName || '',
            phone: data.phone || '',
            email: data.email || null,
            comment: data.comment || null,
            // TODO: Fetch or count children associated with the parent
            childrenCount: data.childrenCount ?? 0, // Placeholder, adjust based on your data model
            childrenIds: data.childrenIds || [],
        } as Parent;
    });
    return parentsList;
  } catch (error) {
    console.error("Error fetching parents:", error);
    return []; // Return empty array on error
  }
}


export default async function ParentsPage() {
  const parents = await getParents();

  // No need to format further if getParents returns the correct type
  // const formattedParents = parents.map(p => ({ ...p }));

  return (
    <div className="container mx-auto py-10">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Батьки</h1>
         <AddParentDialog />
      </div>
       {/* Pass the fetched and correctly typed parents data */}
      <ParentsDataTable columns={columns} data={parents} />
    </div>
  );
}
