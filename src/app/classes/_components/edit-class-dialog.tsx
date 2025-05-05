// src/app/classes/_components/edit-class-dialog.tsx
"use client";

import { useEffect, useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Trash2, CalendarPlus } from "lucide-react";
import { doc, updateDoc, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { z } from "zod";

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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { classSchema, scheduleEntrySchema, type ClassInput, type ScheduleEntryInput } from "@/lib/validators";
import type { Class, ScheduleEntry } from "../types";

interface EditClassDialogProps {
  classItem: Class;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

// Form input now includes all fields from ClassInput for editing
type EditClassFormInput = ClassInput;

const editClassFormSchema = classSchema; // Use the full class schema for validation

const daysOfWeek = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];

export function EditClassDialog({ classItem, isOpen, onOpenChange }: EditClassDialogProps) {
  const { toast } = useToast();
  const isDbAvailable = !!db;

  const form = useForm<EditClassFormInput>({
    resolver: zodResolver(editClassFormSchema),
    defaultValues: {
      title: classItem.title,
      capacity: classItem.capacity,
      latency: classItem.latency,
      // Ensure schedule has IDs, generate if missing (unlikely for existing data)
       schedule: (classItem.schedule?.map(entry => ({
            ...entry,
            id: entry.id || `${Date.now()}-${Math.random().toString(36).substring(2, 7)}` // Ensure ID exists
       })) || [{ id: `temp-${Date.now()}`, day: "", time: "" }]),
      children: classItem.children ?? [], // Initialize children
      teachers: classItem.teachers ?? [], // Initialize teachers
    },
  });

   const { fields: scheduleFields, append: appendSchedule, remove: removeSchedule, replace } = useFieldArray({
      control: form.control,
      name: "schedule",
    });


   // Reset form when the class data changes or dialog opens
   useEffect(() => {
    if (isOpen) {
       const initialSchedule = (classItem.schedule?.length ? classItem.schedule : [{ day: "", time: "" }]).map(entry => ({
            ...entry,
            id: entry.id || `${Date.now()}-${Math.random().toString(36).substring(2, 7)}` // Ensure ID exists
       }));

      form.reset({
        title: classItem.title,
        capacity: classItem.capacity,
        latency: classItem.latency,
        schedule: initialSchedule, // Reset schedule array
        children: classItem.children ?? [], // Reset children array
        teachers: classItem.teachers ?? [], // Reset teachers array
      });
       replace(initialSchedule); // Sync field array state
       form.trigger(); // Re-validate after reset
    }
  }, [classItem, isOpen, form, replace]);

  const { isSubmitting } = form.formState;

  async function onSubmit(values: EditClassFormInput) {
     // Update all editable fields including the schedule
     // Children and teachers are still managed via their dedicated dialogs, but we pass the existing arrays
     const valuesToUpdate = {
        title: values.title,
        capacity: values.capacity,
        latency: values.latency,
        // Ensure all schedule entries have a unique ID before updating
        schedule: values.schedule.map(entry => ({
            ...entry,
            id: entry.id.startsWith('temp-') ? `${Date.now()}-${Math.random().toString(36).substring(2, 7)}` : entry.id, // Assign new IDs if temporary
        })),
        children: classItem.children, // Keep existing children (managed separately)
        teachers: classItem.teachers, // Keep existing teachers (managed separately)
     };
     console.log("Submitting updated class values:", valuesToUpdate);

      if (!db) {
        console.error("Firestore DB instance is not available.");
        toast({
            title: "Помилка",
            description: "Не вдалося підключитися до бази даних. Зміни не збережено.",
            variant: "destructive",
        });
        return;
     }

     try {
        const classRef = doc(db, "classes", classItem.id);
        await updateDoc(classRef, {
            ...valuesToUpdate, // Update all fields from the form
            updatedAt: Timestamp.now(),
        });
         console.log("Class updated successfully");

        onOpenChange(false);
        toast({
           title: "Заняття оновлено",
           description: `"${values.title}" успішно оновлено.`,
            variant: "default",
        });
         window.location.reload(); // Simple refresh
     } catch (error) {
        console.error("Не вдалося оновити заняття:", error);
        const zodError = error instanceof z.ZodError ? error.errors : null;
         console.error("Validation errors:", zodError);
        toast({
           title: "Помилка валідації або збереження",
           description: `Не вдалося оновити заняття. Перевірте дані. ${zodError ? JSON.stringify(zodError) : ''}`,
           variant: "destructive",
        });
     }
  }


  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
       {/* Increased max width for better layout */}
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Редагувати заняття</DialogTitle>
           <DialogDescription>
            {isDbAvailable
                ? `Оновіть дані для "${classItem.title}". Діти та викладачі керуються окремо.`
                : 'База даних недоступна. Редагування неможливе.'
            }
          </DialogDescription>
        </DialogHeader>
         {isDbAvailable ? (
            <Form {...form}>
             {/* Added scroll area */}
            <div className="max-h-[70vh] overflow-y-auto px-1 py-4">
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
                        <FormLabel>Тривалість</FormLabel>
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
                                <Select onValueChange={field.onChange} value={field.value}>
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
                                    type="time"
                                    placeholder="10:00"
                                    min="08:00"
                                    max="19:00"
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
                            disabled={scheduleFields.length <= 1}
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
                         onClick={() => appendSchedule({ id: `temp-${Date.now()}`, day: "", time: "" })}
                        className="mt-2 w-full"
                        >
                        <CalendarPlus className="mr-2 h-4 w-4" />
                        Додати час до розкладу
                        </Button>
                        <FormMessage>{form.formState.errors.schedule?.root?.message || form.formState.errors.schedule?.message}</FormMessage>
                    </div>


                    {/* Children and Teachers are managed via their respective dialogs */}
                    <DialogFooter className="mt-4 pt-4 border-t">
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
                            Скасувати
                        </Button>
                        <Button type="submit" disabled={isSubmitting || !isDbAvailable}>
                            {isSubmitting ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Збереження...
                            </>
                            ) : (
                            "Зберегти зміни"
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </div>
            </Form>
        ) : (
             <div className="py-4 text-center text-muted-foreground">
                 Неможливо редагувати заняття через проблеми з базою даних.
             </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
