import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Baby, Activity } from "lucide-react";

export default function DashboardPage() {
  // In a real app, fetch these counts from your data source
  const parentCount = 58; // Example data
  const childCount = 72; // Example data
  const upcomingActivities = 5; // Example data

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold">Dashboard</h1>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Parents</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{parentCount}</div>
            <p className="text-xs text-muted-foreground">
              Registered parents in the system
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Children</CardTitle>
            <Baby className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{childCount}</div>
            <p className="text-xs text-muted-foreground">
              Children enrolled in programs
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Upcoming Activities</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">+{upcomingActivities}</div>
             <p className="text-xs text-muted-foreground">
              Activities scheduled this week
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Placeholder for future charts or recent activity feed */}
      <Card>
         <CardHeader>
            <CardTitle>Recent Activity (Placeholder)</CardTitle>
         </CardHeader>
         <CardContent>
            <p className="text-muted-foreground">Future charts or a feed of recent additions/updates will appear here.</p>
            {/* Example placeholder items */}
             <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                <li>- Added new parent: John Doe</li>
                <li>- Updated child record: Mia Smith</li>
                <li>- Scheduled new event: Summer Picnic</li>
             </ul>
         </CardContent>
      </Card>
    </div>
  );
}
