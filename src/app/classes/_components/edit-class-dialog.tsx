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
        // Use optional chaining and nullish coalescing for safety
       const scheduleFromProp = classItem.schedule ?? [];
       // Ensure schedule has IDs, generate if missing. Default to one empty entry if array is empty.
       const initialSchedule = (scheduleFromProp.length > 0 ? scheduleFromProp : [{ id: `temp-new-${Date.now()}`, day: "", time: "" }]).map(entry => ({
            ...entry,
            // Ensure ID exists, generate a unique one if missing or temporary
            // Use a more specific prefix for temporary IDs generated during edit
            id: entry.id && typeof entry.id === 'string' && !entry.id.startsWith('temp-')
                ? entry.id
                : `temp-edit-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
       }));

       // Reset the entire form with new default values from classItem
       form.reset({
         title: classItem.title ?? "", // Add nullish coalescing
         capacity: classItem.capacity ?? 1,
         latency: classItem.latency ?? "",
         schedule: initialSchedule, // Reset schedule array in form state
         // Keep children and teachers from the original item as they are managed separately
         children: classItem.children ?? [],
         teachers: classItem.teachers ?? [],
       });

       // Explicitly replace the field array state to sync with the reset form state
       // Make sure `replace` is stable or included in dependency array if it's not
       replace(initialSchedule);

       // Optional: Trigger validation after reset if needed immediately
       // form.trigger();

    } else if (!isOpen) {
         // Optionally reset form when dialog closes to clear validation errors etc.
         // Use a default empty schedule structure
         const defaultSchedule = [{ id: `temp-close-${Date.now()}`, day: "", time: "" }];
         form.reset({
             title: "",
             capacity: 1,
             latency: "",
             schedule: defaultSchedule,
             children: [],
             teachers: [],
         });
         replace(defaultSchedule); // Reset field array too
    }
   // Only re-run the effect if `isOpen` or `classItem` changes.
   // form.reset and replace are stable functions from react-hook-form and don't need to be dependencies.
  }, [classItem, isOpen]);

  const { isSubmitting, errors } = form.formState;
   // Log form errors for easier debugging
   useEffect(() => {
        if (Object.keys(errors).length > 0) {
            console.error("Form validation errors:", errors);
        }
   }, [errors]);


  async function onSubmit(values: EditClassFormInput) {
     console.log("Attempting to submit updated class values:", values);
     // Update all editable fields including the schedule
     // Children and teachers are still managed via their dedicated dialogs, but we pass the existing arrays
     const valuesToUpdate = {
        title: values.title,
        capacity: values.capacity,
        latency: values.latency,
        // Ensure all schedule entries have a unique, non-temporary ID before updating
        schedule: values.schedule.map(entry => ({
            ...entry,
             // Assign new IDs if temporary or missing (using a final prefix)
             id: entry.id && typeof entry.id === 'string' && !entry.id.startsWith('temp-')
                ? entry.id
                : `final-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
        })),
        // Keep existing children/teachers from the original item prop, NOT from form values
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
            ...valuesToUpdate, // Update all fields from the sanitized object
            updatedAt: Timestamp.now(),
        });
         console.log("Class updated successfully:", classItem.id);

        onOpenChange(false); // Close dialog on success
        toast({
           title: "Заняття оновлено",
           description: `"${values.title}" успішно оновлено.`,
            variant: "default",
        });
         window.location.reload(); // Simple refresh (consider better state management later)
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

    