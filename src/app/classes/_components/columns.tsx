// src/app/classes/_components/columns.tsx
"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown, MoreHorizontal, Pencil, Trash2, UserPlus, Users, Clock, CalendarDays } from "lucide-react";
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

import { Class, ScheduleEntry, ClassChildReference } from "../types";
import { DeleteClassDialog } from "./delete-class-dialog"; // To be created
import { EditClassDialog } from "./edit-class-dialog"; // To be created
import { ManageClassChildrenDialog } from "./manage-class-children-dialog"; // To be created
import { ManageScheduleDialog } from "./manage-schedule-dialog"; // To be created

// Helper component for the Schedule cell
const ScheduleCell = ({ row }: { row: { original: Class } }) => {
  const classItem = row.original;
  const schedule = classItem.schedule || [];
  const [isManageScheduleOpen, setIsManageScheduleOpen] = useState(false);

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
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="mt-2 w-full justify-start h-7 text-xs"
              onClick={() => setIsManageScheduleOpen(true)}
            >
              <CalendarDays className="mr-1.5 h-3 w-3" />
              Керувати розкладом
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Редагувати розклад для {classItem.title}</p>
          </TooltipContent>
        </Tooltip>

        {/* Render Dialog */}
        <ManageScheduleDialog
           classId={classItem.id}
           currentSchedule={schedule}
           isOpen={isManageScheduleOpen}
           onOpenChange={setIsManageScheduleOpen}
         />
      </div>
    </TooltipProvider>
  );
};


// Helper component for the Children cell in Classes table
const ClassChildrenCell = ({ row }: { row: { original: Class } }) => {
  const classItem = row.original;
  const childrenRefs = classItem.children || [];
  const [isManageChildrenOpen, setIsManageChildrenOpen] = useState(false);

  return (
    <TooltipProvider delayDuration={100}>
      <div className="flex flex-col space-y-1 items-start max-w-xs">
        <Badge variant="outline">
          {childrenRefs.length} / {classItem.capacity}
        </Badge>
        {childrenRefs.length > 0 ? (
           <div className="text-xs text-muted-foreground truncate">
             {childrenRefs.map(c => c.firstName).join(', ')}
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
            <p>Додати або видалити дітей для {classItem.title}</p>
          </TooltipContent>
        </Tooltip>

        {/* Render Dialog */}
        <ManageClassChildrenDialog
           classId={classItem.id}
           currentChildrenRefs={childrenRefs}
           capacity={classItem.capacity}
           isOpen={isManageChildrenOpen}
           onOpenChange={setIsManageChildrenOpen}
         />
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
    cell: ({ row }) => <div className="pl-4 text-center">{row.original.children?.length || 0} / {row.getValue("capacity")}</div>,
    sortingFn: 'alphanumeric', // Sort by number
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
    accessorKey: "children",
    header: "Діти",
    cell: ClassChildrenCell,
    enableSorting: false,
  },
  {
    id: "actions",
    cell: function Cell({ row }) {
      const classItem = row.original;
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
              <DropdownMenuItem onClick={() => navigator.clipboard.writeText(classItem.id)}>
                Копіювати ID заняття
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
          <EditClassDialog // To be created
             classItem={classItem}
             isOpen={isEditDialogOpen}
             onOpenChange={setIsEditDialogOpen}
           />
          <DeleteClassDialog // To be created
            classId={classItem.id}
            className={classItem.title}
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
