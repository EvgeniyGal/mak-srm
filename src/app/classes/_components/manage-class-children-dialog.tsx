// src/app/classes/_components/manage-class-children-dialog.tsx
"use client";

import { useEffect, useState } from "react";
import { Loader2, UserPlus, UserMinus, Search } from "lucide-react";
import { doc, updateDoc, arrayUnion, arrayRemove, Timestamp, collection, getDocs, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import type { ClassChildReferenceInput } from "@/lib/validators"; // Import the reference input type
import type { Client, Child } from "@/app/clients/types"; // Import client and child types
import { Badge } from "@/components/ui/badge";
import { Loading } from "@/components/ui/loading";
import { cn } from "@/lib/utils"; // Import cn utility

interface ManageClassChildrenDialogProps {
  classId: string;
  currentChildrenRefs: ClassChildReferenceInput[]; // Expecting refs with IDs only
  capacity: number;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

// Interface for potential children to add, including client name for display
interface PotentialChild extends Child {
    clientId: string;
    clientName: string;
}

export function ManageClassChildrenDialog({
  classId,
  currentChildrenRefs,
  capacity,
  isOpen,
  onOpenChange,
}: ManageClassChildrenDialogProps) {
  const { toast } = useToast();
  const isDbAvailable = !!db;
  const [isUpdating, setIsUpdating] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [potentialChildren, setPotentialChildren] = useState<PotentialChild[]>([]);
  const [isLoadingChildren, setIsLoadingChildren] = useState(false);
  // State now stores selected child IDs and their corresponding client IDs
  const [selectedChildrenRefs, setSelectedChildrenRefs] = useState<Map<string, string>>(
     new Map(currentChildrenRefs.map(ref => [ref.childId, ref.clientId])) // Initialize Map<childId, clientId>
  );

  // Fetch all children from all clients when the dialog opens
  useEffect(() => {
    async function fetchAllChildren() {
      if (!isOpen || !db) return;
      setIsLoadingChildren(true);
      setPotentialChildren([]);
      // Reset selection based on incoming refs
      setSelectedChildrenRefs(new Map(currentChildrenRefs.map(ref => [ref.childId, ref.clientId])));

      try {
        const clientsCol = collection(db, 'clients');
        const clientsSnapshot = await getDocs(clientsCol);
        const allPotentialChildren: PotentialChild[] = [];

        clientsSnapshot.docs.forEach(clientDoc => {
          const clientData = clientDoc.data() as Client;
          const clientId = clientDoc.id;
          const clientName = `${clientData.firstName} ${clientData.lastName}`;

          if (clientData.children && Array.isArray(clientData.children)) {
            clientData.children.forEach(child => {
               if (child.id) { // Ensure child has an ID
                  allPotentialChildren.push({
                    ...child,
                    clientId: clientId,
                    clientName: clientName,
                  });
               }
            });
          }
        });
        setPotentialChildren(allPotentialChildren);
      } catch (error) {
        console.error("Не вдалося завантажити список дітей:", error);
        toast({ title: "Помилка", description: "Не вдалося завантажити список дітей.", variant: "destructive" });
      } finally {
        setIsLoadingChildren(false);
      }
    }
    fetchAllChildren();
  }, [isOpen, db, toast, currentChildrenRefs]); // Re-fetch if currentChildrenRefs prop changes

  const filteredChildren = potentialChildren.filter(child =>
    child.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    child.clientName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleToggleChild = (child: PotentialChild) => {
    const newSelectedRefs = new Map(selectedChildrenRefs);
    if (newSelectedRefs.has(child.id)) {
      newSelectedRefs.delete(child.id);
    } else {
       if (newSelectedRefs.size < capacity) {
           newSelectedRefs.set(child.id, child.clientId); // Store childId -> clientId mapping
       } else {
            toast({
                title: "Досягнуто ліміту",
                description: `Це заняття може вмістити лише ${capacity} ${capacity === 1 ? 'дитину' : 'дітей'}.`,
                variant: "default",
            });
       }
    }
    setSelectedChildrenRefs(newSelectedRefs);
  };

  async function handleSaveChanges() {
     setIsUpdating(true);
     console.log("Saving children refs for class:", classId);

      if (!db) {
        console.error("Firestore DB instance is not available.");
        toast({ title: "Помилка", description: "База даних недоступна.", variant: "destructive" });
        setIsUpdating(false);
        return;
     }

     // Create the array of ClassChildReferenceInput objects based on selected IDs and client IDs
     const newChildrenRefsToSave: ClassChildReferenceInput[] = Array.from(selectedChildrenRefs.entries())
         .map(([childId, clientId]) => ({
             childId: childId,
             clientId: clientId,
         }));

     try {
        const classRef = doc(db, "classes", classId);
        await updateDoc(classRef, {
            children: newChildrenRefsToSave, // Save the array of references (IDs only)
            updatedAt: Timestamp.now(),
        });
         console.log("Children refs updated successfully for class:", classId);

        onOpenChange(false);
        toast({ title: "Список дітей оновлено", variant: "default" });
         window.location.reload(); // Simple refresh
     } catch (error) {
        console.error("Не вдалося оновити список дітей:", error);
        toast({ title: "Помилка", description: "Не вдалося зберегти зміни.", variant: "destructive" });
     } finally {
         setIsUpdating(false);
     }
  }


  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Керувати дітьми у занятті</DialogTitle>
          <DialogDescription>
             Додайте або видаліть дітей. Поточна кількість: {selectedChildrenRefs.size} / {capacity}.
          </DialogDescription>
        </DialogHeader>
         {isDbAvailable ? (
            <div className="grid gap-4 py-4">
               <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                     placeholder="Пошук за ім'ям дитини або батька..."
                     value={searchTerm}
                     onChange={(e) => setSearchTerm(e.target.value)}
                     className="pl-10"
                  />
               </div>

                {isLoadingChildren ? (
                   <Loading message="Завантаження дітей..." />
                ) : potentialChildren.length === 0 ? (
                     <p className="text-center text-muted-foreground py-4">Не знайдено дітей для додавання. Спочатку додайте клієнтів та їх дітей.</p>
                 ) : (
                    <ScrollArea className="h-[40vh] border rounded-md p-2">
                        <div className="space-y-2">
                        {filteredChildren.map((child) => {
                            const isSelected = selectedChildrenRefs.has(child.id); // Check if childId exists in the map
                            const isDisabled = !isSelected && selectedChildrenRefs.size >= capacity;

                            return (
                            <div
                                key={child.id} // Use child.id which is unique across clients
                                className={cn(
                                    "flex items-center justify-between p-2 rounded-md border",
                                    isSelected && "bg-muted",
                                     isDisabled && "opacity-50 cursor-not-allowed"
                                )}
                            >
                                <div>
                                <p className="font-medium">{child.firstName}</p>
                                <p className="text-xs text-muted-foreground">Батько: {child.clientName}</p>
                                </div>
                                <Button
                                variant={isSelected ? "destructive" : "default"}
                                size="sm"
                                onClick={() => !isDisabled && handleToggleChild(child)}
                                disabled={isDisabled || isUpdating}
                                aria-label={isSelected ? `Видалити ${child.firstName}` : `Додати ${child.firstName}`}
                                >
                                {isSelected ? (
                                    <UserMinus className="h-4 w-4" />
                                ) : (
                                    <UserPlus className="h-4 w-4" />
                                )}
                                </Button>
                            </div>
                            );
                        })}
                         {filteredChildren.length === 0 && searchTerm && (
                             <p className="text-center text-muted-foreground py-4">Не знайдено дітей за вашим запитом.</p>
                         )}
                        </div>
                    </ScrollArea>
                 )}

                <DialogFooter>
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isUpdating}>
                    Скасувати
                </Button>
                <Button type="button" onClick={handleSaveChanges} disabled={isUpdating || isLoadingChildren || !isDbAvailable}>
                    {isUpdating ? (
                    <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Збереження...
                    </>
                    ) : (
                    "Зберегти зміни"
                    )}
                </Button>
                </DialogFooter>
            </div>
        ) : (
             <div className="py-4 text-center text-muted-foreground">
                 Неможливо керувати дітьми через проблеми з базою даних.
             </div>
        )}
      </DialogContent>
    </Dialog>
  );
}