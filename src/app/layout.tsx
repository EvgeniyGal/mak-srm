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
import { Home, Users, Baby } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Toaster } from "@/components/ui/toaster"; // Import Toaster

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

export const metadata: Metadata = {
  title: 'MaksCRM',
  description: 'CRM for MAK Early Development School',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={cn(
          'min-h-screen bg-background font-sans antialiased',
          inter.variable
        )}
      >
        <SidebarProvider>
          <Sidebar>
            <SidebarHeader className="p-4">
               {/* Placeholder for Logo or School Name */}
               <h2 className="text-xl font-semibold text-primary">MaksCRM</h2>
            </SidebarHeader>
            <SidebarContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <Link href="/" passHref>
                    <SidebarMenuButton tooltip="Dashboard">
                      <Home />
                      <span>Dashboard</span>
                    </SidebarMenuButton>
                  </Link>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <Link href="/parents" passHref>
                    <SidebarMenuButton tooltip="Parents">
                      <Users />
                      <span>Parents</span>
                    </SidebarMenuButton>
                  </Link>
                </SidebarMenuItem>
                <SidebarMenuItem>
                   <Link href="/children" passHref>
                    <SidebarMenuButton tooltip="Children">
                      <Baby />
                      <span>Children</span>
                    </SidebarMenuButton>
                   </Link>
                </SidebarMenuItem>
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
