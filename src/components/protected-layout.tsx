// src/components/protected-layout.tsx
'use client';

import React, { ReactNode, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/components/auth-provider';
import { Loading } from '@/components/ui/loading';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { LogIn, ShieldAlert, LogOut, AlertCircle, Loader2 } from 'lucide-react'; // Added Loader2
import { Button } from '@/components/ui/button';
import { auth, signOut as firebaseSignOut } from '@/lib/firebase/auth';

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
      await firebaseSignOut(auth);
      router.push('/login');
    } catch (error) {
      console.error("Sign out error:", error);
    }
  };


  useEffect(() => {
    if (!isLoading) {
      if (!isAuthenticated && !isAuthPage) {
        router.push('/login');
      } else if (isAuthenticated && isAuthPage) {
        router.push('/');
      }
    }
  }, [isLoading, isAuthenticated, isApproved, isAuthPage, router, pathname]);

  if (isLoading) {
    return <Loading message="Checking status..." />;
  }

  if (isAuthPage) {
    if (isAuthenticated && !isApproved && userProfile?.status === 'pending_approval') {
      // If on auth page, but already logged in and pending, show pending message.
      // This can happen if user signs up, then navigates back to login/signup before approval.
        return (
            <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
                <Alert variant="default" className="max-w-md text-center">
                    <ShieldAlert className="h-5 w-5" />
                    <AlertTitle>Account Pending Approval</AlertTitle>
                    <AlertDescription className="mt-2">
                        Your account is awaiting administrator approval. You will be able to access the dashboard once approved.
                    </AlertDescription>
                    <Button onClick={handleSignOut} variant="outline" size="sm" className="mt-4">
                        <LogOut className="mr-2 h-4 w-4" />
                        Sign Out
                    </Button>
                </Alert>
            </div>
        );
    }
    if (isAuthenticated && isApproved) {
        // If authenticated and approved, and somehow on an auth page, redirect.
        // This should be handled by useEffect, but as a fallback.
        return <Loading message="Redirecting..." />;
    }
    // Otherwise, render the login/signup page content
    return <>{children}</>;
  }

  if (isAuthenticated && !isApproved) {
    let title = 'Account Pending Approval';
    let description = 'Your account is awaiting administrator approval. Please wait or contact administration.';
    let alertVariant: "default" | "destructive" = "default";
    let iconElement: React.ReactNode = <ShieldAlert className="h-5 w-5" />;

    if (userProfile === null) {
      let isNewUserSetup = false;
      if (user?.metadata.creationTime && user?.metadata.lastSignInTime) {
        const creation = new Date(user.metadata.creationTime).getTime();
        const lastSignIn = new Date(user.metadata.lastSignInTime).getTime();
        if (Math.abs(lastSignIn - creation) < 30000) { // 30 seconds threshold
          isNewUserSetup = true;
        }
      }

      if (isNewUserSetup) {
        title = 'Account Finalizing';
        description = 'Your profile is being set up. This usually takes a few moments. Please wait, or try refreshing the page. If this persists, contact support.';
        iconElement = <Loader2 className="h-5 w-5 animate-spin" />;
        alertVariant = "default";
      } else {
        title = 'Profile Access Issue';
        description = 'Could not retrieve your user profile to verify approval status. This might be due to network issues, data access permissions, or an incomplete setup. Please try refreshing or contact support.';
        iconElement = <AlertCircle className="h-5 w-5" />;
        alertVariant = "destructive";
      }
    } else if (userProfile.status === 'pending_approval') {
      // Default title, description, icon, and variant are already set for this.
    } else if (userProfile.status === 'rejected') {
      title = 'Access Denied';
      description = 'Your access request has been denied by the administrator.';
      iconElement = <AlertCircle className="h-5 w-5" />;
      alertVariant = "destructive";
    }

    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
        <Alert variant={alertVariant} className="max-w-md text-center">
          {iconElement}
          <AlertTitle>{title}</AlertTitle>
          <AlertDescription className="mt-2">
            {description}
          </AlertDescription>
          <Button onClick={handleSignOut} variant="outline" size="sm" className="mt-4">
            <LogOut className="mr-2 h-4 w-4" />
            Sign Out
          </Button>
        </Alert>
      </div>
    );
  }

  if (!isAuthenticated && !isAuthPage) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
        <Alert className="max-w-md text-center">
          <LogIn className="h-5 w-5" />
          <AlertTitle>Authentication Required</AlertTitle>
          <AlertDescription className="mt-2">
            Please log in to access this page.
          </AlertDescription>
          <Button asChild size="sm" className="mt-4">
            <Link href="/login">Go to Login</Link>
          </Button>
        </Alert>
      </div>
    );
  }

  if (isAuthenticated && isApproved) {
    return (
      <SidebarProvider>
        <Sidebar>
          <SidebarHeader className="p-4 flex items-center gap-2">
            <Club className="h-6 w-6 text-primary" />
            <h2 className="text-xl font-semibold text-primary">MAK Club</h2>
          </SidebarHeader>
          <SidebarContent>
            <ClientSidebarMenu />
          </SidebarContent>
          <div className="p-2 mt-auto border-t border-sidebar-border">
            <Button onClick={handleSignOut} variant="ghost" size="sm" className="w-full justify-start">
              <LogOut className="mr-2 h-4 w-4" />
              Sign Out ({userProfile?.email?.split('@')[0] || 'User'})
            </Button>
          </div>
        </Sidebar>
        <SidebarInset>
          <header className="flex items-center justify-between p-4 border-b">
            <SidebarTrigger />
            <div></div>
          </header>
          <main className="flex-1 p-4 md:p-6 lg:p-8">
            {children}
          </main>
        </SidebarInset>
      </SidebarProvider>
    );
  }

  return <Loading message="Loading..." />;
}
