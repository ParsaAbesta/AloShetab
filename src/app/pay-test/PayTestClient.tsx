'use client';

// ─── فرم کلاینتی تست درگاه — چرخهٔ کامل شبیه‌سازی‌شدهٔ شاپرک/شتاب ───────────
// قرارداد API: POST /api/pay-test — init → gateway-confirm → gateway-fail
// (همان قواعد /api/payments؛ بدون نوشتن در دیتابیس و بدون سفارش واقعی)
import { useCallback, useEffect, useRef, useState } from 'react';
import { Landmark, Loader2, ShieldCheck, Check, Zap } from 'lucide-react';

const AMOUNT = 1000;

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const toFa = (v: string | number): string => String(v).replace(/[0-9]/g, (c) => FA_DIGITS[Number(c)]);
const money = (v: number): string => toFa(Math.round(v).toLocaleString('en-US'));

type Phase = 'idle' | 'card' | 'pin' | 'otp' | 'processing' | 'done' | 'failed';

function formatCard(v: string): string {
  return v.slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1-');
}

export default function PayTestClient() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const [card, setCard] = useState('');
  const [exp, setExp] = useState('');
  const [cvv, setCvv] = useState('');
  const [pin2, setPin2] = useState('');
  const [otp, setOtp] = useState('');
  const [rrn, setRrn] = useState<string | null>(null);
  const [cardMask, setCardMask] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const otpRef = useRef<HTMLInputElement>(null);

  const cardDigits = card.replace(/\D/g, '');
  const cardValid = cardDigits.length === 16;
  const expValid = /^\d{2}\/?\d{2}$/.test(exp.replace(/\s/g, ''));
  const cvvValid = /^\d{3,4}$/.test(cvv);

  const reset = useCallback(() => {
    setPhase('idle');
    setPaymentId(null);
    setCard('');
    setExp('');
    setCvv('');
    setPin2('');
    setOtp('');
    setRrn(null);
    setCardMask(null);
    setError(null);
  }, []);

  useEffect(() => {
    if (phase === 'otp') otpRef.current?.focus();
  }, [phase]);

  async function startPayment() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/pay-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'init' }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.message ?? 'خطا در آغاز تراکنش آزمایشی');
      setPaymentId(d.paymentId);
      setPhase('card');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطای شبکه');
    } finally {
      setBusy(false);
    }
  }

  async function confirmPayment() {
    if (!paymentId || !otp.trim()) return;
    setBusy(true);
    setPhase('processing');
    try {
      // شبیه‌سازی تأخیر شبکهٔ شاپرک — همان UX درگاه اصلی
      await new Promise((r) => setTimeout(r, 1200));
      const res = await fetch('/api/pay-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'gateway-confirm', paymentId, cardNumber: cardDigits, pin2, otp }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.message ?? 'پرداخت آزمایشی ناموفق بود');
      setRrn(d.rrn);
      setCardMask(d.cardMask ?? null);
      setPhase('done');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'پرداخت آزمایشی ناموفق بود');
      await fetch('/api/pay-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'gateway-fail', paymentId }),
      }).catch(() => {});
      setPhase('failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 py-10">
      {/* سربرگ برند */}
      <header className="mb-6 flex items-center gap-2.5">
        <span className="neon-border-green glass flex h-11 w-11 items-center justify-center rounded-2xl text-[#39FF14]">
          <Zap className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-lg font-extrabold leading-6">تست درگاه پرداخت — {money(AMOUNT)} تومان</h1>
          <p className="text-[11px] text-white/60">ChiziNi — شبیه‌سازی‌شدهٔ شاپرک/شتاب</p>
        </div>
      </header>

      {/* کارت شیشه‌ای اصلی */}
      <section className="glass glass-card p-5">
        <div className="mb-4 rounded-xl bg-white/5 p-3 text-[11px] leading-6 text-white/70">
          این صفحه فقط برای <b className="text-white">آزمایش فنی درگاه</b> است. مبلغ ثابت {money(AMOUNT)} تومان است و هیچ سفارش واقعی ثبت نمی‌شود؛
          دادهٔ کارت ذخیره نمی‌شود و فقط ماسک کارت و شمارهٔ رسید نمایش داده می‌شود.
        </div>

        {phase === 'idle' && (
          <div className="flex flex-col items-center gap-4 py-4">
            <p className="text-center text-sm leading-7 text-white/80">
              دکمهٔ زیر یک تراکنش آزمایشی {money(AMOUNT)} تومانی می‌سازد و چرخهٔ کامل کارت ← رمز دوم ← OTP را همانند درگاه اصلی اجرا می‌کند.
            </p>
            <button
              onClick={startPayment}
              disabled={busy}
              className="neon-btn glass-card flex h-14 w-full items-center justify-center gap-2 rounded-2xl text-base font-extrabold disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <ShieldCheck className="h-5 w-5" />}
              پرداخت آزمایشی {money(AMOUNT)} تومان
            </button>
            {error && <p className="w-full rounded-lg bg-red-500/15 px-3 py-2 text-center text-xs font-bold text-red-300">{error}</p>}
          </div>
        )}

        {phase === 'card' && (
          <div className="space-y-3" dir="ltr">
            <div className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2 text-xs" dir="rtl">
              <span className="text-white/60">پذیرنده:</span>
              <span className="font-bold">چیزی‌نی (آزمایشی)</span>
              <span className="ms-auto text-white/60">مبلغ:</span>
              <b className="ltr-num" dir="ltr">{money(AMOUNT)} تومان</b>
            </div>
            <label className="block text-xs text-white/60" dir="rtl">شمارهٔ کارت</label>
            <input
              dir="ltr" inputMode="numeric" autoFocus
              className="neon-search w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-center font-bold tracking-widest text-white"
              placeholder="####-####-####-####"
              value={formatCard(card)}
              onChange={(e) => setCard(e.target.value.replace(/\D/g, ''))}
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                dir="ltr" inputMode="numeric" placeholder="MM/YY" maxLength={5}
                className="neon-search w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-center text-white"
                value={exp}
                onChange={(e) => {
                  let v = e.target.value.replace(/\D/g, '').slice(0, 4);
                  if (v.length > 2) v = v.slice(0, 2) + '/' + v.slice(2);
                  setExp(v);
                }}
              />
              <input
                dir="ltr" inputMode="numeric" placeholder="CVV2" maxLength={4} type="password"
                className="neon-search w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-center text-white"
                value={cvv}
                onChange={(e) => setCvv(e.target.value.replace(/\D/g, ''))}
              />
            </div>
            <button
              onClick={() => setPhase('pin')}
              disabled={!cardValid || !expValid || !cvvValid}
              className="neon-btn w-full rounded-xl py-3 text-sm font-extrabold disabled:opacity-40"
            >
              <ShieldCheck className="me-1.5 inline h-4 w-4" />
              ادامه
            </button>
          </div>
        )}

        {phase === 'pin' && (
          <div className="space-y-3">
            <div className="rounded-xl bg-white/5 px-3 py-2 text-center font-bold tracking-widest" dir="ltr">{formatCard(card)}</div>
            <label className="block text-xs text-white/60">رمز دوم (PIN2)</label>
            <input
              dir="ltr" type="password" inputMode="numeric" maxLength={12} autoFocus
              className="neon-search w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-center tracking-widest text-white"
              value={pin2}
              onChange={(e) => setPin2(e.target.value.replace(/\D/g, ''))}
            />
            <button onClick={() => setPhase('otp')} disabled={pin2.trim().length < 4} className="neon-btn w-full rounded-xl py-3 text-sm font-extrabold disabled:opacity-40">
              تأیید و ادامه
            </button>
            <button onClick={() => setPhase('card')} className="w-full rounded-xl py-2 text-xs text-white/60 hover:text-white">
              بازگشت
            </button>
          </div>
        )}

        {phase === 'otp' && (
          <div className="space-y-3">
            <p className="rounded-lg bg-amber-500/10 px-3 py-2 text-center text-xs font-semibold text-amber-300" dir="rtl">
              کد یک‌بارمصرف آزمایشی را وارد کنید (۴ تا ۸ رقم — شبیه‌سازی)
            </p>
            <input
              ref={otpRef} dir="ltr" inputMode="numeric" maxLength={8}
              className="neon-search w-full rounded-xl border border-white/15 bg-white/5 px-3 py-3 text-center text-lg font-bold tracking-[0.4em] text-white"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
            />
            <button onClick={confirmPayment} disabled={busy || otp.trim().length < 4} className="neon-btn w-full rounded-xl py-3 text-sm font-extrabold disabled:opacity-40">
              <Check className="me-1.5 inline h-4 w-4" />
              پرداخت و دریافت رسید
            </button>
            <button onClick={() => setPhase('pin')} className="w-full rounded-xl py-2 text-xs text-white/60 hover:text-white">
              بازگشت
            </button>
          </div>
        )}

        {phase === 'processing' && (
          <div className="flex flex-col items-center gap-3 py-10">
            <Loader2 className="h-9 w-9 animate-spin text-[#39FF14]" />
            <p className="text-sm font-semibold text-white/80">در حال پردازش تراکنش آزمایشی…</p>
          </div>
        )}

        {(phase === 'done' || phase === 'failed') && (
          <div className="space-y-3">
            {phase === 'done' ? (
              <div className="flex flex-col items-center gap-2 py-2 text-center">
                <span className="neon-border-green flex h-12 w-12 items-center justify-center rounded-full bg-[#39FF14]/10 text-[#39FF14]">
                  <Check className="h-6 w-6" />
                </span>
                <p className="text-sm font-extrabold">تراکنش آزمایشی موفق</p>
                <p className="text-xs text-white/60">پاسخ درگاه (شبیه‌سازی‌شدهٔ شاپرک/شتاب):</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 py-2 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-red-500/15 text-red-300">
                  <Landmark className="h-6 w-6" />
                </span>
                <p className="text-sm font-extrabold text-red-300">تراکنش آزمایشی ناموفق بود</p>
                {error && <p className="text-xs text-white/70">{error}</p>}
              </div>
            )}
            <div className="w-full rounded-xl bg-white/5 p-3 text-xs leading-6">
              <p className="flex justify-between"><span className="text-white/60">مبلغ:</span><b className="ltr-num" dir="ltr">{money(AMOUNT)} تومان</b></p>
              <p className="flex justify-between"><span className="text-white/60">وضعیت:</span><b className={phase === 'done' ? 'neon-green' : 'text-red-300'}>{phase === 'done' ? 'SUCCESS' : 'FAILED'}</b></p>
              <p className="flex justify-between"><span className="text-white/60">شناسهٔ تراکنش:</span><b className="ltr-num" dir="ltr">{paymentId ?? '—'}</b></p>
              {phase === 'done' && (
                <>
                  <p className="flex justify-between"><span className="text-white/60">رسید (RRN):</span><b className="ltr-num neon-green" dir="ltr">{rrn}</b></p>
                  <p className="flex justify-between"><span className="text-white/60">کارت:</span><b className="ltr-num" dir="ltr">{cardMask ?? '—'}</b></p>
                </>
              )}
            </div>
            <button onClick={reset} className="neon-btn w-full rounded-xl py-3 text-sm font-extrabold">
              تراکنش آزمایشی جدید
            </button>
          </div>
        )}
      </section>

      <footer className="mt-6 text-center text-[11px] leading-6 text-white/40">
        ChiziNi — این مسیر صرفاً برای تست یکپارچگی درگاه است و در نتایج جستجو نمایان نمی‌شود.
      </footer>
    </main>
  );
}
