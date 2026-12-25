import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { isAdmin, unauthorized } from '@/lib/adminAuth';
import { sgInvoiceNo, SG_STATUS } from '@/lib/sg';
import { queueReport, logActivity } from '@/lib/reports';
import { formatJalaliTime } from '@/lib/jalali';
import { sendSgInvoiceEmail } from '@/lib/sg-mail';

export const dynamic = 'force-dynamic';

// ─── سفارش‌گیر (SG) v0.2: پنل ادمین — فهرست، قیمت‌گذاری، پرداخت، وضعیت، ایمیل ─
// همهٔ مسیرها با نشست پنل (isAdmin) محافظت می‌شوند؛ محاسبات مجدد فقط سمت سرور.

const STATUSES = Object.values(SG_STATUS) as string[];

/** GET /api/sg/admin?status=&q= → فهرست سفارش‌ها + شمارش‌ها */
export async function GET(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const url = new URL(req.url);
  const status = url.searchParams.get('status') ?? '';
  const q = (url.searchParams.get('q') ?? '').trim();
  const where: Record<string, unknown> = {};
  if (status && STATUSES.includes(status)) where.status = status;
  if (q) {
    where.OR = [{ code: { contains: q } }, { fullName: { contains: q } }, { phone: { contains: q } }];
  }
  const [orders, total] = await Promise.all([
    db.sgOrder.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: { items: true, payments: true },
    }),
    db.sgOrder.count({ where }),
  ]);
  const counts = {
    all: await db.sgOrder.count(),
    new: await db.sgOrder.count({ where: { status: 'NEW' } }),
    quotePending: await db.sgOrder.count({ where: { quotePending: true } }),
    unpaid: await db.sgOrder.count({ where: { payments: { none: { status: 'CONFIRMED' } } } }),
  };
  return NextResponse.json(
    {
      ok: true,
      total,
      counts,
      orders: orders.map((o) => ({
        code: o.code,
        fullName: o.fullName,
        phone: o.phone,
        email: o.email,
        city: o.city,
        address: o.address,
        source: o.source,
        notes: o.notes,
        status: o.status,
        quotePending: o.quotePending,
        subtotal: o.subtotal,
        discount: o.discount,
        total: o.total,
        invoiceNo: o.invoiceNo,
        emailedAt: o.emailedAt,
        createdAt: o.createdAt,
        updatedAt: o.updatedAt,
        items: o.items.map((i) => ({
          id: i.id,
          subKey: i.subKey,
          titleFa: i.titleFa,
          serviceName: i.serviceName,
          model: i.model,
          unit: i.unit,
          qty: i.qty,
          unitPrice: i.unitPrice,
          lineTotal: i.lineTotal,
          details: i.details,
        })),
        payments: o.payments.map((p) => ({
          id: p.id,
          amount: p.amount,
          method: p.method,
          status: p.status,
          ref: p.ref,
          note: p.note,
          createdAt: p.createdAt,
        })),
      })),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

// ─── PATCH — اکشن‌های مدیریت ────────────────────────────────────────────────
const patchSchema = z.object({
  code: z.string().trim().regex(/^(CNR|SG)-\d{6}$/, 'کد سفارش نامعتبر است'),
  action: z.enum(['setStatus', 'setPrice', 'addPayment', 'setInvoiceNo', 'setDiscount', 'resendEmail']),
  status: z.enum(['NEW', 'CONFIRMED', 'SCHEDULED', 'IN_PROGRESS', 'DONE', 'CANCELLED']).optional(),
  itemId: z.string().min(10).max(40).optional(),
  unitPrice: z.number().int().min(0).max(50_000_000_000).optional(),
  discount: z.number().int().min(0).max(50_000_000_000).optional(),
  amount: z.number().int().min(1000).max(50_000_000_000).optional(),
  method: z.enum(['GATEWAY', 'CARD_TRANSFER', 'CASH', 'ONLINE']).optional(),
  ref: z.string().trim().max(60).optional(),
  note: z.string().trim().max(300).optional(),
  invoiceNo: z.string().trim().max(30).optional(),
});

/** PATCH /api/sg/admin → { ok, order? } */
export async function PATCH(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? 'دادهٔ درخواست نامعتبر است';
    return NextResponse.json({ error: 'INVALID_INPUT', message: msg }, { status: 400 });
  }
  const d = parsed.data;
  const order = await db.sgOrder.findUnique({ where: { code: d.code }, include: { items: true, payments: true } });
  if (!order) return NextResponse.json({ error: 'NOT_FOUND', message: 'سفارش یافت نشد' }, { status: 404 });

  switch (d.action) {
    case 'setStatus': {
      if (!d.status) return NextResponse.json({ error: 'INVALID_INPUT', message: 'وضعیت جدید مشخص نیست' }, { status: 400 });
      await db.sgOrder.update({ where: { id: order.id }, data: { status: d.status } });
      await logActivity('ADMIN', `تغییر وضعیت سفارش‌گیر ${order.code}`, `→ ${d.status}`);
      await queueReport('SG', `وضعیت سفارش ${order.code} تغییر کرد`, `وضعیت جدید: ${d.status}\nزمان: ${formatJalaliTime(new Date())}`);
      break;
    }
    case 'setPrice': {
      if (!d.itemId || d.unitPrice === undefined) {
        return NextResponse.json({ error: 'INVALID_INPUT', message: 'قلم یا قیمت واحد مشخص نیست' }, { status: 400 });
      }
      const item = await db.sgOrderItem.findUnique({ where: { id: d.itemId } });
      if (!item || item.orderId !== order.id) {
        return NextResponse.json({ error: 'NOT_FOUND', message: 'قلم موردنظر در این سفارش یافت نشد' }, { status: 404 });
      }
      await db.sgOrderItem.update({ where: { id: item.id }, data: { unitPrice: d.unitPrice, lineTotal: d.unitPrice * item.qty } });
      const fresh = await db.sgOrderItem.findMany({ where: { orderId: order.id } });
      const subtotal = fresh.reduce((a, i) => a + i.lineTotal, 0);
      const discount = Math.min(order.discount, subtotal);
      await db.sgOrder.update({
        where: { id: order.id },
        data: { subtotal, discount, total: Math.max(0, subtotal - discount), quotePending: false },
      });
      await logActivity('ADMIN', `قیمت‌گذاری قلم «${item.titleFa}» در سفارش‌گیر ${order.code}`, `قیمت واحد: ${d.unitPrice}`);
      break;
    }
    case 'setDiscount': {
      if (d.discount === undefined) return NextResponse.json({ error: 'INVALID_INPUT', message: 'مبلغ تخفیف مشخص نیست' }, { status: 400 });
      const discount = Math.min(d.discount, order.subtotal);
      await db.sgOrder.update({ where: { id: order.id }, data: { discount, total: Math.max(0, order.subtotal - discount) } });
      await logActivity('ADMIN', `تخفیف سفارش‌گیر ${order.code}`, `تخفیف: ${discount}`);
      break;
    }
    case 'addPayment': {
      if (d.amount === undefined) return NextResponse.json({ error: 'INVALID_INPUT', message: 'مبلغ پرداخت مشخص نیست' }, { status: 400 });
      await db.sgPayment.create({
        data: {
          orderId: order.id,
          amount: d.amount,
          method: d.method ?? 'CARD_TRANSFER',
          status: 'CONFIRMED',
          ref: d.ref ?? '',
          note: d.note ?? '',
          confirmedAt: new Date(),
        },
      });
      await logActivity('ADMIN', `ثبت پرداخت سفارش‌گیر ${order.code}`, `مبلغ: ${d.amount} | روش: ${d.method ?? 'CARD_TRANSFER'}`);
      await queueReport('SG', `پرداخت سفارش ${order.code} ثبت شد`, `مبلغ: ${d.amount.toLocaleString('fa-IR')} تومان | روش: ${d.method ?? 'CARD_TRANSFER'} | رسید: ${d.ref ?? '—'}\nزمان: ${formatJalaliTime(new Date())}`);
      break;
    }
    case 'setInvoiceNo': {
      const invoiceNo = (d.invoiceNo ?? '').trim() || sgInvoiceNo();
      await db.sgOrder.update({ where: { id: order.id }, data: { invoiceNo } });
      await logActivity('ADMIN', `شمارهٔ فاکتور سفارش‌گیر ${order.code}`, `→ ${invoiceNo}`);
      break;
    }
    case 'resendEmail': {
      const mail = await sendSgInvoiceEmail({
        code: order.code,
        fullName: order.fullName,
        phone: order.phone,
        email: order.email,
        city: order.city,
        address: order.address,
        source: order.source,
        notes: order.notes,
        status: order.status,
        quotePending: order.quotePending,
        subtotal: order.subtotal,
        discount: order.discount,
        total: order.total,
        invoiceNo: order.invoiceNo,
        createdAt: order.createdAt,
        items: order.items,
        payments: order.payments,
      });
      await logActivity('ADMIN', `ارسال مجدد ایمیل فاکتور ${order.code}`, mail.sent ? `ارسال شد به ${mail.to.join(', ')}` : `ارسال نشد: ${mail.reason ?? ''}`);
      return NextResponse.json({ ok: true, emailSent: mail.sent, reason: mail.reason, to: mail.to });
    }
  }

  const fresh = await db.sgOrder.findUnique({ where: { code: order.code }, include: { items: true, payments: true } });
  return NextResponse.json({ ok: true, order: fresh });
}
