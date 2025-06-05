// src/app/attendance/_components/columns.tsx
"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown, Trash2 } from "lucide-react";
import { format, parseISO } from 'date-fns';
import { enUS } from 'date-fns/locale'; // Changed to enUS
import { useState, useEffect } from 'react';

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { AttendanceRecordWithDetails } from "../types";
import { DeleteAttendanceDialog } from "./delete-attendance-dialog";

// Client-side component to render the formatted date safely
function FormattedDate({ dateValue }: { dateValue?: string }) {
    const [formattedDate, setFormattedDate] = useState<string | null>(null);

    useEffect(() => {
        let date: Date | null = null;
        try {
            if (dateValue) {
                 date = new Date(dateValue);
                 if (isNaN(date.getTime())) {
                    date = null;
                 }
            }

            if (date) {
                setFormattedDate(format(date, "PPP p", { locale: enUS })); // Changed to enUS
            } else {
                setFormattedDate("Invalid");
            }
        } catch (e) {
            console.error("Error parsing/formatting recordedAt:", dateValue, e);
            setFormattedDate("Error");
        }
    }, [dateValue]);

     if (formattedDate === null) {
        return <div className="text-sm text-muted-foreground italic">Loading...</div>;
     }

    return <div className="text-sm text-muted-foreground">{formattedDate}</div>;
}


export const columns: ColumnDef<AttendanceRecordWithDetails>[] = [
  {
    accessorKey: "date",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Date
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => {
        const dateString = row.getValue("date");
        if (typeof dateString !== 'string') return null;
        try {
            const date = parseISO(dateString + 'T00:00:00Z');
            return <div className="pl-4">{format(date, "PPP", { locale: enUS })}</div>; // Changed to enUS
        } catch (e) {
            console.error("Error parsing date:", dateString, e);
            return <div className="pl-4 text-destructive">Invalid date</div>;
        }
    },
    sortingFn: 'datetime',
    filterFn: 'equalsString',
  },
  {
    accessorKey: "childName",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Child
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
        Class
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
     cell: ({ row }) => <div className="pl-4">{row.getValue("className")}</div>,
  },
   {
    accessorKey: "classId",
    header: undefined,
    cell: undefined,
    enableHiding: true,
    enableSorting: false,
    filterFn: 'equalsString',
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
            aria-label="Delete record"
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
