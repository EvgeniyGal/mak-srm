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
            title: "Error",
            description: "Could not connect to the database. Please check configuration.",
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
           title: "Client Added", // Changed text
           description: `${values.firstName} ${values.lastName} successfully added.`,
           variant: "default",
        });
        // Consider revalidating data or using real-time listeners
        window.location.reload(); // Simple refresh for now
     } catch (error) {
        console.error("Failed to add client:", error); // Changed text
        toast({
           title: "Error",
           description: "Failed to add client. Please try again.", // Changed text
           variant: "destructive",
        });
     }
  }


  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button disabled={!isDbAvailable}> {/* Disable button if DB not available */}
          <PlusCircle className="mr-2 h-4 w-4" /> Add Client {/* Changed text */}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add New Client</DialogTitle> {/* Changed text */}
          <DialogDescription>
            {isDbAvailable
              ? 'Fill in the new client details. Click "Save" when finished.' // Changed text
              : 'Database is unavailable. Cannot add client.'} {/* Changed text */}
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
                        <Input placeholder="John" {...field} />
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
                        <Input placeholder="Doe" {...field} />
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
                    <FormLabel>Phone Number</FormLabel>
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
                    <FormLabel>Email (optional)</FormLabel>
                    <FormControl>
                        <Input type="email" placeholder="john.doe@example.com" {...field} />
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
                        <Textarea placeholder="Any additional notes..." {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                {/* Children are now managed via the ChildrenCell component */}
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
                    "Save Client" // Changed text
                    )}
                </Button>
                </DialogFooter>
            </form>
            </Form>
        ) : (
             <div className="py-4 text-center text-muted-foreground">
                 Cannot add client due to database connection issues. {/* Changed text */}
             </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

