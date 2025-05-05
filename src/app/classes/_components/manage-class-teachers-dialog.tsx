// src/app/classes/_components/manage-class-teachers-dialog.tsx
"use client";

import { useEffect, useState } from "react";
import { Loader2, UserCheck, UserX, Search } from "lucide-react";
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
import type { ClassTeacherReferenceInput } from "@/lib/validators"; // Import the reference input type
import type { Teacher, TeacherClassReference as TeacherClassRefForTeacher } from "@/app/teachers/types"; // Import teacher type and Teacher's class ref type
import type { Class } from "@/app/classes/types"; // Import Class type
import { Loading } from "@/components/ui/loading";
import { cn } from "@/lib/utils";

interface ManageClassTeachersDialogProps {
  classId: string;
  currentTeacherRefs: ClassTeacherReferenceInput[]; // Expecting refs with teacherId only
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

// Interface for potential teachers to display
interface PotentialTeacher extends Teacher {
    // No extra fields needed here as Teacher type has necessary info
}

export function ManageClassTeachersDialog({
  classId,
  currentTeacherRefs: initialTeacherRefs,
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
    new Set(initialTeacherRefs.map(ref => ref.teacherId)) // Initialize with teacher IDs
  );

  // Update internal state if initial props change
  useEffect(() => {
    setCurrentTeacherRefs(initialTeacherRefs);
    setSelectedTeacherIds(new Set(initialTeacherRefs.map(ref => ref.teacherId)));
  }, [initialTeacherRefs]);


  // Fetch all teachers when the dialog opens
  useEffect(() => {
    async function fetchAllTeachers() {
      if (!isOpen || !db) return;
      setIsLoadingTeachers(true);
      setPotentialTeachers([]);
      setSelectedTeacherIds(new Set(currentTeacherRefs.map(ref => ref.teacherId)));

      try {
        const teachersCol = collection(db, 'teachers');
        const teachersSnapshot = await getDocs(query(teachersCol));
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
  }, [isOpen, db, toast, currentTeacherRefs]);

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
     console.log("Saving assigned teacher refs for class:", classId);

      if (!db) {
        console.error("Firestore DB instance is not available.");
        toast({ title: "Помилка", description: "База даних недоступна.", variant: "destructive" });
        setIsUpdating(false);
        return;
     }

     // --- Fetch necessary data for batch update ---
     let classTitle = "Невідоме заняття";
     let teacherDataCache = new Map<string, Teacher>(); // Cache teacher data for batch update
     const classRef = doc(db, "classes", classId);

     try {
        // Fetch class title
        const classSnap = await getDoc(classRef);
        if (classSnap.exists()) {
            classTitle = (classSnap.data() as Class).title;
        } else { throw new Error("Class document not found"); }

        // Fetch data for all potential teachers involved in the change
        const allInvolvedTeacherIds = new Set([...currentTeacherRefs.map(r => r.teacherId), ...selectedTeacherIds]);
        const teacherPromises = Array.from(allInvolvedTeacherIds).map(id => getDoc(doc(db, "teachers", id)));
        const teacherDocs = await Promise.all(teacherPromises);
        teacherDocs.forEach(docSnap => {
            if (docSnap.exists()) {
                teacherDataCache.set(docSnap.id, { id: docSnap.id, ...docSnap.data() } as Teacher);
            }
        });

     } catch (error) {
         console.error("Failed to fetch class or teacher details:", error);
         toast({ title: "Помилка", description: "Не вдалося отримати деталі заняття або викладача.", variant: "destructive" });
         setIsUpdating(false);
         return;
     }
     // --- End Fetch ---


     // 2. Determine changes
     const originalTeacherIds = new Set(currentTeacherRefs.map(ref => ref.teacherId));
     const addedTeacherIds = [...selectedTeacherIds].filter(id => !originalTeacherIds.has(id));
     const removedTeacherIds = [...originalTeacherIds].filter(id => !selectedTeacherIds.has(id));

     // 3. Prepare data for updates
     // References to store in the Class document (only teacherId)
     const newTeacherRefsForClass: ClassTeacherReferenceInput[] = Array.from(selectedTeacherIds)
         .map(teacherId => ({ teacherId }));

      // Reference to store in the Teacher document (only classId)
      const classRefForTeacher: TeacherClassRefForTeacher = { classId: classId };

     // 4. Create a batch
     const batch = writeBatch(db);

     // 4.1 Update the class document itself with new teacher references
     batch.update(classRef, {
         teachers: newTeacherRefsForClass,
         updatedAt: Timestamp.now(),
     });

     // 4.2 Update added teachers (add class reference)
     addedTeacherIds.forEach(teacherId => {
         const teacherDocRef = doc(db, "teachers", teacherId);
         const currentTeacher = teacherDataCache.get(teacherId);
         if (currentTeacher) {
             const currentAssigned = currentTeacher.assignedClasses || [];
             // Avoid adding duplicates
             if (!currentAssigned.some(c => c.classId === classId)) {
                 batch.update(teacherDocRef, {
                     assignedClasses: [...currentAssigned, classRefForTeacher],
                     updatedAt: Timestamp.now()
                 });
             }
         }
     });

     // 4.3 Update removed teachers (remove class reference)
     removedTeacherIds.forEach(teacherId => {
          const teacherDocRef = doc(db, "teachers", teacherId);
          const currentTeacher = teacherDataCache.get(teacherId);
           if (currentTeacher) {
              const updatedAssignedClasses = (currentTeacher.assignedClasses || []).filter(c => c.classId !== classId);
              batch.update(teacherDocRef, {
                 assignedClasses: updatedAssignedClasses,
                 updatedAt: Timestamp.now()
              });
           }
     });


     // 5. Commit the batch
     try {
        await batch.commit();
        console.log("Batch update successful for class and teachers.");
        setCurrentTeacherRefs(newTeacherRefsForClass); // Update internal state

        onOpenChange(false);
        toast({ title: "Список викладачів оновлено", description: `Оновлено для заняття "${classTitle}" та відповідних викладачів.`, variant: "default" });
        window.location.reload();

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
                                    <UserX className="h-4 w-4" />
                                ) : (
                                    <UserCheck className="h-4 w-4" />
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