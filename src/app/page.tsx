import { collection, getDocs, getCountFromServer, query, orderBy, limit, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Baby, Activity, AlertTriangle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Loading } from "@/components/ui/loading";
import type { Client } from "./clients/types"; // Import Client type (changed from Parent)
import { formatDistanceToNow } from 'date-fns';
import { uk } from 'date-fns/locale';

interface DashboardData {
  clientCount: number; // Changed from parentCount
  childCount: number;
  upcomingActivities: number; // Keep as placeholder for now
  recentClients: Client[]; // Changed from recentParents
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
    const clientsCol = collection(db, 'clients'); // Changed from 'parents'

    // 1. Get Client Count
    const clientCountSnapshot = await getCountFromServer(clientsCol); // Changed variable name
    const clientCount = clientCountSnapshot.data().count; // Changed variable name

    // 2. Get Child Count (by fetching all clients and summing children arrays)
    const clientsSnapshot = await getDocs(clientsCol); // Changed variable name
    let childCount = 0;
    clientsSnapshot.docs.forEach(doc => { // Changed variable name
      const data = doc.data();
      if (data.children && Array.isArray(data.children)) {
        childCount += data.children.length;
      }
    });

    // 3. Get Recent Activity (last 3 updated/created clients)
    const recentQuery = query(clientsCol, orderBy("updatedAt", "desc"), limit(3)); // Changed collection variable
    const recentSnapshot = await getDocs(recentQuery);
    const recentClients = recentSnapshot.docs.map(doc => { // Changed variable name
        const data = doc.data();
        // Ensure timestamps are handled correctly if they exist and are strings
        // Convert back to Date objects for distance calculation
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
            // Keep original string format if needed elsewhere, or use Date objects directly
            createdAt: createdAtDate, // Use Date object
            updatedAt: updatedAtDate, // Use Date object
        } as Client; // Asserting the type after transformation - Changed Parent to Client
    });


    // 4. Upcoming Activities (Placeholder)
    const upcomingActivities = 0; // Replace with real data when available

    return {
      data: { clientCount, childCount, upcomingActivities, recentClients }, // Changed parentCount, recentParents
      error: null
    };

  } catch (error: any) {
    console.error("Error fetching dashboard data:", error);
     if (error.code === 'permission-denied' || error.code === 'unauthenticated') {
            return { data: null, error: "Помилка доступу до даних. Перевірте дозволи." };
        }
         if (error.code === 'invalid-argument' && error.message.includes('index')) {
             return { data: null, error: "Помилка бази даних: відсутній необхідний індекс для сортування активності. Перевірте консоль Firebase." };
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
     const { clientCount, childCount, upcomingActivities, recentClients } = data; // Changed parentCount, recentParents

     return (
       <>
         <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
           <Card>
             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
               <CardTitle className="text-sm font-medium">Всього клієнтів</CardTitle> {/* Changed text */}
               <Users className="h-4 w-4 text-muted-foreground" />
             </CardHeader>
             <CardContent>
               <div className="text-2xl font-bold">{clientCount}</div> {/* Changed variable */}
               <p className="text-xs text-muted-foreground">
                 Зареєстровані клієнти в системі {/* Changed text */}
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
                 Діти, пов'язані з клієнтами {/* Changed text */}
               </p>
             </CardContent>
           </Card>
           <Card>
             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
               <CardTitle className="text-sm font-medium">Майбутні заходи</CardTitle>
               <Activity className="h-4 w-4 text-muted-foreground" />
             </CardHeader>
             <CardContent>
               <div className="text-2xl font-bold">+{upcomingActivities}</div>
                <p className="text-xs text-muted-foreground">
                 Заходи, заплановані на цей тиждень (скоро)
               </p>
             </CardContent>
           </Card>
         </div>

         <Card>
            <CardHeader>
               <CardTitle>Остання активність</CardTitle>
            </CardHeader>
            <CardContent>
               {recentClients.length > 0 ? ( // Changed variable
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    {recentClients.map((client) => ( // Changed variable
                      <li key={client.id}> {/* Changed variable */}
                         - Оновлено клієнта: {client.firstName} {client.lastName} {/* Changed text and variable */}
                         {client.updatedAt && ( // Changed variable
                            <span className="ml-2 text-xs">
                                ({formatDistanceToNow(client.updatedAt, { addSuffix: true, locale: uk })}) {/* Changed variable */}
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
