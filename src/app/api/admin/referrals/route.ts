import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { isAdmin, unauthorized } from '@/lib/adminAuth';
import { queueReport, logActivity } from '@/lib/reports';
import { formatJalaliTime } from '@/lib/jalali';

export const dynamic = 'force-dynamic';

// ─── پیام ۲۷ (بازسازی): معرفی‌ها — پیگیری پورسانت خدمات و کالا
// محرمانگی: مبلغ پورسانت‌ها در پاسخ نمی‌آید (سیاست پیام ۷) — فقط وضعیت و تاریخ‌ها.

/** GET /api/admin/referrals */
export async function GET() {
  if (!(await isAdmin())) return unauthorized();

  const [serviceRows, goodsRows] = await Promise.all([
    db.referral.findMany({
      orderBy: { createdAt: 'desc' },
      take: 150,
      include: { order: { select: { code: true, customer: { select: { fullName: true } } } } },
    }),
    db.productOrder.findMany({
      where: { referrerCode: { not: null } },
      orderBy: { createdAt: 'desc' },
      take: 150,
      select: { id: true, code: true, referrerCode: true, firstInvoice: true, referralPaid: true, status: true, createdAt: true },
    }),
  ]);

  return NextResponse.json({
    referrals: serviceRows.map((r) => ({
      id: r.id,
      code: r.order.code,
      customerName: r.order.customer.fullName,
      referrerNat: r.referrerNat,
      paid: r.paid,
      paidAt: r.paidAt,
      createdAt: r.createdAt,
      // amount عمداً برنمی‌گردد — محرمانه
    })),
    productReferrals: goodsRows.map((g) => ({
      id: g.id,
      code: g.code,
      referrerCode: g.referrerCode,
      firstInvoice: g.firstInvoice,
      referralPaid: g.referralPaid,
      delivered: g.status === 'DELIVERED',
      createdAt: g.createdAt,
      // referralAmount عمداً برنمی‌گردد — محرمانه
    })),
    note: 'مبالغ پورسانت محرمانه است و طبق سیاست پروژه در رابط کاربری نمایش داده نمی‌شود.',
  });
}

const patchSchema = z.object({
  id: z.string().trim().min(5),
  kind: z.enum(['SERVICE', 'PRODUCT']),
});

/** PATCH — ثبت واریز پورسانت خدمات به معرف */
export async function PATCH(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
  const now = new Date();

  if (parsed.data.kind === 'SERVICE') {
    const r = await db.referral.findUnique({ where: { id: parsed.data.id }, include: { order: true } });
    if (!r) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
    if (r.paid) return NextResponse.json({ error: 'ALREADY_PAID', message: 'قبلاً پرداخت شده' }, { status: 409 });
    await db.referral.update({ where: { id: r.id }, data: { paid: true, paidAt: now } });
    await queueReport(
      'REFERRAL',
      `واریز پورسانت خدمات سفارش ${r.order.code} ثبت شد`,
      [`معرف: ${r.referrerNat} | مبلغ: محرمانه (در دیتابیس) | زمان: ${formatJalaliTime(now)}`]
    );
    await logActivity('ADMIN', `ثبت واریز پورسانت خدمات ${r.order.code}`);
    return NextResponse.json({ ok: true });
  }

  const po = await db.productOrder.findUnique({ where: { id: parsed.data.id } });
  if (!po) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  if (po.referralPaid) return NextResponse.json({ error: 'ALREADY_PAID', message: 'قبلاً پرداخت شده' }, { status: 409 });
  await db.productOrder.update({ where: { id: po.id }, data: { referralPaid: true, referralPaidAt: now } });
  await queueReport(
    'REFERRAL',
    `واریز پورسانت کالای ${po.code} ثبت شد`,
    [`معرف: ${po.referrerCode ?? '—'} | مبلغ: محرمانه (در دیتابیس) | زمان: ${formatJalaliTime(now)}`]
  );
  await logActivity('ADMIN', `ثبت واریز پورسانت کالا ${po.code}`);
  return NextResponse.json({ ok: true });
}
