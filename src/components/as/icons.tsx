'use client';

// ─── پیام ۲۷ (بازسازی): ماژول آیکون‌های مشترک — برون‌سپاری lucide-react + آیکون سفارشی
// مصرف‌کننده: Catalog.tsx — BadgeCheck, CircleDollarSign, HandHeart, Share2, Minus, Plus,
// BookOpen, ShoppingCart, Loader2, RemoteCorner, Search, Sparkles
export {
  BadgeCheck,
  CircleDollarSign,
  HandHeart,
  Share2,
  Minus,
  Plus,
  BookOpen,
  ShoppingCart,
  Loader2,
  Search,
  Sparkles,
} from 'lucide-react';
import type { SVGProps } from 'react';

/** نشان «قابل انجام از راه دور» — گوشهٔ کارت خدمت (طرح سفارشی پروژه) */
export function RemoteCorner(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      width="1em"
      height="1em"
      aria-hidden
      {...props}
    >
      {/* مانیتور کوچک با موج وای‌فای — نماد انجام از راه دور */}
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8" />
      <path d="M12 16v4" />
      <path d="M9.5 10.5a3.5 3.5 0 0 1 5 0" />
      <circle cx="12" cy="12.4" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}
