import type { Metadata } from 'next';
import { Inter } from 'next/font/google'; // Using Inter as a standard sans-serif font
import './globals.css';
import { cn } from '@/lib/utils';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarTrigger,
  SidebarInset,
} from '@/components/ui/sidebar';
import { Home, Users, Club, BookOpen } from 'lucide-react'; // Import BookOpen icon
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Toaster } from "@/components/ui/toaster"; // Import Toaster

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

export const metadata: Metadata = {
  title: 'МАК клуб CRM', // Updated title
  description: 'CRM для дитячого клубу "МАК"', // Updated description
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="uk" suppressHydrationWarning>
      <body
        className={cn(
          'min-h-screen bg-background font-sans antialiased',
          inter.variable
        )}
      >
        <SidebarProvider>
          <Sidebar>
            <SidebarHeader className="p-4 flex items-center gap-2"> {/* Add flex and gap */}
               <Club className="h-6 w-6 text-primary" /> {/* Add Club icon */}
               <h2 className="text-xl font-semibold text-primary">МАК клуб</h2> {/* Renamed */}
            </SidebarHeader>
            <SidebarContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <Link href="/" passHref>
                    <SidebarMenuButton tooltip="Інформаційна панель">
                      <Home />
                      <span>Інформаційна панель</span>
                    </SidebarMenuButton>
                  </Link>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <Link href="/clients" passHref> {/* Changed href */}
                    <SidebarMenuButton tooltip="Клієнти"> {/* Changed tooltip */}
                      <Users />
                      <span>Клієнти</span> {/* Changed text */}
                    </SidebarMenuButton>
                  </Link>
                </SidebarMenuItem>
                 <SidebarMenuItem>
                  <Link href="/classes" passHref>
                    <SidebarMenuButton tooltip="Заняття">
                      <BookOpen />
                      <span>Заняття</span>
                    </SidebarMenuButton>
                  </Link>
                </SidebarMenuItem>
                {/* Removed Children link */}
              </SidebarMenu>
            </SidebarContent>
            {/* Optional Sidebar Footer */}
          </Sidebar>
          <SidebarInset>
            <header className="flex items-center justify-between p-4 border-b">
              <SidebarTrigger />
              {/* Add Header Content Here if needed, like User Profile Dropdown */}
              <div>{/* Placeholder for right side header content */}</div>
            </header>
            <main className="flex-1 p-4 md:p-6 lg:p-8">
                {children}
            </main>
          </SidebarInset>
        </SidebarProvider>
        <Toaster /> {/* Add Toaster component here */}
      </body>
    </html>
  );
}
