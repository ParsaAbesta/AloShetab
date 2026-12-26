import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { computeQuote } from '@/lib/pricing';
import { orderCode } from '@/lib/constants';
import { queueReport, logActivity } from '@/lib/reports';
import { formatJalaliTime } from '@/lib/jalali';
import { ORDER_STATUS } from '@/lib/constants';
import { logGeo } from '@/lib/geo';

export const dynamic = 'force-dynamic';

// ─── پیام ۲۷ (بازسازی): ثبت سفارش خدمات — جادوگر سفارش (OrderWizard)
// تخفیف معرف فقط فاکتور اول (تشخیص یکپارچهٔ دو میز)؛ حداقل فاکتور ۵م تومان؛
// متفرقه/درصدی → EXPERT_REVIEW (پرداخت پس از قیمت‌گذاری کارشناسی).
const schema = z.object({
  items: z.array(z.object({
    key: z.string().trim().min(2).max(80),
    qty: z.number().int().min(1).max(99),
    detailIds: z.array(z.string().max(40)).max(30).optional(),
  })).min(1).max(20),
  mode: z.enum(['ONSITE', 'REMOTE']),
  miscNotes: z.string().trim().max(2000).optional().nullable(),
  fullName: z.string().trim().min(3).max(120),
  nationalId: z.string().trim().regex(/^\d{10}$/, 'کد ملی باید ۱۰ رقم باشد'),
  mobile: z.string().trim().regex(/^09\d{9}$/, 'تلفن همراه باید با ۰۹ شروع شده و ۱۱ رقم باشد'),
  landline: z.string().trim().max(20).optional().nullable(),
  address: z.string().trim().min(10).max(600),
  plaque: z.string().trim().max(20).optional().nullable(),
  floor: z.string().trim().max(20).optional().nullable(),
  unit: z.string().trim().max(20).optional().nullable(),
  referralCode: z.string().trim().min(4).max(40).optional().nullable(), // کد ملی معرف (۱۰ رقم) یا کد معرف همکار/معرف (v1.1)
  care: z.boolean().optional(), // چیزینی کر اختیاری — انجام مجدد یک‌ماهه (پلن ۲٫۱)
});

/** POST /api/orders → { code, total, needsExpertise, … } */
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? 'دادهٔ سفارش نامعتبر است';
    return NextResponse.json({ error: 'INVALID_INPUT', message: msg }, { status: 400 });
  }
  const d = parsed.data;

  // محاسبهٔ قطعی سمت سرور — نرخ/ضرایب/تخفیف (معرف یک‌بار | وفاداری خریدمحور)/حداقل فاکتور
  const { quote, referral, loyalty } = await computeQuote({
    items: d.items,
    mode: d.mode,
    referralCode: d.referralCode,
    customerNationalId: d.nationalId,
    customerMobile: d.mobile,
    care: d.care === true,
    applyReferralDiscount: true,
  });
  if (quote.items.length === 0) {
    return NextResponse.json({ error: 'NO_ITEMS', message: 'خدمات انتخابی یافت نشد — سبد را بازبینی کنید' }, { status: 400 });
  }
  if (d.referralCode && !referral.ok) {
    return NextResponse.json({ error: 'REFERRAL_INVALID', message: referral.state === 'SELF' ? 'مشتری و معرف نمی‌توانند یک نفر باشند' : 'کد معرف معتبر نیست یا غیرفعال است' }, { status: 400 });
  }
  // v1.1: کد معرف همکار/معرف باید فعال باشد
  if (referral.ok && referral.partnerCode) {
    const p = await db.partner.findUnique({ where: { code: referral.partnerCode }, select: { active: true } });
    if (!p || !p.active) {
      return NextResponse.json({ error: 'REFERRAL_INVALID', message: 'این کد معرف غیرفعال است' }, { status: 400 });
    }
  }

  // مشتری — هر کد ملی = یک مشتری یکتا (و یک کد معرف یکتا)
  const customer = await db.customer.upsert({
    where: { nationalId: d.nationalId },
    update: {
      fullName: d.fullName,
      mobile: d.mobile,
      landline: d.landline ?? null,
      address: d.address,
      plaque: d.plaque ?? null,
      floor: d.floor ?? null,
      unit: d.unit ?? null,
    },
    create: {
      fullName: d.fullName,
      nationalId: d.nationalId,
      mobile: d.mobile,
      landline: d.landline ?? null,
      address: d.address,
      plaque: d.plaque ?? null,
      floor: d.floor ?? null,
      unit: d.unit ?? null,
    },
  });

  // کد یکتا با تلاش مجدد
  let code = orderCode();
  for (let i = 0; i < 5; i++) {
    const ex = await db.order.findUnique({ where: { code }, select: { id: true } });
    if (!ex) break;
    code = orderCode();
  }

  // شناسهٔ خدمات — پیش از ساخت سفارش (کلید خدمت → شناسه)
  const svcRows = await db.service.findMany({ where: { key: { in: quote.items.map((i) => i.key) } }, select: { id: true, key: true } });
  const svcId = new Map(svcRows.map((s) => [s.key, s.id]));

  // معرف واقعی (رابطهٔ OrderReferrer باید به مشتریِ معرف اشاره کند — نه به مشتریِ سفارش)
  let referrerCustomerId: string | null = null;
  if (referral.ok && d.referralCode && d.referralCode !== d.nationalId) {
    const ref = await db.customer.findUnique({ where: { nationalId: d.referralCode }, select: { id: true } });
    referrerCustomerId = ref?.id ?? null;
  }

  const status = quote.needsExpertise ? ORDER_STATUS.EXPERT_REVIEW : ORDER_STATUS.PENDING_PAYMENT;
  const order = await db.order.create({
    data: {
      code,
      customerId: customer.id,
      mode: d.mode,
      status,
      weekFactor: quote.factors.week,
      hourFactor: quote.factors.hour,
      dayFactor: quote.factors.day,
      modeFactor: quote.factors.mode,
      subtotal: quote.subtotal,
      grossTotal: quote.grossTotal,
      serviceMarkup: quote.serviceMarkup,
      discount: quote.discount,
      total: quote.total,
      minInvoiceAdj: quote.minInvoiceAdj,
      referralCode: referral.ok && !referral.partnerCode ? d.referralCode : null, // کد ملی معرف (فضای‌نام قدیم)
      referrerId: referrerCustomerId, // معرف واقعی (مشتری≠معرف در computeQuote تضمین شده)
      partnerCode: referral.ok && referral.partnerCode ? referral.partnerCode : null, // کد معرف همکار/معرف/مدیر (v1.1)
      fundsState: 'HELD', // v1.1: پول مشتری تا تائید نهایی در کیف پول چیزی‌نی
      needsExpertise: quote.needsExpertise,
      miscNotes: d.miscNotes ?? null,
      items: {
        create: quote.items.map((it) => {
          const src = d.items.find((x) => x.key === it.key);
          return {
            serviceId: svcId.get(it.key) ?? '',
            qty: it.qty,
            baseRate: it.baseRate,
            lineTotal: it.lineTotal,
            detailsExtra: it.detailsExtra,
            detailIds: src?.detailIds?.length ? JSON.stringify(src.detailIds) : null,
          };
        }),
      },
      events: {
        create: {
          status,
          noteFa: quote.needsExpertise
            ? 'سفارش ثبت شد — در انتظار بررسی و قیمت‌گذاری کارشناسی'
            : 'سفارش ثبت شد — در انتظار پرداخت',
          noteEn: quote.needsExpertise
            ? 'Order created — awaiting expert review and pricing'
            : 'Order created — awaiting payment',
        },
      },
    },
    include: { items: true },
  });

  // v1.0.1: ضدکلاهبرداری — ثبت موقعیت سطح شبکهٔ سفارش (بدون ذخیرهٔ IP خام)
  await logGeo('ORDER', req, code);

  await queueReport(
    'ORDER',
    `سفارش جدید ${code} ثبت شد`,
    [
      `کد سفارش: ${code} | مشتری: ${d.fullName} (${d.mobile})`,
      `خدمات: ${quote.items.map((i) => `${d.mode === 'REMOTE' ? '' : ''}${i.nameFa} ×${i.qty}`).join('، ')}`,
      `حالت انجام: ${d.mode === 'ONSITE' ? 'در محل مشتری' : 'از راه دور'}`,
      `مبلغ نهایی: ${quote.total.toLocaleString('fa-IR')} تومان${quote.discount > 0 ? ` (تخفیف ${quote.discountSrc === 'REFERRAL' ? '۲۰۰٬۰۰۰ تومانی خرید اول با کد معرف — فقط همین یک‌بار' : `وفاداری — سطح ${loyalty.tierFa}`} ${quote.discount.toLocaleString('fa-IR')} تومان)` : ''}`,
      d.referralCode && referral.ok ? `معرف: ${referral.partnerCode ?? d.referralCode}${referral.message ? ` — ${referral.message}` : ''}` : '',
      quote.needsExpertise ? 'نیاز به کارشناسی — تا قیمت قطعی، پرداخت باز نمی‌شود' : 'در انتظار پرداخت',
      d.miscNotes ? `توضیحات متفرقه: ${d.miscNotes}` : '',
      `آدرس: ${d.address}${d.plaque ? ` — پلاک ${d.plaque}` : ''}${d.floor ? ` طبقه ${d.floor}` : ''}${d.unit ? ` واحد ${d.unit}` : ''}`,
      `زمان: ${formatJalaliTime(new Date())}`,
    ].filter(Boolean).join('\n')
  );
  await logActivity('CUSTOMER', `ثبت سفارش ${code}`, `مبلغ: ${quote.total} | حالت: ${d.mode}`);

  return NextResponse.json({
    ok: true,
    code,
    status,
    needsExpertise: quote.needsExpertise,
    total: quote.total,
    grossTotal: quote.grossTotal,
    discount: quote.discount,
    discountSrc: quote.discountSrc,
    loyaltyTier: loyalty.tier,
    loyaltyTierFa: loyalty.tierFa,
    loyaltyPct: loyalty.pct,
    minInvoiceAdj: quote.minInvoiceAdj,
    customer: { fullName: customer.fullName, mobile: customer.mobile },
  });
}
