import { collection, getDocs, getCountFromServer, query, orderBy, limit, Timestamp, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Baby, CreditCard, UserCheck, AlertTriangle } from "lucide-react"; // Added UserCheck
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Loading } from "@/components/ui/loading";
import type { Client } from "./clients/types";
import { format } from 'date-fns';
import { uk } from 'date-fns/locale';
import type { PaymentRecord } from "./payments/types";
import type { AttendanceRecord } from "./attendance/types"; // Import AttendanceRecord type

interface DashboardData {
  clientCount: number;
  childCount: number;
  todayPaymentsSum: number;
  todayAttendanceRecords: AttendanceRecord[]; // Changed from recentClients to todayAttendanceRecords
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
    const attendanceCol = collection(db, 'attendance'); // Attendance collection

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

    // 4. Get Today's Attendance Records
    // This query requires a composite index on 'date' (ascending) and 'recordedAt' (descending).
    // Create it in Firestore console if you see related errors.
    const todayAttendanceQuery = query(attendanceCol, where("date", "==", todayString), orderBy("recordedAt", "desc"));
    const todayAttendanceSnapshot = await getDocs(todayAttendanceQuery);
    const todayAttendanceRecords = todayAttendanceSnapshot.docs.map(doc => {
        const data = doc.data();
        // Basic conversion, assuming data structure matches AttendanceRecord
        return {
            id: doc.id,
            date: data.date || 'N/A',
            classId: data.classId || 'N/A',
            className: data.className || 'N/A',
            childId: data.childId || 'N/A',
            childName: data.childName || 'N/A',
            clientId: data.clientId || 'N/A',
            clientFirstName: data.clientFirstName || '',
            clientLastName: data.clientLastName || '',
            amount: data.amount || 0, // amount is not typically on AttendanceRecord, might need adjustment
            // Safely handle recordedAt, assuming it could be Timestamp or null/undefined
            recordedAt: data.recordedAt instanceof Timestamp ? data.recordedAt : null,
        } satisfies AttendanceRecord;
    });


    return {
      data: { clientCount, childCount, todayPaymentsSum, todayAttendanceRecords },
      error: null
    };

  } catch (error: any) {
    console.error("Error fetching dashboard data:", error);
     if (error.code === 'permission-denied' || error.code === 'unauthenticated') {
            return { data: null, error: "Помилка доступу до даних. Перевірте дозволи." };
     }
     // Improve index error message specifically for attendance query
     if ((error.code === 'failed-precondition' || error.code === 'invalid-argument') && error.message.includes('index')) {
         if (error.message.includes('attendance') || error.message.includes('recordedAt') || error.message.includes('date')) {
              return { data: null, error: "Помилка бази даних: відсутній необхідний індекс для запиту відвідуваності (по полях 'date' та 'recordedAt'). Будь ласка, створіть індекс у консолі Firebase." };
         }
         return { data: null, error: "Помилка бази даних: відсутній необхідний індекс для одного із запитів. Перевірте консоль Firebase." };
     }
    return { data: null, error: "Не вдалося завантажити дані для інформаційної панелі." };
  }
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
     const { clientCount, childCount, todayPaymentsSum, todayAttendanceRecords } = data;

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

         {/* Today's Attendance Card */}
         <Card className="mt-4"> {/* Add margin-top */}
            <CardHeader>
               <CardTitle>Відвідуваність сьогодні</CardTitle>
            </CardHeader>
            <CardContent>
               {todayAttendanceRecords.length > 0 ? (
                  <ul className="space-y-2 text-sm text-muted-foreground max-h-60 overflow-y-auto"> {/* Added scroll */}
                    {todayAttendanceRecords.map((record) => (
                      <li key={record.id} className="flex justify-between items-center">
                         <div>
                             <span className="font-medium">{record.childName}</span> - {record.className}
                         </div>
                         {/* Check if recordedAt is a valid Timestamp before formatting */}
                         {record.recordedAt instanceof Timestamp ? (
                            <span className="text-xs ml-2">
                                {format(record.recordedAt.toDate(), "HH:mm", { locale: uk })} {/* Format time */}
                            </span>
                          ) : (
                             <span className="text-xs ml-2 text-muted-foreground italic">N/A</span>
                          )}
                      </li>
                    ))}
                  </ul>
               ) : (
                   <p className="text-muted-foreground">Сьогодні ще ніхто не відмітився.</p>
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
