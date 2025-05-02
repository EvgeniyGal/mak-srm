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
// import { deleteParentAction } from "../actions"; // Assuming you have a server action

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

  async function handleDelete() {
    setIsDeleting(true);
    console.log("Attempting to delete parent:", parentId);
    try {
      // TODO: Replace console.log with actual server action call
      // await deleteParentAction(parentId);

       // Simulate API call delay
       await new Promise(resolve => setTimeout(resolve, 1000));
       console.log("Simulated delete success");


      onOpenChange(false); // Close dialog on success
      toast({
        title: "Parent Deleted",
        description: `${parentName} has been successfully deleted.`,
         variant: "default",
      });
      // TODO: Trigger data refresh / revalidation
    } catch (error) {
      console.error("Failed to delete parent:", error);
      toast({
        title: "Error",
        description: "Failed to delete parent. Please try again.",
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
            This action cannot be undone. This will permanently delete the parent record for{" "}
            <strong>{parentName}</strong> and remove their data from our servers.
             Associated children records will need to be handled separately. {/* Clarification */}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={isDeleting}
             className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isDeleting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Deleting...
              </>
            ) : (
              <>
                <Trash2 className="mr-2 h-4 w-4" /> Yes, delete parent
              </>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
