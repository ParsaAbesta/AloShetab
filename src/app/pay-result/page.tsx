import Link from 'next/link';

export const dynamic = 'force-dynamic';

// ─── پیام ۴۱ — صفحهٔ رسید پرداخت واقعی (پس از callback درگاه PSP) ───────────
// /pay-result?status=ok|fail&code=…&rrn=…&psp=zibal|zarinpal&test=0|1
// سبک همان هویت چیزی‌نی؛ بدون وابستگی به JS سمت کلاینت.
export default async function PayResultPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const status = (sp.status as string) === 'ok' ? 'ok' : 'fail';
  const code = typeof sp.code === 'string' ? sp.code : '';
  const rrn = typeof sp.rrn === 'string' ? sp.rrn : '';
  const psp = typeof sp.psp === 'string' ? sp.psp : '';
  const isTest = sp.test === '1';
  const pspName = psp === 'zarinpal' ? 'زرین‌پال' : psp === 'zibal' ? 'زibal' : 'درگاه پرداخت';

  const label = status === 'ok'
    ? `پرداخت با موفقیت از ${pspName} انجام شد`
    : 'پرداخت ناموفق بود یا لغو شد';

  return (
    <div dir="rtl" lang="fa" className="flex min-h-screen flex-col items-center justify-center bg-[#0b1512] bg-[radial-gradient(48rem_48rem_at_85%_-10%,rgba(168,85,247,0.16),transparent_70%),radial-gradient(50rem_36rem_at_5%_-12%,rgba(57,255,20,0.10),transparent_72%)] px-4 text-white">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur">
        <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full text-3xl font-black ${status === 'ok' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
          {status === 'ok' ? '✓' : '✕'}
        </div>
        <h1 className="mt-4 text-center text-lg font-extrabold">{label}</h1>
        {status === 'ok' ? (
          <p className="mt-1 text-center text-sm text-white/70">
            سفارش شما پرداخت شد و در صف بررسی کارشناس‌ها قرار گرفت.
          </p>
        ) : (
          <p className="mt-1 text-center text-sm text-white/70">
            مبلغی از حساب شما کسر نشده است. می‌توانید دوباره تلاش کنید یا از کارت‌به‌کارت استفاده کنید.
          </p>
        )}

        <div className="mt-5 space-y-2 rounded-2xl bg-black/25 p-4 text-sm">
          {code ? (
            <p className="flex items-center justify-between gap-2">
              <span className="text-white/60">کد سفارش</span>
              <b className="ltr-num font-bold" dir="ltr">{code}</b>
            </p>
          ) : null}
          {status === 'ok' && rrn ? (
            <p className="flex items-center justify-between gap-2">
              <span className="text-white/60">شمارهٔ رسید بانکی</span>
              <b className="ltr-num font-bold" dir="ltr">{rrn}</b>
            </p>
          ) : null}
          <p className="flex items-center justify-between gap-2">
            <span className="text-white/60">درگاه</span>
            <b className="font-bold">{pspName}{isTest ? ' — حالت آزمایشی' : ''}</b>
          </p>
        </div>

        {status === 'ok' && code ? (
          <p className="mt-4 rounded-xl bg-emerald-500/10 px-4 py-3 text-center text-xs leading-6 text-emerald-200">
            پیگیری سفارش: در سایت با کد سفارش + شمارهٔ موبایل — بخش «پیگیری سفارش‌ها»
          </p>
        ) : null}

        <div className="mt-6 flex flex-col gap-2">
          <Link
            href="/?view=home"
            className="rounded-xl bg-emerald-500 px-4 py-3 text-center text-sm font-extrabold text-black transition hover:bg-emerald-400"
          >
            بازگشت به چیزی‌نی
          </Link>
          <Link
            href="/track"
            className="rounded-xl border border-white/15 px-4 py-3 text-center text-sm font-bold text-white/80 transition hover:bg-white/5"
          >
            پیگیری سفارش‌ها
          </Link>
        </div>
        <p className="mt-4 text-center text-[10px] text-white/40">
          هرچی واسه شما مسئله‌است…، واس ما چیزی‌نی — www.chizini.ir
        </p>
      </div>
    </div>
  );
}
