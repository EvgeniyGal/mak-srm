// src/app/login/page.tsx
import type { Metadata } from 'next';
import { LoginForm } from './_components/login-form';

export const metadata: Metadata = {
  title: 'Login - MAK Club CRM',
  description: 'Log in to the MAK Club CRM system',
};

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-primary">Login to MAK CRM</h1>
          <p className="mt-2 text-muted-foreground">
            Use your email and password or sign in with Google.
          </p>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
