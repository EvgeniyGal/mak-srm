// src/app/clients/_components/add-child-dialog.tsx
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, PlusCircle } from "lucide-react";
import { doc, updateDoc, arrayUnion, getDoc, Timestamp } from "firebase/firestore"; // Import Timestamp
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
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { uk } from 'date-fns/locale'; // Import Ukrainian locale
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { childSchema, type ChildInput } from "@/lib/validators"; // Use the embedded child schema
import type { Client } from "../types"; // Import Client type
import { z } from 'zod'; // Import z


interface AddChildDialogProps {
  clientId: string; // Changed from parentId
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

// Define a specific input type for the form, excluding the ID initially
type AddChildFormInput = Omit<ChildInput, 'id' | 'dob'> & { dob?: Date };

// Adjust the schema for the form to accept Date for dob
const addChildFormSchema = childSchema.omit({ id: true }).extend({
    dob: z.date().optional(), // Accept Date object for the form picker
});


export function AddChildDialog({ clientId, isOpen, onOpenChange }: AddChildDialogProps) { // Changed from parentId
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const isDbAvailable = !!db;
  const currentYear = new Date().getFullYear();


  const form = useForm<AddChildFormInput>({
    resolver: zodResolver(addChildFormSchema),
    defaultValues: {
      firstName: "",
      dob: undefined, // Initialize dob as undefined
      comment: "",
    },
  });

  async function onSubmit(values: AddChildFormInput) {
    setIsSubmitting(true);
    console.log("Adding child:", values);

    if (!db) {
      console.error("Firestore DB instance is not available.");
      toast({
        title: "Помилка",
        description: "Не вдалося підключитися до бази даних.",
        variant: "destructive",
      });
      setIsSubmitting(false);
      return;
    }

    try {
      const clientRef = doc(db, "clients", clientId); // Changed from 'parents' to 'clients', parentId to clientId

      // Generate a unique ID for the new child (e.g., timestamp + random string)
      const newChildId = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

      // Prepare child data, converting Date to string if necessary
      const newChildData: ChildInput = {
        ...values,
        id: newChildId,
         // Format Date to string (e.g., ISO format) before saving
        dob: values.dob ? format(values.dob, 'yyyy-MM-dd') : undefined,
      };

      await updateDoc(clientRef, { // Changed clientRef
        children: arrayUnion(newChildData), // Add the new child object to the array
        updatedAt: Timestamp.now(),
      });

      console.log("Child added successfully to client:", clientId); // Changed from parent to client

      form.reset();
      onOpenChange(false);
      toast({
        title: "Дитину додано",
        description: `${values.firstName} успішно додано.`,
        variant: "default",
      });
      window.location.reload(); // Simple refresh

    } catch (error) {
      console.error("Не вдалося додати дитину:", error);
      toast({
        title: "Помилка",
        description: "Не вдалося додати дитину. Будь ласка, спробуйте ще раз.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      {/* Trigger is handled by the button in ChildrenCell */}
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Додати дитину</DialogTitle>
          <DialogDescription>
            {isDbAvailable
              ? 'Заповніть дані нової дитини.'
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
                                    format(field.value, "PPP", { locale: uk }) // Use Ukrainian locale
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
                                locale={uk} // Use Ukrainian locale in Calendar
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
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Додавання...
                    </>
                  ) : (
                    "Додати дитину"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        ) : (
          <div className="py-4 text-center text-muted-foreground">
            Неможливо додати дитину через проблеми з базою даних.
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
