"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown, MoreHorizontal, Pencil, Trash2 } from "lucide-react";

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
import { Parent } from "../types"; // Adjust the import path as necessary
import { DeleteParentDialog } from "./delete-parent-dialog";
import { EditParentDialog } from "./edit-parent-dialog"; // Import Edit Dialog
import { useState } from 'react';


export const columns: ColumnDef<Parent>[] = [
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
    accessorKey: "lastName",
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Прізвище
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
     cell: ({ row }) => <div className="pl-4">{row.getValue("lastName")}</div>,
  },
  {
    accessorKey: "phone",
    header: "Номер телефону",
     cell: ({ row }) => <div className="">{row.getValue("phone")}</div>, // Removed lowercase and pl-4
     enableSorting: false, // Usually phone numbers are not sorted
  },
  {
    accessorKey: "email",
    header: ({ column }) => {
       return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Email
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
     cell: ({ row }) => <div className="lowercase pl-4">{row.getValue("email")}</div>,
  },
   {
    accessorKey: "childrenCount",
    header: "Діти",
     cell: ({ row }) => <div className="text-center">{row.original.childrenCount ?? 0}</div>,
     enableSorting: false, // Disable sorting for calculated field
  },
  {
    accessorKey: "comment",
    header: "Коментар",
    cell: ({ row }) => (
        <div className="truncate max-w-xs">{row.getValue("comment")}</div>
    ),
     enableSorting: false,
  },
  {
    id: "actions",
    cell: function Cell({ row }) {
      const parent = row.original;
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
              <DropdownMenuItem onClick={() => navigator.clipboard.writeText(parent.id)}>
                Копіювати ID батька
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
          <EditParentDialog
             parent={parent}
             isOpen={isEditDialogOpen}
             onOpenChange={setIsEditDialogOpen}
           />
          <DeleteParentDialog
            parentId={parent.id}
            parentName={`${parent.firstName} ${parent.lastName}`}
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
