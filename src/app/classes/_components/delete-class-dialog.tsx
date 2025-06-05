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
            title: "Error",
            description: "Could not connect to the database. Deletion failed.",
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
        title: "Class Deleted",
        description: `Class "${className}" successfully deleted.`,
         variant: "default",
      });
       window.location.reload(); // Simple refresh for now
    } catch (error) {
      console.error("Failed to delete class:", error);
      toast({
        title: "Error",
        description: "Failed to delete class. Please try again.",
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
          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
           <AlertDialogDescription>
             {isDbAvailable ? (
               <>
                 This action cannot be undone. This will permanently delete the class record for{" "}
                 <strong>{className}</strong> and all associated data (schedule, list of children) from our servers.
               </>
             ) : (
               <span className="text-destructive">Database is unavailable. Deletion is not possible.</span>
             )}
           </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={isDeleting || !isDbAvailable}
             className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isDeleting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Deleting...
              </>
            ) : (
              <>
                <Trash2 className="mr-2 h-4 w-4" /> Yes, delete class
              </>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

