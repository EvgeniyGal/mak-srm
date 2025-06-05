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
        toast({ title: "Error", description: "Database unavailable.", variant: "destructive" });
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
        toast({ title: "Teacher Updated", description: `${values.firstName} ${values.lastName} successfully updated.`, variant: "default" });
        window.location.reload(); // Simple refresh
     } catch (error) {
        console.error("Failed to update teacher:", error);
        toast({ title: "Error", description: "Failed to update teacher.", variant: "destructive" });
     }
  }


  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit Teacher</DialogTitle>
           <DialogDescription>
            {isDbAvailable
                ? `Update details for ${teacher.firstName} ${teacher.lastName}. Assigned classes are managed separately.`
                : 'Database is unavailable.'}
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
                    <FormLabel>First Name</FormLabel>
                    <FormControl>
                        <Input placeholder="Anna" {...field} />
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
                    <FormLabel>Last Name</FormLabel>
                    <FormControl>
                        <Input placeholder="Kovalenko" {...field} />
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
                    <FormLabel>Phone (optional)</FormLabel>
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
                    <FormLabel>Email (optional)</FormLabel>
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
                    Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting || !isDbAvailable}>
                    {isSubmitting ? (
                    <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
                    </>
                    ) : (
                    "Save Changes"
                    )}
                </Button>
                </DialogFooter>
            </form>
            </Form>
        ) : (
             <div className="py-4 text-center text-muted-foreground">
                 Cannot edit teacher due to database issues.
             </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
