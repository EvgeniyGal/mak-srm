import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LoadingProps {
  className?: string;
  message?: string;
}

export function Loading({ className, message = "Завантаження..." }: LoadingProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-4 p-10 text-muted-foreground", className)}>
      <Loader2 className="h-8 w-8 animate-spin" />
      {message && <p>{message}</p>}
    </div>
  );
}
