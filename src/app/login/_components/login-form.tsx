// src/app/login/_components/login-form.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Loader2, Mail, Lock, LogIn } from 'lucide-react';
import { signInWithEmailAndPassword, signInWithPopup, googleProvider } from '@/lib/firebase/auth';
import { createUserProfile, getUserProfile } from '@/services/user-service'; // Import user service

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import Link from 'next/link';
import GoogleIcon from '@/components/icons/google-icon'; // Assuming you have this icon component

const loginSchema = z.object({
  email: z.string().email({ message: 'Неправильна адреса електронної пошти' }),
  password: z.string().min(6, { message: 'Пароль повинен містити щонайменше 6 символів' }),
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

  const handleLogin = async (values: LoginFormInput) => {
    setIsLoading(true);
    setError(null);
    try {
      const userCredential = await signInWithEmailAndPassword(values.email, values.password);
      const user = userCredential.user;

      // Check user profile status after successful login
      const profile = await getUserProfile(user.uid);
      if (profile?.status === 'approved') {
        toast({ title: 'Вхід успішний', description: 'Ласкаво просимо!' });
        router.push('/'); // Redirect to dashboard or home page
      } else if (profile?.status === 'pending_approval') {
          setError('Ваш обліковий запис очікує на підтвердження адміністратором.');
          // Optionally sign the user out if they shouldn't stay logged in while pending
          // await signOut();
      } else {
          setError('Ваш обліковий запис було відхилено або він не існує.');
           // Optionally sign the user out
          // await signOut();
      }
    } catch (err: any) {
      console.error('Login error:', err);
      let message = 'Помилка входу. Перевірте email та пароль.';
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        message = 'Неправильний email або пароль.';
      } else if (err.code === 'auth/too-many-requests') {
        message = 'Занадто багато спроб входу. Спробуйте пізніше.';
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
      const result = await signInWithPopup(googleProvider);
      const user = result.user;

      // Check if user profile exists, create if not
      let profile = await getUserProfile(user.uid);
      if (!profile) {
        await createUserProfile(user); // Create profile with 'pending_approval' status
        profile = await getUserProfile(user.uid); // Fetch again to confirm creation
      }

       // Check status after sign-in/creation
       if (profile?.status === 'approved') {
           toast({ title: 'Вхід успішний', description: 'Ласкаво просимо!' });
           router.push('/');
       } else if (profile?.status === 'pending_approval') {
           setError('Ваш обліковий запис створено та очікує на підтвердження адміністратором.');
           // Optionally sign out
           // await signOut();
       } else {
           setError('Ваш обліковий запис було відхилено.');
            // Optionally sign out
           // await signOut();
       }

    } catch (error: any) {
      console.error('Google Sign-In error:', error);
      let message = 'Помилка входу через Google.';
      if (error.code === 'auth/popup-closed-by-user') {
        message = 'Вікно входу через Google було закрито.';
      } else if (error.code === 'auth/account-exists-with-different-credential') {
          message = 'Обліковий запис з таким email вже існує, але з іншим методом входу.';
      }
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Вхід</CardTitle>
        <CardDescription>Увійдіть у свій обліковий запис</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertTitle>Помилка</AlertTitle>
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
                  <FormLabel>Пароль</FormLabel>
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
              Увійти
            </Button>
          </form>
        </Form>
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">Або</span>
          </div>
        </div>
        <Button variant="outline" className="w-full" onClick={handleGoogleSignIn} disabled={isLoading}>
          {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <GoogleIcon className="mr-2 h-5 w-5" />}
          Увійти через Google
        </Button>
      </CardContent>
      <CardFooter className="flex justify-center text-sm">
        <p className="text-muted-foreground">
          Немає облікового запису?{' '}
          <Link href="/signup" className="font-medium text-primary hover:underline">
            Зареєструватися
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
