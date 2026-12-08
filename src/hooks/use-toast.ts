'use client';

// ─── پیام ۲۷ (بازسازی): use-toast — نسخهٔ سبک و بدون وابستگی (سازگار با API استاندارد shadcn)
// مصرف کد موجود: const { toast } = useToast(); toast({ title, variant: 'destructive' })
import { useEffect, useState } from 'react';

export interface ToastItem {
  id: number;
  title?: string;
  description?: string;
  variant?: 'default' | 'destructive';
  open?: boolean;
}

type Listener = (toasts: ToastItem[]) => void;

let toasts: ToastItem[] = [];
let counter = 0;
const listeners = new Set<Listener>();
const timers = new Map<number, ReturnType<typeof setTimeout>>();

function emit() {
  for (const l of listeners) l([...toasts]);
}

function dismiss(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  const tm = timers.get(id);
  if (tm) {
    clearTimeout(tm);
    timers.delete(id);
  }
  emit();
}

export function toast(opts: Omit<ToastItem, 'id' | 'open'>) {
  const id = ++counter;
  toasts = [...toasts.slice(-4), { ...opts, id, open: true }];
  emit();
  timers.set(id, setTimeout(() => dismiss(id), 5000));
  return { id, dismiss: () => dismiss(id) };
}

export function useToast() {
  const [state, setState] = useState<ToastItem[]>(toasts);
  useEffect(() => {
    const l: Listener = (t) => setState(t);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  return {
    toasts: state,
    toast,
    dismiss: (id: number) => dismiss(id),
  };
}
