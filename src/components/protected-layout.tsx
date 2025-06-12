// src/components/protected-layout.tsx
'use client';

import React, { ReactNode, useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/components/auth-provider';
import { Loading } from '@/components/ui/loading';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { LogIn, ShieldAlert, LogOut, AlertCircle, Loader2, MailWarning, MailCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { auth, signOut as firebaseSignOut, sendEmailVerification } from '@/lib/firebase/auth'; // Import sendEmailVerification
import { useToast } from '@/hooks/use-toast'; // Import useToast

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
  const { user, userProfile, isLoading, isAuthenticated, isApproved, isEmailVerified } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast(); // Initialize toast
  const [isResendingEmail, setIsResendingEmail] = useState(false);

  const isAuthPage = pathname === '/login' || pathname === '/signup';

  const handleSignOut = async () => {
    try {
      await firebaseSignOut(auth);
      router.push('/login');
    } catch (error) {
      console.error("Sign out error:", error);
      toast({
        title: "Error",
        description: "Failed to sign out. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleResendVerificationEmail = async () => {
    if (!user) {
      toast({
        title: "Error",
        description: "No user is currently signed in.",
        variant: "destructive",
      });
      return;
    }
    setIsResendingEmail(true);
    try {
      await sendEmailVerification(user);
      toast({
        title: "Verification Email Sent",
        description: "A new verification email has been sent to your address. Please check your inbox (and spam folder).",
        variant: "default",
      });
    } catch (error: any) {
      console.error("Error resending verification email:", error);
      let description = "Failed to resend verification email.";
      if (error.code === 'auth/too-many-requests') {
        description = "Too many requests. Please try again later.";
      }
      toast({
        title: "Error",
        description: description,
        variant: "destructive",
      });
    } finally {
      setIsResendingEmail(false);
    }
  };


  useEffect(() => {
    if (!isLoading) {
      if (!isAuthenticated && !isAuthPage) {
        router.push('/login');
      } else if (isAuthenticated && isAuthPage) {
        if (isApproved && isEmailVerified) {
          router.push('/');
        }
      }
    }
  }, [isLoading, isAuthenticated, isApproved, isEmailVerified, isAuthPage, router, pathname]);


  // Handle loading state first
  if (isLoading) {
    return <Loading message="Checking authentication status..." />;
  }

  // If on an auth page (login/signup)
  if (isAuthPage) {
    if (isAuthenticated && isApproved && isEmailVerified) {
        return <Loading message="Redirecting..." />;
    }
    return <>{children}</>;
  }

  // If not on an auth page, but user is not authenticated (should be redirected by useEffect)
  if (!isAuthenticated) {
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

  // User is authenticated and not on an auth page. Now check email verification and approval.

  if (!isEmailVerified) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
        <Alert variant="destructive" className="max-w-md text-center">
          <MailWarning className="h-5 w-5" />
          <AlertTitle>Email Verification Required</AlertTitle>
          <AlertDescription className="mt-2">
            Your email address is not verified. Please check your inbox for a verification link.
            You will need to sign out and log back in after verifying your email.
          </AlertDescription>
          <div className="mt-4 space-y-2 sm:space-y-0 sm:flex sm:space-x-2 justify-center">
            <Button onClick={handleResendVerificationEmail} variant="secondary" size="sm" disabled={isResendingEmail}>
              {isResendingEmail ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <MailCheck className="mr-2 h-4 w-4" />}
              Resend Verification Email
            </Button>
            <Button onClick={handleSignOut} variant="outline" size="sm">
              <LogOut className="mr-2 h-4 w-4" />
              Sign Out
            </Button>
          </div>
        </Alert>
      </div>
    );
  }

  if (!isApproved) {
    let title = 'Account Pending Approval';
    let description = 'Your account is awaiting administrator approval. Please wait or contact administration.';
    let alertVariant: "default" | "destructive" = "default";
    let iconElement: React.ReactNode = <ShieldAlert className="h-5 w-5" />;

    if (userProfile === null) {
        // Check if user metadata indicates a recent creation time
        const creationTime = user?.metadata?.creationTime ? new Date(user.metadata.creationTime).getTime() : 0;
        const lastSignInTime = user?.metadata?.lastSignInTime ? new Date(user.metadata.lastSignInTime).getTime() : 0;
        const now = new Date().getTime();

        // If created and last signed in very recently (e.g., within 30 seconds), assume profile creation is in progress.
        if (creationTime && lastSignInTime && (now - creationTime < 30000) && (now - lastSignInTime < 30000)) {
            return <Loading message="Finalizing account setup..." />;
        } else {
            title = 'Profile Access Issue';
            description = 'Could not retrieve your user profile to verify approval status. This might be due to network issues or data access permissions. Please try again later or contact support.';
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
    } else if (userProfile.status !== 'approved' && userProfile.status !== 'pending_approval' && userProfile.status !== 'rejected') {
        title = 'Account Status Unknown';
        description = 'Your account status is unrecognized. Please contact support.';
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

  // If authenticated, email verified, admin approved, and not on an auth page: Render the main app
  if (isAuthenticated && isApproved && isEmailVerified && !isAuthPage) {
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

  // Fallback, should ideally not be reached if logic above is exhaustive
  return <Loading message="Loading application state..." />;
}
