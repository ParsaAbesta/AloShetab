'use client';

// ─── کارت پرداخت مستقیم — لینک /pay/<token> ──────────────────────────────
// مبلغ و کد سفارش از توکن (سرور) می‌آید؛ درگاه انتخابی با چیپ‌ها عوض می‌شود
// (زرین‌پال | آیدی‌پی | شاپرک/شتاب) و چرخهٔ پرداخت با همان دیالوگ درگاه اصلی
// (GatewayDialog) اجرا می‌شود: کارت ← رمز دوم ← OTP ← رسید.
import { useEffect, useState } from 'react';
import { CheckCircle2, Landmark, Lock, ShieldCheck, Zap } from 'lucide-react';
import { toast } from 'sonner';
import GatewayDialog from '@/components/as/Gateway';
import type { Lang } from '@/components/as/i18n';

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const toFa = (v: string | number): string => String(v).replace(/[0-9]/g, (c) => FA_DIGITS[Number(c)]);
const money = (v: number): string => toFa(Math.round(v).toLocaleString('en-US'));

const GATEWAY_CHIPS = [
  { id: 'zarinpal', label: 'زرین‌پال', cls: 'border-purple-400/60 bg-purple-500/15 text-purple-300' },
  { id: 'idpay', label: 'آیدی‌پی', cls: 'border-sky-400/60 bg-sky-500/15 text-sky-300' },
  { id: 'shaparak', label: 'شاپرک/شتاب', cls: 'border-emerald-400/60 bg-emerald-500/15 text-emerald-300' },
] as const;

interface Props {
  code: string;
  mobile: string;
  amount: number;
  gateway: string;
  expiresAt: string;
  customerName: string;
}

export default function PayClient({ code, mobile, amount, gateway, expiresAt, customerName }: Props) {
  const [gw, setGw] = useState<string>(gateway);
  const [open, setOpen] = useState(false);
  const [rrn, setRrn] = useState<string | null>(null);
  const [pspCfg, setPspCfg] = useState<{ psp: string; pspTest: boolean } | null>(null);
  const [busyPsp, setBusyPsp] = useState(false);
  // پیام ۴۱ — اگر درگاه واقعی کانفیگ شده باشد، پرداخت با ریدایرکت واقعی انجام می‌شود
  useEffect(() => {
    fetch('/api/payments')
      .then((r) => r.json())
      .then((d) => { if (d?.ok && d?.psp) setPspCfg({ psp: d.psp, pspTest: !!d.pspTest }); })
      .catch(() => { /* fallback شبیه‌سازی */ });
  }, []);
  async function startRealGateway() {
    if (busyPsp) return;
    setBusyPsp(true);
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'gateway-start', code, mobile }),
      });
      const d = await res.json();
      if (!res.ok || !d.redirectUrl) throw new Error(d.message ?? 'آغاز پرداخت ناموفق بود');
      window.location.href = d.redirectUrl;
    } catch {
      // fallback به دیالوگ داخلی تا کاربر بلاتکلیف نماند
      setOpen(false);
      setTimeout(() => setOpen(true), 50);
      setBusyPsp(false);
    }
  }
  // شمارش معکوس فقط پس از mount — تا عدم‌تطابق hydration رخ ندهد
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setLeft(Math.max(0, new Date(expiresAt).getTime() - Date.now()));
    tick();
    const iv = setInterval(tick, 1000);
    return () => clearInterval(iv);
  }, [expiresAt]);

  const mm = left === null ? 0 : Math.floor(left / 60_000);
  const ss = left === null ? 0 : Math.floor((left % 60_000) / 1000);
  const expired = left !== null && left <= 0;
  const chip = GATEWAY_CHIPS.find((c) => c.id === gw) ?? GATEWAY_CHIPS[2];

  return (
    <div className="glass glass-card w-full max-w-md rounded-3xl border border-white/10 p-6 shadow-2xl">
      {/* سربرند */}
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/30 to-purple-500/30">
            <Zap className="h-5 w-5 text-emerald-400" />
          </div>
          <div>
            <p className="text-sm font-extrabold">چیزی‌نی</p>
            <p className="text-[10px] text-white/50">پرداخت مستقیم سفارش</p>
          </div>
        </div>
        <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${chip.cls}`}>{chip.label}</span>
      </div>

      {rrn ? (
        /* رسید موفق */
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="mb-1 text-lg font-extrabold">پرداخت با موفقیت انجام شد</h1>
          <p className="mb-4 text-sm text-white/60">مبلغ {money(amount)} تومان برای سفارش <span className="font-bold" dir="ltr">{code}</span> دریافت شد.</p>
          <div className="mb-5 rounded-2xl bg-white/5 p-3">
            <p className="text-xs text-white/50">شمارهٔ رسید (پیگیری بانکی)</p>
            <p className="ltr-num mt-1 text-lg font-extrabold tracking-widest" dir="ltr">{toFa(rrn)}</p>
          </div>
          <a
            href="/"
            className="neon-btn flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold"
          >
            بازگشت به سایت چیزی‌نی
          </a>
          <p className="mt-3 text-[11px] text-white/40">این صفحه دیگر نیاز به پرداخت ندارد — رسید در پنل چیزی‌نی ثبت شد.</p>
        </div>
      ) : (
        <>
          {/* مبلغ */}
          <div className="mb-4 rounded-2xl border border-emerald-400/20 bg-emerald-500/10 p-4 text-center">
            <p className="text-xs text-white/60">مبلغ قابل پرداخت</p>
            <p className="ltr-num mt-1 text-2xl font-black text-emerald-300" dir="ltr">
              {money(amount)} <span className="text-sm font-bold">تومان</span>
            </p>
            <p className="mt-2 text-[11px] text-white/50">
              سفارش <span className="font-bold" dir="ltr">{code}</span>
              {customerName ? <> — {customerName}</> : null}
            </p>
          </div>

          {/* انتخاب درگاه */}
          <p className="mb-2 text-xs font-bold text-white/70">انتخاب درگاه پرداخت</p>
          <div className="mb-4 grid grid-cols-3 gap-2">
            {GATEWAY_CHIPS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setGw(c.id)}
                className={`rounded-xl border px-2 py-2.5 text-xs font-bold transition-colors ${
                  gw === c.id
                    ? c.cls
                    : 'border-white/10 bg-white/5 text-white/60 hover:bg-white/10'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* شمارش معکوس اعتبار لینک */}
          <div className={`mb-4 flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold ${expired ? 'bg-red-500/10 text-red-400' : 'bg-white/5 text-white/60'}`}>
            <Landmark className="h-3.5 w-3.5" />
            {expired ? (
              <span>اعتبار لینک به پایان رسیده — برای لینک جدید با پشتیبانی تماس بگیرید</span>
            ) : (
              <span>
                اعتبار لینک: <span className="ltr-num font-extrabold" dir="ltr">{left === null ? '—:—' : `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`}</span>
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={expired || busyPsp}
            onClick={() => {
              if (pspCfg) {
                startRealGateway();
                return;
              }
              setOpen(false);
              setTimeout(() => setOpen(true), 50);
            }}
            className="neon-btn flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-extrabold disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ShieldCheck className="h-4 w-4" />
            {busyPsp ? 'در حال انتقال به درگاه…' : `پرداخت امن ${money(amount)} تومان`}
          </button>

          <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[10px] leading-4 text-white/40">
            <Lock className="h-3 w-3" />
            اطلاعات کارت شما نزد چیزی‌نی ذخیره نمی‌شود — پرداخت در محیط امن بانکی انجام می‌گیرد.
          </p>
        </>
      )}

      {/* دیالوگ درگاه (شبکهٔ شاپرک/شتاب) */}
      <GatewayDialog
        open={open && !expired}
        onOpenChange={setOpen}
        code={code}
        mobile={mobile}
        amount={amount}
        lang={'fa' as Lang}
        onSuccess={(r) => {
          setOpen(false);
          setRrn(r);
          toast.success('پرداخت با موفقیت انجام شد');
        }}
      />
    </div>
  );
}
