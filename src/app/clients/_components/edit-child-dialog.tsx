// src/app/clients/_components/edit-child-dialog.tsx
"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, CalendarIcon } from "lucide-react";
import { doc, updateDoc, getDoc, Timestamp } from "firebase/firestore";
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
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format, parseISO } from "date-fns";
import { uk } from 'date-fns/locale';
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { childSchema, type ChildInput } from "@/lib/validators";
import type { Client, Child } from "../types";
import { z } from 'zod';

interface EditChildDialogProps {
  clientId: string;
  childToEdit: Child;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

// Define a specific input type for the form, excluding the ID initially
type EditChildFormInput = Omit<ChildInput, 'id' | 'dob'> & { dob?: Date };

// Adjust the schema for the form to accept Date for dob
const editChildFormSchema = childSchema.omit({ id: true }).extend({
    dob: z.date().optional(), // Accept Date object for the form picker
});

export function EditChildDialog({ clientId, childToEdit, isOpen, onOpenChange }: EditChildDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const isDbAvailable = !!db;
  const currentYear = new Date().getFullYear();


  const form = useForm<EditChildFormInput>({
    resolver: zodResolver(editChildFormSchema),
    defaultValues: {
      firstName: childToEdit.firstName,
       // Parse string DOB from childToEdit into a Date object if it exists
      dob: childToEdit.dob ? parseISO(childToEdit.dob) : undefined,
      comment: childToEdit.comment ?? "",
    },
  });

   // Reset form when the child data changes or dialog opens
   useEffect(() => {
    if (isOpen && childToEdit) {
      form.reset({
        firstName: childToEdit.firstName,
        dob: childToEdit.dob ? parseISO(childToEdit.dob) : undefined,
        comment: childToEdit.comment ?? "",
      });
    }
  }, [childToEdit, isOpen, form]);


  async function onSubmit(values: EditChildFormInput) {
    setIsSubmitting(true);
    console.log("Updating child:", childToEdit.id, "with data:", values);

    if (!db) {
      console.error("Firestore DB instance is not available.");
      toast({ title: "Помилка", description: "База даних недоступна.", variant: "destructive" });
      setIsSubmitting(false);
      return;
    }

    try {
      const clientRef = doc(db, "clients", clientId);
      const clientSnap = await getDoc(clientRef);

      if (!clientSnap.exists()) {
        throw new Error("Клієнта не знайдено.");
      }

      const clientData = clientSnap.data() as Client;
      const currentChildren = clientData.children || [];

      // Find the index of the child to update
      const childIndex = currentChildren.findIndex(child => child.id === childToEdit.id);

      if (childIndex === -1) {
        throw new Error("Дитину для оновлення не знайдено в записі клієнта.");
      }

      // Create the updated child object
      const updatedChildData: ChildInput = {
        ...childToEdit, // Keep the original ID
        firstName: values.firstName,
        dob: values.dob ? format(values.dob, 'yyyy-MM-dd') : undefined,
        comment: values.comment,
      };

      // Replace the old child data with the updated data
      const updatedChildrenArray = [
        ...currentChildren.slice(0, childIndex),
        updatedChildData,
        ...currentChildren.slice(childIndex + 1),
      ];

      // Update the client document
      await updateDoc(clientRef, {
        children: updatedChildrenArray,
        updatedAt: Timestamp.now(),
      });

      console.log("Child updated successfully for client:", clientId);

      form.reset();
      onOpenChange(false);
      toast({
        title: "Дані дитини оновлено",
        description: `Дані для ${values.firstName} успішно оновлено.`,
        variant: "default",
      });
      window.location.reload(); // Simple refresh

    } catch (error) {
      console.error("Не вдалося оновити дитину:", error);
      toast({
        title: "Помилка",
        description: `Не вдалося оновити дитину. ${error instanceof Error ? error.message : 'Будь ласка, спробуйте ще раз.'}`,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Редагувати дані дитини</DialogTitle>
          <DialogDescription>
            {isDbAvailable
              ? `Оновіть дані для ${childToEdit.firstName}.`
              : 'База даних недоступна.'}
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
                    <FormLabel>Ім'я дитини</FormLabel>
                    <FormControl>
                      <Input placeholder="Марія" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

               <FormField
                    control={form.control}
                    name="dob"
                    render={({ field }) => (
                        <FormItem className="flex flex-col">
                        <FormLabel>Дата народження (необов'язково)</FormLabel>
                        <Popover>
                            <PopoverTrigger asChild>
                            <FormControl>
                                <Button
                                variant={"outline"}
                                className={cn(
                                    "w-[240px] pl-3 text-left font-normal",
                                    !field.value && "text-muted-foreground"
                                )}
                                >
                                {field.value ? (
                                    format(field.value, "PPP", { locale: uk })
                                ) : (
                                    <span>Оберіть дату</span>
                                )}
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                            </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                                mode="single"
                                captionLayout="dropdown-buttons"
                                fromYear={currentYear - 20} // Allow selecting ~20 years back
                                toYear={currentYear} // Up to the current year
                                selected={field.value}
                                onSelect={field.onChange}
                                disabled={(date) =>
                                date > new Date() || date < new Date("2000-01-01")
                                }
                                initialFocus
                                locale={uk}
                            />
                            </PopoverContent>
                        </Popover>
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
                      <Textarea placeholder="Особливості, алергії..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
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
            Неможливо редагувати дитину через проблеми з базою даних.
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
