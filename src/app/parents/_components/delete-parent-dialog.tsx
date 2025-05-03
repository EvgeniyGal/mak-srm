"use client";

import { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { doc, deleteDoc } from "firebase/firestore"; // Import Firestore functions
import { db } from "@/lib/firebase/config"; // Import db instance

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
// import { deleteParentAction } from "../actions"; // Assuming server action

interface DeleteParentDialogProps {
  parentId: string;
  parentName: string;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeleteParentDialog({
  parentId,
  parentName,
  isOpen,
  onOpenChange,
}: DeleteParentDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();
   const isDbAvailable = !!db; // Check if db is initialized

  async function handleDelete() {
    setIsDeleting(true);
    console.log("Attempting to delete parent:", parentId);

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

     // TODO: Implement Server Action for deleting parent
     // For now, client-side delete for demonstration (not recommended for production)
    try {
       const parentRef = doc(db, "parents", parentId);
       await deleteDoc(parentRef);
       console.log("Parent deleted successfully");

      onOpenChange(false); // Close dialog on success
      toast({
        title: "Батька видалено",
        description: `${parentName} успішно видалено.`,
         variant: "default",
      });
       // Consider revalidating data or using real-time listeners
       window.location.reload(); // Simple refresh for now
    } catch (error) {
      console.error("Не вдалося видалити батька:", error);
      toast({
        title: "Помилка",
        description: "Не вдалося видалити батька. Будь ласка, спробуйте ще раз.",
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
                 Цю дію неможливо скасувати. Це назавжди видалить запис батька{" "}
                 <strong>{parentName}</strong> та видалить їхні дані з наших серверів.
                 Пов'язані записи дітей потрібно буде обробити окремо. {/* Clarification */}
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
            disabled={isDeleting || !isDbAvailable} // Disable if deleting or DB not available
             className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isDeleting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Видалення...
              </>
            ) : (
              <>
                <Trash2 className="mr-2 h-4 w-4" /> Так, видалити батька
              </>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
