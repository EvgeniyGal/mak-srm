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
    // Default values are set in useEffect to react to changes
  });

   const { fields: scheduleFields, append: appendSchedule, remove: removeSchedule, replace } = useFieldArray({
      control: form.control,
      name: "schedule",
    });


   // Reset form when the class data changes or dialog opens/closes
   useEffect(() => {
    if (isOpen && classItem) {
        const scheduleFromProp = classItem.schedule ?? [];
        // Ensure schedule has IDs. Generate temporary unique IDs for missing ones.
        // Default to one entry with a temporary ID if the array is initially empty.
        const initialSchedule = (scheduleFromProp.length > 0 ? scheduleFromProp : [{ day: "", time: "" }]).map((entry, index) => ({
            ...entry,
            // Ensure ID exists and is unique for React keys, using a temp prefix for clarity
            id: entry.id && typeof entry.id === 'string' && entry.id.length > 0
                ? entry.id
                : `temp-edit-${Date.now()}-${index}` // Use index for more predictable temp IDs
        }));


       // Reset the entire form with new default values from classItem
       form.reset({
         title: classItem.title ?? "",
         capacity: classItem.capacity ?? 1,
         latency: classItem.latency ?? "",
         schedule: initialSchedule, // Reset schedule array in form state
         // Keep children and teachers from the original item as they are managed separately
         children: classItem.children ?? [],
         teachers: classItem.teachers ?? [],
       });

        // Explicitly replace field array state to sync with form reset
        replace(initialSchedule);

    } else if (!isOpen) {
         // Reset form when dialog closes
         const defaultSchedule = [{ id: `temp-close-${Date.now()}`, day: "", time: "" }];
         form.reset({
             title: "",
             capacity: 1,
             latency: "",
             schedule: defaultSchedule,
             children: [],
             teachers: [],
         });
         replace(defaultSchedule);
    }
  // Re-run only if `isOpen` or `classItem` changes. `replace` and `form.reset` are stable.
  }, [classItem, isOpen, replace, form.reset]);

  const { isSubmitting, errors } = form.formState;
   // Log form errors for easier debugging
   useEffect(() => {
        if (Object.keys(errors).length > 0) {
            console.error("Form validation errors:", errors);
        }
   }, [errors]);


  async function onSubmit(values: EditClassFormInput) {
     console.log("Attempting to submit updated class values:", values);

     // Prepare schedule entries with permanent IDs if needed
     const scheduleWithPermanentIds = values.schedule.map((entry, index) => ({
         ...entry,
         // Assign new permanent ID only if it's a temporary one
         id: entry.id && typeof entry.id === 'string' && entry.id.startsWith('temp-')
            ? `perm-${Date.now()}-${index}-${Math.random().toString(36).substring(2, 7)}`
            : entry.id,
     }));


     const valuesToUpdate = {
        title: values.title,
        capacity: values.capacity,
        latency: values.latency,
        schedule: scheduleWithPermanentIds, // Use schedule with possibly updated IDs
        // Keep existing children/teachers from the original item prop
        children: classItem.children ?? [],
        teachers: classItem.teachers ?? [],
     };
     console.log("Sanitized values for Firestore update:", valuesToUpdate);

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
            ...valuesToUpdate,
            updatedAt: Timestamp.now(),
        });
         console.log("Class updated successfully:", classItem.id);

        onOpenChange(false);
        toast({
           title: "Заняття оновлено",
           description: `"${values.title}" успішно оновлено.`,
            variant: "default",
        });
         window.location.reload(); // Consider better state management later
     } catch (error) {
        console.error("Не вдалося оновити заняття:", error);
        const zodError = error instanceof z.ZodError ? error.errors : null;
         console.error("Validation errors during submission:", zodError);
        toast({
           title: "Помилка валідації або збереження",
           description: `Не вдалося оновити заняття. Перевірте дані. ${error instanceof Error ? error.message : ''} ${zodError ? JSON.stringify(zodError) : ''}`,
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
                ? `Оновіть дані для "${classItem?.title || 'заняття'}". Діти та викладачі керуються окремо.`
                : 'База даних недоступна. Редагування неможливе.'
            }
          </DialogDescription>
        </DialogHeader>
         {isDbAvailable && classItem ? ( // Ensure classItem is loaded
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
                            aria-label="Видалити час"
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </div>
                        ))}
                        <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        // Add a unique temporary ID when appending
                         onClick={() => appendSchedule({ id: `temp-add-${Date.now()}`, day: "", time: "" })}
                        className="mt-2 w-full"
                        >
                        <CalendarPlus className="mr-2 h-4 w-4" />
                        Додати час до розкладу
                        </Button>
                        {/* Display root error for schedule array (e.g., min length) */}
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
                 {isDbAvailable ? "Завантаження даних заняття..." : "Неможливо редагувати заняття через проблеми з базою даних."}
             </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
