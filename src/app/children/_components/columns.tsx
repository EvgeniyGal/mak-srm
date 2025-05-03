"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { format } from 'date-fns';
import { uk } from 'date-fns/locale'; // Import Ukrainian locale
import { Timestamp } from "firebase/firestore";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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

// Helper to safely convert to Date (moved here for consistency or keep in utils)
const ensureDate = (value: Date | Timestamp | string | undefined): Date | undefined => {
  if (!value) return undefined;
  if (value instanceof Date) return value;
  if (value instanceof Timestamp) return value.toDate();
  const date = new Date(value);
  return isNaN(date.getTime()) ? undefined : date;
};


export const columns: ColumnDef<Child>[] = [
  {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && "indeterminate")
        }
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Вибрати все"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label="Вибрати рядок"
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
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
    accessorKey: "dob", // This now holds the pre-formatted string from page.tsx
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
      // Value is pre-formatted string from page.tsx
      const dobFormatted = row.getValue("dob");
      return <div className="pl-4">{dobFormatted as string}</div>;
    },
    // Sorting might need custom logic if based on rawDob
    sortingFn: (rowA, rowB, columnId) => {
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

       // Ensure rawDob (which should be a Date object from page.tsx) is valid for the edit form
       const dobForEdit = child.rawDob instanceof Date ? child.rawDob : undefined;

       // Prepare the data for the Edit dialog, ensuring dob is a Date
        const childForEdit = {
            ...child,
            dob: dobForEdit, // Pass the Date object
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
               <DropdownMenuItem onClick={() => setIsEditDialogOpen(true)} disabled={!dobForEdit}>
                 <Pencil className="mr-2 h-4 w-4" />
                 Редагувати { !dobForEdit ? '(Помилка дати)' : '' }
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
          {/* Pass the prepared child object with Date dob */}
           {dobForEdit && (
                <EditChildDialog
                    child={childForEdit as Child & { dob: Date }} // Assert dob is Date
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
