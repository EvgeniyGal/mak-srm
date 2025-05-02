"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { format } from 'date-fns';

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
        aria-label="Select all"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label="Select row"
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
          First Name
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
          Date of Birth
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => {
      const dob = row.getValue("dob");
      // The value is already pre-formatted in the page component
      return <div className="pl-4">{dob as string}</div>;
    },
  },
   {
    accessorKey: "parentCount", // Assuming a way to count parents
    header: "Parents",
     cell: ({ row }) => <div className="text-center">{row.original.parentCount ?? 0}</div>,
  },
  {
    accessorKey: "comment",
    header: "Comment",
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

      // Need the raw Date object for the edit form
      // Let's assume the original data source still holds it, or fetch it if necessary
      // For mock data, we might need to pass the original unformatted child object
      // Or re-parse the formatted string back to a Date object (less ideal)
      // Let's assume `child.rawDob` exists or can be fetched if needed for editing
      const rawDob = child.rawDob || new Date(child.dob); // Placeholder if not available directly


      return (
        <>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => navigator.clipboard.writeText(child.id)}>
                Copy child ID
              </DropdownMenuItem>
              <DropdownMenuSeparator />
               <DropdownMenuItem onClick={() => setIsEditDialogOpen(true)}>
                 <Pencil className="mr-2 h-4 w-4" />
                 Edit Child
               </DropdownMenuItem>
               <DropdownMenuItem
                 onClick={() => setIsDeleteDialogOpen(true)}
                 className="text-destructive focus:text-destructive focus:bg-destructive/10"
               >
                 <Trash2 className="mr-2 h-4 w-4" />
                 Delete Child
               </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <EditChildDialog
             child={{ ...child, dob: rawDob }} // Pass the Date object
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
