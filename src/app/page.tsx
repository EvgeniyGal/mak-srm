import { collection, getDocs, getCountFromServer, query, orderBy, limit, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Baby, Activity, AlertTriangle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Loading } from "@/components/ui/loading";
import type { Parent } from "./parents/types"; // Import Parent type
import { formatDistanceToNow } from 'date-fns';
import { uk } from 'date-fns/locale';

interface DashboardData {
  parentCount: number;
  childCount: number;
  upcomingActivities: number; // Keep as placeholder for now
  recentParents: Parent[];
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
    const parentsCol = collection(db, 'parents');

    // 1. Get Parent Count
    const parentCountSnapshot = await getCountFromServer(parentsCol);
    const parentCount = parentCountSnapshot.data().count;

    // 2. Get Child Count (by fetching all parents and summing children arrays)
    const parentsSnapshot = await getDocs(parentsCol);
    let childCount = 0;
    parentsSnapshot.docs.forEach(doc => {
      const data = doc.data();
      if (data.children && Array.isArray(data.children)) {
        childCount += data.children.length;
      }
    });

    // 3. Get Recent Activity (last 3 updated/created parents)
    const recentQuery = query(parentsCol, orderBy("updatedAt", "desc"), limit(3));
    const recentSnapshot = await getDocs(recentQuery);
    const recentParents = recentSnapshot.docs.map(doc => {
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
        } as Parent; // Asserting the type after transformation
    });


    // 4. Upcoming Activities (Placeholder)
    const upcomingActivities = 0; // Replace with real data when available

    return {
      data: { parentCount, childCount, upcomingActivities, recentParents },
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
     const { parentCount, childCount, upcomingActivities, recentParents } = data;

     return (
       <>
         <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
           <Card>
             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
               <CardTitle className="text-sm font-medium">Всього батьків</CardTitle>
               <Users className="h-4 w-4 text-muted-foreground" />
             </CardHeader>
             <CardContent>
               <div className="text-2xl font-bold">{parentCount}</div>
               <p className="text-xs text-muted-foreground">
                 Зареєстровані батьки в системі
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
                 Діти, пов'язані з батьками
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
               {recentParents.length > 0 ? (
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    {recentParents.map((parent) => (
                      <li key={parent.id}>
                         - Оновлено батька: {parent.firstName} {parent.lastName}
                         {parent.updatedAt && (
                            <span className="ml-2 text-xs">
                                ({formatDistanceToNow(parent.updatedAt, { addSuffix: true, locale: uk })})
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
