// src/app/classes/_components/columns.tsx
"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown, MoreHorizontal, Pencil, Trash2, UserPlus, Users, Clock, CalendarDays, BookUser } from "lucide-react";
import { useState, useEffect, useCallback } from 'react'; // Added useEffect, useCallback
import { doc, getDoc } from "firebase/firestore"; // Added getDoc
import { db } from "@/lib/firebase/config"; // Added db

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
import { Skeleton } from "@/components/ui/skeleton"; // For loading state

import type { Class, ScheduleEntry } from "../types"; // Import base Class type
import { ClassChildReferenceInput, ClassTeacherReferenceInput } from "@/lib/validators"; // Import reference input types
import type { Client, Child } from "@/app/clients/types"; // Import client/child types
import type { Teacher } from "@/app/teachers/types"; // Import teacher type

import { DeleteClassDialog } from "./delete-class-dialog";
import { EditClassDialog } from "./edit-class-dialog";
import { ManageClassChildrenDialog } from "./manage-class-children-dialog";
import { ManageClassTeachersDialog } from "./manage-class-teachers-dialog";

// Helper component for the Schedule cell (remains the same)
const ScheduleCell = ({ row }: { row: { original: Class } }) => {
  const classItem = row.original;
  const schedule = classItem.schedule || [];

  return (
    <TooltipProvider delayDuration={100}>
      <div className="flex flex-col space-y-1 items-start max-w-xs">
        {schedule.length > 0 ? (
          schedule.map((entry) => (
            <Badge key={entry.id} variant="secondary" className="whitespace-nowrap">
              {entry.day} - {entry.time}
            </Badge>
          ))
        ) : (
          <span className="text-xs text-muted-foreground italic">Немає розкладу</span>
        )}
      </div>
    </TooltipProvider>
  );
};


// Helper component for the Children cell in Classes table - Fetches names
const ClassChildrenCell = ({ row }: { row: { original: Class } }) => {
  const classItem = row.original;
  const childrenRefs = classItem.children || []; // Array of ClassChildReferenceInput (IDs only)
  const [isManageChildrenOpen, setIsManageChildrenOpen] = useState(false);
  const [childrenDetails, setChildrenDetails] = useState<{ name: string; id: string }[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch child names based on references
  const fetchChildrenDetails = useCallback(async () => {
    if (!db || childrenRefs.length === 0) {
      setChildrenDetails([]);
      return;
    }
    setIsLoading(true);
    setError(null);
    const details: { name: string; id: string }[] = [];
    const clientCache = new Map<string, Client>();

    try {
      for (const ref of childrenRefs) {
        let clientData = clientCache.get(ref.clientId);
        if (!clientData) {
          const clientDoc = await getDoc(doc(db, 'clients', ref.clientId));
          if (clientDoc.exists()) {
            clientData = { id: clientDoc.id, ...clientDoc.data() } as Client;
            clientCache.set(ref.clientId, clientData);
          }
        }

        const child = clientData?.children?.find(c => c.id === ref.childId);
        if (child) {
          details.push({ name: child.firstName, id: child.id });
        } else {
          details.push({ name: 'Невідомо', id: ref.childId }); // Handle case where child not found
        }
      }
      setChildrenDetails(details);
    } catch (err) {
      console.error("Error fetching children details:", err);
      setError("Помилка завантаження дітей");
    } finally {
      setIsLoading(false);
    }
  }, [childrenRefs]); // Depend only on the refs

  useEffect(() => {
    fetchChildrenDetails();
  }, [fetchChildrenDetails]); // Run fetch on mount and when fetchChildrenDetails changes

  return (
    <TooltipProvider delayDuration={100}>
      <div className="flex flex-col space-y-1 items-start max-w-xs">
        {isLoading ? (
           <Skeleton className="h-4 w-3/4" />
        ) : error ? (
            <span className="text-xs text-destructive">{error}</span>
        ): childrenDetails.length > 0 ? (
           <div className="text-xs text-muted-foreground truncate">
             {childrenDetails.map(c => c.name).join(', ')}
           </div>
        ) : (
          <span className="text-xs text-muted-foreground italic">Немає дітей</span>
        )}

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="mt-2 w-full justify-start h-7 text-xs"
              onClick={() => setIsManageChildrenOpen(true)}
            >
              <UserPlus className="mr-1.5 h-3 w-3" />
              Керувати дітьми
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Додати або видалити дітей для {classItem.title} (Місткість: {classItem.capacity})</p>
          </TooltipContent>
        </Tooltip>

        {isManageChildrenOpen && (
            <ManageClassChildrenDialog
               classId={classItem.id}
               currentChildrenRefs={childrenRefs} // Pass the refs (IDs only)
               capacity={classItem.capacity}
               isOpen={isManageChildrenOpen}
               onOpenChange={setIsManageChildrenOpen}
             />
        )}
      </div>
    </TooltipProvider>
  );
};

// Helper component for the Teachers cell in Classes table - Fetches names
const ClassTeachersCell = ({ row }: { row: { original: Class } }) => {
    const classItem = row.original;
    const teacherRefs = classItem.teachers || []; // Array of ClassTeacherReferenceInput (IDs only)
    const [isManageTeachersOpen, setIsManageTeachersOpen] = useState(false);
    const [teacherDetails, setTeacherDetails] = useState<{ name: string; id: string }[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Fetch teacher names based on references
    const fetchTeacherDetails = useCallback(async () => {
        if (!db || teacherRefs.length === 0) {
            setTeacherDetails([]);
            return;
        }
        setIsLoading(true);
        setError(null);
        const details: { name: string; id: string }[] = [];

        try {
            const teacherPromises = teacherRefs.map(ref => getDoc(doc(db, 'teachers', ref.teacherId)));
            const teacherDocs = await Promise.all(teacherPromises);

            teacherDocs.forEach((teacherDoc, index) => {
                if (teacherDoc.exists()) {
                    const teacherData = teacherDoc.data() as Teacher;
                    details.push({ name: `${teacherData.firstName} ${teacherData.lastName}`, id: teacherDoc.id });
                } else {
                    details.push({ name: 'Невідомо', id: teacherRefs[index].teacherId }); // Handle case where teacher not found
                }
            });
            setTeacherDetails(details);
        } catch (err) {
            console.error("Error fetching teacher details:", err);
            setError("Помилка завантаження викладачів");
        } finally {
            setIsLoading(false);
        }
    }, [teacherRefs]); // Depend only on the refs

    useEffect(() => {
        fetchTeacherDetails();
    }, [fetchTeacherDetails]); // Run fetch on mount

    return (
        <TooltipProvider delayDuration={100}>
        <div className="flex flex-col space-y-1 items-start max-w-xs">
             {isLoading ? (
                 <Skeleton className="h-4 w-3/4" />
             ) : error ? (
                 <span className="text-xs text-destructive">{error}</span>
             ) : teacherDetails.length > 0 ? (
                <div className="text-xs text-muted-foreground truncate">
                    {teacherDetails.map(t => t.name).join(', ')}
                </div>
            ) : (
                <span className="text-xs text-muted-foreground italic">Немає викладачів</span>
            )}

            <Tooltip>
            <TooltipTrigger asChild>
                <Button
                variant="outline"
                size="sm"
                className="mt-2 w-full justify-start h-7 text-xs"
                onClick={() => setIsManageTeachersOpen(true)}
                >
                <BookUser className="mr-1.5 h-3 w-3" />
                Керувати викладачами
                </Button>
            </TooltipTrigger>
            <TooltipContent>
                <p>Призначити або видалити викладачів для {classItem.title}</p>
            </TooltipContent>
            </Tooltip>

            {isManageTeachersOpen && (
                 <ManageClassTeachersDialog
                   classId={classItem.id}
                   currentTeacherRefs={teacherRefs} // Pass refs (IDs only)
                   isOpen={isManageTeachersOpen}
                   onOpenChange={setIsManageTeachersOpen}
                 />
             )}
        </div>
        </TooltipProvider>
    );
};


export const columns: ColumnDef<Class>[] = [
  {
    accessorKey: "title",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Назва
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
     cell: ({ row }) => <div className="pl-4 font-medium">{row.getValue("title")}</div>,
  },
  {
    accessorKey: "capacity",
    header: ({ column }) => (
        <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
            Місткість
            <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
    ),
     // Display current number of children based on the length of the 'children' array (refs)
    cell: ({ row }) => <div className="pl-4 text-center">{row.original.children?.length || 0} / {row.getValue("capacity")}</div>,
    sortingFn: 'alphanumeric',
  },
   {
    accessorKey: "latency", // Duration
    header: "Тривалість",
     cell: ({ row }) => <div className="flex items-center gap-1 text-sm text-muted-foreground"><Clock className="h-3.5 w-3.5" />{row.getValue("latency")}</div>,
     enableSorting: false,
  },
  {
    accessorKey: "schedule",
    header: "Розклад",
    cell: ScheduleCell,
    enableSorting: false,
  },
   {
    accessorKey: "teachers", // Display fetched teacher names
    header: "Викладачі",
    cell: ClassTeachersCell, // Use cell component that fetches details
    enableSorting: false,
  },
  {
    accessorKey: "children", // Display fetched children names
    header: "Діти",
    cell: ClassChildrenCell, // Use cell component that fetches details
    enableSorting: false,
  },
  {
    id: "actions",
    cell: function Cell({ row }) {
      const classItem = row.original;
      const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
      const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

      if (!classItem) {
          return null;
      }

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
          {isEditDialogOpen && classItem && (
            <EditClassDialog
              classItem={classItem}
              isOpen={isEditDialogOpen}
              onOpenChange={setIsEditDialogOpen}
            />
          )}
          {isDeleteDialogOpen && classItem && (
            <DeleteClassDialog
              classId={classItem.id}
              className={classItem.title}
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