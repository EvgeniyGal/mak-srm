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
        toast({ title: "Error", description: "Database unavailable.", variant: "destructive" });
         setIsDeleting(false);
        return;
     }

    try {
       const teacherRef = doc(db, "teachers", teacherId);
       await deleteDoc(teacherRef);
       console.log("Teacher deleted successfully");

      onOpenChange(false);
      toast({ title: "Teacher Deleted", description: `${teacherName} successfully deleted.`, variant: "default" });
       window.location.reload(); // Simple refresh
    } catch (error) {
      console.error("Failed to delete teacher:", error);
      toast({ title: "Error", description: "Failed to delete teacher.", variant: "destructive" });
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
                 This action cannot be undone. This will permanently delete the teacher record for{" "}
                 <strong>{teacherName}</strong> from our servers.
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
                <Trash2 className="mr-2 h-4 w-4" /> Yes, delete teacher
              </>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
