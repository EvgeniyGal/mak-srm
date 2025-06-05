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
            title: "Error",
            description: "Could not connect to the database.",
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
           title: "Teacher Added",
           description: `${values.firstName} ${values.lastName} successfully added.`,
           variant: "default",
        });
        window.location.reload(); // Simple refresh
     } catch (error) {
        console.error("Failed to add teacher:", error);
        toast({
           title: "Error",
           description: "Failed to add teacher. Please try again.",
           variant: "destructive",
        });
     }
  }


  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button disabled={!isDbAvailable}>
          <PlusCircle className="mr-2 h-4 w-4" /> Add Teacher
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add New Teacher</DialogTitle>
          <DialogDescription>
            {isDbAvailable
              ? 'Fill in the new teacher details.'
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
                <Button type="button" variant="outline" onClick={() => setIsOpen(false)} disabled={isSubmitting}>
                    Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting || !isDbAvailable}>
                    {isSubmitting ? (
                    <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
                    </>
                    ) : (
                    "Save Teacher"
                    )}
                </Button>
                </DialogFooter>
            </form>
            </Form>
        ) : (
             <div className="py-4 text-center text-muted-foreground">
                 Cannot add teacher due to database issues.
             </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
