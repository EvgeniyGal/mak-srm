// src/app/classes/_components/manage-class-teachers-dialog.tsx
"use client";

import { useEffect, useState } from "react";
import { Loader2, UserCheck, UserX, Search } from "lucide-react";
import { doc, updateDoc, Timestamp, collection, getDocs, query, writeBatch, getDoc } from "firebase/firestore"; // Import writeBatch and getDoc
import { db } from "@/lib/firebase/config";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import type { ClassTeacherReference } from "../types";
import type { Teacher, TeacherClassReference } from "@/app/teachers/types"; // Import teacher type and TeacherClassReference
import type { Class } from "@/app/classes/types"; // Import Class type
import { Loading } from "@/components/ui/loading";
import { cn } from "@/lib/utils";

interface ManageClassTeachersDialogProps {
  classId: string;
  currentTeacherRefs: ClassTeacherReference[];
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

interface PotentialTeacher extends Teacher {
    // Add any specific fields needed for display if Teacher doesn't have them
}

export function ManageClassTeachersDialog({
  classId,
  currentTeacherRefs: initialTeacherRefs, // Rename prop for clarity
  isOpen,
  onOpenChange,
}: ManageClassTeachersDialogProps) {
  const { toast } = useToast();
  const isDbAvailable = !!db;
  const [isUpdating, setIsUpdating] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [potentialTeachers, setPotentialTeachers] = useState<PotentialTeacher[]>([]);
  const [isLoadingTeachers, setIsLoadingTeachers] = useState(false);
  const [currentTeacherRefs, setCurrentTeacherRefs] = useState(initialTeacherRefs); // Internal state
  const [selectedTeacherIds, setSelectedTeacherIds] = useState<Set<string>>(
    new Set(initialTeacherRefs.map(ref => ref.id))
  );

  // Update internal state if initial props change (e.g., after a refresh)
  useEffect(() => {
    setCurrentTeacherRefs(initialTeacherRefs);
    setSelectedTeacherIds(new Set(initialTeacherRefs.map(ref => ref.id)));
  }, [initialTeacherRefs]);


  // Fetch all teachers when the dialog opens
  useEffect(() => {
    async function fetchAllTeachers() {
      if (!isOpen || !db) return;
      setIsLoadingTeachers(true);
      setPotentialTeachers([]);
      // Reset selection based on the potentially updated currentTeacherRefs state
      setSelectedTeacherIds(new Set(currentTeacherRefs.map(ref => ref.id)));

      try {
        const teachersCol = collection(db, 'teachers');
        const teachersSnapshot = await getDocs(query(teachersCol)); // Add orderBy if needed
        const allPotentialTeachers: PotentialTeacher[] = teachersSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
        } as PotentialTeacher));
        setPotentialTeachers(allPotentialTeachers);
      } catch (error) {
        console.error("Не вдалося завантажити список викладачів:", error);
        toast({ title: "Помилка", description: "Не вдалося завантажити список викладачів.", variant: "destructive" });
      } finally {
        setIsLoadingTeachers(false);
      }
    }

    fetchAllTeachers();
  }, [isOpen, db, toast, currentTeacherRefs]); // Depend on internal state

  const filteredTeachers = potentialTeachers.filter(teacher =>
    teacher.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    teacher.lastName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleToggleTeacher = (teacher: PotentialTeacher) => {
    const newSelectedIds = new Set(selectedTeacherIds);
    if (newSelectedIds.has(teacher.id)) {
      newSelectedIds.delete(teacher.id);
    } else {
       newSelectedIds.add(teacher.id);
    }
    setSelectedTeacherIds(newSelectedIds);
  };

  async function handleSaveChanges() {
     setIsUpdating(true);
     console.log("Saving assigned teachers for class:", classId);

      if (!db) {
        console.error("Firestore DB instance is not available.");
        toast({ title: "Помилка", description: "База даних недоступна.", variant: "destructive" });
        setIsUpdating(false);
        return;
     }

      // 1. Fetch current class details (needed for TeacherClassReference)
      let classTitle = "Невідоме заняття";
      const classRef = doc(db, "classes", classId);
      try {
        const classSnap = await getDoc(classRef);
        if (classSnap.exists()) {
            classTitle = (classSnap.data() as Class).title;
        } else {
            throw new Error("Class document not found");
        }
      } catch (error) {
         console.error("Failed to fetch class details:", error);
         toast({ title: "Помилка", description: "Не вдалося отримати деталі заняття.", variant: "destructive" });
         setIsUpdating(false);
         return;
      }

     // 2. Determine changes
     const originalTeacherIds = new Set(currentTeacherRefs.map(ref => ref.id));
     const addedTeacherIds = [...selectedTeacherIds].filter(id => !originalTeacherIds.has(id));
     const removedTeacherIds = [...originalTeacherIds].filter(id => !selectedTeacherIds.has(id));

     // 3. Prepare data for updates
     const newTeacherRefsForClass: ClassTeacherReference[] = potentialTeachers
         .filter(teacher => selectedTeacherIds.has(teacher.id))
         .map(teacher => ({
             id: teacher.id,
             firstName: teacher.firstName,
             lastName: teacher.lastName,
         }));

      const classRefForTeacher: TeacherClassReference = {
          id: classId,
          title: classTitle,
      };

     // 4. Create a batch
     const batch = writeBatch(db);

     // 4.1 Update the class document itself
     batch.update(classRef, {
         teachers: newTeacherRefsForClass,
         updatedAt: Timestamp.now(),
     });

     // 4.2 Update added teachers
     addedTeacherIds.forEach(teacherId => {
         const teacherDocRef = doc(db, "teachers", teacherId);
         batch.update(teacherDocRef, {
             assignedClasses: [...(potentialTeachers.find(t => t.id === teacherId)?.assignedClasses ?? []), classRefForTeacher], // Simplistic add, might need arrayUnion logic if complex
             updatedAt: Timestamp.now()
         });
     });

     // 4.3 Update removed teachers
     removedTeacherIds.forEach(teacherId => {
          const teacherDocRef = doc(db, "teachers", teacherId);
          // Fetch current teacher data to filter assignedClasses correctly
          const currentTeacher = potentialTeachers.find(t => t.id === teacherId);
          const updatedAssignedClasses = (currentTeacher?.assignedClasses ?? []).filter(c => c.id !== classId);

          batch.update(teacherDocRef, {
             assignedClasses: updatedAssignedClasses,
             updatedAt: Timestamp.now()
          });
     });


     // 5. Commit the batch
     try {
        await batch.commit();
        console.log("Batch update successful for class and teachers.");

        // Update internal state after successful save
        setCurrentTeacherRefs(newTeacherRefsForClass);

        onOpenChange(false);
        toast({ title: "Список викладачів оновлено", description: `Оновлено для заняття "${classTitle}" та відповідних викладачів.`, variant: "default" });
        window.location.reload(); // Consider targeted state updates instead

     } catch (error) {
        console.error("Не вдалося виконати пакетне оновлення:", error);
        toast({ title: "Помилка", description: "Не вдалося зберегти зміни одночасно для заняття та викладачів.", variant: "destructive" });
     } finally {
         setIsUpdating(false);
     }
  }


  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Керувати викладачами заняття</DialogTitle>
          <DialogDescription>
             Призначте або видаліть викладачів для цього заняття.
          </DialogDescription>
        </DialogHeader>
         {isDbAvailable ? (
            <div className="grid gap-4 py-4">
               <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                     placeholder="Пошук за ім'ям викладача..."
                     value={searchTerm}
                     onChange={(e) => setSearchTerm(e.target.value)}
                     className="pl-10"
                  />
               </div>

                {isLoadingTeachers ? (
                   <Loading message="Завантаження викладачів..." />
                ) : potentialTeachers.length === 0 ? (
                     <p className="text-center text-muted-foreground py-4">Не знайдено викладачів для додавання.</p>
                 ) : (
                    <ScrollArea className="h-[40vh] border rounded-md p-2">
                        <div className="space-y-2">
                        {filteredTeachers.map((teacher) => {
                            const isSelected = selectedTeacherIds.has(teacher.id);
                            return (
                            <div
                                key={teacher.id}
                                className={cn(
                                    "flex items-center justify-between p-2 rounded-md border",
                                    isSelected && "bg-muted"
                                )}
                            >
                                <div>
                                <p className="font-medium">{teacher.firstName} {teacher.lastName}</p>
                                <p className="text-xs text-muted-foreground">{teacher.email || teacher.phone}</p>
                                </div>
                                <Button
                                variant={isSelected ? "destructive" : "default"}
                                size="sm"
                                onClick={() => handleToggleTeacher(teacher)}
                                disabled={isUpdating}
                                aria-label={isSelected ? `Видалити ${teacher.firstName}` : `Призначити ${teacher.firstName}`}
                                >
                                {isSelected ? (
                                    <UserX className="h-4 w-4" /> // Icon for remove
                                ) : (
                                    <UserCheck className="h-4 w-4" /> // Icon for add/assign
                                )}
                                </Button>
                            </div>
                            );
                        })}
                         {filteredTeachers.length === 0 && searchTerm && (
                             <p className="text-center text-muted-foreground py-4">Не знайдено викладачів за вашим запитом.</p>
                         )}
                        </div>
                    </ScrollArea>
                 )}

                <DialogFooter>
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isUpdating}>
                    Скасувати
                </Button>
                <Button type="button" onClick={handleSaveChanges} disabled={isUpdating || isLoadingTeachers || !isDbAvailable}>
                    {isUpdating ? (
                    <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Збереження...
                    </>
                    ) : (
                    "Зберегти зміни"
                    )}
                </Button>
                </DialogFooter>
            </div>
        ) : (
             <div className="py-4 text-center text-muted-foreground">
                 Неможливо керувати викладачами через проблеми з базою даних.
             </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
