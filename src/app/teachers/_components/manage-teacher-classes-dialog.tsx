// src/app/teachers/_components/manage-teacher-classes-dialog.tsx
"use client";

import { useEffect, useState } from "react";
import { Loader2, BookCheck, BookX, Search } from "lucide-react";
import { doc, updateDoc, Timestamp, collection, getDocs, query, writeBatch, getDoc } from "firebase/firestore";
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
import type { TeacherClassReferenceInput } from "@/lib/validators"; // Import the reference input type
import type { Teacher } from "../types"; // Import Teacher type
// Import class type and the specific reference structure used *within* the Class document
import type { Class, ClassTeacherReferenceInput as ClassTeacherRefForClass } from "@/app/classes/types";
import { Loading } from "@/components/ui/loading";
import { cn } from "@/lib/utils";

interface ManageTeacherClassesDialogProps {
  teacherId: string;
  currentAssignedClasses: TeacherClassReferenceInput[]; // Expecting refs with classId only
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

// Interface for potential classes to display
interface PotentialClass extends Pick<Class, 'id' | 'title' | 'schedule' | 'teachers'> {
    // Include only needed fields from Class type
}

export function ManageTeacherClassesDialog({
  teacherId,
  currentAssignedClasses: initialAssignedClasses,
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
    new Set(initialAssignedClasses.map(ref => ref.classId).filter(id => !!id)) // Initialize with valid class IDs
  );

  // Update internal state if initial props change
  useEffect(() => {
    const validInitialRefs = initialAssignedClasses.filter(ref => ref && typeof ref.classId === 'string' && ref.classId.trim() !== '');
    setCurrentAssignedClasses(validInitialRefs);
    setSelectedClassIds(new Set(validInitialRefs.map(ref => ref.classId)));
  }, [initialAssignedClasses]);


  // Fetch all classes when the dialog opens
  useEffect(() => {
    async function fetchAllClasses() {
      if (!isOpen || !db) return;
      setIsLoadingClasses(true);
      setPotentialClasses([]);
       // Reset selection based on current valid refs
      setSelectedClassIds(new Set(currentAssignedClasses.map(ref => ref.classId).filter(id => !!id)));

      try {
        const classesCol = collection(db, 'classes');
        const classesSnapshot = await getDocs(query(classesCol));
        const allPotentialClasses: PotentialClass[] = classesSnapshot.docs.map(doc => {
            const data = doc.data() as Omit<Class, 'id'>;
             // Process teachers array safely, ensuring it contains valid references
             const validTeacherRefs = (data.teachers || [])
                .map(t => ({ teacherId: t?.teacherId || '' })) // Ensure teacherId exists
                .filter(t => typeof t.teacherId === 'string' && t.teacherId.trim() !== ''); // Filter invalid

            return {
                id: doc.id,
                title: data.title || 'N/A', // Provide default value
                schedule: data.schedule || [], // Provide default value
                 teachers: validTeacherRefs, // Use the validated array
            };
        });
        setPotentialClasses(allPotentialClasses);
      } catch (error) {
        console.error("Не вдалося завантажити список занять:", error);
        toast({ title: "Помилка", description: "Не вдалося завантажити список занять.", variant: "destructive" });
      } finally {
        setIsLoadingClasses(false);
      }
    }

    fetchAllClasses();
  }, [isOpen, db, toast, currentAssignedClasses]); // Rerun if currentAssignedClasses changes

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
     console.log("Saving assigned class refs for teacher:", teacherId);

      if (!db || !teacherId) { // Add check for teacherId
        console.error("Firestore DB instance or teacherId is not available.");
        toast({ title: "Помилка", description: "База даних недоступна або ID викладача відсутній.", variant: "destructive" });
        setIsUpdating(false);
        return;
     }

     // --- Fetch necessary data for batch update ---
     let teacherFirstName = "Невідомо";
     let teacherLastName = "Викладач";
     let classDataCache = new Map<string, PotentialClass>(); // Cache class data
     const teacherRef = doc(db, "teachers", teacherId);

     try {
         // Fetch teacher name
         const teacherSnap = await getDoc(teacherRef);
         if (teacherSnap.exists()) {
             const teacherData = teacherSnap.data() as Teacher;
             teacherFirstName = teacherData.firstName;
             teacherLastName = teacherData.lastName;
         } else { throw new Error("Teacher document not found"); }

         // Fetch data for all classes involved in the change
         const allInvolvedClassIds = new Set([...currentAssignedClasses.map(r => r.classId), ...selectedClassIds].filter(id => !!id)); // Filter invalid IDs
         if (allInvolvedClassIds.size > 0) {
             const classPromises = Array.from(allInvolvedClassIds).map(id => getDoc(doc(db, "classes", id)));
             const classDocs = await Promise.all(classPromises);
             classDocs.forEach(docSnap => {
                 if (docSnap.exists()) {
                     const data = docSnap.data() as Omit<Class, 'id'>;
                      // Process teachers array safely
                     const validTeacherRefs = (data.teachers || [])
                        .map(t => ({ teacherId: t?.teacherId || '' }))
                        .filter(t => typeof t.teacherId === 'string' && t.teacherId.trim() !== '');
                     classDataCache.set(docSnap.id, {
                         id: docSnap.id,
                         title: data.title || 'N/A',
                         schedule: data.schedule || [],
                         teachers: validTeacherRefs,
                     });
                 }
             });
         }

     } catch (error) {
         console.error("Failed to fetch teacher or class details:", error);
         toast({ title: "Помилка", description: "Не вдалося отримати деталі викладача або занять.", variant: "destructive" });
         setIsUpdating(false);
         return;
     }
     // --- End Fetch ---


     // 2. Determine changes
     const originalClassIds = new Set(currentAssignedClasses.map(ref => ref.classId).filter(id => !!id));
      // Ensure IDs are valid strings before filtering
     const validSelectedClassIds = Array.from(selectedClassIds).filter(id => typeof id === 'string' && id.trim() !== '');
     const addedClassIds = validSelectedClassIds.filter(id => !originalClassIds.has(id));
     const removedClassIds = [...originalClassIds].filter(id => !selectedClassIds.has(id));

     // 3. Prepare data for updates
     // References to store in the Teacher document (only classId)
     const newAssignedClassesRefsForTeacher: TeacherClassReferenceInput[] = validSelectedClassIds
         .map(classId => ({ classId }))
         .filter(ref => ref.classId); // Final check for non-empty string

     // Reference to store in the Class document (only teacherId)
     const teacherRefForClass: ClassTeacherRefForClass = { teacherId: teacherId };

     // 4. Create a batch
     const batch = writeBatch(db);

     // 4.1 Update the teacher document itself with new class references
     batch.update(teacherRef, {
         assignedClasses: newAssignedClassesRefsForTeacher, // Use validated refs
         updatedAt: Timestamp.now(),
     });

     // 4.2 Update added classes (add teacher reference)
     addedClassIds.forEach(classId => {
         const classDocRef = doc(db, "classes", classId);
         const currentClass = classDataCache.get(classId);
         if (currentClass) {
              // Ensure currentTeachers is an array and contains valid refs
             const currentTeachers = (currentClass.teachers || [])
                                       .filter(t => t && t.teacherId); // Filter out invalid entries
             // Avoid adding duplicates
             if (!currentTeachers.some(t => t.teacherId === teacherId)) {
                 batch.update(classDocRef, {
                      // Make sure the new array only contains valid teacher references
                     teachers: [...currentTeachers, teacherRefForClass].filter(t => t && t.teacherId),
                     updatedAt: Timestamp.now()
                 });
             }
         }
     });

     // 4.3 Update removed classes (remove teacher reference)
     removedClassIds.forEach(classId => {
          const classDocRef = doc(db, "classes", classId);
          const currentClass = classDataCache.get(classId);
          if (currentClass) {
             // Ensure the filtered array contains only valid teacher references
             const updatedTeachers = (currentClass.teachers || [])
                                        .filter(t => t && t.teacherId && t.teacherId !== teacherId); // Filter out invalid and the one to remove
             batch.update(classDocRef, {
                teachers: updatedTeachers,
                updatedAt: Timestamp.now()
             });
          }
     });


     // 5. Commit the batch
     try {
        await batch.commit();
        console.log("Batch update successful for teacher and classes.");
        setCurrentAssignedClasses(newAssignedClassesRefsForTeacher); // Update internal state

        onOpenChange(false);
        toast({ title: "Список занять оновлено", description: `Оновлено для ${teacherFirstName} ${teacherLastName} та відповідних занять.`, variant: "default" });
         window.location.reload();

     } catch (error) {
        console.error("Не вдалося виконати пакетне оновлення:", error);
        toast({ title: "Помилка пакетного оновлення", description: `Не вдалося зберегти зміни. ${error instanceof Error ? error.message : ''}`, variant: "destructive" });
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
                                <p className="text-xs text-muted-foreground">
                                    {/* Ensure schedule is an array before mapping */}
                                    {Array.isArray(classItem.schedule) ? classItem.schedule.map(s => `${s.day || '?'} ${s.time || '??:??'}`).join(', ') : 'Немає розкладу'}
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
