// src/app/signup/page.tsx
import type { Metadata } from 'next';
import { SignUpForm } from './_components/signup-form';

export const metadata: Metadata = {
  title: 'Реєстрація - МАК клуб CRM',
  description: 'Створіть обліковий запис для доступу до CRM дитячого клубу "МАК"',
};

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-primary">Реєстрація в МАК CRM</h1>
          <p className="mt-2 text-muted-foreground">
            Створіть обліковий запис для запиту доступу.
          </p>
        </div>
        <SignUpForm />
      </div>
    </div>
  );
}
