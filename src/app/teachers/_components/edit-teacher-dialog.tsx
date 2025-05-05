// src/app/teachers/_components/edit-teacher-dialog.tsx
"use client";

import { useEffect } from "react";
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
import { teacherSchema, type TeacherInput } from "@/lib/validators";
import type { Teacher } from "../types";

interface EditTeacherDialogProps {
  teacher: Teacher;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditTeacherDialog({ teacher, isOpen, onOpenChange }: EditTeacherDialogProps) {
  const { toast } = useToast();
  const isDbAvailable = !!db;

  const form = useForm<TeacherInput>({
    resolver: zodResolver(teacherSchema),
    defaultValues: {
      firstName: teacher.firstName,
      lastName: teacher.lastName,
      phone: teacher.phone ?? "",
      email: teacher.email ?? "",
      assignedClasses: teacher.assignedClasses ?? [],
    },
  });

   // Reset form when the teacher data changes or dialog opens
   useEffect(() => {
    if (isOpen) {
      form.reset({
        firstName: teacher.firstName,
        lastName: teacher.lastName,
        phone: teacher.phone ?? "",
        email: teacher.email ?? "",
        assignedClasses: teacher.assignedClasses ?? [],
      });
    }
  }, [teacher, isOpen, form]);


  const { isSubmitting } = form.formState;

  async function onSubmit(values: TeacherInput) {
     // Only update core fields here, assignedClasses are managed separately
     const valuesToUpdate = {
       firstName: values.firstName,
       lastName: values.lastName,
       phone: values.phone,
       email: values.email,
     };
     console.log("Submitting updated teacher values:", valuesToUpdate);

      if (!db) {
        console.error("Firestore DB instance is not available.");
        toast({ title: "Помилка", description: "База даних недоступна.", variant: "destructive" });
        return;
     }

     try {
        const teacherRef = doc(db, "teachers", teacher.id);
        await updateDoc(teacherRef, {
            ...valuesToUpdate,
            updatedAt: Timestamp.now(),
        });
         console.log("Teacher updated successfully");

        onOpenChange(false);
        toast({ title: "Викладача оновлено", description: `${values.firstName} ${values.lastName} успішно оновлено.`, variant: "default" });
        window.location.reload(); // Simple refresh
     } catch (error) {
        console.error("Не вдалося оновити викладача:", error);
        toast({ title: "Помилка", description: "Не вдалося оновити викладача.", variant: "destructive" });
     }
  }


  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Редагувати викладача</DialogTitle>
           <DialogDescription>
            {isDbAvailable
                ? `Оновіть дані для ${teacher.firstName} ${teacher.lastName}. Призначені заняття керуються окремо.`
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
                 Неможливо редагувати викладача через проблеми з базою даних.
             </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

