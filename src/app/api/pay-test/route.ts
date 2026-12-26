import { NextResponse } from 'next/server';
import { pspConfig, pspStart, pspVerify, pspLabel } from '@/lib/psp';

export const dynamic = 'force-dynamic';

// ─── تست درگاه پرداخت واقعی — ۱٬۰۰۰ تومان (پیام ۴۱ — پلن مالی ۲٫۱) ──────────
// به درخواست مالک، اپلیکیشن تست درگاه هم از «درگاه واقعی» عبور می‌کند:
//   action=start  → ساخت تراکنش آزمایشی + ریدایرکت به درگاه PSP (zibal/zarinpal)
//   GET callback  → verify سمت سرور + ریدایرکت به /pay-test?pay=ok|fail&rrn=…
//   action=status → پیگیری وضعیت با testPay
// مبلغ ثابت آزمایشی ۱٬۰۰۰ تومان است؛ با مرچنت آزمایشی پیش‌فرض «zibal» چرخهٔ
// واقعی درگاه (request/start/callback/verify) بدون واریز واقعی طی می‌شود و
// با مرچنت مالک در env، همان مسیر مالیِ واقعی می‌شود. رجیستری درون‌حافظه فقط
// برای سقف/آمار است — مرجع قطعی وضعیت، verify سمت PSP است.

const TEST_AMOUNT = 1000; // تومان — فقط مبلغ آزمایشی
const MAX_PENDING = 50; // سقف تراکنش‌های هم‌زمان آزمایشی
const TTL_MS = 30 * 60 * 1000; // نیم‌ساعت عمر هر تراکنش آزمایشی

interface TestPayment {
  id: string;
  amount: number;
  status: 'PENDING' | 'SUCCESS' | 'FAILED';
  rrn?: string;
  createdAt: number;
  confirmedAt?: number;
}

const registry = new Map<string, TestPayment>();

function sweep() {
  const now = Date.now();
  for (const [k, v] of registry) {
    if (now - v.createdAt > TTL_MS) registry.delete(k);
  }
}

function newId(): string {
  return `TESTPAY-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
}

function originOf(req: Request): string {
  const proto = req.headers.get('x-forwarded-proto') || 'https';
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  return host ? `${proto}://${host}` : new URL(req.url).origin;
}

/** GET /api/pay-test/callback?testPay=…&trackId=… — verify قطعی و ریدایرکت به صفحهٔ تست */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const testPay = (u.searchParams.get('testPay') || '').trim();
  const token = (u.searchParams.get('trackId') || u.searchParams.get('Authority') || '').trim();
  const base = originOf(req);
  const back = (pay: 'ok' | 'fail', extra: Record<string, string>) =>
    NextResponse.redirect(`${base}/pay-test?pay=${pay}&${new URLSearchParams(extra).toString()}`, { status: 302 });

  const cfg = pspConfig();
  if (!cfg) return back('fail', { reason: 'PSP_NOT_CONFIGURED' });
  const p = testPay ? registry.get(testPay) : undefined;
  if (!p) return back('fail', { reason: 'NOT_FOUND' });
  if (p.status === 'SUCCESS') {
    return back('ok', { rrn: p.rrn ?? '', pid: p.id, psp: cfg.provider, test: cfg.isTest ? '1' : '0' });
  }
  if (!token) return back('fail', { reason: 'MISSING_TOKEN', pid: p.id });

  const v = await pspVerify({ cfg, amountToman: p.amount, token });
  if (!v.ok) {
    if (p.status === 'PENDING') p.status = 'FAILED';
    return back('fail', { reason: 'VERIFY_FAILED', pid: p.id });
  }
  p.status = 'SUCCESS';
  p.rrn = v.refId;
  p.confirmedAt = Date.now();
  return back('ok', { rrn: v.refId, pid: p.id, psp: cfg.provider, test: cfg.isTest ? '1' : '0' });
}

/**
 * POST /api/pay-test
 *   { action: 'start' }              → { ok, testPay, amount, redirectUrl, psp, pspTest, label }
 *   { action: 'status', testPay }    → { ok, payment }
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'INVALID_BODY', message: 'بدنهٔ درخواست نامعتبر است' }, { status: 400 });
  }
  sweep();

  const action = String(body.action ?? '');
  const cfg = pspConfig();

  // ─── start: آغاز پرداخت واقعی ۱٬۰۰۰ تومانی — ریدایرکت به درگاه ───
  if (action === 'start') {
    if (!cfg) {
      return NextResponse.json({ error: 'PSP_NOT_CONFIGURED', message: 'درگاه واقعی هنوز کانفیگ نشده است' }, { status: 503 });
    }
    const pending = [...registry.values()].filter((p) => p.status === 'PENDING').length;
    if (pending >= MAX_PENDING) {
      return NextResponse.json({ error: 'TOO_MANY', message: 'تعداد تراکنش‌های آزمایشی در انتظار بیش از حد مجاز است' }, { status: 429 });
    }
    const p: TestPayment = { id: newId(), amount: TEST_AMOUNT, status: 'PENDING', createdAt: Date.now() };
    registry.set(p.id, p);
    try {
      const cb = `${originOf(req)}/api/pay-test/callback?testPay=${encodeURIComponent(p.id)}`;
      const started = await pspStart({
        cfg,
        amountToman: p.amount,
        callbackUrl: cb,
        description: 'تست درگاه پرداخت — چیزینی (۱٬۰۰۰ تومان)',
        orderId: p.id,
      });
      return NextResponse.json({
        ok: true, test: true, testPay: p.id, amount: p.amount,
        redirectUrl: started.redirectUrl, psp: cfg.provider, pspTest: cfg.isTest, label: pspLabel(cfg),
      });
    } catch (err) {
      p.status = 'FAILED';
      return NextResponse.json({ error: 'PSP_START_FAILED', message: 'ارتباط با درگاه پرداخت ناموفق بود — چند لحظه بعد تلاش کنید' }, { status: 502 });
    }
  }

  // ─── status: پیگیری وضعیت تراکنش آزمایشی ───
  if (action === 'status') {
    const testPay = String(body.testPay ?? '');
    const p = registry.get(testPay);
    if (!p) return NextResponse.json({ error: 'NOT_FOUND', message: 'تراکنش یافت نشد' }, { status: 404 });
    return NextResponse.json({
      ok: true,
      test: true,
      payment: { id: p.id, amount: p.amount, status: p.status, rrn: p.rrn ?? null, createdAt: p.createdAt, confirmedAt: p.confirmedAt ?? null },
    });
  }

  return NextResponse.json({ error: 'INVALID_ACTION', message: 'اکشن پرداخت آزمایشی نامعتبر است' }, { status: 400 });
}
