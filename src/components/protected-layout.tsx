// src/components/protected-layout.tsx
'use client';

import React, { ReactNode, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/components/auth-provider';
import { Loading } from '@/components/ui/loading';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { LogIn, ShieldAlert, LogOut, AlertCircle } from 'lucide-react'; // Added AlertCircle
import { Button } from '@/components/ui/button';
import { signOut } from '@/lib/firebase/auth';

// Layout components
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarTrigger,
  SidebarInset,
} from '@/components/ui/sidebar';
import { Club } from 'lucide-react';
import Link from 'next/link';
import { ClientSidebarMenu } from '@/components/client-sidebar-menu';

interface ProtectedLayoutProps {
  children: ReactNode;
}

export default function ProtectedLayout({ children }: ProtectedLayoutProps) {
  const { user, userProfile, isLoading, isAuthenticated, isApproved } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const isAuthPage = pathname === '/login' || pathname === '/signup';

  const handleSignOut = async () => {
    try {
      await signOut();
      router.push('/login'); // Redirect to login after sign out
    } catch (error) {
      console.error("Sign out error:", error);
      // Handle sign out error (e.g., show toast)
    }
  };


  useEffect(() => {
    if (!isLoading) {
      if (!isAuthenticated && !isAuthPage) {
        // If not authenticated and not on an auth page, redirect to login
        router.push('/login');
      } else if (isAuthenticated && isAuthPage) {
        // If authenticated and on login/signup, redirect to dashboard
        router.push('/');
      } else if (isAuthenticated && !isApproved && !isAuthPage) {
        // If authenticated but not approved, and not on an auth page,
        // Keep them on the current page but show the pending/rejected message
        // (Handled by the conditional rendering below)
      }
    }
  }, [isLoading, isAuthenticated, isApproved, isAuthPage, router, pathname]); // Added pathname

  // --- Render Loading State ---
  if (isLoading) {
    return <Loading message="Checking status..." />; // Translated
  }

  // --- Render Auth Pages (Login/Signup) ---
  if (isAuthPage) {
    // If already authenticated, redirect handled by useEffect, show loading briefly
    if (isAuthenticated) return <Loading message="Redirecting..."/>; // Translated
    // Otherwise, render the login/signup page content
    return <>{children}</>;
  }

  // --- Render Pending/Rejected State ---
  if (isAuthenticated && !isApproved) {
     let title = 'Account Pending Approval'; // Translated
     let description = 'Your account is awaiting administrator approval. Please wait or contact administration.'; // Translated
     let variant: "default" | "destructive" = "default";

     if (userProfile === null) { // Profile couldn't be fetched
        title = 'Profile Access Issue'; // Translated
        description = 'Could not retrieve your user profile to verify approval status. This might be due to network issues or data access permissions. Please try again later or contact support.'; // Translated
        variant = "destructive";
     } else if (userProfile.status === 'rejected') {
        title = 'Access Denied'; // Translated
        description = 'Your access request has been denied by the administrator.'; // Translated
        variant = "destructive";
     }


     return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
        <Alert variant={variant} className="max-w-md text-center">
          {variant === 'destructive' ? <AlertCircle className="h-5 w-5" /> : <ShieldAlert className="h-5 w-5" />}
          <AlertTitle>{title}</AlertTitle>
          <AlertDescription className="mt-2">
            {description}
          </AlertDescription>
           <Button onClick={handleSignOut} variant="outline" size="sm" className="mt-4">
               <LogOut className="mr-2 h-4 w-4" />
               Sign Out {/* Translated */}
           </Button>
        </Alert>
      </div>
    );
  }

  // --- Render Unauthenticated State (Should be redirected by useEffect, but as fallback) ---
   if (!isAuthenticated && !isAuthPage) {
       // This case should ideally be handled by the redirect, but show login prompt as fallback
       return (
           <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
               <Alert className="max-w-md text-center">
                    <LogIn className="h-5 w-5" />
                   <AlertTitle>Authentication Required</AlertTitle> {/* Translated */}
                   <AlertDescription className="mt-2">
                       Please log in to access this page. {/* Translated */}
                   </AlertDescription>
                   <Button asChild size="sm" className="mt-4">
                       <Link href="/login">Go to Login</Link> {/* Translated */}
                   </Button>
               </Alert>
           </div>
       );
   }


  // --- Render Authenticated and Approved State (Main App Layout) ---
   if (isAuthenticated && isApproved) {
       return (
           <SidebarProvider>
               <Sidebar>
                   <SidebarHeader className="p-4 flex items-center gap-2">
                       <Club className="h-6 w-6 text-primary" />
                       <h2 className="text-xl font-semibold text-primary">MAK Club</h2> {/* App Name */}
                   </SidebarHeader>
                   <SidebarContent>
                       <ClientSidebarMenu />
                   </SidebarContent>
                   {/* Optional Footer for Sign Out */}
                   <div className="p-2 mt-auto border-t border-sidebar-border">
                     <Button onClick={handleSignOut} variant="ghost" size="sm" className="w-full justify-start">
                         <LogOut className="mr-2 h-4 w-4" />
                         Sign Out ({userProfile?.email?.split('@')[0] || 'User'}) {/* Translated */}
                     </Button>
                   </div>
               </Sidebar>
               <SidebarInset>
                   <header className="flex items-center justify-between p-4 border-b">
                       <SidebarTrigger />
                       <div>{/* Placeholder for right side header content */}</div>
                   </header>
                   <main className="flex-1 p-4 md:p-6 lg:p-8">
                       {children}
                   </main>
               </SidebarInset>
           </SidebarProvider>
       );
   }

   // Fallback (should not be reached if logic is correct)
   return <Loading message="Loading..." />; // Translated
}
