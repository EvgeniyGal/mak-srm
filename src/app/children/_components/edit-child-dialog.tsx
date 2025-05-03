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
  child: Child; // Expecting dob as a string (formatted) or Date (from initial load/edit state)
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

// Helper to safely convert to Date
const ensureDate = (value: Date | Timestamp | string | undefined): Date | undefined => {
  if (!value) return undefined;
  if (value instanceof Date) return value;
  if (value instanceof Timestamp) return value.toDate();
  // Attempt to parse string, might need more robust parsing depending on format
  const date = new Date(value);
  return isNaN(date.getTime()) ? undefined : date;
};


export function EditChildDialog({ child, isOpen, onOpenChange }: EditChildDialogProps) {
  const { toast } = useToast();
  const initialDobDate = ensureDate(child.rawDob || child.dob); // Use rawDob first
  const isDbAvailable = !!db; // Check if db is initialized

  const form = useForm<ChildInput>({
    resolver: zodResolver(childSchema),
    // Initialize with child data, ensuring dob is a Date object
    defaultValues: {
      firstName: child.firstName,
      dob: initialDobDate, // Use the safely converted date
      comment: child.comment ?? "",
      parentIds: child.parentIds ?? [],
    },
  });

   // Reset form when the child data changes or dialog opens
   useEffect(() => {
    if (isOpen) {
        const dobDate = ensureDate(child.rawDob || child.dob);
       if (dobDate && !isNaN(dobDate.getTime())) { // Check if the date is valid
            form.reset({
                firstName: child.firstName,
                dob: dobDate,
                comment: child.comment ?? "",
                parentIds: child.parentIds ?? [],
            });
       } else {
           console.error("Invalid date provided for child:", child.firstName, child.rawDob, child.dob);
             form.reset({
                firstName: child.firstName,
                dob: undefined, // Reset to undefined if date is invalid
                comment: child.comment ?? "",
                parentIds: child.parentIds ?? [],
            });
       }
    }
  }, [child, isOpen, form]);

  const { isSubmitting } = form.formState;

  async function onSubmit(values: ChildInput) {
     console.log("Submitting updated values:", values);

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
      console.log("Data to submit:", submitData);

     // TODO: Implement Server Action for updating child
     // For now, client-side update for demonstration (not recommended for production)
     try {
        const childRef = doc(db, "children", child.id);
        await updateDoc(childRef, submitData);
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
                            >
                            {field.value ? (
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
                            selected={field.value} // Pass the Date object
                            onSelect={field.onChange} // Receives a Date object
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
                        <Textarea placeholder="Будь-які нотатки про дитину..." {...field} />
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
                 Неможливо редагувати дитину через проблеми з підключенням до бази даних.
             </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
