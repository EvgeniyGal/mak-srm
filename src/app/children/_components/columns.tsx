"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { format } from 'date-fns';
import { uk } from 'date-fns/locale'; // Import Ukrainian locale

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
    accessorKey: "dob",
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
      // Value is pre-formatted in the page component using Ukrainian locale
      const dob = row.getValue("dob");
      return <div className="pl-4">{dob as string}</div>;
    },
  },
   {
    accessorKey: "parentCount", // Assuming a way to count parents
    header: "Батьки",
     cell: ({ row }) => <div className="text-center">{row.original.parentCount ?? 0}</div>,
  },
  {
    accessorKey: "comment",
    header: "Коментар",
     cell: ({ row }) => (
        <div className="truncate max-w-xs">{row.getValue("comment")}</div>
    ),
  },
  {
    id: "actions",
    cell: function Cell({ row }) {
      const child = row.original;
      const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
      const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

      // Ensure rawDob exists and is a Date object for the edit form
      const rawDob = child.rawDob instanceof Date ? child.rawDob : new Date(child.rawDob || child.dob);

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
          <EditChildDialog
             child={{ ...child, dob: rawDob }} // Pass the valid Date object
             isOpen={isEditDialogOpen}
             onOpenChange={setIsEditDialogOpen}
           />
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
