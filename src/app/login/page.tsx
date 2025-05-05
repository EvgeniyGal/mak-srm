// src/app/login/page.tsx
import type { Metadata } from 'next';
import { LoginForm } from './_components/login-form';

export const metadata: Metadata = {
  title: 'Вхід - МАК клуб CRM',
  description: 'Увійдіть до системи CRM дитячого клубу "МАК"',
};

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-primary">Вхід до МАК CRM</h1>
          <p className="mt-2 text-muted-foreground">
            Використовуйте email та пароль або увійдіть через Google.
          </p>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
