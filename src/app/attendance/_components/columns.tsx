// src/app/attendance/_components/columns.tsx
"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown, Trash2 } from "lucide-react";
import { format, parseISO } from 'date-fns';
import { uk } from 'date-fns/locale';
import { useState } from 'react';

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { AttendanceRecord } from "../types";
import { DeleteAttendanceDialog } from "./delete-attendance-dialog"; // To be created

export const columns: ColumnDef<AttendanceRecord>[] = [
  {
    accessorKey: "date",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Дата
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => {
        const dateString = row.getValue("date");
        if (typeof dateString !== 'string') return null;
        try {
            // Assuming dateString is 'YYYY-MM-DD'
            const date = parseISO(dateString + 'T00:00:00Z'); // Parse as UTC date part
            return <div className="pl-4">{format(date, "PPP", { locale: uk })}</div>;
        } catch (e) {
            console.error("Error parsing date:", dateString, e);
            return <div className="pl-4 text-destructive">Невірна дата</div>;
        }
    },
    sortingFn: 'datetime', // Use datetime sorting
    filterFn: 'equalsString', // Enable exact string matching for date filter
  },
  {
    accessorKey: "childName",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Дитина
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => <div className="pl-4 font-medium">{row.getValue("childName")}</div>,
  },
  {
    accessorKey: "className",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Заняття
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
     cell: ({ row }) => <div className="pl-4">{row.getValue("className")}</div>,
  },
   {
    accessorKey: "classId", // Add hidden column for filtering by ID
    header: undefined, // No visible header
    cell: undefined, // No visible cell content
    enableHiding: true, // Allows hiding if needed, but primary use is filtering
    enableSorting: false,
    filterFn: 'equalsString', // Enable filtering by exact classId match
  },
   {
    accessorKey: "recordedAt",
    header: "Записано",
     cell: ({ row }) => {
       const recordedAt = row.original.recordedAt;
       if (!recordedAt) return <div className="text-muted-foreground italic">N/A</div>;
       let date: Date | null = null;
       try {
            if (recordedAt instanceof Date) {
                date = recordedAt;
            } else if (recordedAt && typeof recordedAt === 'object' && 'seconds' in recordedAt) {
                // Handle Firestore Timestamp object
                date = new Date(recordedAt.seconds * 1000 + (recordedAt.nanoseconds || 0) / 1_000_000);
            } else if (typeof recordedAt === 'string') {
                 date = parseISO(recordedAt);
            }

           return date ? (
             <div className="text-sm text-muted-foreground">
               {format(date, "PPP p", { locale: uk })}
             </div>
           ) : <div className="text-muted-foreground italic">Невірно</div>;
       } catch (e) {
            console.error("Error parsing recordedAt:", recordedAt, e);
            return <div className="text-muted-foreground italic">Помилка</div>;
       }
     },
     enableSorting: true,
     sortingFn: 'datetime',
  },
  {
    id: "actions",
    cell: function Cell({ row }) {
      const record = row.original;
      const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

      return (
        <>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => setIsDeleteDialogOpen(true)}
            aria-label="Видалити запис"
          >
             <Trash2 className="h-4 w-4" />
          </Button>
          <DeleteAttendanceDialog
            recordId={record.id}
            recordDate={record.date}
            childName={record.childName}
            className={record.className}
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
