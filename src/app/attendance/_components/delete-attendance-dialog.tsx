// src/app/attendance/_components/delete-attendance-dialog.tsx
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

interface DeleteAttendanceDialogProps {
  recordId: string;
  recordDate: string; // YYYY-MM-DD
  childName: string;
  className: string;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeleteAttendanceDialog({
  recordId,
  recordDate,
  childName,
  className,
  isOpen,
  onOpenChange,
}: DeleteAttendanceDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();
  const isDbAvailable = !!db;

  // Format date for display
  let displayDate = recordDate;
  try {
     const parsedDate = parseISO(recordDate + 'T00:00:00Z'); // Ensure parsing as date part
     displayDate = format(parsedDate, "PPP", { locale: uk });
  } catch (e) {
     console.error("Failed to format date for display:", recordDate, e);
     // Keep original string if formatting fails
  }


  async function handleDelete() {
    setIsDeleting(true);
    console.log("Attempting to delete attendance record:", recordId);

    if (!db) {
      toast({ title: "Помилка", description: "База даних недоступна.", variant: "destructive" });
      setIsDeleting(false);
      return;
    }

    try {
       const recordRef = doc(db, "attendance", recordId);
       await deleteDoc(recordRef);
       console.log("Attendance record deleted successfully");

      onOpenChange(false);
      toast({
        title: "Запис видалено",
        description: `Запис відвідуваності для ${childName} (${className}) на ${displayDate} видалено.`,
         variant: "default",
      });
       window.location.reload(); // Simple refresh for now
    } catch (error) {
      console.error("Не вдалося видалити запис відвідуваності:", error);
      toast({ title: "Помилка", description: "Не вдалося видалити запис.", variant: "destructive" });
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
                 Цю дію неможливо скасувати. Це назавжди видалить запис відвідуваності для{" "}
                 <strong>{childName}</strong> у занятті <strong>{className}</strong> за дату <strong>{displayDate}</strong>.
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
                <Trash2 className="mr-2 h-4 w-4" /> Так, видалити запис
              </>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
```