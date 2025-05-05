// src/app/classes/_components/add-class-dialog.tsx
"use client";

import { useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PlusCircle, Loader2, Trash2, CalendarPlus } from "lucide-react";
import { collection, addDoc, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { z } from "zod"; // Import zod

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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"; // For Day selection
import { useToast } from "@/hooks/use-toast";
import { classSchema, scheduleEntrySchema, type ClassInput, type ScheduleEntryInput } from "@/lib/validators";

// Use the ClassInput type directly for the form values
// The schedule part will be handled by useFieldArray
type AddClassFormInput = ClassInput;

// Use the main classSchema for validation, ensuring schedule matches the expected format
const addClassFormSchema = classSchema;

const daysOfWeek = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];

export function AddClassDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();
  const isDbAvailable = !!db;

  const form = useForm<AddClassFormInput>({
    resolver: zodResolver(addClassFormSchema),
    defaultValues: {
      title: "",
      capacity: 1, // Default capacity
      latency: "", // e.g., "45 хвилин"
      // Start with one empty schedule entry, ensure it has a temporary ID for the key prop
      schedule: [{ id: `temp-${Date.now()}`, day: "", time: "" }],
      children: [], // Initialize children as empty array
      teachers: [], // Initialize teachers as empty array
    },
  });

  const { fields: scheduleFields, append: appendSchedule, remove: removeSchedule } = useFieldArray({
    control: form.control,
    name: "schedule",
  });

  const { isSubmitting } = form.formState;

  async function onSubmit(values: AddClassFormInput) {
     console.log("Submitting class values:", values);

     if (!db) {
        console.error("Firestore DB instance is not available.");
        toast({
            title: "Помилка",
            description: "Не вдалося підключитися до бази даних.",
            variant: "destructive",
        });
        return;
     }

     try {
        const classesCol = collection(db, 'classes');
        // Add unique IDs to schedule entries before saving, replacing temporary ones
        const scheduleWithIds = values.schedule.map(entry => ({
            ...entry,
            id: entry.id.startsWith('temp-') ? `${Date.now()}-${Math.random().toString(36).substring(2, 7)}` : entry.id,
        }));

        const docRef = await addDoc(classesCol, {
          ...values,
          schedule: scheduleWithIds, // Save schedule with generated IDs
          children: [], // Ensure children is explicitly set if not handled elsewhere
          teachers: [], // Ensure teachers is explicitly set
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
        });
        console.log("Class added with ID: ", docRef.id);

        form.reset();
        setIsOpen(false);
        toast({
           title: "Заняття додано",
           description: `"${values.title}" успішно додано.`,
           variant: "default",
        });
        window.location.reload(); // Simple refresh
     } catch (error) {
        console.error("Не вдалося додати заняття:", error);
        const zodError = error instanceof z.ZodError ? error.errors : null;
        console.error("Validation errors:", zodError);
        toast({
           title: "Помилка валідації або збереження",
           description: `Не вдалося додати заняття. Перевірте дані та спробуйте ще раз. ${zodError ? JSON.stringify(zodError) : ''}`,
           variant: "destructive",
        });
     }
  }


  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button disabled={!isDbAvailable}>
          <PlusCircle className="mr-2 h-4 w-4" /> Додати заняття
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md"> {/* Use sm:max-w-md or sm:max-w-lg */}
        <DialogHeader>
          <DialogTitle>Додати нове заняття</DialogTitle>
          <DialogDescription>
            {isDbAvailable
              ? 'Заповніть дані нового заняття.'
              : 'База даних недоступна.'}
          </DialogDescription>
        </DialogHeader>
        {isDbAvailable ? (
            <Form {...form}>
            {/* Use overflow-y-auto on a container div, adjust padding */}
            <div className="max-h-[70vh] overflow-y-auto px-1 py-4"> {/* Added padding here */}
              <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                      <FormItem>
                      <FormLabel>Назва заняття</FormLabel>
                      <FormControl>
                          <Input placeholder="Англійська для малюків" {...field} />
                      </FormControl>
                      <FormMessage />
                      </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="capacity"
                  render={({ field }) => (
                      <FormItem>
                      <FormLabel>Місткість (макс. дітей)</FormLabel>
                      <FormControl>
                          <Input type="number" min="1" placeholder="10" {...field} onChange={e => field.onChange(parseInt(e.target.value, 10) || 1)} />
                      </FormControl>
                      <FormMessage />
                      </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="latency"
                  render={({ field }) => (
                      <FormItem>
                      <FormLabel>Тривалість (наприклад, "45 хвилин")</FormLabel>
                      <FormControl>
                          <Input placeholder="45 хвилин" {...field} />
                      </FormControl>
                      <FormMessage />
                      </FormItem>
                  )}
                />

                 {/* Schedule Field Array */}
                 <div className="space-y-3">
                    <FormLabel>Розклад</FormLabel>
                    {scheduleFields.map((field, index) => (
                      <div key={field.id} className="flex items-end gap-2 p-3 border rounded-md relative">
                         <FormField
                           control={form.control}
                           name={`schedule.${index}.day`}
                           render={({ field }) => (
                             <FormItem className="flex-1">
                               <FormLabel className="text-xs">День</FormLabel>
                               <Select onValueChange={field.onChange} defaultValue={field.value}>
                                 <FormControl>
                                   <SelectTrigger>
                                     <SelectValue placeholder="Оберіть день" />
                                   </SelectTrigger>
                                 </FormControl>
                                 <SelectContent>
                                   {daysOfWeek.map(day => (
                                     <SelectItem key={day} value={day}>{day}</SelectItem>
                                   ))}
                                 </SelectContent>
                               </Select>
                               <FormMessage />
                             </FormItem>
                           )}
                         />
                        <FormField
                          control={form.control}
                          name={`schedule.${index}.time`}
                          render={({ field }) => (
                            <FormItem className="flex-1">
                              <FormLabel className="text-xs">Час (HH:MM)</FormLabel>
                              <FormControl>
                                <Input
                                  type="time" // Use native HTML5 time input for 24h format
                                  placeholder="10:00"
                                  min="08:00" // Restrict earliest time
                                  max="19:00" // Restrict latest time
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                         <Button
                           type="button"
                           variant="ghost"
                           size="icon"
                           onClick={() => removeSchedule(index)}
                           disabled={scheduleFields.length <= 1} // Don't allow removing the last one
                           className="absolute top-1 right-1 h-6 w-6 text-muted-foreground hover:text-destructive"
                         >
                            <Trash2 className="h-4 w-4" />
                            <span className="sr-only">Видалити час</span>
                         </Button>
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      // Add a unique temporary ID when appending
                      onClick={() => appendSchedule({ id: `temp-${Date.now()}`, day: "", time: "" })}
                      className="mt-2 w-full"
                    >
                      <CalendarPlus className="mr-2 h-4 w-4" />
                      Додати час до розкладу
                    </Button>
                    {/* Display root error for min length or other array-level errors */}
                     <FormMessage>{form.formState.errors.schedule?.root?.message || form.formState.errors.schedule?.message}</FormMessage>
                 </div>

                 {/* Footer should be outside the scrollable div, but inside the form */}
                <DialogFooter className="mt-4 pt-4 border-t"> {/* Remove sticky, negative margins, adjust padding */}
                  <Button type="button" variant="outline" onClick={() => setIsOpen(false)} disabled={isSubmitting}>
                      Скасувати
                  </Button>
                  <Button type="submit" disabled={isSubmitting || !isDbAvailable}>
                      {isSubmitting ? (
                      <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Збереження...
                      </>
                      ) : (
                      "Зберегти заняття"
                      )}
                  </Button>
                </DialogFooter>
              </form>
            </div>
            </Form>
        ) : (
             <div className="py-4 text-center text-muted-foreground">
                 Неможливо додати заняття через проблеми з базою даних.
             </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
