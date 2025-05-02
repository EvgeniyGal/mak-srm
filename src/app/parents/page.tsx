import { ParentsDataTable } from './_components/parents-data-table';
import { columns } from './_components/columns';
import { AddParentDialog } from './_components/add-parent-dialog';

// Mock data for demonstration - Replace with actual data fetching later
const mockParents = [
  {
    id: "1",
    firstName: "John",
    lastName: "Doe",
    phone: "123-456-7890",
    email: "john.doe@example.com",
    comment: "First parent",
    childrenCount: 2, // Example derived data
  },
    {
    id: "2",
    firstName: "Jane",
    lastName: "Smith",
    phone: "987-654-3210",
    email: "jane.smith@example.com",
    comment: "",
     childrenCount: 1,
  },
  // Add more mock parents as needed
];

async function getParents() {
  // TODO: Replace with actual data fetching logic (e.g., from Firebase)
  // For now, we return mock data after a short delay to simulate network latency
  await new Promise(resolve => setTimeout(resolve, 500));
  return mockParents;
}


export default async function ParentsPage() {
  const parents = await getParents();

  // Map data to match column expectations if needed
  const formattedParents = parents.map(p => ({
    ...p,
    // Add any transformations if your data structure differs from column defs
  }));


  return (
    <div className="container mx-auto py-10">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Parents</h1>
         <AddParentDialog />
      </div>
      <ParentsDataTable columns={columns} data={formattedParents} />
    </div>
  );
}
