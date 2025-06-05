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
import { enUS } from 'date-fns/locale'; // Changed to enUS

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

  let displayDate = recordDate;
  try {
     const parsedDate = parseISO(recordDate + 'T00:00:00Z');
     displayDate = format(parsedDate, "PPP", { locale: enUS }); // Changed to enUS
  } catch (e) {
     console.error("Failed to format date for display:", recordDate, e);
  }


  async function handleDelete() {
    setIsDeleting(true);
    console.log("Attempting to delete attendance record:", recordId);

    if (!db) {
      toast({ title: "Error", description: "Database is unavailable.", variant: "destructive" });
      setIsDeleting(false);
      return;
    }

    try {
       const recordRef = doc(db, "attendance", recordId);
       await deleteDoc(recordRef);
       console.log("Attendance record deleted successfully");

      onOpenChange(false);
      toast({
        title: "Record Deleted",
        description: `Attendance record for ${childName} (${className}) on ${displayDate} has been deleted.`,
         variant: "default",
      });
       window.location.reload();
    } catch (error) {
      console.error("Failed to delete attendance record:", error);
      toast({ title: "Error", description: "Failed to delete record.", variant: "destructive" });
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
                 This action cannot be undone. This will permanently delete the attendance record for{" "}
                 <strong>{childName}</strong> in class <strong>{className}</strong> for <strong>{displayDate}</strong>.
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
                <Trash2 className="mr-2 h-4 w-4" /> Yes, delete record
              </>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
