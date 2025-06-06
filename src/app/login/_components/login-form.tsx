// src/app/login/_components/login-form.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Loader2, Mail, Lock, LogIn } from 'lucide-react';
import { auth, signInWithEmailAndPassword, signInWithPopup, googleProvider, signOut as firebaseSignOut } from '@/lib/firebase/auth'; // Import auth instance & Renamed signOut
import { createUserProfile, getUserProfile } from '@/services/user-service'; // Import user service

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import Link from 'next/link';
import GoogleIcon from '@/components/icons/google-icon';

const loginSchema = z.object({
  email: z.string().email({ message: 'Invalid email address' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters' }),
});

type LoginFormInput = z.infer<typeof loginSchema>;

export function LoginForm() {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<LoginFormInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const handleSignOutAndSetError = async (errorMessage: string) => {
    try {
      await firebaseSignOut(auth); // Use the auth instance
    } catch (signOutError) {
      console.error("Error signing out:", signOutError);
    }
    setError(errorMessage);
    setIsLoading(false); // Ensure loading is stopped
  };

  const handleLogin = async (values: LoginFormInput) => {
    setIsLoading(true);
    setError(null);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, values.email, values.password); // Pass auth instance
      const user = userCredential.user;

      const profile = await getUserProfile(user.uid);
      if (profile?.status === 'approved') {
        toast({ title: 'Login Successful', description: 'Welcome!' });
        router.push('/');
      } else if (profile?.status === 'pending_approval') {
        await handleSignOutAndSetError('Your account is awaiting administrator approval.');
      } else { // This covers rejected or profile not found (which shouldn't happen if user exists)
        await handleSignOutAndSetError('Your account has been rejected or is not recognized. Please contact support.');
      }
    } catch (err: any) {
      console.error('Login error:', err);
      let message = 'Login failed. Please check your email and password.';
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        message = 'Incorrect email or password.';
      } else if (err.code === 'auth/too-many-requests') {
        message = 'Too many login attempts. Please try again later.';
      }
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider); // Pass auth instance
      const user = result.user;

      let profile = await getUserProfile(user.uid);
      if (!profile) { // If profile doesn't exist, create it
        await createUserProfile(user);
        profile = await getUserProfile(user.uid); // Fetch it again
      }

       if (profile?.status === 'approved') {
           toast({ title: 'Login Successful', description: 'Welcome!' });
           router.push('/');
       } else if (profile?.status === 'pending_approval') {
           await handleSignOutAndSetError('Your account has been created and is awaiting administrator approval.');
       } else { // This covers rejected or profile not found (if creation failed or status is unexpected)
           await handleSignOutAndSetError('Your account has been rejected or there was an issue accessing your profile. Please contact support.');
       }

    } catch (error: any) {
      console.error('Google Sign-In error:', error);
      let message = 'Google Sign-In failed.';
      if (error.code === 'auth/popup-closed-by-user') {
        message = 'Google Sign-In window was closed.';
      } else if (error.code === 'auth/account-exists-with-different-credential') {
          message = 'An account with this email already exists using a different sign-in method.';
      }
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Login</CardTitle>
        <CardDescription>Log in to your account</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleLogin)} className="space-y-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input type="email" placeholder="email@example.com" className="pl-10" {...field} />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Password</FormLabel>
                  <FormControl>
                     <div className="relative">
                        <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input type="password" placeholder="••••••••" className="pl-10" {...field} />
                     </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <LogIn className="mr-2 h-4 w-4" />}
              Login
            </Button>
          </form>
        </Form>
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">Or</span>
          </div>
        </div>
        <Button variant="outline" className="w-full" onClick={handleGoogleSignIn} disabled={isLoading}>
          {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <GoogleIcon className="mr-2 h-5 w-5" />}
          Sign in with Google
        </Button>
      </CardContent>
      <CardFooter className="flex justify-center text-sm">
        <p className="text-muted-foreground">
          Don&apos;t have an account?{' '}
          <Link href="/signup" className="font-medium text-primary hover:underline">
            Sign up
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
