import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { sgOrderCode, sgValidPhone } from '@/lib/sg';
import { queueReport, logActivity } from '@/lib/reports';
import { formatJalaliTime } from '@/lib/jalali';
import { sendSgInvoiceEmail } from '@/lib/sg-mail';

export const dynamic = 'force-dynamic';

// ─── سفارش‌گیر (SG) v0.2: ثبت سفارش + فاکتور مشتری + پیگیری ──────────────────
// قیمت هرگز از کلاینت پذیرفته نمی‌شود — فقط از دیتابیس محاسبه می‌شود (کد، حقیقت است).
// تغییر v0.2: ثبت مدل دقیق «آپشن اختیاری» است — هیچ سفارشی بدون مدل رد نمی‌شود؛
// مدل در صورت درج ذخیره و در فاکتور/پنل ادمین نمایش داده می‌شود.
const schema = z.object({
  items: z
    .array(
      z.object({
        subKey: z.string().trim().regex(/^sg-\d{3}-\d{2}$/, 'کلید ریزخدمت نامعتبر است'),
        qty: z.number().int().min(1).max(99),
        model: z.string().trim().max(80).optional().nullable(),
        details: z.string().trim().max(500).optional().nullable(),
      })
    )
    .min(1)
    .max(30),
  fullName: z.string().trim().min(3).max(120),
  phone: z.string().trim().refine(sgValidPhone, 'شمارهٔ تماس باید ۱۱ رقم و با ۰ شروع شود (مثل ۰۹۱۲…)'),
  email: z.string().trim().max(120).optional().nullable(),
  city: z.string().trim().max(60).optional().nullable(),
  address: z.string().trim().max(600).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
  source: z.enum(['WEB', 'APP', 'PHONE']).default('WEB'),
});

/** POST /api/sg/orders → { ok, code, subtotal, total, quotePending, status } */
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? 'دادهٔ سفارش نامعتبر است';
    return NextResponse.json({ error: 'INVALID_INPUT', message: msg }, { status: 400 });
  }
  const d = parsed.data;

  // اقلام فعال از دیتابیس — قیمت فقط از سرور
  const keys = d.items.map((i) => i.subKey);
  const subRows = await db.sgSubService.findMany({
    where: { key: { in: keys }, active: true },
    include: { service: { select: { nameFa: true, active: true } } },
  });
  const byKey = new Map(subRows.map((s) => [s.key, s]));
  const missing = keys.filter((k) => !byKey.has(k));
  if (missing.length) {
    return NextResponse.json({ error: 'SUB_NOT_FOUND', message: 'برخی ریزخدمات انتخابی یافت نشد یا غیرفعال است — سبد را بازبینی کنید' }, { status: 400 });
  }

  const items = d.items.map((i) => {
    const sub = byKey.get(i.subKey)!;
    const unitPrice = sub.price ?? 0; // کارشناسی → ۰ تا قیمت‌گذاری ادمین
    return {
      subKey: sub.key,
      titleFa: sub.nameFa,
      serviceName: sub.service.nameFa,
      model: i.model?.trim() || '',
      unit: sub.unit,
      qty: i.qty,
      unitPrice,
      lineTotal: unitPrice * i.qty,
      details: i.details?.trim() || '',
      needsModel: sub.needsModel,
    };
  });

  // v0.2: مدل دقیق برای همهٔ خدمات/زیردسته‌ها/ریزخدمات «اختیاری» است —
  // در صورت درج ذخیره می‌شود؛ هیچ سفارشی به‌خاطر خالی‌بودن مدل رد نمی‌شود.

  const quotePending = subRows.some((s) => s.price === null);
  const subtotal = items.reduce((a, i) => a + i.lineTotal, 0);
  const discount = 0; // v0.1 — تخفیف فقط با اکشن ادمین
  const total = Math.max(0, subtotal - discount);

  // کد یکتا با تلاش مجدد
  let code = sgOrderCode();
  for (let i = 0; i < 5; i++) {
    const ex = await db.sgOrder.findUnique({ where: { code }, select: { id: true } });
    if (!ex) break;
    code = sgOrderCode();
  }

  const order = await db.sgOrder.create({
    data: {
      code,
      fullName: d.fullName,
      phone: d.phone.trim(),
      email: d.email?.trim() ?? '',
      city: d.city?.trim() ?? '',
      address: d.address?.trim() ?? '',
      source: d.source,
      notes: d.notes?.trim() ?? '',
      status: 'NEW',
      quotePending,
      subtotal,
      discount,
      total,
      items: {
        create: items.map((i) => ({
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
      },
    },
    include: { items: true },
  });

  // گزارش در صف گزارش (همیشه) + تلاش ایمیل (اگر کلید تنظیم شده باشد)
  await queueReport(
    'SG',
    `ChiziNi Order — سفارش جدید ${code}`,
    [
      `کد سفارش: ${code} | مشتری: ${d.fullName} (${d.phone})${d.email ? ` | ایمیل: ${d.email}` : ''}`,
      `منبع ثبت: ${d.source === 'PHONE' ? 'تلفنی (اپراتور)' : d.source === 'APP' ? 'برنامه' : 'وب‌سایت'}`,
      `اقلام: ${items.map((i) => `${i.titleFa}${i.model ? ` [${i.model}]` : ''} ×${i.qty} ${i.unit}`).join('، ')}`,
      `جمع: ${subtotal.toLocaleString('fa-IR')} تومان | مبلغ نهایی: ${quotePending ? 'پس از قیمت‌گذاری کارشناسی' : `${total.toLocaleString('fa-IR')} تومان`}`,
      `آدرس: ${[d.city, d.address].filter(Boolean).join('، ') || '—'}`,
      d.notes ? `توضیحات: ${d.notes}` : '',
      `زمان: ${formatJalaliTime(new Date())}`,
    ].filter(Boolean).join('\n')
  );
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
    payments: [],
  });
  await logActivity('CUSTOMER', `ثبت سفارش سفارش‌گیر ${code}`, `جمع: ${subtotal} | قلم: ${items.length} | ایمیل: ${mail.sent ? 'ارسال شد' : 'در صف گزارش'}`);

  return NextResponse.json({
    ok: true,
    code,
    status: order.status,
    quotePending,
    subtotal,
    discount,
    total,
    emailSent: mail.sent,
    items: items.map((i) => ({ titleFa: i.titleFa, serviceName: i.serviceName, qty: i.qty, unit: i.unit, unitPrice: i.unitPrice, lineTotal: i.lineTotal })),
  });
}

// ─── پیگیری سفارش — فقط با کد + موبایل (دو عامل) ────────────────────────────
// GET /api/sg/orders?code=CNR-123456&phone=09… → سفارش + اقلام + پرداخت‌ها
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = (url.searchParams.get('code') ?? '').trim().toUpperCase();
  const phone = (url.searchParams.get('phone') ?? '').trim();
  if (!/^(CNR|SG)-\d{6}$/.test(code) || !sgValidPhone(phone)) {
    return NextResponse.json({ error: 'INVALID_INPUT', message: 'کد سفارش و شمارهٔ تماس را کامل و صحیح وارد کنید' }, { status: 400 });
  }
  const order = await db.sgOrder.findUnique({ where: { code }, include: { items: true, payments: true } });
  if (!order || order.phone !== phone) {
    // پیام یکسان برای «نبودن» و «عدم تطابق» — افشای اطلاعات نمی‌کند
    return NextResponse.json({ error: 'NOT_FOUND', message: 'سفارشی با این کد و شمارهٔ تماس یافت نشد' }, { status: 404 });
  }
  return NextResponse.json(
    {
      ok: true,
      order: {
        code: order.code,
        fullName: order.fullName,
        status: order.status,
        quotePending: order.quotePending,
        subtotal: order.subtotal,
        discount: order.discount,
        total: order.total,
        invoiceNo: order.invoiceNo,
        source: order.source,
        notes: order.notes,
        city: order.city,
        address: order.address,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
        items: order.items.map((i) => ({
          titleFa: i.titleFa,
          serviceName: i.serviceName,
          model: i.model,
          unit: i.unit,
          qty: i.qty,
          unitPrice: i.unitPrice,
          lineTotal: i.lineTotal,
          details: i.details,
        })),
        payments: order.payments.map((p) => ({ amount: p.amount, method: p.method, status: p.status, ref: p.ref, createdAt: p.createdAt })),
      },
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
