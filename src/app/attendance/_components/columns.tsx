// src/app/attendance/_components/columns.tsx
"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown, Trash2 } from "lucide-react";
import { format, parseISO } from 'date-fns';
import { uk } from 'date-fns/locale';
import { useState, useEffect } from 'react'; // Import useEffect

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { AttendanceRecord } from "../types";
import { DeleteAttendanceDialog } from "./delete-attendance-dialog"; // To be created

// Client-side component to render the formatted date safely
function FormattedDate({ dateValue }: { dateValue: string | Date | any }) {
    const [formattedDate, setFormattedDate] = useState<string | null>(null);

    useEffect(() => {
        let date: Date | null = null;
        try {
            if (dateValue instanceof Date) {
                date = dateValue;
            } else if (dateValue && typeof dateValue === 'object' && 'seconds' in dateValue) {
                // Handle Firestore Timestamp object
                date = new Date(dateValue.seconds * 1000 + (dateValue.nanoseconds || 0) / 1_000_000);
            } else if (typeof dateValue === 'string') {
                 // Try parsing ISO string
                 date = new Date(dateValue);
                 // Check if parsing was successful
                 if (isNaN(date.getTime())) {
                    date = null;
                 }
            }

            if (date) {
                // Format date and time only on the client
                setFormattedDate(format(date, "PPP p", { locale: uk }));
            } else {
                setFormattedDate("Невірно");
            }
        } catch (e) {
            console.error("Error parsing/formatting recordedAt:", dateValue, e);
            setFormattedDate("Помилка");
        }
    }, [dateValue]); // Re-run effect if dateValue changes

     if (formattedDate === null) {
        // Show a placeholder or nothing while loading on the client
        return <div className="text-sm text-muted-foreground italic">Завантаження...</div>;
     }

    return <div className="text-sm text-muted-foreground">{formattedDate}</div>;
}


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
    cell: ({ row }) => (
        <div className="pl-4">
            <div className="font-medium">{row.original.childName}</div>
            <div className="text-xs text-muted-foreground">
                {row.original.clientFirstName} {row.original.clientLastName}
            </div>
        </div>
    ),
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
  // Removed "recordedAt" column
  // {
  //   accessorKey: "recordedAt",
  //   header: "Записано",
  //    cell: ({ row }) => {
  //      const recordedAt = row.original.recordedAt;
  //      if (!recordedAt) return <div className="text-muted-foreground italic">N/A</div>;
  //      // Render the client-side component for safe date formatting
  //      return <FormattedDate dateValue={recordedAt} />;
  //    },
  //    enableSorting: true,
  //    sortingFn: 'datetime',
  // },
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
