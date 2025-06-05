// src/app/page.tsx
import { collection, getDocs, getCountFromServer, query, orderBy, limit, Timestamp, where, doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Baby, CreditCard, UserCheck, AlertTriangle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Loading } from "@/components/ui/loading";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import type { Client, Child } from "./clients/types"; // Import client/child types
import { format } from 'date-fns';
import { enUS } from 'date-fns/locale'; // Import English locale for date-fns
import type { PaymentRecord, PaymentRecordWithDetails } from "./payments/types"; // Import payment types
import type { AttendanceRecord, AttendanceRecordWithDetails } from "./attendance/types"; // Import attendance types
import type { Class } from "./classes/types"; // Import class type

interface GroupedAttendance {
    [className: string]: {
        records: AttendanceRecordWithDetails[]; // Use detailed record type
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

// Helper to fetch multiple documents efficiently (can be moved to a utils file)
async function fetchDocsByIds<T extends { id: string }>(collectionName: string, ids: string[]): Promise<Map<string, T>> {
    const dataMap = new Map<string, T>();
    if (!db || ids.length === 0) return dataMap;
    const uniqueValidIds = [...new Set(ids)].filter(id => typeof id === 'string' && id.trim() !== ''); // Ensure unique and valid string IDs

    const chunkSize = 30;
    for (let i = 0; i < uniqueValidIds.length; i += chunkSize) {
        const chunkIds = uniqueValidIds.slice(i, i + chunkSize);
        if (chunkIds.length > 0) {
            const q = query(collection(db, collectionName), where('__name__', 'in', chunkIds));
            try {
                const snapshot = await getDocs(q);
                snapshot.forEach(doc => {
                    dataMap.set(doc.id, { id: doc.id, ...doc.data() } as T);
                });
            } catch (error: any) { // Catch specific error type
                console.error(`Error fetching ${collectionName} chunk:`, error);
                 // Specific check for permission denied
                 if (error.code === 'permission-denied') {
                     throw new Error(`Permission denied while fetching ${collectionName}. Check Firestore rules.`);
                 }
                // Handle other errors
            }
        }
    }
    return dataMap;
}

async function getDashboardData(): Promise<{ data: DashboardData | null, error: string | null }> {
  if (!db) {
    console.error("Firestore database instance is not available in getDashboardData.");
    return { data: null, error: "Could not connect to the database." };
  }

  try {
    const clientsCol = collection(db, 'clients');
    const paymentsCol = collection(db, 'payments');
    const attendanceCol = collection(db, 'attendance');
    const classesCol = collection(db, 'classes'); // For fetching class names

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
      const payment = doc.data() as PaymentRecord; // Stores amount
      todayPaymentsSum += payment.amount;
    });

    // 4. Get Today's Attendance Records and Details
    // Query requires an index on date (asc) and recordedAt (asc)
    const todayAttendanceQuery = query(attendanceCol, where("date", "==", todayString), orderBy("recordedAt", "asc"));
    const todayAttendanceSnapshot = await getDocs(todayAttendanceQuery);

    const rawAttendanceRecords = todayAttendanceSnapshot.docs.map(doc => ({
        id: doc.id, ...doc.data()
    } as AttendanceRecord)); // Contains IDs only

    // --- Batch fetch related data for attendance ---
    const attendanceClientIds = rawAttendanceRecords.map(r => r.clientId);
    const attendanceClassIds = rawAttendanceRecords.map(r => r.classId);

    const [attendanceClientsMap, classesMap] = await Promise.all([
        fetchDocsByIds<Client>('clients', attendanceClientIds),
        fetchDocsByIds<Class>('classes', attendanceClassIds)
    ]);

    // --- Group and enrich attendance data ---
    const todayAttendanceGrouped: GroupedAttendance = {};
    let todayTotalAttendanceCount = 0;

    rawAttendanceRecords.forEach(record => {
        const client = attendanceClientsMap.get(record.clientId);
        const classInfo = classesMap.get(record.classId);
        const child = client?.children?.find(c => c.id === record.childId);
        const className = classInfo?.title || 'Unknown Class';

        let dateString = record.date;
        if (record.date instanceof Timestamp) { dateString = format(record.date.toDate(), 'yyyy-MM-dd'); }
        else if (record.date instanceof Date) { dateString = format(record.date, 'yyyy-MM-dd'); }
        else if (typeof record.date === 'string' && record.date.includes('T')) {
            try { dateString = format(new Date(record.date), 'yyyy-MM-dd'); } catch { dateString = 'Invalid Date'; }
        } else if (typeof dateString !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
            console.warn(`Invalid date format for record ${record.id}:`, record.date);
            dateString = 'Invalid Date';
        }

        const recordWithDetails: AttendanceRecordWithDetails = {
            id: record.id,
            date: dateString, // Ensure date is a string
            classId: record.classId,
            className: className,
            childId: record.childId,
            childName: child?.firstName || 'Unknown Child',
            clientFirstName: client?.firstName || 'Unknown',
            clientLastName: client?.lastName || 'Client',
            clientId: record.clientId,
            // Convert recordedAt timestamp if it exists
            recordedAt: record.recordedAt instanceof Timestamp ? record.recordedAt.toDate().toISOString() : undefined,
        };

        if (!todayAttendanceGrouped[className]) {
            todayAttendanceGrouped[className] = { records: [], count: 0 };
        }
        todayAttendanceGrouped[className].records.push(recordWithDetails);
        todayAttendanceGrouped[className].count++;
        todayTotalAttendanceCount++;
    });


    return {
      data: { clientCount, childCount, todayPaymentsSum, todayAttendanceGrouped, todayTotalAttendanceCount },
      error: null
    };

  } catch (error: any) {
    console.error("Error fetching dashboard data:", error);
    // More specific error messages
     if (error.code === 'permission-denied' || error.message?.includes('permission-denied') || error.message?.includes('Permission denied')) {
            return { data: null, error: "Access denied. Check Firestore security rules or your account status." };
     }
     if (error.code === 'unauthenticated') {
          return { data: null, error: "Authentication error. You need to be logged in." };
     }
     // Updated error message to reflect the correct required index (date ASC, recordedAt ASC)
     if ((error.code === 'failed-precondition' || error.code === 'invalid-argument') && error.message.includes('index')) {
         if (error.message.includes('attendance') && error.message.includes('recordedAt') && error.message.includes('date')) {
              return { data: null, error: "Database error: missing required index for attendance query (on 'date' (asc) and 'recordedAt' (asc)). Please create the index in the Firebase console." };
         }
         return { data: null, error: "Database error: missing required index for one of the queries. Check Firebase console." };
     }
    return { data: null, error: "Could not load data for the dashboard." };
  }
}

// Function to get correct English plural for 'child'
function getChildPlural(count: number): string {
    if (count === 1) return "child";
    return "children";
}


export default async function DashboardPage() {
  // REMINDER: Ensure Firestore security rules allow authenticated and approved users
  // to read 'clients', 'payments', 'attendance', and 'classes' collections.
  const { data, error } = await getDashboardData();

  const renderContent = () => {
    if (!db) { return ( <Alert variant="destructive"><AlertTriangle className="h-4 w-4" /><AlertTitle>Configuration Error</AlertTitle><AlertDescription>Could not connect to the database. Please check Firebase configuration.</AlertDescription></Alert>); }
    if (error) { return ( <Alert variant="destructive"><AlertTriangle className="h-4 w-4" /><AlertTitle>Error Loading Data</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>); }
    if (!data) { return <Loading message="Loading dashboard data..." />; }

     const { clientCount, childCount, todayPaymentsSum, todayAttendanceGrouped, todayTotalAttendanceCount } = data;

     const formattedTodaySum = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(todayPaymentsSum); // Changed to en-US and USD

     return (
       <>
         {/* Top Stats Cards */}
         <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
           <Card> <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"> <CardTitle className="text-sm font-medium">Total Clients</CardTitle> <Users className="h-4 w-4 text-muted-foreground"/> </CardHeader> <CardContent> <div className="text-2xl font-bold">{clientCount}</div> </CardContent> </Card>
           <Card> <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"> <CardTitle className="text-sm font-medium">Total Children</CardTitle> <Baby className="h-4 w-4 text-muted-foreground"/> </CardHeader> <CardContent> <div className="text-2xl font-bold">{childCount}</div> </CardContent> </Card>
           <Card> <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"> <CardTitle className="text-sm font-medium">Payments Today</CardTitle> <CreditCard className="h-4 w-4 text-muted-foreground"/> </CardHeader> <CardContent> <div className="text-2xl font-bold">{formattedTodaySum}</div> </CardContent> </Card>
         </div>

         {/* Today's Attendance Accordion */}
         <Card className="mt-4">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                 <div className="flex-1">
                     <CardTitle>Attendance Today</CardTitle>
                     <p className="text-sm text-muted-foreground mt-1"> Total {todayTotalAttendanceCount} {getChildPlural(todayTotalAttendanceCount)} </p>
                 </div>
                <UserCheck className="h-4 w-4 text-muted-foreground"/>
            </CardHeader>
            <CardContent>
               {todayTotalAttendanceCount > 0 ? (
                 <Accordion type="single" collapsible className="w-full pt-4"> {/* Added pt-4 here */}
                    {/* Sort classes alphabetically before mapping */}
                    {Object.entries(todayAttendanceGrouped).sort(([a], [b]) => a.localeCompare(b)).map(([className, { records, count }]) => (
                         <AccordionItem value={className} key={className}>
                           <AccordionTrigger>
                             <div className="flex justify-between w-full pr-4">
                               <span>{className}</span>
                                <span className="text-sm text-muted-foreground">{count} {getChildPlural(count)}</span>
                             </div>
                           </AccordionTrigger>
                           <AccordionContent>
                                <ul className="space-y-2 pl-4 text-sm text-foreground">
                                    {/* Sort children within the class alphabetically */}
                                    {records.sort((a, b) => a.childName.localeCompare(b.childName)).map((record) => (
                                         <li key={record.id} className="flex justify-between items-center">
                                            <div>
                                                <span>{record.childName}</span>
                                                <span className="text-xs text-muted-foreground ml-2">({record.clientFirstName} {record.clientLastName})</span>
                                            </div>
                                         </li>
                                    ))}
                                </ul>
                           </AccordionContent>
                         </AccordionItem>
                    ))}
                 </Accordion>
               ) : (
                   <p className="text-muted-foreground text-center py-4">No attendance recorded for today yet.</p>
               )}
            </CardContent>
         </Card>
       </>
     );
  };

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold">Dashboard</h1>
      {renderContent()}
    </div>
  );
}

