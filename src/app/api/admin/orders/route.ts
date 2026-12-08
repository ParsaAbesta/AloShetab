import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { isAdmin, unauthorized } from '@/lib/adminAuth';
import { ORDER_STATUS } from '@/lib/constants';
import { settleOrder } from '@/lib/settlement';
import { queueReport, logActivity } from '@/lib/reports';
import { formatJalaliTime } from '@/lib/jalali';

export const dynamic = 'force-dynamic';

// ─── پیام ۲۷ (بازسازی): فهرست سفارش‌های خدمات + تأیید/رد پرداخت‌های معلق + تسویه
// محرمانگی: مبالغ سهم‌ها در پاسخ نمی‌آید؛ فقط وضعیت‌ها و مبالغ عمومی سفارش.

const STATUS_FA: Record<string, string> = {
  [ORDER_STATUS.PENDING_PAYMENT]: 'در انتظار پرداخت',
  [ORDER_STATUS.EXPERT_REVIEW]: 'نیاز به بررسی و کارشناسی',
  [ORDER_STATUS.PAID]: 'پرداخت‌شده',
  [ORDER_STATUS.SCHEDULED]: 'زمان‌بندی‌شده',
  [ORDER_STATUS.IN_PROGRESS]: 'در حال انجام',
  [ORDER_STATUS.DONE]: 'انجام‌شده',
  [ORDER_STATUS.CANCELLED]: 'لغو شده',
};

/** GET /api/admin/orders?status=…&q=… | ?pendingPayments=1 */
export async function GET(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const url = new URL(req.url);
  const status = url.searchParams.get('status') ?? '';
  const q = (url.searchParams.get('q') ?? '').trim();
  const pendingPayments = url.searchParams.get('pendingPayments') === '1';

  if (pendingPayments) {
    const payments = await db.payment.findMany({
      where: { status: 'AWAITING_ADMIN' },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { order: { select: { code: true, customer: { select: { mobile: true } } } } },
    });
    return NextResponse.json({
      payments: payments.map((p) => ({
        id: p.id,
        code: p.order.code,
        mobile: p.order.customer.mobile,
        method: p.method,
        amount: p.amount,
        rrn: p.rrn,
        cardMask: p.cardMask,
        createdAt: p.createdAt,
      })),
    });
  }

  const orders = await db.order.findMany({
    where: {
      ...(status && status !== 'ALL' ? { status } : {}),
      ...(q ? { OR: [{ code: { contains: q } }, { customer: { is: { OR: [{ fullName: { contains: q } }, { mobile: { contains: q } }] } } }] } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 150,
    include: {
      customer: { select: { fullName: true, mobile: true, address: true } },
      items: { include: { service: { select: { nameFa: true, nameEn: true } } } },
      rating: { select: { skill: true, ethics: true } },
      payments: { where: { status: { in: ['PENDING', 'AWAITING_ADMIN', 'FAILED'] } }, orderBy: { createdAt: 'desc' } },
    },
  });
  return NextResponse.json({
    orders: orders.map((o) => ({
      id: o.id,
      code: o.code,
      status: o.status,
      statusFa: STATUS_FA[o.status] ?? o.status,
      mode: o.mode,
      needsExpertise: o.needsExpertise,
      total: o.total,
      createdAt: o.createdAt,
      paidAt: o.paidAt,
      settledAt: o.settledAt,
      customer: o.customer,
      items: o.items.map((i) => ({ id: i.id, qty: i.qty, service: i.service })),
      rating: o.rating,
      openPayments: o.payments.map((p) => ({ id: p.id, status: p.status, method: p.method, rrn: p.rrn })),
    })),
  });
}

const patchSchema = z.object({
  action: z.enum(['confirm-payment', 'reject-payment']),
  paymentId: z.string().trim().min(5),
});

/** PATCH — تأیید/رد رسید کارت‌به‌کارت (AWAITING_ADMIN) */
export async function PATCH(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });

  const payment = await db.payment.findUnique({ where: { id: parsed.data.paymentId }, include: { order: { include: { customer: true } } } });
  if (!payment) return NextResponse.json({ error: 'NOT_FOUND', message: 'پرداخت یافت نشد' }, { status: 404 });

  const now = new Date();
  if (parsed.data.action === 'confirm-payment') {
    await db.$transaction(async (tx) => {
      await tx.payment.update({ where: { id: payment.id }, data: { status: 'SUCCESS', confirmedAt: now } });
      await tx.order.update({
        where: { id: payment.orderId },
        data: { paidAt: now, status: payment.order.status === ORDER_STATUS.PENDING_PAYMENT ? ORDER_STATUS.PAID : payment.order.status },
      });
      await tx.orderEvent.create({
        data: {
          orderId: payment.orderId,
          status: ORDER_STATUS.PAID,
          noteFa: `پرداخت کارت‌به‌کارت توسط ادمین تأیید شد (رسید ${payment.rrn ?? '—'})`,
          noteEn: `Card transfer confirmed by admin (RRN ${payment.rrn ?? '-'})`,
        },
      });
    });
    await queueReport(
      'PAYMENT',
      `تأیید پرداخت کارت‌به‌کارت سفارش ${payment.order.code}`,
      [
        `کد سفارش: ${payment.order.code} | مشتری: ${payment.order.customer.fullName}`,
        `مبلغ: ${payment.amount.toLocaleString('fa-IR')} تومان | رسید: ${payment.rrn ?? '—'}`,
        `تأییدکننده: ادمین | زمان: ${formatJalaliTime(now)}`,
      ].join('\n')
    );
    await logActivity('ADMIN', `تأیید پرداخت ${payment.order.code}`);
    return NextResponse.json({ ok: true });
  }

  // reject-payment
  await db.payment.update({ where: { id: payment.id }, data: { status: 'FAILED', confirmedAt: now } });
  await db.orderEvent.create({
    data: {
      orderId: payment.orderId,
      status: payment.order.status,
      noteFa: `رسید کارت‌به‌کارت توسط ادمین رد شد (رسید ${payment.rrn ?? '—'})`,
      noteEn: `Card transfer receipt rejected by admin (RRN ${payment.rrn ?? '-'})`,
    },
  });
  await logActivity('ADMIN', `رد رسید پرداخت ${payment.order.code}`);
  return NextResponse.json({ ok: true });
}

const postSchema = z.object({
  id: z.string().trim().min(5),
  action: z.literal('settle'),
});

/** POST — تسویهٔ دستی سفارش (فقط پس از رضایت مشتری و DONE) */
export async function POST(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const parsed = postSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });

  const result = await settleOrder(parsed.data.id);
  if (!result.ok) {
    const fa: Record<string, string> = {
      ORDER_NOT_FOUND: 'سفارش یافت نشد',
      NOT_DONE: 'سفارش هنوز انجام نشده است',
      NO_RATING: 'ابتدا رضایت مشتری باید ثبت شود',
      ALREADY_SETTLED: 'این سفارش قبلاً تسویه شده است',
    };
    return NextResponse.json({ error: result.reason, message: fa[result.reason ?? ''] ?? result.reason }, { status: 400 });
  }
  // محرمانگی: فقط نتیجهٔ موفقیت برمی‌گردد؛ مبالغ سهم‌ها هرگز به رابط کاربری ارسال نمی‌شود
  return NextResponse.json({ ok: true });
}
