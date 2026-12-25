import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// ─── تست درگاه پرداخت — ۱٬۰۰۰ تومان (تسک ۸) ─────────────────────────────────
// قرارداد /api/payments (خوانده‌شده از سورس) این‌گونه است:
//   • action=init نیازمند سفارش واقعی با کد CN-\d{6} + موبایل مشتری + وضعیت
//     PENDING_PAYMENT است و Payment.orderId هم NOT NULL (FK به Order) — بنابراین
//     ساختن پرداخت آزمایشی در دیتابیس، یا ناممکن است یا سفارش واقعی می‌آلود.
//   • درگاه نیز «ریدایرکت خارجی» ندارد؛ شبیه‌سازی شاپرک/شتاب داخل اپ است.
// پس این مسیر، همان چرخهٔ init → gateway-confirm → gateway-fail را با همان
// قواعد اعتبارسنجی و فرمول RRN، به‌صورت کم‌حجم و بدون هیچ نوشتن در دیتابیس
// شبیه‌سازی می‌کند (رجیستری درون‌حافظه با انقضا و سقف تعداد). هیچ راز یا
// کلیدی اینجا هاردکد نمی‌شود؛ مبلغ ثابت آزمایشی ۱٬۰۰۰ تومان است.

const TEST_AMOUNT = 1000; // تومان — فقط مبلغ آزمایشی
const MAX_PENDING = 50; // سقف تراکنش‌های هم‌زمان آزمایشی
const TTL_MS = 30 * 60 * 1000; // نیم‌ساعت عمر هر تراکنش آزمایشی

interface TestPayment {
  id: string;
  amount: number;
  status: 'PENDING' | 'SUCCESS' | 'FAILED';
  cardMask?: string;
  rrn?: string;
  createdAt: number;
  confirmedAt?: number;
}

/** رجیستری درون‌حافظه — مخصوص نسخهٔ تست؛ دادهٔ واقعی ذخیره نمی‌شود */
const registry = new Map<string, TestPayment>();

function sweep() {
  const now = Date.now();
  for (const [k, v] of registry) {
    if (now - v.createdAt > TTL_MS) registry.delete(k);
  }
}

function newId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
}

/** ماسک کارت — دقیقاً مثل مسیر اصلی پرداخت (****-4550) */
function maskCard(card: string): string {
  const d = card.replace(/\D/g, '');
  return d.length >= 4 ? `****-${d.slice(-4)}` : '****';
}

/**
 * POST /api/pay-test
 *   { action: 'init' }                                   → { ok, paymentId, amount, test, redirectUrl: null }
 *   { action: 'gateway-confirm', paymentId, cardNumber,
 *     pin2, otp }                                        → { ok, rrn, amount, cardMask, test }
 *   { action: 'gateway-fail', paymentId }                → { ok, status }
 *   { action: 'status', paymentId }                      → { ok, payment }
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'INVALID_BODY', message: 'بدنهٔ درخواست نامعتبر است' }, { status: 400 });
  }
  sweep();

  const action = String(body.action ?? '');

  // ─── init: آغاز پرداخت آزمایشی ۱٬۰۰۰ تومانی ───
  if (action === 'init') {
    const pending = [...registry.values()].filter((p) => p.status === 'PENDING').length;
    if (pending >= MAX_PENDING) {
      return NextResponse.json({ error: 'TOO_MANY', message: 'تعداد تراکنش‌های آزمایشی در انتظار بیش از حد مجاز است' }, { status: 429 });
    }
    const p: TestPayment = {
      id: newId('TESTPAY'),
      amount: TEST_AMOUNT,
      status: 'PENDING',
      createdAt: Date.now(),
    };
    registry.set(p.id, p);
    // توجه: درگاه این پروژه ریدایرکت خارجی ندارد (شبیه‌سازی داخل اپ)؛
    // صفحهٔ تست، چرخهٔ درگاه را با همین paymentId داخل صفحه ادامه می‌دهد.
    return NextResponse.json({ ok: true, test: true, paymentId: p.id, amount: p.amount, redirectUrl: null });
  }

  // ─── gateway-confirm: شبیه‌سازی تأیید شاپرک ───
  if (action === 'gateway-confirm') {
    const paymentId = String(body.paymentId ?? '');
    const cardNumber = String(body.cardNumber ?? '');
    const pin2 = String(body.pin2 ?? '');
    const otp = String(body.otp ?? '');
    // همان قواعد اعتبارسنجی مسیر اصلی:
    if (!paymentId || paymentId.length < 5) {
      return NextResponse.json({ error: 'NOT_FOUND', message: 'تراکنش یافت نشد' }, { status: 404 });
    }
    if (!/^\d{16}$/.test(cardNumber) || pin2.trim().length < 4 || !(otp.trim().length >= 4 && otp.trim().length <= 8)) {
      return NextResponse.json({ error: 'INVALID_FIELDS', message: 'فیلدهای کارت/رمز/OTP نامعتبر است' }, { status: 400 });
    }
    const p = registry.get(paymentId);
    if (!p) return NextResponse.json({ error: 'NOT_FOUND', message: 'تراکنش یافت نشد' }, { status: 404 });
    if (p.status === 'SUCCESS') {
      return NextResponse.json({ ok: true, test: true, rrn: p.rrn ?? '', amount: p.amount, cardMask: p.cardMask });
    }
    if (p.status !== 'PENDING') {
      return NextResponse.json({ error: 'NOT_PAYABLE', message: 'این تراکنش در وضعیت قابل پرداخت نیست' }, { status: 400 });
    }
    // همان فرمول RRN مسیر اصلی (شبیه‌سازی شبکهٔ شاپرک)
    const rrn = String(Math.floor(100000000000 + Math.random() * 899999999999));
    p.status = 'SUCCESS';
    p.rrn = rrn;
    p.cardMask = maskCard(cardNumber);
    p.confirmedAt = Date.now();
    return NextResponse.json({ ok: true, test: true, rrn, amount: p.amount, cardMask: p.cardMask, paymentId: p.id });
  }

  // ─── gateway-fail: ثبت شکست تراکنش آزمایشی ───
  if (action === 'gateway-fail') {
    const paymentId = String(body.paymentId ?? '');
    const p = registry.get(paymentId);
    if (p && p.status === 'PENDING') p.status = 'FAILED';
    return NextResponse.json({ ok: true, test: true, status: p?.status ?? 'UNKNOWN' });
  }

  // ─── status: پیگیری وضعیت تراکنش آزمایشی ───
  if (action === 'status') {
    const paymentId = String(body.paymentId ?? '');
    const p = registry.get(paymentId);
    if (!p) return NextResponse.json({ error: 'NOT_FOUND', message: 'تراکنش یافت نشد' }, { status: 404 });
    return NextResponse.json({
      ok: true,
      test: true,
      payment: { id: p.id, amount: p.amount, status: p.status, rrn: p.rrn ?? null, cardMask: p.cardMask ?? null, createdAt: p.createdAt, confirmedAt: p.confirmedAt ?? null },
    });
  }

  return NextResponse.json({ error: 'INVALID_ACTION', message: 'اکشن پرداخت آزمایشی نامعتبر است' }, { status: 400 });
}
