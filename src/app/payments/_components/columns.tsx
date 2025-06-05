// src/app/payments/_components/columns.tsx
"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown, Trash2 } from "lucide-react";
import { format, parseISO } from 'date-fns';
import { enUS } from 'date-fns/locale'; // Changed to enUS
import { useState, useEffect } from 'react';

import { Button } from "@/components/ui/button";
import { PaymentRecordWithDetails } from "../types";
import { DeletePaymentDialog } from "./delete-payment-dialog";

function FormattedAmount({ amountValue }: { amountValue: number }) {
    const [formattedAmount, setFormattedAmount] = useState<string | null>(null);

    useEffect(() => {
        const formatted = new Intl.NumberFormat("en-US", { // Changed to en-US
            style: "currency",
            currency: "USD", // Changed to USD
            minimumFractionDigits: 0, // Or 2 if you always want cents
            maximumFractionDigits: 2,
        }).format(amountValue);
        setFormattedAmount(formatted);
    }, [amountValue]);

    if (formattedAmount === null) {
        return <div className="text-right font-medium pr-4 text-muted-foreground italic">Loading...</div>; // Translated
    }

    return <div className="text-right font-medium pr-4">{formattedAmount}</div>;
}


export const columns: ColumnDef<PaymentRecordWithDetails>[] = [
  {
    accessorKey: "paymentDate",
    header: ({ column }) => (
      <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
        Payment Date <ArrowUpDown className="ml-2 h-4 w-4" /> {/* Translated */}
      </Button>
    ),
    cell: ({ row }) => {
        const dateString = row.getValue("paymentDate");
        if (typeof dateString !== 'string') return null;
        try {
            const date = parseISO(dateString + 'T00:00:00Z');
            return <div className="pl-4">{format(date, "PPP", { locale: enUS })}</div>; // locale
        } catch (e) {
            console.error("Error parsing payment date:", dateString, e);
            return <div className="pl-4 text-destructive">Invalid date</div>; // Translated
        }
    },
    sortingFn: 'datetime',
    filterFn: 'equalsString',
  },
  {
    accessorKey: "childName",
    header: ({ column }) => (
      <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
        Child / Parent <ArrowUpDown className="ml-2 h-4 w-4" /> {/* Translated */}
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
      <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
        Class <ArrowUpDown className="ml-2 h-4 w-4" /> {/* Translated */}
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
    accessorKey: "amount",
    header: ({ column }) => (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} className="justify-end w-full">
            Amount, $ <ArrowUpDown className="ml-2 h-4 w-4" /> {/* Translated & currency */}
        </Button>
    ),
     cell: ({ row }) => {
        const amount = parseFloat(row.getValue("amount"));
        return <FormattedAmount amountValue={amount} />;
     },
     sortingFn: 'alphanumeric',
  },
  {
    id: "actions",
    cell: function Cell({ row }) {
      const record = row.original;
      const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

      return (
        <>
          <Button
            variant="ghost" size="icon"
            className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => setIsDeleteDialogOpen(true)}
            aria-label="Delete payment" // Translated
          >
             <Trash2 className="h-4 w-4" />
          </Button>
          <DeletePaymentDialog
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
