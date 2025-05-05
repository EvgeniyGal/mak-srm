// src/app/teachers/_components/delete-teacher-dialog.tsx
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

interface DeleteTeacherDialogProps {
  teacherId: string;
  teacherName: string;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeleteTeacherDialog({
  teacherId,
  teacherName,
  isOpen,
  onOpenChange,
}: DeleteTeacherDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();
   const isDbAvailable = !!db;

  async function handleDelete() {
    setIsDeleting(true);
    console.log("Attempting to delete teacher:", teacherId);

     if (!db) {
        console.error("Firestore DB instance is not available.");
        toast({ title: "Помилка", description: "База даних недоступна.", variant: "destructive" });
         setIsDeleting(false);
        return;
     }

    try {
       const teacherRef = doc(db, "teachers", teacherId);
       await deleteDoc(teacherRef);
       console.log("Teacher deleted successfully");

      onOpenChange(false);
      toast({ title: "Викладача видалено", description: `${teacherName} успішно видалено.`, variant: "default" });
       window.location.reload(); // Simple refresh
    } catch (error) {
      console.error("Не вдалося видалити викладача:", error);
      toast({ title: "Помилка", description: "Не вдалося видалити викладача.", variant: "destructive" });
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
                 Цю дію неможливо скасувати. Це назавжди видалить запис викладача{" "}
                 <strong>{teacherName}</strong> з наших серверів.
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
                <Trash2 className="mr-2 h-4 w-4" /> Так, видалити викладача
              </>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
