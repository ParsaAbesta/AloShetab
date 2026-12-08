'use client';

import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';

// ─── پیام ۲۷ (بازسازی): Toaster — نمایش اعلان‌های use-toast (layout.tsx آن را رندر می‌کند)
export function Toaster() {
  const { toasts, dismiss } = useToast();
  if (toasts.length === 0) return null;
  return (
    <div className="pointer-events-none fixed bottom-4 inset-x-4 z-[100] flex flex-col items-center gap-2 sm:items-end">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={cn(
            'pointer-events-auto flex w-full max-w-sm items-start gap-2 rounded-xl border p-3 text-sm shadow-lg animate-in fade-in slide-in-from-bottom-2',
            t.variant === 'destructive' ? 'border-destructive/40 bg-destructive text-destructive-foreground' : 'bg-background text-foreground'
          )}
        >
          <div className="min-w-0 flex-1">
            {t.title && <p className="font-bold leading-6">{t.title}</p>}
            {t.description && <p className="mt-0.5 text-xs leading-5 opacity-90">{t.description}</p>}
          </div>
          <button onClick={() => dismiss(t.id)} aria-label="بستن" className="rounded p-0.5 opacity-70 hover:opacity-100">
            <X className="size-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
