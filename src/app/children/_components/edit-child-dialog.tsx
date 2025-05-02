"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, CalendarIcon } from "lucide-react";
import { format } from "date-fns";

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
  child: Child; // Expecting dob as a Date object here
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditChildDialog({ child, isOpen, onOpenChange }: EditChildDialogProps) {
  const { toast } = useToast();

  const form = useForm<ChildInput>({
    resolver: zodResolver(childSchema),
    // Ensure dob is a Date object
    defaultValues: {
      firstName: child.firstName,
      dob: child.dob instanceof Date ? child.dob : new Date(child.dob), // Ensure it's a Date
      comment: child.comment ?? "",
      parentIds: child.parentIds ?? [],
    },
  });

   // Reset form when the child data changes or dialog opens
   useEffect(() => {
    if (isOpen) {
       // Ensure dob is a valid Date object before resetting
       const dobDate = child.dob instanceof Date ? child.dob : new Date(child.dob);
       if (!isNaN(dobDate.getTime())) { // Check if the date is valid
            form.reset({
                firstName: child.firstName,
                dob: dobDate,
                comment: child.comment ?? "",
                parentIds: child.parentIds ?? [],
            });
       } else {
           // Handle invalid date case, maybe reset with undefined or show an error
            console.error("Invalid date provided for child:", child.firstName);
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
      const submitData = {
        ...values,
        dob: values.dob, // Already a Date object from the form
     };
      console.log("Data to submit:", submitData);

     try {
        // TODO: Replace console.log with actual server action call
        // await updateChildAction(child.id, submitData);

        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 1000));
        console.log("Simulated update success");

        onOpenChange(false); // Close dialog on success
        toast({
           title: "Child Updated",
           description: `${values.firstName} has been successfully updated.`,
           variant: "default",
        });
        // TODO: Trigger data refresh / revalidation
     } catch (error) {
        console.error("Failed to update child:", error);
        toast({
           title: "Error",
           description: "Failed to update child. Please try again.",
           variant: "destructive",
        });
     }
  }


  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit Child</DialogTitle>
          <DialogDescription>
            Update the details for {child.firstName}. Click save when you're done.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
           <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 py-4">
             <FormField
              control={form.control}
              name="firstName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>First Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Billy" {...field} />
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
                  <FormLabel>Date of birth</FormLabel>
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
                             format(field.value instanceof Date ? field.value : new Date(field.value), "PPP") // Ensure format works with Date
                          ) : (
                            <span>Pick a date</span>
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
                         initialFocus // Good for accessibility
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
                  <FormLabel>Comment (Optional)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Any notes about the child..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {/* TODO: Add parent selection later */}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
                Cancel
              </Button>
               <Button type="submit" disabled={isSubmitting}>
                 {isSubmitting ? (
                   <>
                     <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving Changes...
                   </>
                 ) : (
                   "Save Changes"
                 )}
               </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
