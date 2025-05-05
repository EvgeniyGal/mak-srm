// src/app/teachers/_components/columns.tsx
"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown, MoreHorizontal, Pencil, Trash2, BookCheck } from "lucide-react";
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
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

import { Teacher, TeacherClassReference } from "../types";
import { DeleteTeacherDialog } from "./delete-teacher-dialog";
import { EditTeacherDialog } from "./edit-teacher-dialog";
import { ManageTeacherClassesDialog } from "./manage-teacher-classes-dialog";

// Helper component for the Assigned Classes cell
const AssignedClassesCell = ({ row }: { row: { original: Teacher } }) => {
  const teacher = row.original;
  const assignedClasses = teacher.assignedClasses || [];
  const [isManageClassesOpen, setIsManageClassesOpen] = useState(false);

  return (
    <TooltipProvider delayDuration={100}>
      <div className="flex flex-col space-y-1 items-start max-w-xs">
        {assignedClasses.length > 0 ? (
          assignedClasses.map((classRef) => (
            <Badge key={classRef.id} variant="secondary" className="whitespace-nowrap truncate" title={classRef.title}>
              {classRef.title}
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
        <ManageTeacherClassesDialog
           teacherId={teacher.id}
           currentAssignedClasses={assignedClasses}
           isOpen={isManageClassesOpen}
           onOpenChange={setIsManageClassesOpen}
         />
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
    accessorKey: "assignedClasses",
    header: "Призначені заняття",
    cell: AssignedClassesCell,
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
          <EditTeacherDialog
             teacher={teacher}
             isOpen={isEditDialogOpen}
             onOpenChange={setIsEditDialogOpen}
           />
          <DeleteTeacherDialog
            teacherId={teacher.id}
            teacherName={`${teacher.firstName} ${teacher.lastName}`}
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
