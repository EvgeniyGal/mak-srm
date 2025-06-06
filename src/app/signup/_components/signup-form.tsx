// src/app/signup/_components/signup-form.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Loader2, Mail, Lock, UserPlus } from 'lucide-react';
import { auth, createUserWithEmailAndPassword, signInWithPopup, googleProvider } from '@/lib/firebase/auth'; // Import auth instance
import { createUserProfile } from '@/services/user-service';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import Link from 'next/link';
import GoogleIcon from '@/components/icons/google-icon';

const signupSchema = z.object({
  email: z.string().email({ message: 'Invalid email address' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters' }),
});

type SignUpFormInput = z.infer<typeof signupSchema>;

export function SignUpForm() {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const form = useForm<SignUpFormInput>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const handleSignUp = async (values: SignUpFormInput) => {
    setIsLoading(true);
    setError(null);
    setSuccessMessage(null);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, values.email, values.password); // Pass auth instance
      const user = userCredential.user;

      await createUserProfile(user);

      setSuccessMessage('Sign up successful! Your account has been created and is awaiting administrator approval.');
      form.reset();
      // Consider redirecting to a page that informs the user about the approval process
      // For now, they will see the success message and can navigate to login.
    } catch (err: any) {
      console.error('Sign up error:', err);
      let message = 'Sign up failed.';
      if (err.code === 'auth/email-already-in-use') {
        message = 'This email is already in use.';
      } else if (err.code === 'auth/weak-password') {
        message = 'Password is too weak.';
      }
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setIsLoading(true);
    setError(null);
    setSuccessMessage(null);
    try {
      const result = await signInWithPopup(auth, googleProvider); // Pass auth instance
      const user = result.user;

      // Check if profile exists, if not create one.
      // This handles cases where user might have signed in with Google before
      // but not through our app's signup flow that creates a profile.
      // However, createUserProfile is designed to merge, so it's safe to call.
      await createUserProfile(user);

      setSuccessMessage('Google Sign-up successful! Your account has been created and is awaiting administrator approval.');
    } catch (error: any) {
      console.error('Google Sign-Up error:', error);
      let message = 'Google Sign-Up failed.';
       if (error.code === 'auth/popup-closed-by-user') {
        message = 'Google Sign-Up window was closed.';
      } else if (error.code === 'auth/account-exists-with-different-credential') {
          message = 'An account with this email already exists using a different sign-in method. Try logging in instead.';
          // Optionally redirect to login
          // router.push('/login');
      }
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };


  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Sign Up</CardTitle>
        <CardDescription>Create a new account</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
         {error && (
          <Alert variant="destructive">
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {successMessage && (
             <Alert variant="default" className="border-green-500/50 text-green-700 dark:border-green-500 [&>svg]:text-green-700">
                 <AlertTitle>Success</AlertTitle>
                 <AlertDescription>{successMessage}</AlertDescription>
             </Alert>
        )}
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSignUp)} className="space-y-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input type="email" placeholder="email@example.com" className="pl-10" {...field} disabled={!!successMessage}/>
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
                        <Input type="password" placeholder="••••••••" className="pl-10" {...field} disabled={!!successMessage}/>
                     </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full" disabled={isLoading || !!successMessage}>
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UserPlus className="mr-2 h-4 w-4" />}
              Sign Up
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
        <Button variant="outline" className="w-full" onClick={handleGoogleSignUp} disabled={isLoading || !!successMessage}>
          {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <GoogleIcon className="mr-2 h-5 w-5" />}
          Sign up with Google
        </Button>
      </CardContent>
       <CardFooter className="flex justify-center text-sm">
           <p className="text-muted-foreground">
             Already have an account?{' '}
             <Link href="/login" className="font-medium text-primary hover:underline">
               Login
             </Link>
           </p>
        </CardFooter>
    </Card>
  );
}
