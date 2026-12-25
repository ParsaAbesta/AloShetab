'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Lang } from './i18n';

export type View = 'home' | 'services' | 'sg' | 'products' | 'own' | 'market' | 'invest' | 'fund' | 'order' | 'track' | 'help' | 'contact' | 'join' | 'admin' | 'hamkar';

export interface CartItem {
  key: string;
  qty: number;
  details?: string[]; // شناسهٔ ریز جزئیات انتخاب‌شده (پیام ۱۰)
}

export interface LastOrderInfo {
  code: string;
  total: number;
  rrn?: string;
  method?: 'GATEWAY' | 'CARD_TRANSFER';
  needsExpertise?: boolean;
  mode: 'ONSITE' | 'REMOTE';
  createdAt: string;
}

interface AsState {
  lang: Lang;
  view: View;
  edition: 'IRAN' | 'WORLD'; // نسخهٔ کاتالوگ: ایران v1 یا جهانی v2.0
  cart: CartItem[];
  miscNotes: string;
  lastOrder: LastOrderInfo | null;
  trackPrefill: string | null;
  // پیام ۳۵: انتقال عبارت جستجوی سراسری به میز خدمات — کلیک روی نتیجه، کاربر را از جستجو «بیرون نمی‌پرد»؛
  // عبارت همراهش به جستجوی میز خدمات منتقل می‌شود و همان‌جا نتایجش را می‌بیند.
  pendingSearch: string | null;
  setLang: (l: Lang) => void;
  /** پیام ۴۰ — mode پیش‌فرض push است (ورودی تاریخچهٔ جدید)؛ replace برای بازسازی‌های اولیهٔ mount */
  setView: (v: View, mode?: 'push' | 'replace') => void;
  setEdition: (e: 'IRAN' | 'WORLD') => void;
  setPendingSearch: (q: string | null) => void;
  addToCart: (key: string, details?: string[]) => void;
  removeFromCart: (key: string) => void;
  setQty: (key: string, qty: number) => void;
  setCartDetails: (key: string, details: string[]) => void;
  clearCart: () => void;
  setMiscNotes: (s: string) => void;
  setLastOrder: (o: LastOrderInfo | null) => void;
  setTrackPrefill: (code: string | null) => void;
}

export const useAs = create<AsState>()(
  persist(
    (set) => ({
      lang: 'fa',
      view: 'home',
      edition: 'IRAN',
      cart: [],
      miscNotes: '',
      lastOrder: null,
      trackPrefill: null,
      pendingSearch: null,
      setLang: (lang) => set({ lang }),
      // پیام ۴۰ — باگ «برگشت به صفحه قبل»: تا امروز کل اپ یک SPA با viewهای state-based بود و
      // تاریخچهٔ مرورگر/WebView هرگز پر نمی‌شد؛ نتیجه: دکمهٔ برگشت به‌جای نمای قبلی، به‌کلی از
      // اپ/سایت خارج می‌شد. حالا هر تغییر نما یک ورودی تاریخچهٔ واقعی (pushState) می‌سازد و
      // popstate در App.tsx همان نما را بازیابی می‌کند — برگشت = صفحهٔ قبل، نه خروج.
      setView: (view, mode) => {
        set({ view });
        try {
          if (typeof window === 'undefined') return;
          const url = `${window.location.pathname}${window.location.search}#${view}`;
          const st = window.history.state as { cnView?: string } | null;
          if (mode === 'replace') window.history.replaceState({ cnView: view }, '', url);
          else if (st?.cnView !== view) window.history.pushState({ cnView: view }, '', url);
        } catch { /* noop */ }
      },
      setEdition: (edition) => set({ edition }),
      setPendingSearch: (pendingSearch) => set({ pendingSearch }),
      addToCart: (key, details) =>
        set((s) => {
          const ex = s.cart.find((c) => c.key === key);
          if (ex) return { cart: s.cart.map((c) => (c.key === key ? { ...c, qty: Math.min(99, c.qty + 1), details: details ?? c.details } : c)) };
          return { cart: [...s.cart, { key, qty: 1, details: details?.length ? details : undefined }] };
        }),
      removeFromCart: (key) => set((s) => ({ cart: s.cart.filter((c) => c.key !== key) })),
      setQty: (key, qty) =>
        set((s) => ({
          cart: qty <= 0 ? s.cart.filter((c) => c.key !== key) : s.cart.map((c) => (c.key === key ? { ...c, qty: Math.min(99, qty) } : c)),
        })),
      setCartDetails: (key, details) =>
        set((s) => ({ cart: s.cart.map((c) => (c.key === key ? { ...c, details: details.length ? details : undefined } : c)) })),
      clearCart: () => set({ cart: [], miscNotes: '' }),
      setMiscNotes: (miscNotes) => set({ miscNotes }),
      setLastOrder: (lastOrder) => set({ lastOrder }),
      setTrackPrefill: (trackPrefill) => set({ trackPrefill }),
    }),
    {
      name: 'chizini-state',
      partialize: (s) => ({ lang: s.lang, edition: s.edition, cart: s.cart, miscNotes: s.miscNotes }),
    }
  )
);
