// src/app/payments/_components/add-payment-dialog.tsx
"use client";

import { useEffect, useState, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarIcon, Loader2, CreditCard, UserRound, BookOpen } from "lucide-react";
import { collection, getDocs, getDoc, doc, addDoc, Timestamp, query, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { format } from 'date-fns';
import { uk } from 'date-fns/locale';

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
import { addPaymentFormSchema, type AddPaymentFormInput, ClassChildReferenceInput } from "@/lib/validators"; // Import ref schema
import type { Class } from "@/app/classes/types";
import type { Client, Child } from "@/app/clients/types";
import { Loading } from "@/components/ui/loading";

// Interface for class options, containing child references (IDs only)
interface ClassOption extends Pick<Class, 'id' | 'title'> {
    children: ClassChildReferenceInput[]; // Store only child references (IDs)
}

// Interface combining child ID reference with fetched client/child info for display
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
  const [selectedClassChildrenDisplay, setSelectedClassChildrenDisplay] = useState<ChildDisplayInfo[]>([]); // Display info
  const [isLoadingClasses, setIsLoadingClasses] = useState(false);
  const [isLoadingChildrenDetails, setIsLoadingChildrenDetails] = useState(false);
  const [clientsCache, setClientsCache] = useState<Map<string, Client>>(new Map()); // Cache full client objects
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

   // Fetch all classes for the dropdown
   useEffect(() => {
    async function fetchClasses() {
      if (!isOpen || !db) return;
      setIsLoadingClasses(true);
      setClasses([]);
      try {
        const classesCol = collection(db, 'classes');
        const classesSnapshot = await getDocs(query(classesCol, orderBy('title')));
         const classOptions: ClassOption[] = classesSnapshot.docs.map(docSnap => {
           const data = docSnap.data() as Class; // Fetch full class data initially
           return {
             id: docSnap.id,
             title: data.title,
             // Map full children references to store only IDs in ClassOption
             children: (data.children || []).map(ref => ({
                childId: ref.childId,
                clientId: ref.clientId,
             })),
           };
        });
        setClasses(classOptions);
      } catch (error) {
        console.error("Не вдалося завантажити список занять:", error);
        toast({ title: "Помилка", description: "Не вдалося завантажити список занять.", variant: "destructive" });
      } finally {
        setIsLoadingClasses(false);
      }
    }
    fetchClasses();
  }, [isOpen, isDbAvailable, toast]);

   // Function to fetch client data and update cache
   const fetchAndCacheClientData = useCallback(async (clientIds: string[]) => {
    if (!db) return new Map();
    const newClientsCache = new Map(clientsCache);
    const idsToFetch = [...new Set(clientIds)].filter(id => id && !newClientsCache.has(id)); // Unique valid IDs to fetch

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
      console.error("Не вдалося завантажити дані клієнтів:", error);
      toast({ title: "Помилка", description: "Не вдалося завантажити дані батьків.", variant: "destructive" });
      return newClientsCache;
    }
  }, [db, toast, clientsCache]);

   // Fetch children details for the selected class
   useEffect(() => {
    async function updateChildrenDetails() {
      if (!selectedClassId || !db) {
        setSelectedClassChildrenDisplay([]);
        form.resetField('childId'); // Reset childId field correctly
        return;
      }

      setIsLoadingChildrenDetails(true);
      const selectedClass = classes.find(c => c.id === selectedClassId);
      const childrenRefs = selectedClass?.children?.filter(ref => ref.childId && ref.clientId) || []; // Filter invalid refs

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
            if (childRef.childId) { // Ensure childId is valid before pushing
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
       // Don't reset childId here, allow user selection
       // form.setValue('childId', ''); // Remove this line
    }

    updateChildrenDetails();
    // Depend on selectedClassId, classes array, db availability, form reset/setValue, and caching function
  }, [selectedClassId, classes, isDbAvailable, form, fetchAndCacheClientData]);


  async function onSubmit(values: AddPaymentFormInput) {
    setIsSubmitting(true);
    console.log("Submitting payment (IDs):", values);

    if (!db) {
      toast({ title: "Помилка", description: "База даних недоступна.", variant: "destructive" });
      setIsSubmitting(false);
      return;
    }

    const selectedChildDisplay = selectedClassChildrenDisplay.find(c => c.childId === values.childId);
    const selectedClass = classes.find(c => c.id === values.classId); // Fetch class title for toast

    if (!selectedChildDisplay || !selectedClass) {
      toast({ title: "Помилка", description: "Не вдалося знайти дані дитини або заняття.", variant: "destructive" });
      setIsSubmitting(false);
      return;
    }

    // Validate that clientId exists before proceeding
    if (!selectedChildDisplay.clientId) {
       toast({ title: "Помилка даних", description: "Не вдалося визначити клієнта для обраної дитини.", variant: "destructive" });
       setIsSubmitting(false);
       return;
    }


    const paymentDateString = format(values.paymentDate, 'yyyy-MM-dd');
    const paymentsCol = collection(db, 'payments');

    try {
        // Store only necessary IDs and the amount/date
        const newPaymentData = {
            paymentDate: paymentDateString,
            classId: values.classId,
            childId: values.childId,
            clientId: selectedChildDisplay.clientId, // Use validated clientId
            amount: values.amount,
            recordedAt: Timestamp.now(),
        };

        await addDoc(paymentsCol, newPaymentData);
        console.log("Payment added successfully (Firestore).");

        setIsOpen(false);
        // Reset form to initial state after successful submission
        form.reset({
            paymentDate: initialDate || new Date(),
            classId: "",
            childId: "",
            amount: undefined,
        });
        setSelectedClassChildrenDisplay([]); // Clear children dropdown

        toast({
            title: "Платіж збережено",
            // Use fetched names for the toast message
            description: `Платіж на суму ${values.amount} грн для ${selectedChildDisplay.childFirstName || 'дитини'} за заняття "${selectedClass.title}" збережено.`,
            variant: "default",
        });
         window.location.reload();

    } catch (error) {
        console.error("Не вдалося зберегти платіж:", error);
        toast({
            title: "Помилка збереження",
            description: "Не вдалося зберегти платіж. Спробуйте ще раз.",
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
          <CreditCard className="mr-2 h-4 w-4" /> Додати платіж
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Додати новий платіж</DialogTitle>
          <DialogDescription>
            {isDbAvailable ? 'Заповніть дані про платіж.' : 'База даних недоступна.'}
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
                    <FormLabel>Дата платежу</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={"outline"}
                            className={cn("w-full pl-3 text-left font-normal", !field.value && "text-muted-foreground")}
                          >
                            {field.value ? format(field.value, "PPP", { locale: uk }) : <span>Оберіть дату</span>}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single" selected={field.value} onSelect={(date) => date && field.onChange(date)}
                          initialFocus locale={uk} disabled={(date) => date > new Date()}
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
                    <FormLabel>Заняття</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ""} disabled={isLoadingClasses}>
                      <FormControl>
                        <SelectTrigger>
                          <BookOpen className="mr-2 h-4 w-4 text-muted-foreground"/>
                          <SelectValue placeholder={isLoadingClasses ? "Завантаження..." : "Оберіть заняття"} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {classes.map(c => (
                          // Ensure value is not an empty string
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
                    <FormLabel>Дитина</FormLabel>
                    <Select
                        onValueChange={field.onChange}
                        value={field.value || ""} // Ensure value is not empty string for placeholder
                        disabled={isLoadingChildrenDetails || !selectedClassId || selectedClassChildrenDisplay.length === 0}
                    >
                      <FormControl>
                        <SelectTrigger>
                            <UserRound className="mr-2 h-4 w-4 text-muted-foreground"/>
                          <SelectValue placeholder={
                              isLoadingChildrenDetails ? "Завантаження..." :
                              !selectedClassId ? "Спочатку оберіть заняття" :
                              selectedClassChildrenDisplay.length === 0 ? "У цьому класі немає дітей" :
                              "Оберіть дитину"
                          } />
                        </SelectTrigger>
                      </FormControl>
                       <SelectContent>
                          {/* Use selectedClassChildrenDisplay for options */}
                          {selectedClassChildrenDisplay.map(child => (
                             // Ensure value is not an empty string and key is unique
                             <SelectItem key={child.childId || `child-${Date.now()}-${Math.random()}`} value={child.childId || `invalid-child-${child.childId}`}>
                               {child.childFirstName || 'Невідома дитина'} ({child.clientFirstName} {child.clientLastName})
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
                      <FormLabel>Сума, грн.</FormLabel>
                      <FormControl>
                          <Input
                            type="number" min="0" step="0.01" placeholder="100"
                            {...field}
                            // Ensure value passed to onChange is number or undefined, not empty string
                            onChange={e => field.onChange(e.target.value === '' ? undefined : parseFloat(e.target.value))}
                            // Ensure value prop is string or number, handle undefined case
                            value={field.value === undefined ? '' : field.value}
                         />
                      </FormControl>
                      <FormMessage />
                      </FormItem>
                  )}
                />


              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsOpen(false)} disabled={isSubmitting}>
                  Скасувати
                </Button>
                <Button type="submit" disabled={isSubmitting || isLoadingClasses || isLoadingChildrenDetails || !form.formState.isValid}>
                  {isSubmitting ? (<><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Збереження...</>) : ("Зберегти платіж")}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        ) : (
          <div className="py-4 text-center text-muted-foreground">
            Неможливо додати платіж через проблеми з базою даних.
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

    