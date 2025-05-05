"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { uk } from 'date-fns/locale';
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
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useToast } from "@/hooks/use-toast";
import { childSchema, type ChildInput } from "@/lib/validators";
import { cn } from "@/lib/utils";
import type { Child } from "../types";
// import { updateChildAction } from "../actions"; // Assuming server action

interface EditChildDialogProps {
  // Expecting child object where child.rawDob is the Date object
  child: Child;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

// Helper to safely convert to Date - primarily for fallback if rawDob is missing/invalid
const ensureDate = (value: Date | Timestamp | string | undefined): Date | undefined => {
  if (!value) return undefined;
  if (value instanceof Date) return value;
  if (value instanceof Timestamp) return value.toDate();
  // Attempt to parse string, this might need robust ISO string parsing
  const date = new Date(value);
  return isNaN(date.getTime()) ? undefined : date;
};


export function EditChildDialog({ child, isOpen, onOpenChange }: EditChildDialogProps) {
  const { toast } = useToast();
  // Prioritize rawDob as it's passed as Date object from server
  const initialDobDate = child.rawDob instanceof Date ? child.rawDob : undefined;
  const isDbAvailable = !!db; // Check if db is initialized

  const form = useForm<ChildInput>({
    resolver: zodResolver(childSchema),
    // Initialize with child data, using the Date object from rawDob
    defaultValues: {
      firstName: child.firstName,
      dob: initialDobDate, // Use the Date object directly
      comment: child.comment ?? "",
      parentIds: child.parentIds ?? [],
    },
  });

   // Reset form when the child data changes or dialog opens
   useEffect(() => {
    if (isOpen) {
       // Use rawDob directly as it should be a Date object
       const dobDate = child.rawDob instanceof Date ? child.rawDob : undefined;
       if (dobDate) { // Check if the date is valid
            form.reset({
                firstName: child.firstName,
                dob: dobDate, // Use the Date object
                comment: child.comment ?? "",
                parentIds: child.parentIds ?? [],
            });
       } else {
           console.error("Invalid or missing date (rawDob) for child:", child.firstName, child.rawDob);
             form.reset({
                firstName: child.firstName,
                dob: undefined, // Reset to undefined if date is invalid/missing
                comment: child.comment ?? "",
                parentIds: child.parentIds ?? [],
            });
       }
    }
  }, [child, isOpen, form]);

  const { isSubmitting } = form.formState;

  async function onSubmit(values: ChildInput) {
     console.log("Submitting updated values:", values);

     if (!values.dob) { // Extra check for safety
         toast({
            title: "Помилка",
            description: "Дата народження обов'язкова.",
            variant: "destructive",
        });
        return;
     }

     if (!db) {
        console.error("Firestore DB instance is not available.");
        toast({
            title: "Помилка",
            description: "Не вдалося підключитися до бази даних. Зміни не збережено.",
            variant: "destructive",
        });
        return;
     }

     // Convert JavaScript Date back to Firestore Timestamp before saving
      const submitData = {
        ...values,
        dob: Timestamp.fromDate(values.dob), // Convert to Timestamp
        updatedAt: Timestamp.now(), // Add an update timestamp
     };
      // Remove rawDob before submitting to Firestore if it exists
      delete submitData.rawDob;
      console.log("Data to submit:", submitData);


     // TODO: Implement Server Action for updating child
     // For now, client-side update for demonstration (not recommended for production)
     try {
        const childRef = doc(db, "children", child.id);
        // Ensure we only pass valid fields to updateDoc
        const validSubmitData = Object.fromEntries(
            Object.entries(submitData).filter(([_, v]) => v !== undefined)
        );
        await updateDoc(childRef, validSubmitData);
        console.log("Child updated successfully");

        onOpenChange(false); // Close dialog on success
        toast({
           title: "Дитину оновлено",
           description: `${values.firstName} успішно оновлено.`,
           variant: "default",
        });
        // Consider revalidating data or using real-time listeners
         window.location.reload(); // Simple refresh for now
     } catch (error) {
        console.error("Не вдалося оновити дитину:", error);
        toast({
           title: "Помилка",
           description: "Не вдалося оновити дитину. Будь ласка, спробуйте ще раз.",
           variant: "destructive",
        });
     }
  }


  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Редагувати дитину</DialogTitle>
           <DialogDescription>
             {isDbAvailable
               ? `Оновіть дані для ${child.firstName}. Натисніть "Зберегти зміни", коли закінчите.`
               : 'База даних недоступна. Неможливо редагувати дитину.'}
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
                        <Input placeholder="Олесь" {...field} />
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
                    <FormLabel>Дата народження</FormLabel>
                    <Popover>
                        <PopoverTrigger asChild>
                        <FormControl>
                            <Button
                            variant={"outline"}
                            className={cn(
                                "w-full pl-3 text-left font-normal",
                                !field.value && "text-muted-foreground"
                            )}
                             // Disable if the date field has an error or is invalid
                            disabled={!!form.getFieldState('dob').error || !field.value}
                            >
                            {field.value instanceof Date && !isNaN(field.value.getTime()) ? (
                                format(field.value, "PPP", { locale: uk }) // Format the Date object
                            ) : (
                                <span>Виберіть дату</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                        </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                            mode="single"
                            // Ensure selected is a Date object or undefined
                            selected={field.value instanceof Date ? field.value : undefined}
                            onSelect={(date) => field.onChange(date)} // Receives a Date object or undefined
                            disabled={(date) =>
                            date > new Date() || date < new Date("1900-01-01")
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
                        <Textarea placeholder="Будь-які нотатки про дитину..." {...field} value={field.value ?? ''}/>
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                {/* TODO: Add parent selection later */}
                <DialogFooter>
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
                    Скасувати
                </Button>
                <Button type="submit" disabled={isSubmitting || !isDbAvailable || !form.formState.isValid}>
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
                 Неможливо редагувати дитину через проблеми з підключенням до бази даних.
             </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
