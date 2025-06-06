import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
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
import { Club } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Toaster } from "@/components/ui/toaster";
import { ClientSidebarMenu } from '@/components/client-sidebar-menu';
import { AuthProvider } from '@/components/auth-provider'; // Import AuthProvider
import ProtectedLayout from '@/components/protected-layout'; // Import ProtectedLayout

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

export const metadata: Metadata = {
  title: 'MAK Club CRM',
  description: 'CRM for children\'s club "MAK"',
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
        <AuthProvider> {/* Wrap everything in AuthProvider */}
           <ProtectedLayout> {/* This handles layout for authenticated/approved users */}
              {children}
           </ProtectedLayout>
           <Toaster /> {/* Keep Toaster outside ProtectedLayout if needed globally */}
        </AuthProvider>
      </body>
    </html>
  );
}
