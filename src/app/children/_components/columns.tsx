"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { format } from 'date-fns';
import { uk } from 'date-fns/locale'; // Import Ukrainian locale
import { Timestamp } from "firebase/firestore";

import { Button } from "@/components/ui/button";
// import { Checkbox } from "@/components/ui/checkbox"; // Removed Checkbox import
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Child } from "../types"; // Adjust the import path
import { DeleteChildDialog } from "./delete-child-dialog";
import { EditChildDialog } from "./edit-child-dialog";
import { useState } from 'react';

// Helper to safely convert Date | Timestamp | string | undefined to Date | undefined
// Now primarily used inside EditChildDialog, kept here if needed elsewhere.
const ensureDate = (value: Date | Timestamp | string | undefined): Date | undefined => {
  if (!value) return undefined;
  if (value instanceof Date) return value;
  if (value instanceof Timestamp) return value.toDate();
  // Attempt to parse string only if necessary, but rely on rawDob mostly
  const date = new Date(value);
  return isNaN(date.getTime()) ? undefined : date;
};


export const columns: ColumnDef<Child>[] = [
  // { // Removed select column
  //   id: "select",
  //   header: ({ table }) => (
  //     <Checkbox
  //       checked={
  //         table.getIsAllPageRowsSelected() ||
  //         (table.getIsSomePageRowsSelected() && "indeterminate")
  //       }
  //       onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
  //       aria-label="Вибрати все"
  //     />
  //   ),
  //   cell: ({ row }) => (
  //     <Checkbox
  //       checked={row.getIsSelected()}
  //       onCheckedChange={(value) => row.toggleSelected(!!value)}
  //       aria-label="Вибрати рядок"
  //     />
  //   ),
  //   enableSorting: false,
  //   enableHiding: false,
  // },
  {
    accessorKey: "firstName",
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Ім'я
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
     cell: ({ row }) => <div className="pl-4">{row.getValue("firstName")}</div>,
  },
  {
    // accessorKey: "dob", // Accessor points to the formatted string for display
    // Use accessorFn to get the formatted string for display
     accessorFn: row => row.dob, // dob is the formatted string from page.tsx
     id: 'dob', // Explicit ID is good practice when using accessorFn
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Дата народження
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => {
      // Value is the formatted string from the accessorFn
      const dobFormatted = row.getValue("dob");
      return <div className="pl-4">{dobFormatted as string}</div>;
    },
    // Sorting should use the raw Date object
    sortingFn: (rowA, rowB, columnId) => {
       // Use rawDob which is the Date object passed from page.tsx
       const dateA = rowA.original.rawDob;
       const dateB = rowB.original.rawDob;
       if (!dateA && !dateB) return 0;
       if (!dateA) return 1; // Nulls/undefined dates sort last
       if (!dateB) return -1;
       return dateA.getTime() - dateB.getTime();
    },
  },
   {
    accessorKey: "parentCount", // Display calculated parent count
    header: "Батьки",
     cell: ({ row }) => <div className="text-center">{row.original.parentCount ?? 0}</div>,
     enableSorting: false, // Disable sorting for calculated field for now
  },
  {
    accessorKey: "comment",
    header: "Коментар",
     cell: ({ row }) => (
        <div className="truncate max-w-xs">{row.getValue("comment")}</div>
    ),
    enableSorting: false, // Comments usually not sorted
  },
  {
    id: "actions",
    cell: function Cell({ row }) {
      const child = row.original;
      const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
      const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

       // Use rawDob (which is a Date object) for the edit form.
       const dobForEdit = child.rawDob;

       // Prepare the data for the Edit dialog, ensuring dob is a Date
        const childForEdit = {
            ...child,
            // rawDob is already a Date or undefined, pass it directly
            // The Edit dialog's internal logic handles the Date object.
        };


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
              <DropdownMenuItem onClick={() => navigator.clipboard.writeText(child.id)}>
                Копіювати ID дитини
              </DropdownMenuItem>
              <DropdownMenuSeparator />
               {/* Disable edit button if rawDob is not a valid Date */}
               <DropdownMenuItem onClick={() => setIsEditDialogOpen(true)} disabled={!dobForEdit || !(dobForEdit instanceof Date)}>
                 <Pencil className="mr-2 h-4 w-4" />
                 Редагувати { (!dobForEdit || !(dobForEdit instanceof Date)) ? '(Помилка дати)' : '' }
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
          {/* Pass the prepared child object, EditChildDialog expects rawDob as Date */}
           {dobForEdit instanceof Date && (
                <EditChildDialog
                    child={childForEdit} // Pass the whole object, EditChildDialog uses child.rawDob
                    isOpen={isEditDialogOpen}
                    onOpenChange={setIsEditDialogOpen}
                />
           )}
          <DeleteChildDialog
            childId={child.id}
            childName={child.firstName}
            isOpen={isDeleteDialogOpen}
            onOpenChange={setIsDeleteDialogOpen}
          />
        </>
      );
    },
    enableSorting: false,
    enableHiding: false,
  },
];
