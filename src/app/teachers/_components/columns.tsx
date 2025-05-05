// src/app/teachers/_components/columns.tsx
"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown, MoreHorizontal, Pencil, Trash2, BookCheck } from "lucide-react";
import { useState, useEffect, useCallback } from 'react'; // Import hooks
import { doc, getDoc } from "firebase/firestore"; // Import getDoc
import { db } from "@/lib/firebase/config"; // Import db

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Skeleton } from "@/components/ui/skeleton"; // Import Skeleton

import type { Teacher } from "../types"; // Import base Teacher type
import { TeacherClassReferenceInput } from "@/lib/validators"; // Import reference input type
import type { Class } from "@/app/classes/types"; // Import Class type

import { DeleteTeacherDialog } from "./delete-teacher-dialog";
import { EditTeacherDialog } from "./edit-teacher-dialog";
import { ManageTeacherClassesDialog } from "./manage-teacher-classes-dialog";

// Helper component for the Assigned Classes cell - Fetches titles
const AssignedClassesCell = ({ row }: { row: { original: Teacher } }) => {
  const teacher = row.original;
  const assignedClassRefs = teacher.assignedClasses || []; // Array of TeacherClassReferenceInput (IDs only)
  const [isManageClassesOpen, setIsManageClassesOpen] = useState(false);
  const [classDetails, setClassDetails] = useState<{ title: string; id: string }[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch class titles based on references
  const fetchClassDetails = useCallback(async () => {
    if (!db || assignedClassRefs.length === 0) {
      setClassDetails([]);
      return;
    }
    setIsLoading(true);
    setError(null);
    const details: { title: string; id: string }[] = [];

    try {
      const classPromises = assignedClassRefs
       .filter(ref => ref && typeof ref.classId === 'string' && ref.classId.trim() !== '') // Add safety check for valid classId
       .map(ref => getDoc(doc(db, 'classes', ref.classId))); // Use ref.classId here

      const classDocs = await Promise.all(classPromises);

      classDocs.forEach((classDoc, index) => {
        const originalRef = assignedClassRefs[index]; // Get original ref for ID
        if (classDoc.exists()) {
          const classData = classDoc.data() as Class;
          details.push({ title: classData.title, id: classDoc.id });
        } else {
          // Use originalRef.classId here, ensure it's valid before using
           const classId = originalRef && typeof originalRef.classId === 'string' ? originalRef.classId : `invalid-ref-${index}`;
           details.push({ title: 'Невідомо', id: classId }); // Handle case where class not found
        }
      });
      setClassDetails(details);
    } catch (err) {
      console.error("Error fetching assigned class details:", err);
      setError("Помилка завантаження занять");
    } finally {
      setIsLoading(false);
    }
  }, [assignedClassRefs]); // Depend only on the refs

  useEffect(() => {
    fetchClassDetails();
  }, [fetchClassDetails]); // Run fetch on mount

  return (
    <TooltipProvider delayDuration={100}>
      <div className="flex flex-col space-y-1 items-start max-w-xs">
         {isLoading ? (
             <Skeleton className="h-4 w-3/4 mb-1"/> // Show skeleton while loading
         ) : error ? (
             <span className="text-xs text-destructive">{error}</span>
         ) : classDetails.length > 0 ? (
          classDetails.map((classDetail) => (
            <Badge key={classDetail.id} variant="secondary" className="whitespace-nowrap truncate" title={classDetail.title}>
              {classDetail.title}
            </Badge>
          ))
        ) : (
          <span className="text-xs text-muted-foreground italic">Немає призначених занять</span>
        )}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="mt-2 w-full justify-start h-7 text-xs"
              onClick={() => setIsManageClassesOpen(true)}
            >
              <BookCheck className="mr-1.5 h-3 w-3" />
              Керувати заняттями
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Призначити або видалити заняття для {teacher.firstName} {teacher.lastName}</p>
          </TooltipContent>
        </Tooltip>

        {/* Render Dialog */}
        {isManageClassesOpen && (
            <ManageTeacherClassesDialog
               teacherId={teacher.id}
               currentAssignedClasses={assignedClassRefs} // Pass refs (IDs only)
               isOpen={isManageClassesOpen}
               onOpenChange={setIsManageClassesOpen}
            />
        )}
      </div>
    </TooltipProvider>
  );
};


export const columns: ColumnDef<Teacher>[] = [
  {
    accessorKey: "firstName",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Ім'я
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
     cell: ({ row }) => <div className="pl-4 font-medium">{row.getValue("firstName")}</div>,
  },
  {
    accessorKey: "lastName",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Прізвище
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
     cell: ({ row }) => <div className="pl-4">{row.getValue("lastName")}</div>,
  },
  {
    accessorKey: "phone",
    header: "Телефон",
     cell: ({ row }) => <div className="">{row.getValue("phone") || 'N/A'}</div>,
     enableSorting: false,
  },
  {
    accessorKey: "email",
    header: "Email",
     cell: ({ row }) => <div className="lowercase">{row.getValue("email") || 'N/A'}</div>,
     enableSorting: true,
  },
  {
    accessorKey: "assignedClasses", // Access the array of reference objects
    header: "Призначені заняття",
    cell: AssignedClassesCell, // Use the cell component that fetches details
    enableSorting: false,
  },
  {
    id: "actions",
    cell: function Cell({ row }) {
      const teacher = row.original;
      const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
      const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

      return (
        <>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <span className="sr-only">Відкрити меню</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Дії</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => setIsEditDialogOpen(true)}>
                <Pencil className="mr-2 h-4 w-4" />
                Редагувати
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setIsDeleteDialogOpen(true)}
                className="text-destructive focus:text-destructive focus:bg-destructive/10"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Видалити
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
           {isEditDialogOpen && teacher && (
                <EditTeacherDialog
                    teacher={teacher}
                    isOpen={isEditDialogOpen}
                    onOpenChange={setIsEditDialogOpen}
                />
           )}
           {isDeleteDialogOpen && teacher && (
                <DeleteTeacherDialog
                    teacherId={teacher.id}
                    teacherName={`${teacher.firstName} ${teacher.lastName}`}
                    isOpen={isDeleteDialogOpen}
                    onOpenChange={setIsDeleteDialogOpen}
                />
            )}
        </>
      );
    },
     enableSorting: false,
     enableHiding: false,
  },
];
