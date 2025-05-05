// src/app/attendance/_components/columns.tsx
"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown, Trash2 } from "lucide-react";
import { format, parseISO } from 'date-fns';
import { uk } from 'date-fns/locale';
import { useState, useEffect } from 'react';

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { AttendanceRecordWithDetails } from "../types"; // Import the type with details
import { DeleteAttendanceDialog } from "./delete-attendance-dialog";

// Client-side component to render the formatted date safely
function FormattedDate({ dateValue }: { dateValue?: string }) { // Accept string date
    const [formattedDate, setFormattedDate] = useState<string | null>(null);

    useEffect(() => {
        let date: Date | null = null;
        try {
            if (dateValue) {
                 date = new Date(dateValue); // Parse ISO string
                 if (isNaN(date.getTime())) {
                    date = null;
                 }
            }

            if (date) {
                setFormattedDate(format(date, "PPP p", { locale: uk }));
            } else {
                setFormattedDate("Невірно");
            }
        } catch (e) {
            console.error("Error parsing/formatting recordedAt:", dateValue, e);
            setFormattedDate("Помилка");
        }
    }, [dateValue]);

     if (formattedDate === null) {
        return <div className="text-sm text-muted-foreground italic">Завантаження...</div>;
     }

    return <div className="text-sm text-muted-foreground">{formattedDate}</div>;
}


export const columns: ColumnDef<AttendanceRecordWithDetails>[] = [ // Use the type with details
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
            const date = parseISO(dateString + 'T00:00:00Z');
            return <div className="pl-4">{format(date, "PPP", { locale: uk })}</div>;
        } catch (e) {
            console.error("Error parsing date:", dateString, e);
            return <div className="pl-4 text-destructive">Невірна дата</div>;
        }
    },
    sortingFn: 'datetime',
    filterFn: 'equalsString',
  },
  {
    accessorKey: "childName", // Use the fetched childName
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
    accessorKey: "className", // Use the fetched className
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
    accessorKey: "classId", // Still needed for filtering
    header: undefined,
    cell: undefined,
    enableHiding: true,
    enableSorting: false,
    filterFn: 'equalsString',
  },
  // Removed recordedAt column as requested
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
            recordDate={record.date} // Pass date string
            childName={record.childName} // Pass names from detailed record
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