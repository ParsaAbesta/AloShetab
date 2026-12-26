'use client';

// ─── پیام ۴۱ — تست درگاه واقعی: ریدایرکت به PSP + callback با verify سمت سرور ──
// قرارداد API جدید: POST /api/pay-test {action:'start'} → {redirectUrl} → ریدایرکت
// به درگاه واقعی → GET /api/pay-test/callback → verify → ریدایرکت به همین صفحه با
// پارامترهای ?pay=ok|fail&rrn=…&pid=…&psp=…&test=… — نتیجه فقط از verify PSP.
// (چرخهٔ شبیه‌سازی کارت/رمز/OTP حذف شد — به درخواست مالک، حتی اپ تست از درگاه واقعی عبور می‌کند.)
import { useCallback, useEffect, useState } from 'react';
import { Landmark, Loader2, ShieldCheck, Check, Zap, ArrowRight } from 'lucide-react';

const AMOUNT = 1000;

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const toFa = (v: string | number): string => String(v).replace(/[0-9]/g, (c) => FA_DIGITS[Number(c)]);
const money = (v: number): string => toFa(Math.round(v).toLocaleString('en-US'));

type Phase = 'idle' | 'redirecting' | 'done' | 'failed';

interface UrlResult {
  pay: 'ok' | 'fail';
  rrn: string;
  pid: string;
  psp: string;
  isTest: boolean;
  reason: string;
}

function readUrlResult(): UrlResult | null {
  if (typeof window === 'undefined') return null;
  const sp = new URLSearchParams(window.location.search);
  const pay = sp.get('pay');
  if (pay !== 'ok' && pay !== 'fail') return null;
  return {
    pay,
    rrn: sp.get('rrn') ?? '',
    pid: sp.get('pid') ?? '',
    psp: sp.get('psp') ?? '',
    isTest: sp.get('test') === '1',
    reason: sp.get('reason') ?? '',
  };
}

const pspName = (p: string): string => (p === 'zarinpal' ? 'زرین‌پال' : p === 'zibal' ? 'زibal' : 'درگاه پرداخت');

export default function PayTestClient() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [pid, setPid] = useState<string | null>(null);
  const [urlResult, setUrlResult] = useState<UrlResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // نتیجهٔ callback درگاه در پارامترهای URL است — یک‌بار می‌خوانیم و تمیز می‌کنیم
  useEffect(() => {
    const r = readUrlResult();
    if (r) {
      setUrlResult(r);
      setPid(r.pid || null);
      setPhase(r.pay === 'ok' ? 'done' : 'failed');
      // پارامترها از URL پاک می‌شوند تا رفرش دوباره نتیجه نسازد (تاریخ مرورگر می‌ماند)
      window.history.replaceState(null, '', '/pay-test');
    }
  }, []);

  const reset = useCallback(() => {
    setPhase('idle');
    setPid(null);
    setUrlResult(null);
    setError(null);
  }, []);

  function goBack() {
    if (window.history.length > 1) window.history.back();
    else window.location.href = '/';
  }

  async function startPayment() {
    setBusy(true);
    setError(null);
    setPhase('redirecting');
    try {
      const res = await fetch('/api/pay-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'start' }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.message ?? 'خطا در آغاز تراکنش آزمایشی');
      setPid(d.testPay ?? null);
      // ریدایرکت واقعی به درگاه پرداخت (zibal/zarinpal)
      window.location.href = d.redirectUrl;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطای شبکه');
      setPhase('idle');
      setBusy(false);
    }
  }

  const resultPspName = urlResult ? pspName(urlResult.psp) : 'درگاه پرداخت';

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 py-10">
      {/* سربرگ برند + دکمهٔ بازگشت */}
      <header className="mb-6 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <span className="neon-border-green glass flex h-11 w-11 items-center justify-center rounded-2xl text-[#39FF14]">
            <Zap className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-lg font-extrabold leading-6">تست درگاه واقعی — {money(AMOUNT)} تومان</h1>
            <p className="text-[11px] text-white/60">ChiziNi — درگاه پرداخت واقعی (PSP)</p>
          </div>
        </div>
        <button
          onClick={goBack}
          className="glass flex items-center gap-1 rounded-xl border border-white/15 px-3 py-2 text-xs font-bold text-white/80 hover:bg-white/5"
          aria-label="بازگشت"
        >
          <ArrowRight className="h-4 w-4" />
          بازگشت
        </button>
      </header>

      {/* کارت شیشه‌ای اصلی */}
      <section className="glass glass-card p-5">
        <div className="mb-4 rounded-xl bg-white/5 p-3 text-[11px] leading-6 text-white/70">
          این صفحه فقط برای <b className="text-white">آزمایش فنی درگاه واقعی</b> است. با زدن دکمهٔ زیر به درگاه پرداخت
          واقعی (zibal/zarinpal) منتقل می‌شوید، پرداخت را همان‌جا انجام می‌دهید و نتیجه با استعلام سمت سرور (verify)
          در همین صفحه نمایش داده می‌شود. مبلغ ثابت {money(AMOUNT)} تومان است و هیچ سفارشی ثبت نمی‌شود.
        </div>

        {phase === 'idle' && (
          <div className="flex flex-col items-center gap-4 py-4">
            <p className="text-center text-sm leading-7 text-white/80">
              دکمهٔ زیر یک تراکنش آزمایشی {money(AMOUNT)} تومانی می‌سازد و شما را به <b>درگاه واقعی</b> می‌برد —
              همان مسیری که سفارش‌های اصلی طی می‌کنند.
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

        {phase === 'redirecting' && (
          <div className="flex flex-col items-center gap-3 py-10">
            <Loader2 className="h-9 w-9 animate-spin text-[#39FF14]" />
            <p className="text-sm font-semibold text-white/80">در حال انتقال به درگاه پرداخت واقعی…</p>
            <p className="text-xs text-white/50">اگر انتقال خودکار انجام نشد، صفحه را رفرش کنید.</p>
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
                <p className="text-xs text-white/60">پاسخ قطعی استعلام درگاه ({resultPspName}{urlResult?.isTest ? ' — حالت آزمایشی' : ''}):</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 py-2 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-red-500/15 text-red-300">
                  <Landmark className="h-6 w-6" />
                </span>
                <p className="text-sm font-extrabold text-red-300">تراکنش آزمایشی ناموفق بود</p>
                {urlResult?.reason && <p className="text-xs text-white/70">دلیل فنی: {urlResult.reason}</p>}
                {error && <p className="text-xs text-white/70">{error}</p>}
              </div>
            )}
            <div className="w-full rounded-xl bg-white/5 p-3 text-xs leading-6">
              <p className="flex justify-between"><span className="text-white/60">مبلغ:</span><b className="ltr-num" dir="ltr">{money(AMOUNT)} تومان</b></p>
              <p className="flex justify-between"><span className="text-white/60">وضعیت:</span><b className={phase === 'done' ? 'neon-green' : 'text-red-300'}>{phase === 'done' ? 'SUCCESS' : 'FAILED'}</b></p>
              <p className="flex justify-between"><span className="text-white/60">درگاه:</span><b>{resultPspName}{urlResult?.isTest ? ' (آزمایشی)' : ''}</b></p>
              <p className="flex justify-between"><span className="text-white/60">شناسهٔ تراکنش:</span><b className="ltr-num" dir="ltr">{pid ?? '—'}</b></p>
              {phase === 'done' && (
                <p className="flex justify-between"><span className="text-white/60">رسید بانکی (RRN):</span><b className="ltr-num neon-green" dir="ltr">{urlResult?.rrn || '—'}</b></p>
              )}
            </div>
            <button onClick={reset} className="neon-btn w-full rounded-xl py-3 text-sm font-extrabold">
              تراکنش آزمایشی جدید
            </button>
          </div>
        )}
      </section>

      <footer className="mt-6 text-center text-[11px] leading-6 text-white/40">
        ChiziNi — این مسیر صرفاً برای تست یکپارچگی درگاه واقعی است و در نتایج جستجو نمایان نمی‌شود.
      </footer>
    </main>
  );
}
