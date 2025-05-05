import { collection, getDocs, getCountFromServer, query, orderBy, limit, Timestamp, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Baby, CreditCard, AlertTriangle } from "lucide-react"; // Changed Activity to CreditCard
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Loading } from "@/components/ui/loading";
import type { Client } from "./clients/types";
import { formatDistanceToNow, format, startOfDay, endOfDay } from 'date-fns'; // Import date functions
import { uk } from 'date-fns/locale';
import type { PaymentRecord } from "./payments/types"; // Import PaymentRecord type

interface DashboardData {
  clientCount: number;
  childCount: number;
  todayPaymentsSum: number; // Changed from upcomingActivities
  recentClients: Client[];
}

// Helper to safely parse string date back to Date object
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

    // 1. Get Client Count
    const clientCountSnapshot = await getCountFromServer(clientsCol);
    const clientCount = clientCountSnapshot.data().count;

    // 2. Get Child Count (by fetching all clients and summing children arrays)
    const clientsSnapshot = await getDocs(clientsCol);
    let childCount = 0;
    clientsSnapshot.docs.forEach(doc => {
      const data = doc.data();
      if (data.children && Array.isArray(data.children)) {
        childCount += data.children.length;
      }
    });

    // 3. Get Recent Activity (last 3 updated/created clients)
    const recentQuery = query(clientsCol, orderBy("updatedAt", "desc"), limit(3));
    const recentSnapshot = await getDocs(recentQuery);
    const recentClients = recentSnapshot.docs.map(doc => {
        const data = doc.data();
        const createdAtDate = parseDateString(data.createdAt);
        const updatedAtDate = parseDateString(data.updatedAt);

        return {
            id: doc.id,
            firstName: data.firstName || 'N/A',
            lastName: data.lastName || 'N/A',
            phone: data.phone || 'N/A',
            email: data.email || '',
            comment: data.comment || '',
            children: data.children || [],
            createdAt: createdAtDate,
            updatedAt: updatedAtDate,
        } as Client;
    });


    // 4. Get Today's Payments Sum
    const todayString = format(new Date(), 'yyyy-MM-dd');
    const todayPaymentsQuery = query(paymentsCol, where("paymentDate", "==", todayString));
    const todayPaymentsSnapshot = await getDocs(todayPaymentsQuery);
    let todayPaymentsSum = 0;
    todayPaymentsSnapshot.forEach(doc => {
      const payment = doc.data() as PaymentRecord;
      todayPaymentsSum += payment.amount;
    });

    return {
      data: { clientCount, childCount, todayPaymentsSum, recentClients },
      error: null
    };

  } catch (error: any) {
    console.error("Error fetching dashboard data:", error);
     if (error.code === 'permission-denied' || error.code === 'unauthenticated') {
            return { data: null, error: "Помилка доступу до даних. Перевірте дозволи." };
        }
         if (error.code === 'invalid-argument' && error.message.includes('index')) {
             return { data: null, error: "Помилка бази даних: відсутній необхідний індекс для сортування активності або платежів. Перевірте консоль Firebase." };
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
     const { clientCount, childCount, todayPaymentsSum, recentClients } = data;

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
               <CardTitle className="text-sm font-medium">Платежі за сьогодні</CardTitle> {/* Changed Title */}
               <CreditCard className="h-4 w-4 text-muted-foreground" /> {/* Changed Icon */}
             </CardHeader>
             <CardContent>
               <div className="text-2xl font-bold">{formattedTodaySum}</div> {/* Display formatted sum */}
                <p className="text-xs text-muted-foreground">
                 Загальна сума отриманих сьогодні платежів {/* Changed description */}
               </p>
             </CardContent>
           </Card>
         </div>

         <Card>
            <CardHeader>
               <CardTitle>Остання активність</CardTitle>
            </CardHeader>
            <CardContent>
               {recentClients.length > 0 ? (
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    {recentClients.map((client) => (
                      <li key={client.id}>
                         - Оновлено клієнта: {client.firstName} {client.lastName}
                         {client.updatedAt && (
                            <span className="ml-2 text-xs">
                                ({formatDistanceToNow(client.updatedAt, { addSuffix: true, locale: uk })})
                            </span>
                         )}
                      </li>
                    ))}
                  </ul>
               ) : (
                   <p className="text-muted-foreground">Немає нещодавньої активності для відображення.</p>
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
