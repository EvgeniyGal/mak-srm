// src/app/parents/_components/edit-parent-dialog.tsx
"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { doc, updateDoc, Timestamp } from "firebase/firestore"; // Import Firestore functions
import { db } from "@/lib/firebase/config"; // Import db instance

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { parentSchema, type ParentInput } from "@/lib/validators";
import type { Parent } from "../types";
// import { updateParentAction } from "../actions"; // Assuming server action

interface EditParentDialogProps {
  parent: Parent;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditParentDialog({ parent, isOpen, onOpenChange }: EditParentDialogProps) {
  const { toast } = useToast();
  const isDbAvailable = !!db; // Check if db is initialized

  const form = useForm<ParentInput>({
    resolver: zodResolver(parentSchema),
    // Initialize with parent data
    defaultValues: {
      firstName: parent.firstName,
      lastName: parent.lastName,
      phone: parent.phone,
      email: parent.email ?? "",
      comment: parent.comment ?? "",
      children: parent.children ?? [], // Initialize with existing children or empty array
    },
  });

   // Reset form when the parent data changes or dialog opens
   useEffect(() => {
    if (isOpen) {
      form.reset({
        firstName: parent.firstName,
        lastName: parent.lastName,
        phone: parent.phone,
        email: parent.email ?? "",
        comment: parent.comment ?? "",
        children: parent.children ?? [], // Reset children array as well
      });
    }
  }, [parent, isOpen, form]);


  const { isSubmitting } = form.formState;

  async function onSubmit(values: ParentInput) {
     // Make sure children array is included, even if empty
     const valuesToUpdate = {
       ...values,
       children: values.children ?? [], // Ensure children is always an array
     };
     console.log("Submitting updated values:", valuesToUpdate);

      if (!db) {
        console.error("Firestore DB instance is not available.");
        toast({
            title: "Помилка",
            description: "Не вдалося підключитися до бази даних. Зміни не збережено.",
            variant: "destructive",
        });
        return;
     }

     // TODO: Implement Server Action for updating parent
     // For now, client-side update for demonstration (not recommended for production)
     try {
        const parentRef = doc(db, "parents", parent.id);
        await updateDoc(parentRef, {
            ...valuesToUpdate, // Use valuesToUpdate which includes the children array
             updatedAt: Timestamp.now(), // Use Firestore Timestamp
        });
         console.log("Parent updated successfully");

        onOpenChange(false); // Close dialog on success
        toast({
           title: "Батька оновлено",
           description: `${values.firstName} ${values.lastName} успішно оновлено.`,
            variant: "default",
        });
        // Consider revalidating data or using real-time listeners
         window.location.reload(); // Simple refresh for now
     } catch (error) {
        console.error("Не вдалося оновити батька:", error);
        toast({
           title: "Помилка",
           description: "Не вдалося оновити батька. Будь ласка, спробуйте ще раз.",
           variant: "destructive",
        });
     }
  }


  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Редагувати батька</DialogTitle>
           <DialogDescription>
            {isDbAvailable
                ? `Оновіть дані для ${parent.firstName} ${parent.lastName}. Натисніть "Зберегти зміни", коли закінчите.`
                : 'База даних недоступна. Неможливо редагувати батька.'
            }
          </DialogDescription>
        </DialogHeader>
         {isDbAvailable ? (
            <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 py-4">
                <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Ім'я</FormLabel>
                    <FormControl>
                        <Input placeholder="Іван" {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <FormField
                control={form.control}
                name="lastName"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Прізвище</FormLabel>
                    <FormControl>
                        <Input placeholder="Петров" {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Номер телефону</FormLabel>
                    <FormControl>
                        <Input type="tel" placeholder="+380 XX XXX XX XX" {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Електронна пошта (необов'язково)</FormLabel>
                    <FormControl>
                        <Input type="email" placeholder="ivan.petrov@example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <FormField
                control={form.control}
                name="comment"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Коментар (необов'язково)</FormLabel>
                    <FormControl>
                        <Textarea placeholder="Будь-які додаткові нотатки..." {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                {/* Children are now managed via the ChildrenCell component, no direct form field here */}
                <DialogFooter>
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
                    Скасувати
                </Button>
                <Button type="submit" disabled={isSubmitting || !isDbAvailable}>
                    {isSubmitting ? (
                    <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Збереження змін...
                    </>
                    ) : (
                    "Зберегти зміни"
                    )}
                </Button>
                </DialogFooter>
            </form>
            </Form>
        ) : (
             <div className="py-4 text-center text-muted-foreground">
                 Неможливо редагувати батька через проблеми з підключенням до бази даних.
             </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
