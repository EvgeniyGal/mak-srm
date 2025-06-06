// src/app/signup/page.tsx
import type { Metadata } from 'next';
import { SignUpForm } from './_components/signup-form';

export const metadata: Metadata = {
  title: 'Sign Up - MAK Club CRM',
  description: 'Create an account to access the MAK Club CRM',
};

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-primary">Sign Up for MAK CRM</h1>
          <p className="mt-2 text-muted-foreground">
            Create an account to request access.
          </p>
        </div>
        <SignUpForm />
      </div>
    </div>
  );
}
