// src/app/parents/_components/add-parent-dialog.tsx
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
import { parentSchema, type ParentInput } from "@/lib/validators";
// We might need a server action for robust implementation later
// import { addParentAction } from "../actions";

export function AddParentDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();
  const isDbAvailable = !!db; // Check if db is initialized

  const form = useForm<ParentInput>({
    resolver: zodResolver(parentSchema),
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

  async function onSubmit(values: ParentInput) {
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

     // TODO: Implement Server Action for adding parent
     // For now, client-side add for demonstration (not recommended for production)
     try {
        const parentsCol = collection(db, 'parents');
        const docRef = await addDoc(parentsCol, {
          ...values,
          createdAt: Timestamp.now(), // Use Firestore Timestamp
        });
        console.log("Parent added with ID: ", docRef.id);

        form.reset();
        setIsOpen(false);
        toast({
           title: "Батька додано",
           description: `${values.firstName} ${values.lastName} успішно додано.`,
           variant: "default",
        });
        // Consider revalidating data or using real-time listeners
        window.location.reload(); // Simple refresh for now
     } catch (error) {
        console.error("Не вдалося додати батька:", error);
        toast({
           title: "Помилка",
           description: "Не вдалося додати батька. Будь ласка, спробуйте ще раз.",
           variant: "destructive",
        });
     }
  }


  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button disabled={!isDbAvailable}> {/* Disable button if DB not available */}
          <PlusCircle className="mr-2 h-4 w-4" /> Додати батька
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Додати нового батька</DialogTitle>
          <DialogDescription>
            {isDbAvailable
              ? 'Заповніть дані нового батька. Натисніть "Зберегти", коли закінчите.'
              : 'База даних недоступна. Неможливо додати батька.'}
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
                    "Зберегти батька"
                    )}
                </Button>
                </DialogFooter>
            </form>
            </Form>
        ) : (
             <div className="py-4 text-center text-muted-foreground">
                 Неможливо додати батька через проблеми з підключенням до бази даних.
             </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
