"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PlusCircle, Loader2, CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { uk } from 'date-fns/locale';
import { collection, addDoc, Timestamp } from "firebase/firestore"; // Import Firestore functions
import { db } from "@/lib/firebase/config"; // Import db instance

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
} from "@/components/ui/popover"
import { useToast } from "@/hooks/use-toast";
import { childSchema, type ChildInput } from "@/lib/validators";
import { cn } from "@/lib/utils";
// import { addChildAction } from "../actions"; // Assuming server action

export function AddChildDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();
   const isDbAvailable = !!db; // Check if db is initialized

  const form = useForm<ChildInput>({
    resolver: zodResolver(childSchema),
    defaultValues: {
      firstName: "",
      dob: undefined, // Let the validator handle required error
      comment: "",
      parentIds: [],
    },
  });

   const { isSubmitting } = form.formState;

   async function onSubmit(values: ChildInput) {
     console.log("Submitting values:", values);

      if (!db) {
        console.error("Firestore DB instance is not available.");
        toast({
            title: "Помилка",
            description: "Не вдалося підключитися до бази даних. Перевірте конфігурацію.",
            variant: "destructive",
        });
        return;
     }

     // Convert JavaScript Date to Firestore Timestamp before saving
     const submitData = {
        ...values,
        dob: Timestamp.fromDate(values.dob), // Convert to Timestamp
        createdAt: Timestamp.now(), // Add a creation timestamp
     };
     console.log("Data to submit:", submitData);

     // TODO: Implement Server Action for adding child
     // For now, client-side add for demonstration (not recommended for production)
     try {
        const childrenCol = collection(db, 'children');
        const docRef = await addDoc(childrenCol, submitData);
        console.log("Child added with ID: ", docRef.id);

        form.reset();
        setIsOpen(false);
        toast({
           title: "Дитину додано",
           description: `${values.firstName} успішно додано.`,
           variant: "default",
        });
        // Consider revalidating data or using real-time listeners
        window.location.reload(); // Simple refresh for now
     } catch (error) {
        console.error("Не вдалося додати дитину:", error);
        toast({
           title: "Помилка",
           description: "Не вдалося додати дитину. Будь ласка, спробуйте ще раз.",
           variant: "destructive",
        });
     }
  }


  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button disabled={!isDbAvailable}> {/* Disable button if DB not available */}
          <PlusCircle className="mr-2 h-4 w-4" /> Додати дитину
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Додати нову дитину</DialogTitle>
           <DialogDescription>
             {isDbAvailable
               ? 'Заповніть дані нової дитини. Натисніть "Зберегти", коли закінчите.'
               : 'База даних недоступна. Неможливо додати дитину.'}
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
                                format(field.value, "PPP", { locale: uk })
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
                            selected={field.value}
                            onSelect={field.onChange}
                            disabled={(date) =>
                            date > new Date() || date < new Date("1900-01-01")
                            }
                            initialFocus
                            locale={uk} // Add Ukrainian locale to Calendar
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
                <Button type="button" variant="outline" onClick={() => setIsOpen(false)} disabled={isSubmitting}>
                    Скасувати
                </Button>
                <Button type="submit" disabled={isSubmitting || !isDbAvailable}>
                    {isSubmitting ? (
                    <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Збереження...
                    </>
                    ) : (
                    "Зберегти дитину"
                    )}
                </Button>
                </DialogFooter>
            </form>
            </Form>
        ) : (
             <div className="py-4 text-center text-muted-foreground">
                 Неможливо додати дитину через проблеми з підключенням до бази даних.
             </div>
         )}
      </DialogContent>
    </Dialog>
  );
}
