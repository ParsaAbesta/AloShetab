import Link from 'next/link';
import { AlertTriangle, Ban, CheckCircle2, Clock, Landmark } from 'lucide-react';

export interface PayState {
  kind: 'error' | 'paid';
  title: string;
  message: string;
  rrn?: string | null;
  paidAt?: string | null;
  amount?: number;
}

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const toFa = (v: string | number): string => String(v).replace(/[0-9]/g, (c) => FA_DIGITS[Number(c)]);
const money = (v: number): string => toFa(Math.round(v).toLocaleString('en-US'));

/** کارت وضعیت (خطا / قبلاً پرداخت‌شده) — خارج از مسیر درگاه */
export default function PayStateCard({ state }: { state: PayState }) {
  const paid = state.kind === 'paid';
  return (
    <div className="glass glass-card w-full max-w-md rounded-3xl border border-white/10 p-6 text-center shadow-2xl">
      <div className="mb-4 flex justify-center">
        <div
          className={`flex h-16 w-16 items-center justify-center rounded-2xl ${
            paid ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400'
          }`}
        >
          {paid ? <CheckCircle2 className="h-8 w-8" /> : <AlertTriangle className="h-8 w-8" />}
        </div>
      </div>
      <h1 className="mb-2 text-lg font-extrabold">{state.title}</h1>
      <p className="mb-4 text-sm leading-6 text-white/70">{state.message}</p>

      {paid && state.rrn && (
        <div className="mb-3 rounded-2xl bg-white/5 p-3 text-sm">
          <p className="text-white/60">شمارهٔ رسید</p>
          <p className="ltr-num mt-1 font-extrabold tracking-widest" dir="ltr">{toFa(state.rrn)}</p>
          {state.paidAt && (
            <p className="mt-1 text-xs text-white/50">تاریخ پرداخت: {state.paidAt}</p>
          )}
          {typeof state.amount === 'number' && state.amount > 0 && (
            <p className="mt-1 text-xs text-white/50">مبلغ: {money(state.amount)} تومان</p>
          )}
        </div>
      )}

      <div className="mt-5 flex flex-col gap-2">
        <Link
          href="/"
          className="neon-btn flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold"
        >
          {paid ? <Landmark className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
          بازگشت به سایت چیزی‌نی
        </Link>
        <p className="flex items-center justify-center gap-1.5 text-[11px] text-white/40">
          <Ban className="h-3 w-3" />
          پشتیبانی: از صفحهٔ «تماس با ما» در سایت اصلی
        </p>
      </div>
    </div>
  );
}
