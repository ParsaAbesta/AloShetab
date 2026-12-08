import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { isAdmin, unauthorized } from '@/lib/adminAuth';
import { settleProductDelivery } from '@/lib/settlement';
import { queueReport, logActivity } from '@/lib/reports';
import { formatJalaliTime } from '@/lib/jalali';

export const dynamic = 'force-dynamic';

// ─── پیام ۲۷ (بازسازی): مدیریت سفارش‌های کالا — تغییر وضعیت + ثبت واریز پورسانت معرف
// محرمانگی: purchaseAmount و referralAmount در پاسخ نمی‌آیند (سهم‌ها هرگز به UI نمی‌رود).

const STATUSES = ['PENDING', 'CONFIRMED', 'SENT', 'DELIVERED', 'CANCELLED'] as const;

/** GET /api/admin/product-orders?status=…&q=… */
export async function GET(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const url = new URL(req.url);
  const status = url.searchParams.get('status') ?? '';
  const q = (url.searchParams.get('q') ?? '').trim();

  const orders = await db.productOrder.findMany({
    where: {
      ...(status && status !== 'ALL' ? { status } : {}),
      ...(q ? { OR: [{ code: { contains: q } }, { fullName: { contains: q } }, { mobile: { contains: q } }] } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 150,
    include: {
      product: { select: { nameFa: true, nameEn: true, key: true } },
      services: true,
      _count: { select: { stages: true } },
    },
  });
  return NextResponse.json({
    orders: orders.map((o) => ({
      id: o.id,
      code: o.code,
      status: o.status,
      total: o.total,
      qty: o.qty,
      leadTimeDays: o.leadTimeDays,
      fullName: o.fullName,
      mobile: o.mobile,
      address: o.address,
      createdAt: o.createdAt,
      updatedAt: o.updatedAt,
      product: o.product,
      services: o.services.map((s) => ({ title: s.title, price: s.price, qty: s.qty })),
      stagesCount: o._count.stages,
      hasReferral: !!o.referrerCode,
      referrerCode: o.referrerCode, // کد ملی معرف — خودش عمومی است (کد رهگیری معرف)
      firstInvoice: o.firstInvoice,
      referralPaid: o.referralPaid,
    })),
  });
}

const patchSchema = z.object({
  id: z.string().trim().min(5),
  action: z.enum(['set-status', 'mark-referral-paid']),
  status: z.enum(STATUSES).optional(),
});

/** PATCH — انتقال وضعیت (تحویل = تسویهٔ پورسانت معرف) + ثبت واریز پورسانت */
export async function PATCH(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
  const { id, action, status } = parsed.data;

  const po = await db.productOrder.findUnique({ where: { id }, include: { product: true } });
  if (!po) return NextResponse.json({ error: 'NOT_FOUND', message: 'سفارش یافت نشد' }, { status: 404 });
  const now = new Date();

  if (action === 'set-status') {
    if (!status) return NextResponse.json({ error: 'INVALID_INPUT', message: 'وضعیت الزامی است' }, { status: 400 });
    await db.productOrder.update({ where: { id: po.id }, data: { status } });
    if (status === 'DELIVERED' && po.referrerCode) {
      // تسویهٔ پورسانت معرف (پلن ۱۸ — فقط فاکتور اول؛ محرمانه)
      await settleProductDelivery(po.id);
    }
    await queueReport(
      'PRODUCT',
      `وضعیت سفارش کالای ${po.code} به «${status}» تغییر کرد`,
      [
        `کالا: ${po.product.nameFa} × ${po.qty.toLocaleString('fa-IR')}`,
        `مشتری: ${po.fullName} (${po.mobile})`,
        status === 'DELIVERED' && po.referrerCode ? 'تحویل قطعی شد — تسویهٔ پورسانت معرف طبق پلن ۱۸ انجام می‌شود' : '',
        `زمان: ${formatJalaliTime(now)}`,
      ].filter(Boolean).join('\n')
    );
    await logActivity('ADMIN', `وضعیت کالای ${po.code}`, status);
    return NextResponse.json({ ok: true, status });
  }

  // mark-referral-paid — ادمین واریز پورسانت به معرف را ثبت می‌کند
  if (po.status !== 'DELIVERED') {
    return NextResponse.json({ error: 'NOT_DELIVERED', message: 'ابتدا تحویل سفارش باید ثبت شود' }, { status: 400 });
  }
  if (po.referralPaid) {
    return NextResponse.json({ error: 'ALREADY_PAID', message: 'واریز به معرف قبلاً ثبت شده است' }, { status: 409 });
  }
  await db.productOrder.update({ where: { id: po.id }, data: { referralPaid: true, referralPaidAt: now } });
  await queueReport(
    'REFERRAL',
    `واریز پورسانت معرف سفارش کالای ${po.code} ثبت شد`,
    [`معرف: ${po.referrerCode ?? '—'} | زمان: ${formatJalaliTime(now)} | مبلغ: محرمانه (در دیتابیس)`]
  );
  await logActivity('ADMIN', `ثبت واریز پورسانت ${po.code}`);
  return NextResponse.json({ ok: true });
}
