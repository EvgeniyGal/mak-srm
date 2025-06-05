// src/app/payments/_components/add-payment-dialog.tsx
"use client";

import { useEffect, useState, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarIcon, Loader2, CreditCard, UserRound, BookOpen } from "lucide-react";
import { collection, getDocs, getDoc, doc, addDoc, Timestamp, query, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { format } from 'date-fns';
import { enUS } from 'date-fns/locale'; // Changed to enUS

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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { addPaymentFormSchema, type AddPaymentFormInput, ClassChildReferenceInput } from "@/lib/validators";
import type { Class } from "@/app/classes/types";
import type { Client, Child } from "@/app/clients/types";
import { Loading } from "@/components/ui/loading";

interface ClassOption extends Pick<Class, 'id' | 'title'> {
    children: ClassChildReferenceInput[];
}

interface ChildDisplayInfo {
    childId: string;
    childFirstName?: string;
    clientId: string;
    clientFirstName?: string;
    clientLastName?: string;
}

export function AddPaymentDialog({ initialDate }: { initialDate?: Date }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [selectedClassChildrenDisplay, setSelectedClassChildrenDisplay] = useState<ChildDisplayInfo[]>([]);
  const [isLoadingClasses, setIsLoadingClasses] = useState(false);
  const [isLoadingChildrenDetails, setIsLoadingChildrenDetails] = useState(false);
  const [clientsCache, setClientsCache] = useState<Map<string, Client>>(new Map());
  const { toast } = useToast();
  const isDbAvailable = !!db;

  const form = useForm<AddPaymentFormInput>({
    resolver: zodResolver(addPaymentFormSchema),
    defaultValues: {
      paymentDate: initialDate || new Date(),
      classId: "",
      childId: "",
      amount: undefined,
    },
  });

  const selectedClassId = form.watch("classId");

   useEffect(() => {
    async function fetchClasses() {
      if (!isOpen || !db) return;
      setIsLoadingClasses(true);
      setClasses([]);
      try {
        const classesCol = collection(db, 'classes');
        const classesSnapshot = await getDocs(query(classesCol, orderBy('title')));
         const classOptions: ClassOption[] = classesSnapshot.docs.map(docSnap => {
           const data = docSnap.data() as Class;
           return {
             id: docSnap.id,
             title: data.title,
             children: (data.children || []).map(ref => ({
                childId: ref.childId,
                clientId: ref.clientId,
             })),
           };
        });
        setClasses(classOptions);
      } catch (error) {
        console.error("Failed to load class list:", error); // Translated
        toast({ title: "Error", description: "Failed to load class list.", variant: "destructive" }); // Translated
      } finally {
        setIsLoadingClasses(false);
      }
    }
    fetchClasses();
  }, [isOpen, isDbAvailable, toast]);

   const fetchAndCacheClientData = useCallback(async (clientIds: string[]) => {
    if (!db) return new Map();
    const newClientsCache = new Map(clientsCache);
    const idsToFetch = [...new Set(clientIds)].filter(id => id && !newClientsCache.has(id));

    if (idsToFetch.length === 0) return newClientsCache;

    try {
      const clientPromises = idsToFetch.map(id => getDoc(doc(db, 'clients', id)));
      const clientDocs = await Promise.all(clientPromises);

      clientDocs.forEach((clientDoc) => {
        if (clientDoc.exists()) {
          const clientData = clientDoc.data() as Client;
          newClientsCache.set(clientDoc.id, { id: clientDoc.id, ...clientData });
        }
      });
      setClientsCache(newClientsCache);
      return newClientsCache;
    } catch (error) {
      console.error("Failed to load client data:", error); // Translated
      toast({ title: "Error", description: "Failed to load parent data.", variant: "destructive" }); // Translated
      return newClientsCache;
    }
  }, [db, toast, clientsCache]);

   useEffect(() => {
    async function updateChildrenDetails() {
      if (!selectedClassId || !db) {
        setSelectedClassChildrenDisplay([]);
        form.resetField('childId');
        return;
      }

      setIsLoadingChildrenDetails(true);
      const selectedClass = classes.find(c => c.id === selectedClassId);
      const childrenRefs = selectedClass?.children?.filter(ref => ref.childId && ref.clientId) || [];

      if (childrenRefs.length === 0) {
           setSelectedClassChildrenDisplay([]);
           setIsLoadingChildrenDetails(false);
           form.resetField('childId');
           return;
      }

      const clientIds = childrenRefs.map(child => child.clientId);
      const updatedClientsCache = await fetchAndCacheClientData(clientIds);

      const childrenWithDisplayInfo: ChildDisplayInfo[] = [];
      for (const childRef of childrenRefs) {
            const clientInfo = updatedClientsCache.get(childRef.clientId);
            const childData = clientInfo?.children?.find(c => c.id === childRef.childId);
            if (childRef.childId) {
                 childrenWithDisplayInfo.push({
                     childId: childRef.childId,
                     childFirstName: childData?.firstName,
                     clientId: childRef.clientId,
                     clientFirstName: clientInfo?.firstName,
                     clientLastName: clientInfo?.lastName,
                 });
            }
       }
       setSelectedClassChildrenDisplay(childrenWithDisplayInfo);
       setIsLoadingChildrenDetails(false);
    }
    updateChildrenDetails();
  }, [selectedClassId, classes, isDbAvailable, form, fetchAndCacheClientData]);


  async function onSubmit(values: AddPaymentFormInput) {
    setIsSubmitting(true);
    console.log("Submitting payment (IDs):", values);

    if (!db) {
      toast({ title: "Error", description: "Database is unavailable.", variant: "destructive" }); // Translated
      setIsSubmitting(false);
      return;
    }

    const selectedChildDisplay = selectedClassChildrenDisplay.find(c => c.childId === values.childId);
    const selectedClass = classes.find(c => c.id === values.classId);

    if (!selectedChildDisplay || !selectedClass) {
      toast({ title: "Error", description: "Could not find child or class data.", variant: "destructive" }); // Translated
      setIsSubmitting(false);
      return;
    }

    if (!selectedChildDisplay.clientId) {
       toast({ title: "Data Error", description: "Could not determine the client for the selected child.", variant: "destructive" }); // Translated
       setIsSubmitting(false);
       return;
    }

    const paymentDateString = format(values.paymentDate, 'yyyy-MM-dd');
    const paymentsCol = collection(db, 'payments');

    try {
        const newPaymentData = {
            paymentDate: paymentDateString,
            classId: values.classId,
            childId: values.childId,
            clientId: selectedChildDisplay.clientId,
            amount: values.amount,
            recordedAt: Timestamp.now(),
        };

        await addDoc(paymentsCol, newPaymentData);
        console.log("Payment added successfully (Firestore).");

        setIsOpen(false);
        form.reset({
            paymentDate: initialDate || new Date(),
            classId: "",
            childId: "",
            amount: undefined,
        });
        setSelectedClassChildrenDisplay([]);

        toast({
            title: "Payment Saved", // Translated
            description: `Payment of $${values.amount} for ${selectedChildDisplay.childFirstName || 'child'} in class "${selectedClass.title}" has been saved.`, // Translated & currency
            variant: "default",
        });
         window.location.reload();

    } catch (error) {
        console.error("Failed to save payment:", error); // Translated
        toast({
            title: "Save Error", // Translated
            description: "Failed to save payment. Please try again.", // Translated
            variant: "destructive",
        });
    } finally {
        setIsSubmitting(false);
    }
}


  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button disabled={!isDbAvailable}>
          <CreditCard className="mr-2 h-4 w-4" /> Add Payment {/* Translated */}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add New Payment</DialogTitle> {/* Translated */}
          <DialogDescription>
            {isDbAvailable ? 'Fill in the payment details.' : 'Database is unavailable.'} {/* Translated */}
          </DialogDescription>
        </DialogHeader>
        {isDbAvailable ? (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 py-4">
              <FormField
                control={form.control}
                name="paymentDate"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Payment Date</FormLabel> {/* Translated */}
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={"outline"}
                            className={cn("w-full pl-3 text-left font-normal", !field.value && "text-muted-foreground")}
                          >
                            {field.value ? format(field.value, "PPP", { locale: enUS }) : <span>Select a date</span>} {/* Translated & locale */}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single" selected={field.value} onSelect={(date) => date && field.onChange(date)}
                          initialFocus locale={enUS} disabled={(date) => date > new Date()} // locale
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="classId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Class</FormLabel> {/* Translated */}
                    <Select onValueChange={field.onChange} value={field.value || ""} disabled={isLoadingClasses}>
                      <FormControl>
                        <SelectTrigger>
                          <BookOpen className="mr-2 h-4 w-4 text-muted-foreground"/>
                          <SelectValue placeholder={isLoadingClasses ? "Loading..." : "Select a class"} /> {/* Translated */}
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {classes.map(c => (
                          <SelectItem key={c.id} value={c.id || `invalid-class-${c.id}`}>{c.title}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="childId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Child</FormLabel> {/* Translated */}
                    <Select
                        onValueChange={field.onChange}
                        value={field.value || ""}
                        disabled={isLoadingChildrenDetails || !selectedClassId || selectedClassChildrenDisplay.length === 0}
                    >
                      <FormControl>
                        <SelectTrigger>
                            <UserRound className="mr-2 h-4 w-4 text-muted-foreground"/>
                          <SelectValue placeholder={
                              isLoadingChildrenDetails ? "Loading..." :
                              !selectedClassId ? "Select a class first" :
                              selectedClassChildrenDisplay.length === 0 ? "No children in this class" :
                              "Select a child" // Translated
                          } />
                        </SelectTrigger>
                      </FormControl>
                       <SelectContent>
                          {selectedClassChildrenDisplay.map(child => (
                             <SelectItem key={child.childId || `child-${Date.now()}-${Math.random()}`} value={child.childId || `invalid-child-${child.childId}`}>
                               {child.childFirstName || 'Unknown Child'} ({child.clientFirstName} {child.clientLastName}) {/* Translated */}
                             </SelectItem>
                          ))}
                       </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

               <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                      <FormItem>
                      <FormLabel>Amount, $</FormLabel> {/* Translated & currency */}
                      <FormControl>
                          <Input
                            type="number" min="0" step="0.01" placeholder="100"
                            {...field}
                            onChange={e => field.onChange(e.target.value === '' ? undefined : parseFloat(e.target.value))}
                            value={field.value === undefined ? '' : field.value}
                         />
                      </FormControl>
                      <FormMessage />
                      </FormItem>
                  )}
                />

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsOpen(false)} disabled={isSubmitting}>
                  Cancel {/* Translated */}
                </Button>
                <Button type="submit" disabled={isSubmitting || isLoadingClasses || isLoadingChildrenDetails || !form.formState.isValid}>
                  {isSubmitting ? (<><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</>) : ("Save Payment")} {/* Translated */}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        ) : (
          <div className="py-4 text-center text-muted-foreground">
            Cannot add payment due to database issues. {/* Translated */}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
