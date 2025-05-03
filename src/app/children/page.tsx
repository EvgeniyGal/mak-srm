import { collection, getDocs, query, orderBy, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase/config'; // Import db instance
import { ChildrenDataTable } from './_components/children-data-table';
import { columns } from './_components/columns';
import { AddChildDialog } from './_components/add-child-dialog';
import { format } from 'date-fns';
import { uk } from 'date-fns/locale';
import type { Child } from './types';

async function getChildren(): Promise<Child[]> {
  try {
    const childrenCol = collection(db, 'children');
    const q = query(childrenCol, orderBy('firstName', 'asc')); // Order by first name
    const childrenSnapshot = await getDocs(q);
    const childrenList = childrenSnapshot.docs.map(doc => {
        const data = doc.data();
        // Convert Firestore Timestamp to JavaScript Date object
        const dobDate = data.dob instanceof Timestamp ? data.dob.toDate() : new Date(data.dob);

        return {
            id: doc.id,
            firstName: data.firstName || '',
            dob: dobDate, // Store as Date object
            rawDob: dobDate, // Store raw Date object for editing
            comment: data.comment || null,
            // TODO: Fetch or count parents associated with the child
            parentCount: data.parentCount ?? 0, // Placeholder, adjust based on your data model
            parentIds: data.parentIds || [],
        } as Child;
    });
    return childrenList;
  } catch (error) {
    console.error("Error fetching children:", error);
    return []; // Return empty array on error
  }
}

export default async function ChildrenPage() {
  const children = await getChildren();

   // Format data for the table, especially the date
   const formattedChildren = children.map(child => ({
    ...child,
    // Format the Date object into a string for display
    dob: format(child.dob, 'PPP', { locale: uk }),
    // rawDob is already a Date object from getChildren
  }));

  return (
    <div className="container mx-auto py-10">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Діти</h1>
         <AddChildDialog />
      </div>
       <ChildrenDataTable columns={columns} data={formattedChildren} />
    </div>
  );
}
