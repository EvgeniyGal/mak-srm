// src/app/classes/_components/delete-class-dialog.tsx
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

interface DeleteClassDialogProps {
  classId: string;
  className: string; // Name of the class for confirmation message
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeleteClassDialog({
  classId,
  className,
  isOpen,
  onOpenChange,
}: DeleteClassDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();
   const isDbAvailable = !!db;

  async function handleDelete() {
    setIsDeleting(true);
    console.log("Attempting to delete class:", classId);

     if (!db) {
        console.error("Firestore DB instance is not available.");
        toast({
            title: "Помилка",
            description: "Не вдалося підключитися до бази даних. Видалення неможливе.",
            variant: "destructive",
        });
         setIsDeleting(false);
        return;
     }

    try {
       const classRef = doc(db, "classes", classId);
       await deleteDoc(classRef);
       console.log("Class deleted successfully");

      onOpenChange(false); // Close dialog on success
      toast({
        title: "Заняття видалено",
        description: `Заняття "${className}" успішно видалено.`,
         variant: "default",
      });
       window.location.reload(); // Simple refresh for now
    } catch (error) {
      console.error("Не вдалося видалити заняття:", error);
      toast({
        title: "Помилка",
        description: "Не вдалося видалити заняття. Будь ласка, спробуйте ще раз.",
        variant: "destructive",
      });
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
                 Цю дію неможливо скасувати. Це назавжди видалить запис заняття{" "}
                 <strong>{className}</strong> та всі пов'язані з ним дані (розклад, список дітей) з наших серверів.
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
                <Trash2 className="mr-2 h-4 w-4" /> Так, видалити заняття
              </>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
