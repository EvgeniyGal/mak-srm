// src/app/payments/_components/columns.tsx
"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown, Trash2 } from "lucide-react";
import { format, parseISO } from 'date-fns';
import { uk } from 'date-fns/locale';
import { useState, useEffect } from 'react'; // Import useEffect

import { Button } from "@/components/ui/button";
import { PaymentRecord } from "../types";
import { DeletePaymentDialog } from "./delete-payment-dialog"; // To be created

// Client-side component to render the formatted amount safely
function FormattedAmount({ amountValue }: { amountValue: number }) {
    const [formattedAmount, setFormattedAmount] = useState<string | null>(null);

    useEffect(() => {
        // Format amount only on the client after hydration
        const formatted = new Intl.NumberFormat("uk-UA", {
            style: "currency",
            currency: "UAH",
            minimumFractionDigits: 0, // Omit kopecks if zero
            maximumFractionDigits: 2,
        }).format(amountValue);
        setFormattedAmount(formatted);
    }, [amountValue]); // Re-run effect if amountValue changes

    if (formattedAmount === null) {
        // Render a placeholder or nothing while loading on the client
        return <div className="text-right font-medium pr-4 text-muted-foreground italic">...</div>;
    }

    return <div className="text-right font-medium pr-4">{formattedAmount}</div>;
}


export const columns: ColumnDef<PaymentRecord>[] = [
  {
    accessorKey: "paymentDate",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Дата платежу
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => {
        const dateString = row.getValue("paymentDate");
        if (typeof dateString !== 'string') return null;
        try {
            // Assuming dateString is 'YYYY-MM-DD'
            const date = parseISO(dateString + 'T00:00:00Z'); // Parse as UTC date part
            return <div className="pl-4">{format(date, "PPP", { locale: uk })}</div>;
        } catch (e) {
            console.error("Error parsing payment date:", dateString, e);
            return <div className="pl-4 text-destructive">Невірна дата</div>;
        }
    },
    sortingFn: 'datetime',
    filterFn: 'equalsString', // Enable exact string matching for date filter
  },
  {
    accessorKey: "childName",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Дитина / Батько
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
    accessorKey: "classId", // Hidden column for filtering by class ID
    header: undefined,
    cell: undefined,
    enableHiding: true,
    enableSorting: false,
    filterFn: 'equalsString',
  },
  {
    accessorKey: "amount",
    header: ({ column }) => (
        <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="justify-end w-full" // Align header text right
        >
            Сума, грн.
            <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
    ),
     cell: ({ row }) => {
        const amount = parseFloat(row.getValue("amount"));
        // Render the client-side component for safe formatting
        return <FormattedAmount amountValue={amount} />;
     },
     sortingFn: 'alphanumeric', // Correct sorting for numbers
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
            aria-label="Видалити платіж"
          >
             <Trash2 className="h-4 w-4" />
          </Button>
          <DeletePaymentDialog // To be created
            recordId={record.id}
            paymentDate={record.paymentDate}
            childName={record.childName}
            className={record.className}
            amount={record.amount}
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
