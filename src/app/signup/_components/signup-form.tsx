// src/app/signup/_components/signup-form.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Loader2, Mail, Lock, UserPlus, User } from 'lucide-react'; // Added User icon
import { createUserWithEmailAndPassword, signInWithPopup, googleProvider, updateProfile } from '@/lib/firebase/auth';
import { createUserProfile } from '@/services/user-service'; // Import user profile creation function

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import Link from 'next/link';
import GoogleIcon from '@/components/icons/google-icon'; // Assuming you have this icon component

const signupSchema = z.object({
  // Removed firstName and lastName for simplicity, use display name later if needed
  email: z.string().email({ message: 'Неправильна адреса електронної пошти' }),
  password: z.string().min(6, { message: 'Пароль повинен містити щонайменше 6 символів' }),
});

type SignUpFormInput = z.infer<typeof signupSchema>;

export function SignUpForm() {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null); // For success state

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
      const userCredential = await createUserWithEmailAndPassword(values.email, values.password);
      const user = userCredential.user;

      // Optionally set display name if fields were present
      // await updateProfile(user, { displayName: `${values.firstName} ${values.lastName}` });

      // Create the user profile document in Firestore with 'pending_approval' status
      await createUserProfile(user);

      setSuccessMessage('Реєстрація успішна! Ваш обліковий запис створено та очікує на підтвердження адміністратором.');
      form.reset(); // Clear the form
      // Redirect or show message, avoid immediate login after signup
      // router.push('/login'); // Maybe redirect to login or a pending page

    } catch (err: any) {
      console.error('Sign up error:', err);
      let message = 'Помилка реєстрації.';
      if (err.code === 'auth/email-already-in-use') {
        message = 'Цей email вже використовується.';
      } else if (err.code === 'auth/weak-password') {
        message = 'Пароль занадто слабкий.';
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
      const result = await signInWithPopup(googleProvider);
      const user = result.user;

      // Create the user profile document if it doesn't exist
      // Firestore security rules should prevent overwriting if profile already exists from email signup
      await createUserProfile(user); // Creates with 'pending_approval'

      setSuccessMessage('Реєстрація через Google успішна! Ваш обліковий запис створено та очікує на підтвердження адміністратором.');
      // router.push('/login'); // Redirect or show message

    } catch (error: any) {
      console.error('Google Sign-Up error:', error);
      let message = 'Помилка реєстрації через Google.';
       if (error.code === 'auth/popup-closed-by-user') {
        message = 'Вікно реєстрації через Google було закрито.';
      } else if (error.code === 'auth/account-exists-with-different-credential') {
          message = 'Обліковий запис з таким email вже існує, але з іншим методом входу. Спробуйте увійти.';
          router.push('/login'); // Redirect to login if account exists
      }
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };


  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Реєстрація</CardTitle>
        <CardDescription>Створіть новий обліковий запис</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
         {error && (
          <Alert variant="destructive">
            <AlertTitle>Помилка</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {successMessage && (
             <Alert variant="default" className="border-green-500/50 text-green-700 dark:border-green-500 [&>svg]:text-green-700">
                 <AlertTitle>Успіх</AlertTitle>
                 <AlertDescription>{successMessage}</AlertDescription>
             </Alert>
        )}
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSignUp)} className="space-y-4">
            {/* Removed First Name and Last Name fields */}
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
                  <FormLabel>Пароль</FormLabel>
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
              Зареєструватися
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
        <Button variant="outline" className="w-full" onClick={handleGoogleSignUp} disabled={isLoading || !!successMessage}>
          {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <GoogleIcon className="mr-2 h-5 w-5" />}
          Зареєструватися через Google
        </Button>
      </CardContent>
       <CardFooter className="flex justify-center text-sm">
           <p className="text-muted-foreground">
             Вже маєте обліковий запис?{' '}
             <Link href="/login" className="font-medium text-primary hover:underline">
               Увійти
             </Link>
           </p>
        </CardFooter>
    </Card>
  );
}
