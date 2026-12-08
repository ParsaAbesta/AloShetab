import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// ─── پیام ۲۷ (بازسازی): ابزار merge کلاس‌های Tailwind (استاندارد shadcn/ui)
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
