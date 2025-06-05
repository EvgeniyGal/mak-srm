// src/app/payments/_components/delete-payment-dialog.tsx
"use client";

import { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { doc, deleteDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO } from 'date-fns';
import { enUS } from 'date-fns/locale'; // Changed to enUS

interface DeletePaymentDialogProps {
  recordId: string;
  paymentDate: string;
  childName: string;
  className: string;
  amount: number;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeletePaymentDialog({
  recordId,
  paymentDate,
  childName,
  className,
  amount,
  isOpen,
  onOpenChange,
}: DeletePaymentDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();
  const isDbAvailable = !!db;

  let displayDate = paymentDate;
  try {
     const parsedDate = parseISO(paymentDate + 'T00:00:00Z');
     displayDate = format(parsedDate, "PPP", { locale: enUS }); // locale
  } catch (e) {
     console.error("Failed to format payment date for display:", paymentDate, e);
  }

   const formattedAmount = new Intl.NumberFormat("en-US", { // Changed to en-US
        style: "currency",
        currency: "USD", // Changed to USD
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    }).format(amount);


  async function handleDelete() {
    setIsDeleting(true);
    console.log("Attempting to delete payment record:", recordId);

    if (!db) {
      toast({ title: "Error", description: "Database is unavailable.", variant: "destructive" }); // Translated
      setIsDeleting(false);
      return;
    }

    try {
       const recordRef = doc(db, "payments", recordId);
       await deleteDoc(recordRef);
       console.log("Payment record deleted successfully");

      onOpenChange(false);
      toast({
        title: "Payment Deleted", // Translated
        description: `Payment of ${formattedAmount} for ${childName} (${className}) on ${displayDate} has been deleted.`, // Translated & currency
         variant: "default",
      });
       window.location.reload();
    } catch (error) {
      console.error("Failed to delete payment:", error); // Translated
      toast({ title: "Error", description: "Failed to delete payment.", variant: "destructive" }); // Translated
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <AlertDialog open={isOpen} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle> {/* Translated */}
           <AlertDialogDescription>
             {isDbAvailable ? (
               <>
                 This action cannot be undone. This will permanently delete the payment of{" "} {/* Translated */}
                 <strong>{formattedAmount}</strong> for{" "} {/* currency */}
                 <strong>{childName}</strong> in class <strong>{className}</strong> for the date <strong>{displayDate}</strong>. {/* Translated */}
               </>
             ) : (
               <span className="text-destructive">Database is unavailable. Deletion is not possible.</span> // Translated
             )}
           </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel> {/* Translated */}
          <AlertDialogAction
            onClick={handleDelete}
            disabled={isDeleting || !isDbAvailable}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isDeleting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Deleting... {/* Translated */}
              </>
            ) : (
              <>
                <Trash2 className="mr-2 h-4 w-4" /> Yes, delete payment {/* Translated */}
              </>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
