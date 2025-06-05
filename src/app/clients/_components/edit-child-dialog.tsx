// src/app/clients/_components/edit-child-dialog.tsx
"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, CalendarIcon } from "lucide-react";
import { doc, updateDoc, getDoc, Timestamp } from "firebase/firestore";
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
import { format, parse, parseISO, isValid } from "date-fns";
import { enUS } from 'date-fns/locale';
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { childSchema, type ChildInput } from "@/lib/validators";
import type { Client, Child } from "../types";
import { z } from 'zod';

interface EditChildDialogProps {
  clientId: string;
  childToEdit: Child;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

type EditChildFormInput = Omit<ChildInput, 'id' | 'dob'> & { dob?: string }; // dob as string for input

const editChildFormSchema = childSchema.omit({ id: true }).extend({
  dob: z.string().optional().refine(val => {
    if (!val) return true;
    const parsedDate = parse(val, 'dd.MM.yyyy', new Date());
    return isValid(parsedDate);
  }, { message: "Invalid date format. Use DD.MM.YYYY" }),
});


export function EditChildDialog({ clientId, childToEdit, isOpen, onOpenChange }: EditChildDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const isDbAvailable = !!db;

  const form = useForm<EditChildFormInput>({
    resolver: zodResolver(editChildFormSchema),
    defaultValues: {
      firstName: childToEdit.firstName,
      dob: childToEdit.dob ? format(parseISO(childToEdit.dob), 'dd.MM.yyyy') : "",
      comment: childToEdit.comment ?? "",
    },
  });

   useEffect(() => {
    if (isOpen && childToEdit) {
      form.reset({
        firstName: childToEdit.firstName,
        dob: childToEdit.dob ? format(parseISO(childToEdit.dob), 'dd.MM.yyyy') : "",
        comment: childToEdit.comment ?? "",
      });
    }
  }, [childToEdit, isOpen, form]);


  async function onSubmit(values: EditChildFormInput) {
    setIsSubmitting(true);
    console.log("Updating child:", childToEdit.id, "with data:", values);

    if (!db) {
      console.error("Firestore DB instance is not available.");
      toast({ title: "Error", description: "Database unavailable.", variant: "destructive" });
      setIsSubmitting(false);
      return;
    }

    try {
      const clientRef = doc(db, "clients", clientId);
      const clientSnap = await getDoc(clientRef);

      if (!clientSnap.exists()) {
        throw new Error("Client not found.");
      }

      const clientData = clientSnap.data() as Client;
      const currentChildren = clientData.children || [];
      const childIndex = currentChildren.findIndex(child => child.id === childToEdit.id);

      if (childIndex === -1) {
        throw new Error("Child to update not found in client record.");
      }

      let dobToSave: string | undefined = undefined;
      if (values.dob) {
        const parsedDate = parse(values.dob, 'dd.MM.yyyy', new Date());
        if (isValid(parsedDate)) {
          dobToSave = format(parsedDate, 'yyyy-MM-dd');
        } else {
          toast({ title: "Error", description: "Invalid date of birth provided.", variant: "destructive" });
          setIsSubmitting(false);
          return;
        }
      }

      const updatedChildData: ChildInput = {
        ...childToEdit,
        firstName: values.firstName,
        dob: dobToSave,
        comment: values.comment,
      };

      const updatedChildrenArray = [
        ...currentChildren.slice(0, childIndex),
        updatedChildData,
        ...currentChildren.slice(childIndex + 1),
      ];

      await updateDoc(clientRef, {
        children: updatedChildrenArray,
        updatedAt: Timestamp.now(),
      });

      console.log("Child updated successfully for client:", clientId);

      form.reset();
      onOpenChange(false);
      toast({
        title: "Child Data Updated",
        description: `Data for ${values.firstName} successfully updated.`,
        variant: "default",
      });
      window.location.reload();

    } catch (error) {
      console.error("Failed to update child:", error);
      toast({
        title: "Error",
        description: `Failed to update child. ${error instanceof Error ? error.message : 'Please try again.'}`,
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
          <DialogTitle>Edit Child Details</DialogTitle>
          <DialogDescription>
            {isDbAvailable
              ? `Update details for ${childToEdit.firstName}.`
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
            Cannot edit child due to database connection issues.
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
