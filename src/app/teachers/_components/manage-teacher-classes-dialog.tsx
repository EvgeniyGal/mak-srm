// src/app/teachers/_components/manage-teacher-classes-dialog.tsx
"use client";

import { useEffect, useState } from "react";
import { Loader2, BookCheck, BookX, Search } from "lucide-react";
import { doc, updateDoc, Timestamp, collection, getDocs, query, writeBatch, getDoc } from "firebase/firestore"; // Import writeBatch, getDoc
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
import type { TeacherClassReference, Teacher } from "../types"; // Import Teacher type as well
import type { Class, ClassTeacherReference } from "@/app/classes/types"; // Import class type and ClassTeacherReference
import { Loading } from "@/components/ui/loading";
import { cn } from "@/lib/utils";

interface ManageTeacherClassesDialogProps {
  teacherId: string;
  currentAssignedClasses: TeacherClassReference[];
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

interface PotentialClass extends Class {
    // Add any specific fields needed for display if Class doesn't have them
}

export function ManageTeacherClassesDialog({
  teacherId,
  currentAssignedClasses: initialAssignedClasses, // Rename prop for clarity
  isOpen,
  onOpenChange,
}: ManageTeacherClassesDialogProps) {
  const { toast } = useToast();
  const isDbAvailable = !!db;
  const [isUpdating, setIsUpdating] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [potentialClasses, setPotentialClasses] = useState<PotentialClass[]>([]);
  const [isLoadingClasses, setIsLoadingClasses] = useState(false);
  const [currentAssignedClasses, setCurrentAssignedClasses] = useState(initialAssignedClasses); // Internal state
  const [selectedClassIds, setSelectedClassIds] = useState<Set<string>>(
    new Set(initialAssignedClasses.map(ref => ref.id))
  );

  // Update internal state if initial props change
  useEffect(() => {
    setCurrentAssignedClasses(initialAssignedClasses);
    setSelectedClassIds(new Set(initialAssignedClasses.map(ref => ref.id)));
  }, [initialAssignedClasses]);

  // Fetch all classes when the dialog opens
  useEffect(() => {
    async function fetchAllClasses() {
      if (!isOpen || !db) return;
      setIsLoadingClasses(true);
      setPotentialClasses([]);
      // Reset selection based on internal state
      setSelectedClassIds(new Set(currentAssignedClasses.map(ref => ref.id)));

      try {
        const classesCol = collection(db, 'classes');
        const classesSnapshot = await getDocs(query(classesCol)); // Add orderBy if needed
        const allPotentialClasses: PotentialClass[] = classesSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
        } as PotentialClass)); // Cast might be needed based on Class type structure
        setPotentialClasses(allPotentialClasses);
      } catch (error) {
        console.error("Не вдалося завантажити список занять:", error);
        toast({ title: "Помилка", description: "Не вдалося завантажити список занять.", variant: "destructive" });
      } finally {
        setIsLoadingClasses(false);
      }
    }

    fetchAllClasses();
  }, [isOpen, db, toast, currentAssignedClasses]); // Depend on internal state

  const filteredClasses = potentialClasses.filter(classItem =>
    classItem.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleToggleClass = (classItem: PotentialClass) => {
    const newSelectedIds = new Set(selectedClassIds);
    if (newSelectedIds.has(classItem.id)) {
      newSelectedIds.delete(classItem.id);
    } else {
       newSelectedIds.add(classItem.id);
    }
    setSelectedClassIds(newSelectedIds);
  };

  async function handleSaveChanges() {
     setIsUpdating(true);
     console.log("Saving assigned classes for teacher:", teacherId);

      if (!db) {
        console.error("Firestore DB instance is not available.");
        toast({ title: "Помилка", description: "База даних недоступна.", variant: "destructive" });
        setIsUpdating(false);
        return;
     }

      // 1. Fetch current teacher details (needed for ClassTeacherReference)
      let teacherFirstName = "Невідомо";
      let teacherLastName = "Викладач";
      const teacherRef = doc(db, "teachers", teacherId);
       try {
        const teacherSnap = await getDoc(teacherRef);
        if (teacherSnap.exists()) {
            const teacherData = teacherSnap.data() as Teacher;
            teacherFirstName = teacherData.firstName;
            teacherLastName = teacherData.lastName;
        } else {
            throw new Error("Teacher document not found");
        }
       } catch (error) {
         console.error("Failed to fetch teacher details:", error);
         toast({ title: "Помилка", description: "Не вдалося отримати деталі викладача.", variant: "destructive" });
         setIsUpdating(false);
         return;
       }


     // 2. Determine changes
     const originalClassIds = new Set(currentAssignedClasses.map(ref => ref.id));
     const addedClassIds = [...selectedClassIds].filter(id => !originalClassIds.has(id));
     const removedClassIds = [...originalClassIds].filter(id => !selectedClassIds.has(id));

     // 3. Prepare data for updates
     const newAssignedClassesRefsForTeacher: TeacherClassReference[] = potentialClasses
         .filter(classItem => selectedClassIds.has(classItem.id))
         .map(classItem => ({
             id: classItem.id,
             title: classItem.title,
         }));

     const teacherRefForClass: ClassTeacherReference = {
         id: teacherId,
         firstName: teacherFirstName,
         lastName: teacherLastName,
     };

     // 4. Create a batch
     const batch = writeBatch(db);

     // 4.1 Update the teacher document itself
     batch.update(teacherRef, {
         assignedClasses: newAssignedClassesRefsForTeacher,
         updatedAt: Timestamp.now(),
     });

     // 4.2 Update added classes (add teacher reference)
     // Fetch current class data before updating to avoid overwriting other teachers
     for (const classId of addedClassIds) {
         const classDocRef = doc(db, "classes", classId);
         try {
             const classSnap = await getDoc(classDocRef);
             if (classSnap.exists()) {
                 const classData = classSnap.data() as Class;
                 const currentTeachers = classData.teachers || [];
                 // Avoid adding duplicates if logic somehow failed earlier
                 if (!currentTeachers.some(t => t.id === teacherId)) {
                      batch.update(classDocRef, {
                         teachers: [...currentTeachers, teacherRefForClass],
                         updatedAt: Timestamp.now()
                      });
                 }
             }
         } catch (error) {
             console.error(`Failed to fetch class ${classId} for update:`, error);
             // Decide how to handle this error - maybe skip this update or fail the batch
         }
     }


     // 4.3 Update removed classes (remove teacher reference)
     // Fetch current class data before updating
     for (const classId of removedClassIds) {
          const classDocRef = doc(db, "classes", classId);
          try {
            const classSnap = await getDoc(classDocRef);
            if (classSnap.exists()) {
                const classData = classSnap.data() as Class;
                const updatedTeachers = (classData.teachers || []).filter(t => t.id !== teacherId);
                 batch.update(classDocRef, {
                    teachers: updatedTeachers,
                    updatedAt: Timestamp.now()
                 });
            }
          } catch (error) {
             console.error(`Failed to fetch class ${classId} for update:`, error);
             // Decide how to handle this error
          }
     }

     // 5. Commit the batch
     try {
        await batch.commit();
        console.log("Batch update successful for teacher and classes.");

        // Update internal state after successful save
        setCurrentAssignedClasses(newAssignedClassesRefsForTeacher);

        onOpenChange(false);
        toast({ title: "Список занять оновлено", description: `Оновлено для ${teacherFirstName} ${teacherLastName} та відповідних занять.`, variant: "default" });
         window.location.reload(); // Consider targeted state updates instead
     } catch (error) {
        console.error("Не вдалося виконати пакетне оновлення:", error);
        toast({ title: "Помилка", description: "Не вдалося зберегти зміни одночасно для викладача та занять.", variant: "destructive" });
     } finally {
         setIsUpdating(false);
     }
  }


  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Керувати призначеними заняттями</DialogTitle>
          <DialogDescription>
             Додайте або видаліть заняття для цього викладача.
          </DialogDescription>
        </DialogHeader>
         {isDbAvailable ? (
            <div className="grid gap-4 py-4">
               <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                     placeholder="Пошук за назвою заняття..."
                     value={searchTerm}
                     onChange={(e) => setSearchTerm(e.target.value)}
                     className="pl-10"
                  />
               </div>

                {isLoadingClasses ? (
                   <Loading message="Завантаження занять..." />
                ) : potentialClasses.length === 0 ? (
                     <p className="text-center text-muted-foreground py-4">Не знайдено занять для додавання.</p>
                 ) : (
                    <ScrollArea className="h-[40vh] border rounded-md p-2">
                        <div className="space-y-2">
                        {filteredClasses.map((classItem) => {
                            const isSelected = selectedClassIds.has(classItem.id);
                            return (
                            <div
                                key={classItem.id}
                                className={cn(
                                    "flex items-center justify-between p-2 rounded-md border",
                                    isSelected && "bg-muted"
                                )}
                            >
                                <div>
                                <p className="font-medium">{classItem.title}</p>
                                {/* Optionally display schedule or other info */}
                                <p className="text-xs text-muted-foreground">
                                    {classItem.schedule?.map(s => `${s.day} ${s.time}`).join(', ')}
                                </p>
                                </div>
                                <Button
                                variant={isSelected ? "destructive" : "default"}
                                size="sm"
                                onClick={() => handleToggleClass(classItem)}
                                disabled={isUpdating}
                                aria-label={isSelected ? `Видалити ${classItem.title}` : `Призначити ${classItem.title}`}
                                >
                                {isSelected ? (
                                    <BookX className="h-4 w-4" />
                                ) : (
                                    <BookCheck className="h-4 w-4" />
                                )}
                                </Button>
                            </div>
                            );
                        })}
                         {filteredClasses.length === 0 && searchTerm && (
                             <p className="text-center text-muted-foreground py-4">Не знайдено занять за вашим запитом.</p>
                         )}
                        </div>
                    </ScrollArea>
                 )}

                <DialogFooter>
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isUpdating}>
                    Скасувати
                </Button>
                <Button type="button" onClick={handleSaveChanges} disabled={isUpdating || isLoadingClasses || !isDbAvailable}>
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
                 Неможливо керувати заняттями через проблеми з базою даних.
             </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
