// src/app/page.tsx
import { collection, getDocs, getCountFromServer, query, orderBy, limit, Timestamp, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Baby, CreditCard, UserCheck, AlertTriangle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Loading } from "@/components/ui/loading";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"; // Import Accordion
import type { Client } from "./clients/types";
import { format } from 'date-fns';
import { uk } from 'date-fns/locale';
import type { PaymentRecord } from "./payments/types";
import type { AttendanceRecord } from "./attendance/types";

interface GroupedAttendance {
    [className: string]: {
        records: AttendanceRecord[];
        count: number;
    };
}

interface DashboardData {
  clientCount: number;
  childCount: number;
  todayPaymentsSum: number;
  todayAttendanceGrouped: GroupedAttendance;
  todayTotalAttendanceCount: number;
}

// Helper to safely parse string date back to Date object (might not be needed if not using date objects)
const parseDateString = (dateString: string | undefined): Date | null => {
  if (!dateString) return null;
  try {
    const date = new Date(dateString);
    return isNaN(date.getTime()) ? null : date; // Check if the date is valid
  } catch (e) {
    return null;
  }
};


async function getDashboardData(): Promise<{ data: DashboardData | null, error: string | null }> {
  if (!db) {
    console.error("Firestore database instance is not available in getDashboardData.");
    return { data: null, error: "Не вдалося підключитися до бази даних." };
  }

  try {
    const clientsCol = collection(db, 'clients');
    const paymentsCol = collection(db, 'payments');
    const attendanceCol = collection(db, 'attendance');

    // 1. Get Client Count
    const clientCountSnapshot = await getCountFromServer(clientsCol);
    const clientCount = clientCountSnapshot.data().count;

    // 2. Get Child Count
    const clientsSnapshot = await getDocs(clientsCol);
    let childCount = 0;
    clientsSnapshot.docs.forEach(doc => {
      const data = doc.data();
      if (data.children && Array.isArray(data.children)) {
        childCount += data.children.length;
      }
    });

    // 3. Get Today's Payments Sum
    const todayString = format(new Date(), 'yyyy-MM-dd');
    const todayPaymentsQuery = query(paymentsCol, where("paymentDate", "==", todayString));
    const todayPaymentsSnapshot = await getDocs(todayPaymentsQuery);
    let todayPaymentsSum = 0;
    todayPaymentsSnapshot.forEach(doc => {
      const payment = doc.data() as PaymentRecord;
      todayPaymentsSum += payment.amount;
    });

    // 4. Get Today's Attendance Records and Group Them
    const todayAttendanceQuery = query(attendanceCol, where("date", "==", todayString), orderBy("recordedAt", "desc"));
    const todayAttendanceSnapshot = await getDocs(todayAttendanceQuery);

    const todayAttendanceGrouped: GroupedAttendance = {};
    let todayTotalAttendanceCount = 0;

    todayAttendanceSnapshot.docs.forEach(doc => {
        const data = doc.data();
        const record: AttendanceRecord = {
            id: doc.id,
            date: data.date || 'N/A',
            classId: data.classId || 'N/A',
            className: data.className || 'N/A',
            childId: data.childId || 'N/A',
            childName: data.childName || 'N/A',
            clientId: data.clientId || 'N/A',
            clientFirstName: data.clientFirstName || '',
            clientLastName: data.clientLastName || '',
            recordedAt: data.recordedAt instanceof Timestamp ? data.recordedAt : null,
        };

        if (!todayAttendanceGrouped[record.className]) {
            todayAttendanceGrouped[record.className] = { records: [], count: 0 };
        }
        todayAttendanceGrouped[record.className].records.push(record);
        todayAttendanceGrouped[record.className].count++;
        todayTotalAttendanceCount++;
    });


    return {
      data: { clientCount, childCount, todayPaymentsSum, todayAttendanceGrouped, todayTotalAttendanceCount },
      error: null
    };

  } catch (error: any) {
    console.error("Error fetching dashboard data:", error);
     if (error.code === 'permission-denied' || error.code === 'unauthenticated') {
            return { data: null, error: "Помилка доступу до даних. Перевірте дозволи." };
     }
     if ((error.code === 'failed-precondition' || error.code === 'invalid-argument') && error.message.includes('index')) {
         if (error.message.includes('attendance') || error.message.includes('recordedAt') || error.message.includes('date')) {
              return { data: null, error: "Помилка бази даних: відсутній необхідний індекс для запиту відвідуваності (по полях 'date' та 'recordedAt'). Будь ласка, створіть індекс у консолі Firebase." };
         }
         return { data: null, error: "Помилка бази даних: відсутній необхідний індекс для одного із запитів. Перевірте консоль Firebase." };
     }
    return { data: null, error: "Не вдалося завантажити дані для інформаційної панелі." };
  }
}

// Function to get correct Ukrainian plural for 'дитина'
function getChildPlural(count: number): string {
    const num = Math.abs(count) % 100;
    const num1 = num % 10;
    if (num > 10 && num < 20) return "дітей";
    if (num1 > 1 && num1 < 5) return "дитини";
    if (num1 === 1) return "дитина";
    return "дітей";
}


export default async function DashboardPage() {
  const { data, error } = await getDashboardData();

  const renderContent = () => {
    if (!db) {
       return (
           <Alert variant="destructive">
               <AlertTriangle className="h-4 w-4" />
               <AlertTitle>Помилка конфігурації</AlertTitle>
               <AlertDescription>
                   Не вдалося підключитися до бази даних. Перевірте конфігурацію Firebase.
               </AlertDescription>
           </Alert>
       );
    }
     if (error) {
         return (
             <Alert variant="destructive">
                 <AlertTriangle className="h-4 w-4" />
                 <AlertTitle>Помилка завантаження даних</AlertTitle>
                 <AlertDescription>{error}</AlertDescription>
             </Alert>
         );
     }

     if (!data) {
        // Show loading state while data is being fetched initially or if data is null without error
        return <Loading message="Завантаження даних панелі..." />;
     }

     // Data is available
     const { clientCount, childCount, todayPaymentsSum, todayAttendanceGrouped, todayTotalAttendanceCount } = data;

     // Format today's payment sum
      const formattedTodaySum = new Intl.NumberFormat("uk-UA", {
        style: "currency",
        currency: "UAH",
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }).format(todayPaymentsSum);


     return (
       <>
         <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
           <Card>
             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
               <CardTitle className="text-sm font-medium">Всього клієнтів</CardTitle>
               <Users className="h-4 w-4 text-muted-foreground" />
             </CardHeader>
             <CardContent>
               <div className="text-2xl font-bold">{clientCount}</div>
               <p className="text-xs text-muted-foreground">
                 Зареєстровані клієнти в системі
               </p>
             </CardContent>
           </Card>
           <Card>
             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
               <CardTitle className="text-sm font-medium">Всього дітей</CardTitle>
               <Baby className="h-4 w-4 text-muted-foreground" />
             </CardHeader>
             <CardContent>
               <div className="text-2xl font-bold">{childCount}</div>
               <p className="text-xs text-muted-foreground">
                 Діти, пов'язані з клієнтами
               </p>
             </CardContent>
           </Card>
           <Card>
             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
               <CardTitle className="text-sm font-medium">Платежі за сьогодні</CardTitle>
               <CreditCard className="h-4 w-4 text-muted-foreground" />
             </CardHeader>
             <CardContent>
               <div className="text-2xl font-bold">{formattedTodaySum}</div>
                <p className="text-xs text-muted-foreground">
                 Загальна сума отриманих сьогодні платежів
               </p>
             </CardContent>
           </Card>
         </div>

         {/* Today's Attendance Card - Updated */}
         <Card className="mt-4">
            <CardHeader>
               <CardTitle>Відвідуваність сьогодні</CardTitle>
                <p className="text-sm text-muted-foreground">
                    Загалом {todayTotalAttendanceCount} {getChildPlural(todayTotalAttendanceCount)}
                 </p>
            </CardHeader>
            <CardContent>
               {todayTotalAttendanceCount > 0 ? (
                 <Accordion type="single" collapsible className="w-full">
                    {Object.entries(todayAttendanceGrouped).map(([className, { records, count }]) => (
                         <AccordionItem value={className} key={className}>
                           <AccordionTrigger>
                             <div className="flex justify-between w-full pr-4">
                               <span>{className}</span>
                                <span className="text-sm text-muted-foreground">{count} {getChildPlural(count)}</span>
                             </div>
                           </AccordionTrigger>
                           <AccordionContent>
                                <ul className="space-y-1 pl-4 text-sm text-muted-foreground">
                                    {records.map((record) => (
                                         <li key={record.id} className="flex justify-between items-center">
                                            <span>{record.childName}</span>
                                             {record.recordedAt instanceof Timestamp ? (
                                                <span className="text-xs ml-2">
                                                    {format(record.recordedAt.toDate(), "HH:mm", { locale: uk })}
                                                </span>
                                              ) : (
                                                 <span className="text-xs ml-2 text-muted-foreground italic">N/A</span>
                                              )}
                                         </li>
                                    ))}
                                </ul>
                           </AccordionContent>
                         </AccordionItem>
                    ))}
                 </Accordion>
               ) : (
                   <p className="text-muted-foreground text-center py-4">Сьогодні ще ніхто не відмітився.</p>
               )}
            </CardContent>
         </Card>
       </>
     );
  };

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold">Інформаційна панель</h1>
      {renderContent()}
    </div>
  );
}
