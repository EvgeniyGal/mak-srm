// src/app/payments/_components/columns.tsx
"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown, Trash2 } from "lucide-react";
import { format, parseISO } from 'date-fns';
import { uk } from 'date-fns/locale';
import { useState, useEffect } from 'react';

import { Button } from "@/components/ui/button";
import { PaymentRecordWithDetails } from "../types"; // Import the type with details
import { DeletePaymentDialog } from "./delete-payment-dialog";

// Client-side component to render the formatted amount safely
function FormattedAmount({ amountValue }: { amountValue: number }) {
    const [formattedAmount, setFormattedAmount] = useState<string | null>(null);

    useEffect(() => {
        const formatted = new Intl.NumberFormat("uk-UA", {
            style: "currency",
            currency: "UAH",
            minimumFractionDigits: 0,
            maximumFractionDigits: 2,
        }).format(amountValue);
        setFormattedAmount(formatted);
    }, [amountValue]);

    if (formattedAmount === null) {
        return <div className="text-right font-medium pr-4 text-muted-foreground italic">...</div>;
    }

    return <div className="text-right font-medium pr-4">{formattedAmount}</div>;
}


export const columns: ColumnDef<PaymentRecordWithDetails>[] = [ // Use the type with details
  {
    accessorKey: "paymentDate",
    header: ({ column }) => (
      <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
        Дата платежу <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => {
        const dateString = row.getValue("paymentDate");
        if (typeof dateString !== 'string') return null;
        try {
            const date = parseISO(dateString + 'T00:00:00Z');
            return <div className="pl-4">{format(date, "PPP", { locale: uk })}</div>;
        } catch (e) {
            console.error("Error parsing payment date:", dateString, e);
            return <div className="pl-4 text-destructive">Невірна дата</div>;
        }
    },
    sortingFn: 'datetime',
    filterFn: 'equalsString',
  },
  {
    accessorKey: "childName", // Use fetched childName
    header: ({ column }) => (
      <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
        Дитина / Батько <ArrowUpDown className="ml-2 h-4 w-4" />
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
    accessorKey: "className", // Use fetched className
    header: ({ column }) => (
      <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
        Заняття <ArrowUpDown className="ml-2 h-4 w-4" />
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
  {
    accessorKey: "amount",
    header: ({ column }) => (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} className="justify-end w-full">
            Сума, грн. <ArrowUpDown className="ml-2 h-4 w-4" />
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
      const record = row.original; // This is now PaymentRecordWithDetails
      const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

      return (
        <>
          <Button
            variant="ghost" size="icon"
            className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => setIsDeleteDialogOpen(true)}
            aria-label="Видалити платіж"
          >
             <Trash2 className="h-4 w-4" />
          </Button>
          <DeletePaymentDialog
            recordId={record.id}
            paymentDate={record.paymentDate} // Pass date string
            childName={record.childName} // Pass names from detailed record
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