// src/app/clients/_components/add-client-dialog.tsx
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PlusCircle, Loader2 } from "lucide-react";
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
import { useToast } from "@/hooks/use-toast";
import { clientSchema, type ClientInput } from "@/lib/validators"; // Changed from parentSchema, ParentInput
// We might need a server action for robust implementation later
// import { addClientAction } from "../actions";

export function AddClientDialog() { // Renamed component
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();
  const isDbAvailable = !!db; // Check if db is initialized

  const form = useForm<ClientInput>({ // Changed from ParentInput
    resolver: zodResolver(clientSchema), // Changed from parentSchema
    defaultValues: {
      firstName: "",
      lastName: "",
      phone: "",
      email: "",
      comment: "",
      children: [], // Initialize children as empty array
    },
  });

  const { isSubmitting } = form.formState;

  async function onSubmit(values: ClientInput) { // Changed from ParentInput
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

     // TODO: Implement Server Action for adding client
     // For now, client-side add for demonstration (not recommended for production)
     try {
        const clientsCol = collection(db, 'clients'); // Changed from 'parents'
        const docRef = await addDoc(clientsCol, { // Changed collection
          ...values,
          createdAt: Timestamp.now(), // Use Firestore Timestamp
          updatedAt: Timestamp.now(), // Add updatedAt on creation as well
        });
        console.log("Client added with ID: ", docRef.id); // Changed from Parent

        form.reset();
        setIsOpen(false);
        toast({
           title: "Клієнта додано", // Changed text
           description: `${values.firstName} ${values.lastName} успішно додано.`,
           variant: "default",
        });
        // Consider revalidating data or using real-time listeners
        window.location.reload(); // Simple refresh for now
     } catch (error) {
        console.error("Не вдалося додати клієнта:", error); // Changed text
        toast({
           title: "Помилка",
           description: "Не вдалося додати клієнта. Будь ласка, спробуйте ще раз.", // Changed text
           variant: "destructive",
        });
     }
  }


  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button disabled={!isDbAvailable}> {/* Disable button if DB not available */}
          <PlusCircle className="mr-2 h-4 w-4" /> Додати клієнта {/* Changed text */}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Додати нового клієнта</DialogTitle> {/* Changed text */}
          <DialogDescription>
            {isDbAvailable
              ? 'Заповніть дані нового клієнта. Натисніть "Зберегти", коли закінчите.' // Changed text
              : 'База даних недоступна. Неможливо додати клієнта.'} {/* Changed text */}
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
                       {/* Updated placeholder to reflect expected format */}
                        <Input type="tel" placeholder="+380XXXXXXXXX" {...field} />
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
                {/* Children are now managed via the ChildrenCell component */}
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
                    "Зберегти клієнта" // Changed text
                    )}
                </Button>
                </DialogFooter>
            </form>
            </Form>
        ) : (
             <div className="py-4 text-center text-muted-foreground">
                 Неможливо додати клієнта через проблеми з підключенням до бази даних. {/* Changed text */}
             </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

