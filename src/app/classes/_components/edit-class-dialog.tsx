// src/app/classes/_components/edit-class-dialog.tsx
"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { doc, updateDoc, Timestamp } from "firebase/firestore";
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
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { classSchema, type ClassInput } from "@/lib/validators";
import type { Class } from "../types";

interface EditClassDialogProps {
  classItem: Class; // Changed name for clarity
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

// Form input only includes editable fields directly in this dialog
// Added teachers here to ensure it's part of the form data, although managed separately
type EditClassFormInput = Pick<ClassInput, 'title' | 'capacity' | 'latency' | 'teachers'>;

const editClassFormSchema = classSchema.pick({
    title: true,
    capacity: true,
    latency: true,
    teachers: true, // Include teachers in the picked schema
});


export function EditClassDialog({ classItem, isOpen, onOpenChange }: EditClassDialogProps) {
  const { toast } = useToast();
  const isDbAvailable = !!db;

  const form = useForm<EditClassFormInput>({
    resolver: zodResolver(editClassFormSchema),
    defaultValues: {
      title: classItem.title,
      capacity: classItem.capacity,
      latency: classItem.latency,
      teachers: classItem.teachers ?? [], // Initialize teachers
    },
  });

   // Reset form when the class data changes or dialog opens
   useEffect(() => {
    if (isOpen) {
      form.reset({
        title: classItem.title,
        capacity: classItem.capacity,
        latency: classItem.latency,
        teachers: classItem.teachers ?? [], // Reset teachers array as well
      });
    }
  }, [classItem, isOpen, form]);

  const { isSubmitting } = form.formState;

  async function onSubmit(values: EditClassFormInput) {
     // Only update core fields from this form, teachers/schedule/children are managed via their dialogs
     const valuesToUpdate = {
        title: values.title,
        capacity: values.capacity,
        latency: values.latency,
     };
     console.log("Submitting updated class values:", valuesToUpdate);

      if (!db) {
        console.error("Firestore DB instance is not available.");
        toast({
            title: "Помилка",
            description: "Не вдалося підключитися до бази даних. Зміни не збережено.",
            variant: "destructive",
        });
        return;
     }

     try {
        const classRef = doc(db, "classes", classItem.id);
        await updateDoc(classRef, {
            ...valuesToUpdate, // Update only the fields from this form
            updatedAt: Timestamp.now(),
        });
         console.log("Class updated successfully");

        onOpenChange(false);
        toast({
           title: "Заняття оновлено",
           description: `"${values.title}" успішно оновлено.`,
            variant: "default",
        });
         window.location.reload(); // Simple refresh
     } catch (error) {
        console.error("Не вдалося оновити заняття:", error);
        toast({
           title: "Помилка",
           description: "Не вдалося оновити заняття. Будь ласка, спробуйте ще раз.",
           variant: "destructive",
        });
     }
  }


  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Редагувати заняття</DialogTitle>
           <DialogDescription>
            {isDbAvailable
                ? `Оновіть основні дані для "${classItem.title}". Розклад, діти та викладачі керуються окремо.` // Updated description
                : 'База даних недоступна. Редагування неможливе.'
            }
          </DialogDescription>
        </DialogHeader>
         {isDbAvailable ? (
            <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 py-4">
                <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Назва заняття</FormLabel>
                    <FormControl>
                        <Input placeholder="Англійська для малюків" {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                 <FormField
                control={form.control}
                name="capacity"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Місткість (макс. дітей)</FormLabel>
                    <FormControl>
                        <Input type="number" min="1" placeholder="10" {...field} onChange={e => field.onChange(parseInt(e.target.value, 10) || 1)} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <FormField
                control={form.control}
                name="latency"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Тривалість</FormLabel>
                    <FormControl>
                        <Input placeholder="45 хвилин" {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />

                {/* Schedule, Children, and Teachers are managed via their respective dialogs */}
                <DialogFooter>
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
                    Скасувати
                </Button>
                <Button type="submit" disabled={isSubmitting || !isDbAvailable}>
                    {isSubmitting ? (
                    <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Збереження...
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
                 Неможливо редагувати заняття через проблеми з базою даних.
             </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
