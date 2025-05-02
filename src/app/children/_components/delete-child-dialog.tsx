"use client";

import { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";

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
    try {
      // TODO: Replace console.log with actual server action call
      // await deleteChildAction(childId);

      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      console.log("Simulated delete success");

      onOpenChange(false); // Close dialog on success
      toast({
        title: "Child Deleted",
        description: `${childName} has been successfully deleted.`,
        variant: "default",
      });
      // TODO: Trigger data refresh / revalidation
    } catch (error) {
      console.error("Failed to delete child:", error);
      toast({
        title: "Error",
        description: "Failed to delete child. Please try again.",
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
            This action cannot be undone. This will permanently delete the child record for{" "}
            <strong>{childName}</strong> and remove their data from our servers.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
           <AlertDialogAction
            onClick={handleDelete}
            disabled={isDeleting}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90" // Destructive styling
          >
            {isDeleting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Deleting...
              </>
            ) : (
               <>
                 <Trash2 className="mr-2 h-4 w-4" /> Yes, delete child
               </>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
