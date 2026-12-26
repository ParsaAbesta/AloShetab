import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { queueReport, logActivity } from '@/lib/reports';
import { maskCard } from '@/lib/constants';
import { ORDER_STATUS } from '@/lib/constants';
import { logGeo } from '@/lib/geo';
import { pspConfig, pspStart, pspLabel } from '@/lib/psp';

export const dynamic = 'force-dynamic';

// ─── پیام ۴۱ (پلن مالی ۲٫۱): پرداخت‌ها — درگاه واقعی PSP (zibal/zarinpal) + کارت‌به‌کارت
// جریان واقعی: action=gateway-start ← ریدایرکت به درگاه ← callback GET با verify سمت سرور.
// درگاه شبیه‌سازی (init/gateway-confirm) فقط fallback وقتی PSP کانفیگ نشده باقی می‌ماند.
// هیچ دادهٔ کارتی (PAN/رمز/OTP) ذخیره نمی‌شود؛ فقط ماسک کارت و شمارهٔ رسید ثبت می‌شود.
// کدهای سفارش جدید CN- و قدیمی AS- هر دو پذیرفته می‌شوند (پیام ۳۹).
const ORDER_CODE_RE = /^(AS|CN)-\d{6}$/;
const initSchema = z.object({
  action: z.literal('init'),
  code: z.string().trim().regex(ORDER_CODE_RE),
  mobile: z.string().trim().regex(/^09\d{9}$/),
  method: z.enum(['GATEWAY', 'CARD_TRANSFER']),
});
const startSchema = z.object({
  action: z.literal('gateway-start'),
  code: z.string().trim().regex(ORDER_CODE_RE),
  mobile: z.string().trim().regex(/^09\d{9}$/),
});
const confirmSchema = z.object({
  action: z.literal('gateway-confirm'),
  paymentId: z.string().trim().min(5),
  cardNumber: z.string().trim().regex(/^\d{16}$/),
  pin2: z.string().trim().min(4).max(12),
  otp: z.string().trim().min(4).max(8),
});
const failSchema = z.object({
  action: z.literal('gateway-fail'),
  paymentId: z.string().trim().min(5),
});
const cardSubmitSchema = z.object({
  action: z.literal('card-submit'),
  code: z.string().trim().regex(ORDER_CODE_RE),
  mobile: z.string().trim().regex(/^09\d{9}$/),
  rrn: z.string().trim().min(6).max(40),
});

/** URL کامل callback بر پایهٔ هدرهای درخواست (دامنهٔ عمومی پشت Cloudflare) */
function originOf(req: Request): string {
  const proto = req.headers.get('x-forwarded-proto') || 'https';
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  return host ? `${proto}://${host}` : new URL(req.url).origin;
}

/** GET /api/payments — کانفیگ عمومی درگاه: واقعی یا شبیه‌سازی (برای انتخاب مسیر UI) */
export async function GET() {
  const cfg = pspConfig();
  if (!cfg) return NextResponse.json({ ok: true, psp: null, simulated: true });
  return NextResponse.json({
    ok: true,
    psp: cfg.provider,
    pspTest: cfg.isTest,
    label: pspLabel(cfg),
    simulated: false,
  });
}

/** POST /api/payments — پنج action: gateway-start | init | gateway-confirm | gateway-fail | card-submit */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);

  const start = startSchema.safeParse(body);
  if (start.success) {
    const cfg = pspConfig();
    if (!cfg) {
      return NextResponse.json({ error: 'PSP_NOT_CONFIGURED', message: 'درگاه واقعی هنوز کانفیگ نشده — از درگاه داخلی استفاده کنید' }, { status: 503 });
    }
    const order = await db.order.findUnique({
      where: { code: start.data.code },
      include: { customer: true },
    });
    if (!order || order.customer.mobile !== start.data.mobile) {
      return NextResponse.json({ error: 'NOT_FOUND', message: 'سفارش با این کد و موبایل یافت نشد' }, { status: 404 });
    }
    if (order.status !== ORDER_STATUS.PENDING_PAYMENT) {
      return NextResponse.json({ error: 'NOT_PAYABLE', message: 'این سفارش در وضعیت قابل پرداخت نیست' }, { status: 400 });
    }
    const payment = await db.payment.create({
      data: { orderId: order.id, method: 'GATEWAY', status: 'PENDING', amount: order.total },
    });
    try {
      const cb = `${originOf(req)}/api/payments/callback?paymentId=${encodeURIComponent(payment.id)}`;
      const started = await pspStart({
        cfg,
        amountToman: order.total,
        callbackUrl: cb,
        description: `پرداخت سفارش ${order.code} — چیزینی`,
        orderId: payment.id,
        mobile: order.customer.mobile,
      });
      return NextResponse.json({ ok: true, paymentId: payment.id, redirectUrl: started.redirectUrl, psp: cfg.provider, pspTest: cfg.isTest, label: pspLabel(cfg) });
    } catch (err) {
      await db.payment.update({ where: { id: payment.id }, data: { status: 'FAILED' } }).catch(() => {});
      await logActivity('CUSTOMER', `آغاز پرداخت درگاه واقعی ${order.code} شکست خورد`, err instanceof Error ? err.message : 'خطای نامعلوم');
      return NextResponse.json({ error: 'PSP_START_FAILED', message: 'ارتباط با درگاه پرداخت ناموفق بود — چند لحظه بعد تلاش کنید' }, { status: 502 });
    }
  }

  const init = initSchema.safeParse(body);
  if (init.success) {
    const order = await db.order.findUnique({
      where: { code: init.data.code },
      include: { customer: true },
    });
    if (!order || order.customer.mobile !== init.data.mobile) {
      return NextResponse.json({ error: 'NOT_FOUND', message: 'سفارش با این کد و موبایل یافت نشد' }, { status: 404 });
    }
    if (order.status !== ORDER_STATUS.PENDING_PAYMENT) {
      return NextResponse.json({ error: 'NOT_PAYABLE', message: 'این سفارش در وضعیت قابل پرداخت نیست' }, { status: 400 });
    }
    const payment = await db.payment.create({
      data: { orderId: order.id, method: init.data.method, status: 'PENDING', amount: order.total },
    });
    return NextResponse.json({ ok: true, paymentId: payment.id, amount: order.total });
  }

  const confirm = confirmSchema.safeParse(body);
  if (confirm.success) {
    const payment = await db.payment.findUnique({ where: { id: confirm.data.paymentId }, include: { order: { include: { customer: true, items: { include: { service: true } } } } } });
    if (!payment) return NextResponse.json({ error: 'NOT_FOUND', message: 'تراکنش یافت نشد' }, { status: 404 });
    if (payment.status === 'SUCCESS') {
      return NextResponse.json({ ok: true, rrn: payment.rrn ?? '' });
    }
    // شبیه‌سازی شبکهٔ شاپرک: OTP معتبر فرض می‌شود (درگاه واقعی بعداً جایگزین می‌شود)
    const rrn = String(Math.floor(100000000000 + Math.random() * 899999999999));
    const cardMask = maskCard(confirm.data.cardNumber);
    const now = new Date();
    await db.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: 'SUCCESS', rrn, cardMask, confirmedAt: now },
      });
      await tx.order.update({
        where: { id: payment.orderId },
        data: { paidAt: now, status: payment.order.status === ORDER_STATUS.PENDING_PAYMENT ? ORDER_STATUS.PAID : payment.order.status },
      });
      await tx.orderEvent.create({
        data: {
          orderId: payment.orderId,
          status: ORDER_STATUS.PAID,
          noteFa: `پرداخت موفق از درگاه — مبلغ ${payment.amount.toLocaleString('fa-IR')} تومان (رسید ${rrn})`,
          noteEn: `Gateway payment succeeded — ${payment.amount} Toman (RRN ${rrn})`,
        },
      });
    });
    await // v1.0.1: ضدکلاهبرداری — ثبت موقعیت سطح شبکهٔ پرداخت
  await logGeo('PAY', req, payment.order.code);

  queueReport(
      'PAYMENT',
      `پرداخت موفق سفارش ${payment.order.code}`,
      [
        `کد سفارش: ${payment.order.code} | مشتری: ${payment.order.customer.fullName} (${payment.order.customer.mobile})`,
        `مبلغ: ${payment.amount.toLocaleString('fa-IR')} تومان | روش: درگاه شاپرک/شتاب`,
        `کارت: ${cardMask} | رسید: ${rrn}`,
        `خدمات: ${payment.order.items.map((i) => `${i.service.nameFa} ×${i.qty}`).join('، ')}`,
        `زمان: ${now.toLocaleString('fa-IR')}`,
      ].join('\n')
    );
    await logActivity('CUSTOMER', `پرداخت موفق ${payment.order.code}`, `${payment.amount} تومان — RRN ${rrn}`);
    return NextResponse.json({ ok: true, rrn });
  }

  const fail = failSchema.safeParse(body);
  if (fail.success) {
    const payment = await db.payment.findUnique({ where: { id: fail.data.paymentId } });
    if (payment && payment.status === 'PENDING') {
      await db.payment.update({ where: { id: payment.id }, data: { status: 'FAILED' } });
      await logActivity('CUSTOMER', 'پرداخت ناموفق از درگاه', payment.orderId);
    }
    return NextResponse.json({ ok: true });
  }

  const card = cardSubmitSchema.safeParse(body);
  if (card.success) {
    const order = await db.order.findUnique({ where: { code: card.data.code }, include: { customer: true } });
    if (!order || order.customer.mobile !== card.data.mobile) {
      return NextResponse.json({ error: 'NOT_FOUND', message: 'سفارش با این کد و موبایل یافت نشد' }, { status: 404 });
    }
    const payment = await db.payment.create({
      data: { orderId: order.id, method: 'CARD_TRANSFER', status: 'AWAITING_ADMIN', amount: order.total, rrn: card.data.rrn },
    });
    await db.orderEvent.create({
      data: {
        orderId: order.id,
        status: ORDER_STATUS.PENDING_PAYMENT,
        noteFa: `رسید کارت‌به‌کارت ثبت شد (پیگیری ${card.data.rrn}) — در انتظار تأیید ادمین`,
        noteEn: `Card transfer receipt submitted (RRN ${card.data.rrn}) — awaiting admin confirmation`,
      },
    });
    await queueReport(
      'PAYMENT',
      `رسید کارت‌به‌کارت سفارش ${order.code} ثبت شد`,
      [
        `کد سفارش: ${order.code} | مشتری: ${order.customer.fullName} (${order.customer.mobile})`,
        `مبلغ: ${order.total.toLocaleString('fa-IR')} تومان | شمارهٔ رسید: ${card.data.rrn}`,
        'تأیید پس از واریز به حساب شرکت، از پنل ادمین انجام می‌شود.',
        `زمان: ${new Date().toLocaleString('fa-IR')}`,
      ].join('\n')
    );
    return NextResponse.json({ ok: true, paymentId: payment.id });
  }

  return NextResponse.json({ error: 'INVALID_ACTION', message: 'درخواست پرداخت نامعتبر است' }, { status: 400 });
}
