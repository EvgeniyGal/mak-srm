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
// import { deleteChildAction } from "../actions"; // Assuming server action

interface DeleteChildDialogProps {
  childId: string;
  childName: string;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeleteChildDialog({
  childId,
  childName,
  isOpen,
  onOpenChange,
}: DeleteChildDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();

  async function handleDelete() {
    setIsDeleting(true);
    console.log("Attempting to delete child:", childId);
    // TODO: Implement Server Action for deleting child
    // For now, client-side delete for demonstration (not recommended for production)
    try {
      const childRef = doc(db, "children", childId);
      await deleteDoc(childRef);
      console.log("Child deleted successfully");

      onOpenChange(false); // Close dialog on success
      toast({
        title: "Дитину видалено",
        description: `${childName} успішно видалено.`,
        variant: "default",
      });
      // Consider revalidating data or using real-time listeners
       window.location.reload(); // Simple refresh for now
    } catch (error) {
      console.error("Не вдалося видалити дитину:", error);
      toast({
        title: "Помилка",
        description: "Не вдалося видалити дитину. Будь ласка, спробуйте ще раз.",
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
            Цю дію неможливо скасувати. Це назавжди видалить запис дитини{" "}
            <strong>{childName}</strong> та видалить їхні дані з наших серверів.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Скасувати</AlertDialogCancel>
           <AlertDialogAction
            onClick={handleDelete}
            disabled={isDeleting}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90" // Destructive styling
          >
            {isDeleting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Видалення...
              </>
            ) : (
               <>
                 <Trash2 className="mr-2 h-4 w-4" /> Так, видалити дитину
               </>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
