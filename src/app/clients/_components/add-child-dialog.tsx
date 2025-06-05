// src/app/clients/_components/add-child-dialog.tsx
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, PlusCircle, CalendarIcon } from "lucide-react";
import { doc, updateDoc, arrayUnion, getDoc, Timestamp } from "firebase/firestore";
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
import { format, parse, isValid, parseISO } from "date-fns";
import { enUS } from 'date-fns/locale';
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { childSchema, type ChildInput } from "@/lib/validators";
import type { Client } from "../types";
import { z } from 'zod';


interface AddChildDialogProps {
  clientId: string;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

type AddChildFormInput = Omit<ChildInput, 'id' | 'dob'> & { dob?: string }; // dob as string for input

const addChildFormSchema = childSchema.omit({ id: true }).extend({
  dob: z.string().optional().refine(val => {
    if (!val) return true; // Optional is fine
    const parsedDate = parse(val, 'dd.MM.yyyy', new Date());
    return isValid(parsedDate);
  }, { message: "Invalid date format. Use DD.MM.YYYY" }),
});


export function AddChildDialog({ clientId, isOpen, onOpenChange }: AddChildDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const isDbAvailable = !!db;

  const form = useForm<AddChildFormInput>({
    resolver: zodResolver(addChildFormSchema),
    defaultValues: {
      firstName: "",
      dob: "", // Initialize dob as empty string
      comment: "",
    },
  });

  async function onSubmit(values: AddChildFormInput) {
    setIsSubmitting(true);
    console.log("Adding child:", values);

    if (!db) {
      console.error("Firestore DB instance is not available.");
      toast({
        title: "Error",
        description: "Could not connect to the database.",
        variant: "destructive",
      });
      setIsSubmitting(false);
      return;
    }

    try {
      const clientRef = doc(db, "clients", clientId);

      const newChildId = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

      let dobToSave: string | undefined = undefined;
      if (values.dob) {
        const parsedDate = parse(values.dob, 'dd.MM.yyyy', new Date());
        if (isValid(parsedDate)) {
          dobToSave = format(parsedDate, 'yyyy-MM-dd');
        } else {
          // This case should be caught by Zod validation, but good to be safe
          toast({ title: "Error", description: "Invalid date of birth provided.", variant: "destructive" });
          setIsSubmitting(false);
          return;
        }
      }

      const newChildData: ChildInput = {
        firstName: values.firstName,
        id: newChildId,
        dob: dobToSave,
        comment: values.comment,
      };

      await updateDoc(clientRef, {
        children: arrayUnion(newChildData),
        updatedAt: Timestamp.now(),
      });

      console.log("Child added successfully to client:", clientId);

      form.reset();
      onOpenChange(false);
      toast({
        title: "Child Added",
        description: `${values.firstName} successfully added.`,
        variant: "default",
      });
      window.location.reload();

    } catch (error) {
      console.error("Failed to add child:", error);
      toast({
        title: "Error",
        description: "Failed to add child. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add Child</DialogTitle>
          <DialogDescription>
            {isDbAvailable
              ? 'Fill in the new child details.'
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
                    <FormLabel>Child's First Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Mary" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

               <FormField
                control={form.control}
                name="dob"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date of Birth (DD.MM.YYYY, optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="DD.MM.YYYY" {...field} />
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
                    <FormLabel>Comment (optional)</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Special needs, allergies..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting || !isDbAvailable}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Adding...
                    </>
                  ) : (
                    "Add Child"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        ) : (
          <div className="py-4 text-center text-muted-foreground">
            Cannot add child due to database connection issues.
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
