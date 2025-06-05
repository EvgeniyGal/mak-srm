// src/app/attendance/_components/add-attendance-dialog.tsx
"use client";

import { useEffect, useState, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarIcon, CheckCheck, Loader2, UserCheck } from "lucide-react";
import { collection, getDocs, getDoc, doc, writeBatch, Timestamp, query, where, orderBy } from "firebase/firestore";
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
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loading } from "@/components/ui/loading";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { addAttendanceFormSchema, type AddAttendanceFormInput, type ClassChildReferenceInput } from "@/lib/validators";
import type { Class } from "@/app/classes/types";
import type { Client, Child } from "@/app/clients/types";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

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

export function AddAttendanceDialog({ initialDate }: { initialDate?: Date }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [selectedClassChildrenDisplay, setSelectedClassChildrenDisplay] = useState<ChildDisplayInfo[]>([]);
  const [isLoadingClasses, setIsLoadingClasses] = useState(false);
  const [isLoadingChildrenDetails, setIsLoadingChildrenDetails] = useState(false);
  const [alreadyAttended, setAlreadyAttended] = useState<Set<string>>(new Set());
  const [clientsCache, setClientsCache] = useState<Map<string, Client>>(new Map());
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
        console.error("Failed to load class list:", error);
        toast({ title: "Error", description: "Failed to load class list.", variant: "destructive" });
      } finally {
        setIsLoadingClasses(false);
      }
    }
    fetchClasses();
  }, [isOpen, isDbAvailable, toast]);

   const fetchAndCacheClientData = useCallback(async (clientIds: string[]) => {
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
          newClientsCache.set(clientDoc.id, { id: clientDoc.id, ...clientData });
        }
      });
      setClientsCache(newClientsCache);
      return newClientsCache;
    } catch (error) {
      console.error("Failed to load client data:", error);
      toast({ title: "Error", description: "Failed to load parent data.", variant: "destructive" });
      return newClientsCache;
    }
  }, [db, toast, clientsCache]);

  useEffect(() => {
    async function updateChildrenDetailsAndAttendance() {
      if (!selectedClassId || !selectedDate || !db) {
        setSelectedClassChildrenDisplay([]);
        setAlreadyAttended(new Set());
        form.setValue('attendedChildren', {});
        return;
      }

      setIsLoadingChildrenDetails(true);
      const selectedClass = classes.find(c => c.id === selectedClassId);
      const childrenRefs = selectedClass?.children || [];

      const clientIds = [...new Set(childrenRefs.map(child => child.clientId))];
      const updatedClientsCache = await fetchAndCacheClientData(clientIds);

       const childrenWithDisplayInfo: ChildDisplayInfo[] = childrenRefs.map(childRef => {
           const clientInfo = updatedClientsCache.get(childRef.clientId);
           const childData = clientInfo?.children?.find(c => c.id === childRef.childId);
           return {
               childId: childRef.childId,
               childFirstName: childData?.firstName,
               clientId: childRef.clientId,
               clientFirstName: clientInfo?.firstName,
               clientLastName: clientInfo?.lastName,
           };
       });
       setSelectedClassChildrenDisplay(childrenWithDisplayInfo);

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

        const initialAttended: Record<string, boolean> = {};
        childrenWithDisplayInfo.forEach(child => {
             initialAttended[child.childId] = attendedIds.has(child.childId);
        });
        form.setValue('attendedChildren', initialAttended);

      } catch (error) {
        console.error("Failed to check existing attendance records:", error);
        toast({ title: "Error", description: "Failed to check existing records.", variant: "destructive" });
        setAlreadyAttended(new Set());
        form.setValue('attendedChildren', {});
      } finally {
        setIsLoadingChildrenDetails(false);
      }
    }

    updateChildrenDetailsAndAttendance();
  }, [selectedClassId, selectedDate, classes, isDbAvailable, toast, form, fetchAndCacheClientData]);


  async function onSubmit(values: AddAttendanceFormInput) {
    setIsSubmitting(true);
    console.log("Submitting attendance:", values);

    if (!db) {
      toast({ title: "Error", description: "Database is unavailable.", variant: "destructive" });
      setIsSubmitting(false);
      return;
    }

    const selectedClass = classes.find(c => c.id === values.classId);
    if (!selectedClass) {
      toast({ title: "Error", description: "Selected class not found.", variant: "destructive" });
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
        const childRef = selectedClass.children.find(c => c.childId === childId);

        if (!childRef) continue;

        const docId = `${dateString}_${values.classId}_${childId}`;
        const attendanceDocRef = doc(attendanceCol, docId);

        if (attended && !alreadyAttended.has(childId)) {
            batch.set(attendanceDocRef, {
                date: dateString,
                classId: values.classId,
                childId: childId,
                clientId: childRef.clientId,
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
            title: "Attendance Saved",
            description: `${recordsAddedCount > 0 ? `Added ${recordsAddedCount} record(s). ` : ''}${recordsRemovedCount > 0 ? `Removed ${recordsRemovedCount} record(s).` : ''}`,
            variant: "default",
        });
         window.location.reload();

    } catch (error) {
        console.error("Failed to save attendance:", error);
        toast({
            title: "Save Error",
            description: "Failed to save attendance. Please try again.",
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
          <UserCheck className="mr-2 h-4 w-4" /> Mark Attendance
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Mark Attendance</DialogTitle>
          <DialogDescription>
            {isDbAvailable ? 'Select date, class, and mark present children.' : 'Database is unavailable.'}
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
                    <FormLabel>Date</FormLabel>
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
                              format(field.value, "PPP", { locale: enUS }) // Changed to enUS
                            ) : (
                              <span>Select a date</span>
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
                          locale={enUS} // Changed to enUS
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
                    <FormLabel>Class</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value} disabled={isLoadingClasses}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={isLoadingClasses ? "Loading..." : "Select a class"} />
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
                  <FormLabel>Children in Class</FormLabel>
                  {isLoadingChildrenDetails ? (
                     <Loading message="Loading children details..." />
                  ) : selectedClassChildrenDisplay.length === 0 ? (
                     <p className="text-sm text-muted-foreground py-2">No children are enrolled in this class yet.</p>
                  ) : (
                    <ScrollArea className="h-[200px] w-full rounded-md border p-4">
                      <div className="space-y-2">
                        {selectedClassChildrenDisplay.map(child => (
                          <FormField
                            key={child.childId}
                            control={form.control}
                            name={`attendedChildren.${child.childId}`}
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-center space-x-3 space-y-0 rounded-md border p-3 shadow-sm">
                                <FormControl>
                                   <Checkbox
                                      checked={field.value ?? false}
                                      onCheckedChange={field.onChange}
                                      id={`child-${child.childId}`}
                                    />
                                </FormControl>
                                <FormLabel htmlFor={`child-${child.childId}`} className="font-normal flex-1 cursor-pointer">
                                   <div>
                                       {child.childFirstName || 'Unknown Child'}
                                        <div className="text-xs text-muted-foreground">
                                             ({child.clientFirstName} {child.clientLastName})
                                        </div>
                                   </div>
                                </FormLabel>
                                {alreadyAttended.has(child.childId) && (
                                    <TooltipProvider delayDuration={100}>
                                        <Tooltip>
                                            <TooltipTrigger>
                                                 <CheckCheck className="h-4 w-4 text-green-600" />
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                <p>Already marked for this date</p>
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
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting || isLoadingClasses || isLoadingChildrenDetails || !selectedClassId || selectedClassChildrenDisplay.length === 0}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
                    </>
                  ) : (
                    "Save Attendance"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        ) : (
          <div className="py-4 text-center text-muted-foreground">
            Cannot mark attendance due to database issues.
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
