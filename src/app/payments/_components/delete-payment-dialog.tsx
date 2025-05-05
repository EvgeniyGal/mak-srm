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
import { uk } from 'date-fns/locale';

interface DeletePaymentDialogProps {
  recordId: string;
  paymentDate: string; // YYYY-MM-DD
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

  // Format date for display
  let displayDate = paymentDate;
  try {
     const parsedDate = parseISO(paymentDate + 'T00:00:00Z'); // Ensure parsing as date part
     displayDate = format(parsedDate, "PPP", { locale: uk });
  } catch (e) {
     console.error("Failed to format payment date for display:", paymentDate, e);
     // Keep original string if formatting fails
  }

  // Format amount for display
   const formattedAmount = new Intl.NumberFormat("uk-UA", {
        style: "currency",
        currency: "UAH",
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    }).format(amount);


  async function handleDelete() {
    setIsDeleting(true);
    console.log("Attempting to delete payment record:", recordId);

    if (!db) {
      toast({ title: "Помилка", description: "База даних недоступна.", variant: "destructive" });
      setIsDeleting(false);
      return;
    }

    try {
       const recordRef = doc(db, "payments", recordId);
       await deleteDoc(recordRef);
       console.log("Payment record deleted successfully");

      onOpenChange(false);
      toast({
        title: "Платіж видалено",
        description: `Платіж на суму ${formattedAmount} для ${childName} (${className}) від ${displayDate} видалено.`,
         variant: "default",
      });
       window.location.reload(); // Simple refresh for now
    } catch (error) {
      console.error("Не вдалося видалити платіж:", error);
      toast({ title: "Помилка", description: "Не вдалося видалити платіж.", variant: "destructive" });
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <AlertDialog open={isOpen} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Ви абсолютно впевнені?</AlertDialogTitle>
           <AlertDialogDescription>
             {isDbAvailable ? (
               <>
                 Цю дію неможливо скасувати. Це назавжди видалить платіж на суму{" "}
                 <strong>{formattedAmount}</strong> для{" "}
                 <strong>{childName}</strong> за заняття <strong>{className}</strong> від дати <strong>{displayDate}</strong>.
               </>
             ) : (
               <span className="text-destructive">База даних недоступна. Видалення неможливе.</span>
             )}
           </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Скасувати</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={isDeleting || !isDbAvailable}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isDeleting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Видалення...
              </>
            ) : (
              <>
                <Trash2 className="mr-2 h-4 w-4" /> Так, видалити платіж
              </>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
