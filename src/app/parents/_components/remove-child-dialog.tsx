// src/app/parents/_components/remove-child-dialog.tsx
"use client";

import { useState } from "react";
import { Loader2, Trash2, UserMinus } from "lucide-react";
import { doc, updateDoc, arrayRemove, getDoc } from "firebase/firestore";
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
import type { Child, Parent } from "../types";

interface RemoveChildDialogProps {
  parentId: string;
  childToRemove: Child;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RemoveChildDialog({
  parentId,
  childToRemove,
  isOpen,
  onOpenChange,
}: RemoveChildDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();
  const isDbAvailable = !!db;

  async function handleRemove() {
    setIsDeleting(true);
    console.log("Attempting to remove child:", childToRemove.id, "from parent:", parentId);

    if (!db) {
      console.error("Firestore DB instance is not available.");
      toast({
        title: "Помилка",
        description: "Не вдалося підключитися до бази даних.",
        variant: "destructive",
      });
      setIsDeleting(false);
      return;
    }

    try {
      const parentRef = doc(db, "parents", parentId);

      // Use arrayRemove to remove the specific child object
      // Firestore matches the exact object, ensure childToRemove has the correct structure
      await updateDoc(parentRef, {
        children: arrayRemove(childToRemove),
        updatedAt: Timestamp.now(),
      });

      console.log("Child removed successfully from parent:", parentId);

      onOpenChange(false); // Close dialog on success
      toast({
        title: "Дитину видалено",
        description: `${childToRemove.firstName} успішно видалено.`,
        variant: "default",
      });
      window.location.reload(); // Simple refresh

    } catch (error) {
      console.error("Не вдалося видалити дитину:", error);
      // Firestore might have issues matching the object exactly if it was modified elsewhere.
      // Fetching the parent doc and manually filtering might be a fallback.
      toast({
        title: "Помилка",
        description: "Не вдалося видалити дитину. Можливо, дані застаріли. Спробуйте оновити сторінку.",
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
          <AlertDialogTitle>Ви впевнені?</AlertDialogTitle>
          <AlertDialogDescription>
            {isDbAvailable ? (
              <>
                Ця дія видалить запис дитини{" "}
                <strong>{childToRemove.firstName}</strong> з цього батька.
                Цю дію неможливо скасувати.
              </>
            ) : (
              <span className="text-destructive">База даних недоступна. Видалення неможливе.</span>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Скасувати</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleRemove}
            disabled={isDeleting || !isDbAvailable}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isDeleting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Видалення...
              </>
            ) : (
              <>
                <UserMinus className="mr-2 h-4 w-4" /> Так, видалити дитину
              </>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// Add Timestamp import if not already present
import { Timestamp } from "firebase/firestore";
