// src/app/clients/_components/remove-child-dialog.tsx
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
import type { Child, Client } from "../types"; // Changed Parent to Client
import { Timestamp } from "firebase/firestore"; // Ensure Timestamp is imported

interface RemoveChildDialogProps {
  clientId: string; // Changed from parentId
  childToRemove: Child;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RemoveChildDialog({
  clientId, // Changed prop name
  childToRemove,
  isOpen,
  onOpenChange,
}: RemoveChildDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();
  const isDbAvailable = !!db;

  async function handleRemove() {
    setIsDeleting(true);
    console.log("Attempting to remove child:", childToRemove.id, "from client:", clientId); // Changed text and variable

    if (!db) {
      console.error("Firestore DB instance is not available.");
      toast({
        title: "Error",
        description: "Could not connect to the database.",
        variant: "destructive",
      });
      setIsDeleting(false);
      return;
    }

    try {
      const clientRef = doc(db, "clients", clientId); // Changed collection name and variable

      // Use arrayRemove to remove the specific child object
      // Firestore matches the exact object, ensure childToRemove has the correct structure
      await updateDoc(clientRef, {
        children: arrayRemove(childToRemove),
        updatedAt: Timestamp.now(),
      });

      console.log("Child removed successfully from client:", clientId); // Changed text and variable

      onOpenChange(false); // Close dialog on success
      toast({
        title: "Child Removed",
        description: `${childToRemove.firstName} successfully removed.`,
        variant: "default",
      });
      window.location.reload(); // Simple refresh

    } catch (error) {
      console.error("Failed to remove child:", error);
      // Firestore might have issues matching the object exactly if it was modified elsewhere.
      // Fetching the client doc and manually filtering might be a fallback.
      toast({
        title: "Error",
        description: "Failed to remove child. Data might be outdated. Please refresh the page.",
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
          <AlertDialogTitle>Are you sure?</AlertDialogTitle>
          <AlertDialogDescription>
            {isDbAvailable ? (
              <>
                This action will remove the child record for{" "}
                <strong>{childToRemove.firstName}</strong> from this client. {/* Changed text */}
                This action cannot be undone.
              </>
            ) : (
              <span className="text-destructive">Database is unavailable. Deletion is not possible.</span>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleRemove}
            disabled={isDeleting || !isDbAvailable}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isDeleting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Removing...
              </>
            ) : (
              <>
                <UserMinus className="mr-2 h-4 w-4" /> Yes, remove child
              </>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

