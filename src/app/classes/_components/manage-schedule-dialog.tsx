// src/app/classes/_components/manage-schedule-dialog.tsx
"use client";

import { useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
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
import type { ScheduleEntry } from "../types";
import { scheduleEntrySchema } from "@/lib/validators"; // Import the single entry schema

interface ManageScheduleDialogProps {
  classId: string;
  currentSchedule: ScheduleEntry[];
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

// Schema for the form, validating the array of schedule entries
const manageScheduleFormSchema = z.object({
    schedule: z.array(scheduleEntrySchema).min(1, "Потрібен хоча б один запис розкладу"),
});

type ManageScheduleFormInput = z.infer<typeof manageScheduleFormSchema>;

const daysOfWeek = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];

export function ManageScheduleDialog({ classId, currentSchedule, isOpen, onOpenChange }: ManageScheduleDialogProps) {
  const { toast } = useToast();
  const isDbAvailable = !!db;
  // Removed local isSubmitting state, use form.formState.isSubmitting instead
  // const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<ManageScheduleFormInput>({
    resolver: zodResolver(manageScheduleFormSchema),
    defaultValues: {
      schedule: [], // Initialize empty, will be populated by useEffect
    },
  });

  const { fields: scheduleFields, append: appendSchedule, remove: removeSchedule, replace } = useFieldArray({
    control: form.control,
    name: "schedule",
  });

  // Reset form when dialog opens or currentSchedule changes
  useEffect(() => {
    if (isOpen) {
      // Ensure IDs are present for existing entries or generate new ones for initial load
      const initialSchedule = (currentSchedule && currentSchedule.length > 0 ? currentSchedule : [{ day: "", time: "" }]).map(entry => ({
          ...entry,
          id: entry.id || `${Date.now()}-${Math.random().toString(36).substring(2, 7)}` // Ensure ID exists
      }));
      replace(initialSchedule); // Use replace to sync field array state
      form.trigger(); // Trigger validation after replacing fields
    }
  }, [isOpen, currentSchedule, replace, form]);


  async function onSubmit(values: ManageScheduleFormInput) {
     // isSubmitting state is handled by form.formState.isSubmitting
     console.log("Updating schedule for class:", classId, "with values:", values.schedule);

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
        const classRef = doc(db, "classes", classId);
        // Ensure all schedule entries have a unique ID before updating
        const scheduleWithIds = values.schedule.map(entry => ({
            ...entry,
            id: entry.id || `${Date.now()}-${Math.random().toString(36).substring(2, 7)}` // Ensure ID exists
        }));

        await updateDoc(classRef, {
            schedule: scheduleWithIds,
            updatedAt: Timestamp.now(),
        });
         console.log("Schedule updated successfully for class:", classId);

        onOpenChange(false);
        toast({
           title: "Розклад оновлено",
           description: `Розклад заняття успішно оновлено.`,
            variant: "default",
        });
         window.location.reload(); // Simple refresh
     } catch (error) {
        console.error("Не вдалося оновити розклад:", error);
        toast({
           title: "Помилка",
           description: "Не вдалося оновити розклад. Будь ласка, спробуйте ще раз.",
           variant: "destructive",
        });
     }
     // No need to manually set isSubmitting false, react-hook-form handles it
  }


  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Керувати розкладом</DialogTitle>
          <DialogDescription>
            {isDbAvailable
              ? 'Додайте, редагуйте або видаліть час проведення заняття.'
              : 'База даних недоступна.'}
          </DialogDescription>
        </DialogHeader>
         {isDbAvailable ? (
            <Form {...form}>
             <div className="max-h-[70vh] overflow-y-auto px-1 py-4"> {/* Added padding here */}
                <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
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
                                <Select onValueChange={field.onChange} value={field.value} >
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
                                      type="time" // Use native HTML5 time input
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
                        onClick={() => appendSchedule({ id: `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`, day: "", time: "" })} // Added unique ID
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
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={form.formState.isSubmitting}>
                            Скасувати
                        </Button>
                        <Button type="submit" disabled={form.formState.isSubmitting || !isDbAvailable}>
                            {form.formState.isSubmitting ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Збереження...
                            </>
                            ) : (
                            "Зберегти розклад"
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </div>
            </Form>
        ) : (
             <div className="py-4 text-center text-muted-foreground">
                 Неможливо редагувати розклад через проблеми з базою даних.
             </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
