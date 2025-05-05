// src/app/attendance/_components/add-attendance-dialog.tsx
"use client";

import { useEffect, useState, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarIcon, CheckCheck, Loader2, UserCheck } from "lucide-react";
import { collection, getDocs, getDoc, doc, writeBatch, Timestamp, query, where, orderBy } from "firebase/firestore";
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
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loading } from "@/components/ui/loading";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { addAttendanceFormSchema, type AddAttendanceFormInput } from "@/lib/validators";
import type { Class, ClassChildReference } from "@/app/classes/types";
import type { AttendanceRecord } from "../types";
import type { Client } from "@/app/clients/types"; // Import Client type
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"; // Import Tooltip

interface ClassOption extends Pick<Class, 'id' | 'title' | 'children'> {}

// Interface combining child ref with potential client info
interface ChildWithClientInfo extends ClassChildReference {
    clientFirstName?: string;
    clientLastName?: string;
}

export function AddAttendanceDialog({ initialDate }: { initialDate?: Date }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [selectedClassChildren, setSelectedClassChildren] = useState<ChildWithClientInfo[]>([]); // Updated type
  const [isLoadingClasses, setIsLoadingClasses] = useState(false);
  const [isLoadingChildren, setIsLoadingChildren] = useState(false);
  const [alreadyAttended, setAlreadyAttended] = useState<Set<string>>(new Set()); // child IDs already marked for this date/class
  const [clientsCache, setClientsCache] = useState<Map<string, Pick<Client, 'firstName' | 'lastName'>>>(new Map()); // Cache for client names
  const { toast } = useToast();
  const isDbAvailable = !!db;

  const form = useForm<AddAttendanceFormInput>({
    resolver: zodResolver(addAttendanceFormSchema),
    defaultValues: {
      date: initialDate || new Date(),
      classId: "",
      attendedChildren: {},
    },
  });

  const selectedClassId = form.watch("classId");
  const selectedDate = form.watch("date");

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
    if (!db) return;
    const newClientsCache = new Map(clientsCache);
    const idsToFetch = clientIds.filter(id => !newClientsCache.has(id));

    if (idsToFetch.length === 0) return newClientsCache; // All names are cached

    try {
      const clientPromises = idsToFetch.map(id => getDoc(doc(db, 'clients', id)));
      const clientDocs = await Promise.all(clientPromises);

      clientDocs.forEach((clientDoc) => {
        if (clientDoc.exists()) {
          const clientData = clientDoc.data() as Client;
          newClientsCache.set(clientDoc.id, { firstName: clientData.firstName, lastName: clientData.lastName });
        }
      });
      setClientsCache(newClientsCache); // Update state cache
      return newClientsCache; // Return updated cache
    } catch (error) {
      console.error("Не вдалося завантажити імена клієнтів:", error);
      toast({ title: "Помилка", description: "Не вдалося завантажити імена батьків.", variant: "destructive" });
      return newClientsCache; // Return potentially partially updated cache
    }
  }, [db, toast, clientsCache]); // Depend on existing cache

  // Fetch children for the selected class and check existing attendance
  useEffect(() => {
    async function updateChildrenAndAttendance() {
      if (!selectedClassId || !selectedDate || !db) {
        setSelectedClassChildren([]);
        setAlreadyAttended(new Set());
        form.setValue('attendedChildren', {});
        return;
      }

      setIsLoadingChildren(true);
      const selectedClass = classes.find(c => c.id === selectedClassId);
      const childrenRefs = selectedClass?.children || [];

      // Fetch client names for the children in the selected class
      const clientIds = childrenRefs.map(child => child.clientId);
      const updatedClientsCache = await fetchAndCacheClientNames(clientIds);

      // Map children refs to include client names
       const childrenWithClientInfo: ChildWithClientInfo[] = childrenRefs.map(childRef => {
           const clientInfo = updatedClientsCache.get(childRef.clientId);
           return {
               ...childRef,
               clientFirstName: clientInfo?.firstName,
               clientLastName: clientInfo?.lastName,
           };
       });
       setSelectedClassChildren(childrenWithClientInfo);


      // Check for existing attendance records for this class and date
      const dateString = format(selectedDate, 'yyyy-MM-dd');
      const attendanceCol = collection(db, 'attendance');
      const q = query(attendanceCol, where('classId', '==', selectedClassId), where('date', '==', dateString));

      try {
        const querySnapshot = await getDocs(q);
        const attendedIds = new Set<string>();
        querySnapshot.forEach((doc) => {
          attendedIds.add(doc.data().childId);
        });
        setAlreadyAttended(attendedIds);

        // Pre-fill checkboxes based on fetched attendance and selected class children
        const initialAttended: Record<string, boolean> = {};
        childrenWithClientInfo.forEach(child => {
             initialAttended[child.id] = attendedIds.has(child.id);
        });
        form.setValue('attendedChildren', initialAttended);

      } catch (error) {
        console.error("Не вдалося перевірити існуючі записи відвідуваності:", error);
        toast({ title: "Помилка", description: "Не вдалося перевірити існуючі записи.", variant: "destructive" });
        setAlreadyAttended(new Set());
        form.setValue('attendedChildren', {});
      } finally {
        setIsLoadingChildren(false);
      }
    }

    updateChildrenAndAttendance();
  }, [selectedClassId, selectedDate, classes, isDbAvailable, toast, form, fetchAndCacheClientNames]); // Include fetchAndCacheClientNames


  async function onSubmit(values: AddAttendanceFormInput) {
    setIsSubmitting(true);
    console.log("Submitting attendance:", values);

    if (!db) {
      toast({ title: "Помилка", description: "База даних недоступна.", variant: "destructive" });
      setIsSubmitting(false);
      return;
    }

    const selectedClass = classes.find(c => c.id === values.classId);
    if (!selectedClass) {
      toast({ title: "Помилка", description: "Обране заняття не знайдено.", variant: "destructive" });
      setIsSubmitting(false);
      return;
    }

    const dateString = format(values.date, 'yyyy-MM-dd');
    const batch = writeBatch(db);
    const attendanceCol = collection(db, 'attendance');
    let recordsAddedCount = 0;
    let recordsRemovedCount = 0;

    for (const childId in values.attendedChildren) {
        const attended = values.attendedChildren[childId];
        const childInfo = selectedClassChildren.find(c => c.id === childId); // Use the enriched child info

        if (!childInfo) continue;

        const docId = `${dateString}_${values.classId}_${childId}`;
        const attendanceDocRef = doc(attendanceCol, docId);

        if (attended && !alreadyAttended.has(childId)) {
            batch.set(attendanceDocRef, {
                date: dateString,
                classId: values.classId,
                className: selectedClass.title,
                childId: childId,
                childName: childInfo.firstName,
                clientId: childInfo.clientId,
                clientFirstName: childInfo.clientFirstName || 'Н/Д', // Include client name
                clientLastName: childInfo.clientLastName || '', // Include client name
                recordedAt: Timestamp.now(),
            });
            recordsAddedCount++;
        } else if (!attended && alreadyAttended.has(childId)) {
            batch.delete(attendanceDocRef);
            recordsRemovedCount++;
        }
    }


    try {
        await batch.commit();
        console.log("Attendance batch committed successfully.");

        const newAlreadyAttended = new Set<string>();
        for (const childId in values.attendedChildren) {
            if (values.attendedChildren[childId]) {
                newAlreadyAttended.add(childId);
            }
        }
        setAlreadyAttended(newAlreadyAttended);

        setIsOpen(false);
        toast({
            title: "Відвідуваність збережено",
            description: `${recordsAddedCount > 0 ? `Додано ${recordsAddedCount} запис(ів). ` : ''}${recordsRemovedCount > 0 ? `Видалено ${recordsRemovedCount} запис(ів).` : ''}`,
            variant: "default",
        });
         window.location.reload();

    } catch (error) {
        console.error("Не вдалося зберегти відвідуваність:", error);
        toast({
            title: "Помилка збереження",
            description: "Не вдалося зберегти відвідуваність. Спробуйте ще раз.",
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
          <UserCheck className="mr-2 h-4 w-4" /> Відмітити відвідуваність
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Відмітити відвідуваність</DialogTitle>
          <DialogDescription>
            {isDbAvailable ? 'Оберіть дату, заняття та відмітьте присутніх дітей.' : 'База даних недоступна.'}
          </DialogDescription>
        </DialogHeader>
        {isDbAvailable ? (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 py-4">
              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Дата</FormLabel>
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

              {selectedClassId && (
                <FormItem>
                  <FormLabel>Діти на занятті</FormLabel>
                  {isLoadingChildren ? (
                     <Loading message="Завантаження дітей та записів..." />
                  ) : selectedClassChildren.length === 0 ? (
                     <p className="text-sm text-muted-foreground py-2">На це заняття ще не записано жодної дитини.</p>
                  ) : (
                    <ScrollArea className="h-[200px] w-full rounded-md border p-4">
                      <div className="space-y-2">
                        {selectedClassChildren.map(child => (
                          <FormField
                            key={child.id}
                            control={form.control}
                            name={`attendedChildren.${child.id}`}
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-3 shadow-sm">
                                <FormControl>
                                   <Checkbox
                                      checked={field.value ?? false}
                                      onCheckedChange={field.onChange}
                                      id={`child-${child.id}`}
                                    />
                                </FormControl>
                                <FormLabel htmlFor={`child-${child.id}`} className="font-normal flex-1 cursor-pointer">
                                   <div>
                                       {child.firstName}
                                        <div className="text-xs text-muted-foreground">
                                             ({child.clientFirstName} {child.clientLastName})
                                        </div>
                                   </div>
                                </FormLabel>
                                {alreadyAttended.has(child.id) && (
                                    <TooltipProvider delayDuration={100}>
                                        <Tooltip>
                                            <TooltipTrigger>
                                                 <CheckCheck className="h-4 w-4 text-green-600" />
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                <p>Вже відмічено на цю дату</p>
                                            </TooltipContent>
                                        </Tooltip>
                                    </TooltipProvider>
                                )}
                              </FormItem>
                            )}
                          />
                        ))}
                      </div>
                    </ScrollArea>
                  )}
                   <FormMessage>{form.formState.errors.attendedChildren?.root?.message}</FormMessage>
                </FormItem>
              )}

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsOpen(false)} disabled={isSubmitting}>
                  Скасувати
                </Button>
                <Button type="submit" disabled={isSubmitting || isLoadingClasses || isLoadingChildren || !selectedClassId || selectedClassChildren.length === 0}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Збереження...
                    </>
                  ) : (
                    "Зберегти відвідуваність"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        ) : (
          <div className="py-4 text-center text-muted-foreground">
            Неможливо відмітити відвідуваність через проблеми з базою даних.
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
