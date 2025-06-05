// src/app/teachers/page.tsx
import {
  collection,
  getDocs,
  query,
  orderBy,
  Timestamp,
  QuerySnapshot,
  DocumentData
} from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { TeachersDataTable } from './_components/teachers-data-table';
import { columns } from './_components/columns';
import { AddTeacherDialog } from './_components/add-teacher-dialog';
import type { Teacher } from './types'; // Import base Teacher type
import { TeacherClassReferenceInput } from '@/lib/validators'; // Import reference input type
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertTriangle, UserCog } from 'lucide-react';
import { Loading } from '@/components/ui/loading';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: "Teachers - MAK Club",
};

// Helper to safely convert Firestore Timestamp or Date to ISO string or return undefined
const formatTimestamp = (value: Timestamp | Date | string | undefined | null): string | undefined => {
    // ... (keep existing formatTimestamp function)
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

// Helper to process assigned classes references array - Store only class IDs and filter invalid ones
const processAssignedClasses = (assignedClassesData: any[] | undefined): TeacherClassReferenceInput[] => {
    if (!assignedClassesData || !Array.isArray(assignedClassesData)) {
        return [];
    }
    // Map to the reference input type (classId only) and filter out invalid ones
    return assignedClassesData
        .map((classRef: any) => ({
            classId: classRef?.classId || '', // Ensure classId exists, default to empty string if not
        }))
        .filter(ref => typeof ref.classId === 'string' && ref.classId.trim() !== ''); // Filter out invalid refs
};

async function getTeachers(): Promise<{ data: Teacher[], error: string | null }> {
    if (!db) {
        console.error("Firestore database instance is not available in getTeachers.");
        return { data: [], error: "Could not connect to the database." };
    }
    try {
        const teachersCol = collection(db, 'teachers');
        const q = query(teachersCol, orderBy('lastName', 'asc'));
        const teachersSnapshot: QuerySnapshot<DocumentData> = await getDocs(q);

        const teachersList = teachersSnapshot.docs.map(doc => {
            const data = doc.data();

            const createdAtString = formatTimestamp(data.createdAt);
            const updatedAtString = formatTimestamp(data.updatedAt);
            // Process assignedClasses to store only valid IDs
            const assignedClassesArray = processAssignedClasses(data.assignedClasses);

            // Construct the Teacher object with only IDs for references
            return {
                id: doc.id,
                firstName: data.firstName || 'N/A',
                lastName: data.lastName || 'N/A',
                phone: data.phone || '',
                email: data.email || '',
                assignedClasses: assignedClassesArray, // Array of TeacherClassReferenceInput (filtered)
                createdAt: createdAtString,
                updatedAt: updatedAtString,
            } satisfies Teacher; // Use satisfies with the correct Teacher type definition
        });
        return { data: teachersList, error: null };
    } catch (error: any) {
        console.error("Error fetching teachers:", error);
        // More specific error messages
        if (error.code === 'permission-denied' || error.message?.includes('permission-denied') || error.message?.includes('Permission denied')) {
            return { data: [], error: "Access denied. Check Firestore security rules or your account status." };
        }
        if (error.code === 'unauthenticated') {
             return { data: [], error: "Authentication error. You need to be logged in." };
        }
        if (error.code === 'invalid-argument' && error.message.includes('index')) {
             return { data: [], error: "Database error: a required index for sorting is missing. Check Firebase console." };
        }
        return { data: [], error: "Could not load teacher data. Please try refreshing the page." };
    }
}

export default async function TeachersPage() {
  // REMINDER: Ensure Firestore security rules allow authenticated and approved users
  // to read the 'teachers' collection.
  const { data: teachers, error } = await getTeachers();
  const dbConnectionFailed = !db;
  const isDataEmpty = !error && teachers.length === 0;

   const renderContent = () => {
         if (dbConnectionFailed) {
            return (
                <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Configuration Error</AlertTitle>
                    <AlertDescription>
                        Could not connect to the database. Please check Firebase configuration.
                    </AlertDescription>
                </Alert>
            );
        }
        if (error) {
             return (
                 <Alert variant="destructive">
                     <AlertTriangle className="h-4 w-4" />
                     <AlertTitle>Error Loading Data</AlertTitle>
                     <AlertDescription>{error}</AlertDescription>
                 </Alert>
             );
         }
         if (isDataEmpty && !error) {
             return (
                 <Alert variant="default" className="border-yellow-500/50 text-yellow-700 dark:border-yellow-500 [&>svg]:text-yellow-700">
                    <UserCog className="h-4 w-4" />
                    <AlertTitle>No Data</AlertTitle>
                    <AlertDescription>No teachers have been added yet. Click "Add Teacher" to get started.</AlertDescription>
                 </Alert>
             );
        }
        if (teachers.length > 0) {
            return <TeachersDataTable columns={columns} data={teachers} />;
        }
         if (!error && !isDataEmpty && teachers.length === 0) {
            return <Loading message="Loading teachers..."/>;
         }

         return <Loading />; // Default fallback
    }

   return (
    <div className="container mx-auto py-10">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Teachers</h1>
        <AddTeacherDialog />
      </div>
       {renderContent()}
    </div>
  );
};
