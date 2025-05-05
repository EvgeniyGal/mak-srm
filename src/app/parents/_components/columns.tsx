// src/app/parents/_components/columns.tsx
"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown, MoreHorizontal, Pencil, Trash2, UserPlus, UserMinus, PlusCircle } from "lucide-react";
import { useState } from 'react';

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
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"; // Import Tooltip components

import { Parent, Child } from "../types"; // Adjust the import path as necessary
import { DeleteParentDialog } from "./delete-parent-dialog";
import { EditParentDialog } from "./edit-parent-dialog";
import { AddChildDialog } from "./add-child-dialog"; // Import Add Child Dialog
import { RemoveChildDialog } from "./remove-child-dialog"; // Import Remove Child Dialog


// Helper component for the Children cell
const ChildrenCell = ({ row }: { row: { original: Parent } }) => {
  const parent = row.original;
  const children = parent.children || [];
  const [isAddChildDialogOpen, setIsAddChildDialogOpen] = useState(false);
  const [childToRemove, setChildToRemove] = useState<Child | null>(null);

  return (
     <TooltipProvider delayDuration={100}>
        <div className="flex flex-col space-y-2 items-start max-w-xs">
          {children.length > 0 ? (
            children.map((child) => (
              <div key={child.id} className="flex items-center justify-between w-full group">
                <span className="truncate mr-2 text-sm">{child.firstName}</span>
                 <Tooltip>
                    <TooltipTrigger asChild>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 opacity-0 group-hover:opacity-100 focus:opacity-100"
                            onClick={() => setChildToRemove(child)}
                            aria-label={`Видалити ${child.firstName}`}
                        >
                            <UserMinus className="h-4 w-4 text-destructive" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                        <p>Видалити {child.firstName}</p>
                    </TooltipContent>
                </Tooltip>
              </div>
            ))
          ) : (
            <span className="text-xs text-muted-foreground italic">Немає дітей</span>
          )}
           <Tooltip>
             <TooltipTrigger asChild>
                <Button
                    variant="outline"
                    size="sm"
                    className="mt-2 w-full justify-start h-7"
                    onClick={() => setIsAddChildDialogOpen(true)}
                >
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Додати дитину
                </Button>
             </TooltipTrigger>
                <TooltipContent>
                    <p>Додати дитину до {parent.firstName} {parent.lastName}</p>
                </TooltipContent>
           </Tooltip>

          {/* Render Dialogs */}
          <AddChildDialog
            parentId={parent.id}
            isOpen={isAddChildDialogOpen}
            onOpenChange={setIsAddChildDialogOpen}
          />
          {childToRemove && (
            <RemoveChildDialog
              parentId={parent.id}
              childToRemove={childToRemove}
              isOpen={!!childToRemove}
              onOpenChange={(open) => {
                if (!open) setChildToRemove(null);
              }}
            />
          )}
        </div>
     </TooltipProvider>
  );
};


export const columns: ColumnDef<Parent>[] = [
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
    accessorKey: "children",
    header: "Діти",
    cell: ChildrenCell, // Use the custom cell component
    enableSorting: false,
  },
  {
    accessorKey: "phone",
    header: "Номер телефону",
     cell: ({ row }) => <div className="">{row.getValue("phone")}</div>,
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
    accessorKey: "comment",
    header: "Коментар",
    cell: ({ row }) => (
        <div className="truncate max-w-[200px]">{row.getValue("comment")}</div> // Limit width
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
