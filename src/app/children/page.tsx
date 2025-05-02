import { ChildrenDataTable } from './_components/children-data-table';
import { columns } from './_components/columns';
import { AddChildDialog } from './_components/add-child-dialog';
import { format } from 'date-fns'; // For formatting dates

// Mock data for demonstration - Replace with actual data fetching later
const mockChildren = [
  {
    id: "c1",
    firstName: "Billy",
    dob: new Date(2020, 5, 15), // Year, Month (0-indexed), Day
    comment: "Loves dinosaurs",
    parentCount: 1, // Example derived data
  },
  {
    id: "c2",
    firstName: "Mia",
    dob: new Date(2021, 8, 2),
    comment: "Allergic to nuts",
     parentCount: 2,
  },
   {
    id: "c3",
    firstName: "Leo",
    dob: new Date(2019, 11, 25),
    comment: null,
     parentCount: 1,
  },
  // Add more mock children as needed
];

async function getChildren() {
  // TODO: Replace with actual data fetching logic (e.g., from Firebase)
  await new Promise(resolve => setTimeout(resolve, 500));
  return mockChildren;
}

export default async function ChildrenPage() {
  const children = await getChildren();

   // Format data for the table, especially the date
   const formattedChildren = children.map(child => ({
    ...child,
    dob: format(child.dob, 'PPP'), // Format date as 'MMM d, yyyy' (e.g., Jun 15, 2020)
    // Add any other transformations if needed
  }));

  return (
    <div className="container mx-auto py-10">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Children</h1>
         <AddChildDialog />
      </div>
       <ChildrenDataTable columns={columns} data={formattedChildren} />
    </div>
  );
}
