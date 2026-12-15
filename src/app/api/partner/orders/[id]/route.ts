import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getPartnerSession, partnerUnauthorized } from '@/lib/partnerAuth';
import { partnerAssignedOrders } from '@/lib/partner';
import { getSettings } from '@/lib/settings';
import { SERVICE_MARKUP_PCT, SERVICE_WARRANTY_PCT } from '@/lib/pricing';
import { logActivity } from '@/lib/reports';
import { formatJalaliTime } from '@/lib/jalali';

export const dynamic = 'force-dynamic';

const patchSchema = z.object({
  items: z.array(z.object({ id: z.string().min(1), qty: z.number().int().min(1).max(99) })).max(20),
  miscNotes: z.string().trim().max(2000).optional().nullable(),
});

/** دسترسی همکار به سفارش — فقط سفارش‌های تخصیص‌یافته به خودش */
async function assignedOrderFor(partnerId: string, orderId: string) {
  const orders = await partnerAssignedOrders(partnerId);
  return orders.find((o) => o.id === orderId) ?? null;
}

/** محاسبهٔ مجدد فاکتور پس از اصلاح اقلام — همان موتور ثبت سفارش (ضرایب ذخیره‌شدهٔ سفارش) */
async function recalcOrder(orderId: string) {
  const s = await getSettings();
  const order = await db.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order) return;
  const minInvoice = parseInt(s.MIN_INVOICE_AMOUNT || '5000000', 10) || 5000000;
  const subtotal = order.items.reduce((t, i) => t + i.lineTotal + i.detailsExtra, 0);
  const factors = (order.weekFactor || 1) * (order.hourFactor || 1) * (order.dayFactor || 1) * (order.modeFactor || 1);
  const grossTotal = Math.round(subtotal * factors);
  const warrantyFee = Math.round((grossTotal * SERVICE_WARRANTY_PCT) / 1000) * 1000;
  const serviceMarkup = Math.round((grossTotal + warrantyFee) * SERVICE_MARKUP_PCT);
  const beforeMin = grossTotal + warrantyFee + serviceMarkup - (order.discount || 0);
  const minInvoiceAdj = Math.max(0, minInvoice - beforeMin);
  const total = beforeMin + minInvoiceAdj;
  await db.order.update({
    where: { id: order.id },
    data: { subtotal, grossTotal, serviceMarkup, minInvoiceAdj, total, updatedAt: new Date() },
  });
}

/** PATCH /api/partner/orders/[id] — اصلاح فاکتور قبل از «پایان کار» (تعداد اقلام + توضیحات متفرقه) */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = await getPartnerSession();
  if (!s) return partnerUnauthorized();
  if (s.kind === 'MOAREF') return NextResponse.json({ error: 'FORBIDDEN', message: 'معرف به سفارش‌ها دسترسی ندارد' }, { status: 403 });

  const { id } = await params;
  const order = await assignedOrderFor(s.id, id);
  if (!order) return NextResponse.json({ error: 'NOT_FOUND', message: 'سفارش یافت نشد یا به شما تخصیص نیافته است' }, { status: 404 });
  if (order.status !== 'SCHEDULED' && order.status !== 'IN_PROGRESS') {
    return NextResponse.json({ error: 'LOCKED', message: 'اصلاح فاکتور فقط قبل از «پایان کار» و در وضعیت هماهنگ‌شده/در حال انجام ممکن است' }, { status: 409 });
  }
  if (order.fundsState === 'RELEASED' || order.settledAt) {
    return NextResponse.json({ error: 'LOCKED', message: 'این فاکتور تسویه شده است و قابل تغییر نیست' }, { status: 409 });
  }

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'INVALID_INPUT', message: 'اقلام اصلاح نامعتبر است' }, { status: 400 });
  }

  for (const it of parsed.data.items) {
    const cur = order.items.find((x) => x.id === it.id);
    if (!cur) continue;
    if (cur.qty === it.qty) continue;
    const perUnitExtra = cur.qty > 0 ? Math.round(cur.detailsExtra / cur.qty) : 0;
    await db.orderItem.update({
      where: { id: cur.id },
      data: {
        qty: it.qty,
        lineTotal: cur.baseRate * it.qty,
        detailsExtra: perUnitExtra * it.qty,
      },
    });
  }
  if (parsed.data.miscNotes !== undefined) {
    await db.order.update({ where: { id: order.id }, data: { miscNotes: parsed.data.miscNotes } });
  }
  await recalcOrder(order.id);
  await logActivity('PARTNER', `اصلاح فاکتور ${order.code} توسط همکار ${s.code}`);
  return NextResponse.json({ ok: true });
}

/** POST /api/partner/orders/[id] — دکمهٔ «پایان کار» → DONE (سپس رضایت مشتری + تائید نهایی مدیر/ادمین) */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = await getPartnerSession();
  if (!s) return partnerUnauthorized();
  if (s.kind === 'MOAREF') return NextResponse.json({ error: 'FORBIDDEN', message: 'معرف به سفارش‌ها دسترسی ندارد' }, { status: 403 });

  const { id } = await params;
  const order = await assignedOrderFor(s.id, id);
  if (!order) return NextResponse.json({ error: 'NOT_FOUND', message: 'سفارش یافت نشد یا به شما تخصیص نیافته است' }, { status: 404 });
  if (order.status !== 'SCHEDULED' && order.status !== 'IN_PROGRESS') {
    return NextResponse.json({ error: 'LOCKED', message: 'پایان کار فقط در وضعیت هماهنگ‌شده/در حال انجام ممکن است' }, { status: 409 });
  }

  await db.order.update({ where: { id: order.id }, data: { status: 'DONE', doneAt: new Date() } });
  await db.orderEvent.create({
    data: {
      orderId: order.id,
      status: 'DONE',
      noteFa: 'پایان کار توسط همکار ثبت شد — در انتظار رضایت مشتری و تائید نهایی مدیر/ادمین',
      noteEn: 'Finish work submitted by partner — awaiting customer rating and final approval',
    },
  });
  await logActivity('PARTNER', `پایان کار ${order.code} — همکار ${s.code}`, `زمان: ${formatJalaliTime(new Date())}`);
  return NextResponse.json({ ok: true });
}
