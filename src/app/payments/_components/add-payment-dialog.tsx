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
import { Input } from "@/components/ui/input"; // For Amount
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { addPaymentFormSchema, type AddPaymentFormInput } from "@/lib/validators";
import type { Class, ClassChildReference } from "@/app/classes/types";
import type { Client } from "@/app/clients/types";
import { Loading } from "@/components/ui/loading";

interface ClassOption extends Pick<Class, 'id' | 'title' | 'children'> {}

// Interface combining child ref with potential client info
interface ChildWithClientInfo extends ClassChildReference {
    clientFirstName?: string;
    clientLastName?: string;
}

export function AddPaymentDialog({ initialDate }: { initialDate?: Date }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [selectedClassChildren, setSelectedClassChildren] = useState<ChildWithClientInfo[]>([]);
  const [isLoadingClasses, setIsLoadingClasses] = useState(false);
  const [isLoadingChildren, setIsLoadingChildren] = useState(false);
  const [clientsCache, setClientsCache] = useState<Map<string, Pick<Client, 'firstName' | 'lastName'>>>(new Map());
  const { toast } = useToast();
  const isDbAvailable = !!db;

  const form = useForm<AddPaymentFormInput>({
    resolver: zodResolver(addPaymentFormSchema),
    defaultValues: {
      paymentDate: initialDate || new Date(),
      classId: "",
      childId: "",
      amount: undefined, // Use undefined for number input initially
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
        const classOptions: ClassOption[] = classesSnapshot.docs.map(doc => ({
          id: doc.id,
          title: doc.data().title,
          children: doc.data().children || [],
        }));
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

   // Function to fetch client names and update cache
   const fetchAndCacheClientNames = useCallback(async (clientIds: string[]) => {
    if (!db) return new Map();
    const newClientsCache = new Map(clientsCache);
    const idsToFetch = clientIds.filter(id => !newClientsCache.has(id));

    if (idsToFetch.length === 0) return newClientsCache;

    try {
      const clientPromises = idsToFetch.map(id => getDoc(doc(db, 'clients', id)));
      const clientDocs = await Promise.all(clientPromises);

      clientDocs.forEach((clientDoc) => {
        if (clientDoc.exists()) {
          const clientData = clientDoc.data() as Client;
          newClientsCache.set(clientDoc.id, { firstName: clientData.firstName, lastName: clientData.lastName });
        }
      });
      setClientsCache(newClientsCache);
      return newClientsCache;
    } catch (error) {
      console.error("Не вдалося завантажити імена клієнтів:", error);
      toast({ title: "Помилка", description: "Не вдалося завантажити імена батьків.", variant: "destructive" });
      return newClientsCache;
    }
  }, [db, toast, clientsCache]);

   // Fetch children for the selected class
   useEffect(() => {
    async function updateChildren() {
      if (!selectedClassId || !db) {
        setSelectedClassChildren([]);
        form.setValue('childId', ''); // Reset child selection
        return;
      }

      setIsLoadingChildren(true);
      const selectedClass = classes.find(c => c.id === selectedClassId);
      const childrenRefs = selectedClass?.children || [];

      if (childrenRefs.length === 0) {
           setSelectedClassChildren([]);
           setIsLoadingChildren(false);
           form.setValue('childId', '');
           return;
      }

      const clientIds = childrenRefs.map(child => child.clientId);
      const updatedClientsCache = await fetchAndCacheClientNames(clientIds);

      const childrenWithClientInfo: ChildWithClientInfo[] = childrenRefs.map(childRef => {
           const clientInfo = updatedClientsCache.get(childRef.clientId);
           return {
               ...childRef,
               clientFirstName: clientInfo?.firstName,
               clientLastName: clientInfo?.lastName,
           };
       });

       setSelectedClassChildren(childrenWithClientInfo);
       setIsLoadingChildren(false);
       // Don't reset childId here, let user choose
    }

    updateChildren();
  }, [selectedClassId, classes, isDbAvailable, form, fetchAndCacheClientNames]); // Removed toast as it's handled in fetch function


  async function onSubmit(values: AddPaymentFormInput) {
    setIsSubmitting(true);
    console.log("Submitting payment:", values);

    if (!db) {
      toast({ title: "Помилка", description: "База даних недоступна.", variant: "destructive" });
      setIsSubmitting(false);
      return;
    }

    const selectedClass = classes.find(c => c.id === values.classId);
    const selectedChild = selectedClassChildren.find(c => c.id === values.childId);

    if (!selectedClass || !selectedChild) {
      toast({ title: "Помилка", description: "Обране заняття або дитина не знайдені.", variant: "destructive" });
      setIsSubmitting(false);
      return;
    }

    const paymentDateString = format(values.paymentDate, 'yyyy-MM-dd');
    const paymentsCol = collection(db, 'payments');

    try {
        const newPaymentData = {
            paymentDate: paymentDateString,
            classId: values.classId,
            className: selectedClass.title,
            childId: values.childId,
            childName: selectedChild.firstName,
            clientId: selectedChild.clientId,
            clientFirstName: selectedChild.clientFirstName || 'Н/Д',
            clientLastName: selectedChild.clientLastName || '',
            amount: values.amount,
            recordedAt: Timestamp.now(),
        };

        await addDoc(paymentsCol, newPaymentData);
        console.log("Payment added successfully.");

        setIsOpen(false);
        form.reset(); // Reset form after successful submission
        toast({
            title: "Платіж збережено",
            description: `Платіж на суму ${values.amount} грн для ${selectedChild.firstName} за заняття "${selectedClass.title}" збережено.`,
            variant: "default",
        });
         window.location.reload(); // Simple refresh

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
                            className={cn(
                              "w-full pl-3 text-left font-normal",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            {field.value ? (
                              format(field.value, "PPP", { locale: uk })
                            ) : (
                              <span>Оберіть дату</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={(date) => date && field.onChange(date)}
                          initialFocus
                          locale={uk}
                          disabled={(date) => date > new Date()}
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
                    <Select onValueChange={field.onChange} value={field.value} disabled={isLoadingClasses}>
                      <FormControl>
                        <SelectTrigger>
                          <BookOpen className="mr-2 h-4 w-4 text-muted-foreground"/>
                          <SelectValue placeholder={isLoadingClasses ? "Завантаження..." : "Оберіть заняття"} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {classes.map(c => (
                          <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>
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
                        value={field.value}
                        disabled={isLoadingChildren || !selectedClassId || selectedClassChildren.length === 0}
                    >
                      <FormControl>
                        <SelectTrigger>
                            <UserRound className="mr-2 h-4 w-4 text-muted-foreground"/>
                          <SelectValue placeholder={
                              isLoadingChildren ? "Завантаження..." :
                              !selectedClassId ? "Спочатку оберіть заняття" :
                              selectedClassChildren.length === 0 ? "У цьому класі немає дітей" :
                              "Оберіть дитину"
                          } />
                        </SelectTrigger>
                      </FormControl>
                       <SelectContent>
                          {selectedClassChildren.map(child => (
                             <SelectItem key={child.id} value={child.id}>
                               {child.firstName} ({child.clientFirstName} {child.clientLastName})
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
                            type="number"
                            min="0"
                            step="0.01" // Allow for kopecks if needed
                            placeholder="100"
                            {...field}
                            // Ensure value is handled correctly (convert potentially empty string to undefined)
                            onChange={e => field.onChange(e.target.value === '' ? undefined : parseFloat(e.target.value))}
                            value={field.value ?? ''} // Display empty string if undefined/null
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
                <Button type="submit" disabled={isSubmitting || isLoadingClasses || isLoadingChildren || !form.formState.isValid}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Збереження...
                    </>
                  ) : (
                    "Зберегти платіж"
                  )}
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
