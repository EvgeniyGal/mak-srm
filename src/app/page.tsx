import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Baby, Activity } from "lucide-react";

export default function DashboardPage() {
  // In a real app, fetch these counts from your data source
  const parentCount = 58; // Example data
  const childCount = 72; // Example data
  const upcomingActivities = 5; // Example data

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold">Інформаційна панель</h1>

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
              Діти, зараховані до програм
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
              Заходи, заплановані на цей тиждень
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Placeholder for future charts or recent activity feed */}
      <Card>
         <CardHeader>
            <CardTitle>Остання активність (Заповнювач)</CardTitle>
         </CardHeader>
         <CardContent>
            <p className="text-muted-foreground">Майбутні діаграми або стрічка останніх додавань/оновлень з’являться тут.</p>
            {/* Example placeholder items */}
             <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                <li>- Додано нового батька: Іван Петров</li>
                <li>- Оновлено запис дитини: Марія Сидоренко</li>
                <li>- Заплановано нову подію: Літній пікнік</li>
             </ul>
         </CardContent>
      </Card>
    </div>
  );
}
