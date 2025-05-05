// src/app/teachers/_components/add-teacher-dialog.tsx
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PlusCircle, Loader2 } from "lucide-react";
import { collection, addDoc, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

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
import { useToast } from "@/hooks/use-toast";
import { teacherSchema, type TeacherInput } from "@/lib/validators";

export function AddTeacherDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();
  const isDbAvailable = !!db;

  const form = useForm<TeacherInput>({
    resolver: zodResolver(teacherSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      phone: "",
      email: "",
      assignedClasses: [],
    },
  });

  const { isSubmitting } = form.formState;

  async function onSubmit(values: TeacherInput) {
     console.log("Submitting teacher values:", values);

     if (!db) {
        console.error("Firestore DB instance is not available.");
        toast({
            title: "Помилка",
            description: "Не вдалося підключитися до бази даних.",
            variant: "destructive",
        });
        return;
     }

     try {
        const teachersCol = collection(db, 'teachers');
        const docRef = await addDoc(teachersCol, {
          ...values,
          assignedClasses: [], // Start with no assigned classes
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
        });
        console.log("Teacher added with ID: ", docRef.id);

        form.reset();
        setIsOpen(false);
        toast({
           title: "Викладача додано",
           description: `${values.firstName} ${values.lastName} успішно додано.`,
           variant: "default",
        });
        window.location.reload(); // Simple refresh
     } catch (error) {
        console.error("Не вдалося додати викладача:", error);
        toast({
           title: "Помилка",
           description: "Не вдалося додати викладача. Будь ласка, спробуйте ще раз.",
           variant: "destructive",
        });
     }
  }


  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button disabled={!isDbAvailable}>
          <PlusCircle className="mr-2 h-4 w-4" /> Додати викладача
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Додати нового викладача</DialogTitle>
          <DialogDescription>
            {isDbAvailable
              ? 'Заповніть дані нового викладача.'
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
                    <FormLabel>Ім'я</FormLabel>
                    <FormControl>
                        <Input placeholder="Анна" {...field} />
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
                        <Input placeholder="Коваленко" {...field} />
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
                    <FormLabel>Телефон (необов'язково)</FormLabel>
                    <FormControl>
                       {/* Updated placeholder */}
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
                    <FormLabel>Email (необов'язково)</FormLabel>
                    <FormControl>
                        <Input type="email" placeholder="anna.kovalenko@example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                {/* Assigned classes managed separately */}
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
                    "Зберегти викладача"
                    )}
                </Button>
                </DialogFooter>
            </form>
            </Form>
        ) : (
             <div className="py-4 text-center text-muted-foreground">
                 Неможливо додати викладача через проблеми з базою даних.
             </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

