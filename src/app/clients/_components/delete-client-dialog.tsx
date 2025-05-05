// src/app/clients/_components/delete-client-dialog.tsx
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
// import { deleteClientAction } from "../actions"; // Assuming server action

interface DeleteClientDialogProps { // Renamed interface
  clientId: string; // Changed from parentId
  clientName: string; // Changed from parentName
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeleteClientDialog({ // Renamed component
  clientId, // Changed prop name
  clientName, // Changed prop name
  isOpen,
  onOpenChange,
}: DeleteClientDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();
   const isDbAvailable = !!db; // Check if db is initialized

  async function handleDelete() {
    setIsDeleting(true);
    console.log("Attempting to delete client:", clientId); // Changed text and variable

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

     // TODO: Implement Server Action for deleting client
     // For now, client-side delete for demonstration (not recommended for production)
    try {
       const clientRef = doc(db, "clients", clientId); // Changed collection name and variable
       await deleteDoc(clientRef);
       console.log("Client deleted successfully"); // Changed text

      onOpenChange(false); // Close dialog on success
      toast({
        title: "Клієнта видалено", // Changed text
        description: `${clientName} успішно видалено.`, // Changed variable
         variant: "default",
      });
       // Consider revalidating data or using real-time listeners
       window.location.reload(); // Simple refresh for now
    } catch (error) {
      console.error("Не вдалося видалити клієнта:", error); // Changed text
      toast({
        title: "Помилка",
        description: "Не вдалося видалити клієнта. Будь ласка, спробуйте ще раз.", // Changed text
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
                 Цю дію неможливо скасувати. Це назавжди видалить запис клієнта{" "} {/* Changed text */}
                 <strong>{clientName}</strong> та видалить їхні дані з наших серверів. {/* Changed variable */}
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
                <Trash2 className="mr-2 h-4 w-4" /> Так, видалити клієнта {/* Changed text */}
              </>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
