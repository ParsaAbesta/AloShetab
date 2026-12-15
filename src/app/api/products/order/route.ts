import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getSettings } from '@/lib/settings';
import { computeOfferPolicy } from '@/lib/policy';
import { isPriceFresh, freshCutoffJalaliKey, courierFeeFor, roundPrice, PRICE_RULE_V3 } from '@/lib/inventory';
import { isFirstInvoiceAnyDesk } from '@/lib/referral';
import { loyaltyFor, pickDiscount, LOYALTY_LABELS } from '@/lib/loyalty';
import { queueReport, logActivity } from '@/lib/reports';
import { formatJalaliTime } from '@/lib/jalali';
import { HEAVY_GOODS_CATEGORIES } from '@/lib/constants';
import { logGeo } from '@/lib/geo';

export const dynamic = 'force-dynamic';

// ─── پیام ۲۷ (بازسازی): ثبت سفارش کالا از میز کالا (Products.tsx)
// پلن v3: پایهٔ فروش = گران‌ترین فروشگاه | افزودنی = سهم کارشناس + افزایش قیمت پلتفرم
//          | پیک | حداقل فاکتور ۵٬۰۰۰٬۰۰۰ تومان | خرید از ارزان‌ترین انبار (محرمانه)
const schema = z.object({
  productKey: z.string().trim().min(2).max(80),
  qty: z.number().int().min(1).max(99),
  fullName: z.string().trim().min(3).max(120),
  mobile: z.string().trim().regex(/^09\d{9}$/, 'تلفن همراه باید با ۰۹ شروع شده و ۱۱ رقم باشد'),
  address: z.string().trim().min(10).max(600),
  plaque: z.string().trim().min(1).max(20),
  floor: z.string().trim().min(1).max(20),
  unit: z.string().trim().min(1).max(20),
  postalCode: z.string().trim().regex(/^\d{10}$/).optional().nullable(),
  serviceItems: z.array(z.object({
    title: z.string().trim().min(2).max(120),
    price: z.number().int().min(0).max(5_000_000_000),
    qty: z.number().int().min(1).max(9),
  })).max(8).optional(),
  notes: z.string().trim().max(2000).optional().nullable(),
  referrerCode: z.string().trim().min(4).max(40).optional().nullable(), // کد ملی معرف یا کد معرف همکار/معرف (v1.1)
});

const toThousands = (v: number) => Math.round(v / 1000) * 1000;

/** POST /api/products/order → OrderResult (شکل دقیق موردانتظار Products.tsx) */
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? 'دادهٔ سفارش نامعتبر است';
    return NextResponse.json({ error: 'INVALID_INPUT', message: msg }, { status: 400 });
  }
  const d = parsed.data;

  const product = await db.product.findUnique({ where: { key: d.productKey } });
  if (!product || !product.active || product.priceStatus === 'FROZEN') {
    return NextResponse.json({ error: 'NOT_AVAILABLE', message: 'این کالا در حال حاضر قابل سفارش نیست' }, { status: 400 });
  }

  const s = await getSettings();
  const minInvoice = parseInt(s.MIN_INVOICE_AMOUNT || '5000000', 10) || 5000000;
  const shebaThreshold = parseInt(s.SHEBA_THRESHOLD || minInvoice.toString(), 10) || minInvoice;
  const courierSmall = parseInt(s.COURIER_FEE_SMALL || '250000', 10) || 250000;
  const courierHeavy = parseInt(s.COURIER_FEE_HEAVY || '750000', 10) || 750000;
  const expertPct = Math.max((parseFloat(s.EXPERT_SHARE_PCT) || 18) / 100, 0.165);
  const platformPct = Math.min(Math.max((parseFloat(s.PLATFORM_MARGIN_PCT) || 12) / 100, 0.1), 0.165);
  const cutoff = freshCutoffJalaliKey(s.PRICE_FRESH_FROM);

  // پایهٔ فروش — همان موتور میز کالا (گران‌ترین فروشگاه؛ در نبود استعلام فعال، قیمت ثبت‌شده)
  const offers = await db.productOffer.findMany({ where: { productId: product.id, active: true } });
  const policy = computeOfferPolicy(
    offers.map((o) => ({
      side: (o.side as 'STORE' | 'WAREHOUSE') ?? 'STORE',
      offeredPrice: o.offeredPrice,
      negotiatedPrice: o.negotiatedPrice,
      stockQty: o.stockQty,
      storeName: o.storeName,
      fetchedAt: o.fetchedAt,
      active: o.active,
      shamsi: o.fetchedShamsi,
    })),
    { expertPct, platformPct }
  );
  const sellBase = policy.sellBase && isPriceFresh(product.priceDate, cutoff) ? roundPrice(policy.sellBase) : product.price;

  // محاسبات صفحهٔ پرداخت — همان گردکردن کلاینت (هزار تومانی) برای هم‌خوانی کامل
  const goodsTotal = sellBase * d.qty;
  const expertShareAmount = toThousands(goodsTotal * expertPct);
  const platformMarginAmount = toThousands(goodsTotal * platformPct);
  // ─── هزینهٔ گارانتی کالا — درخواست مالک (۱۴۰۵/۰۹/۲۵): ۳٪ پایهٔ فروش، هزارتومانی — روی مبلغ افزوده می‌شود ───
  const warrantyFee = toThousands(goodsTotal * 0.03);
  const markupAmount = expertShareAmount + platformMarginAmount + warrantyFee;
  const courierFee = courierFeeFor(product.category, product.section, courierSmall, courierHeavy);
  const servicesTotal = (d.serviceItems ?? []).reduce((sum, i) => sum + i.price * i.qty, 0);

  // ─── وفاداری v1.0: کد معرف فقط یک‌بار؛ باقی تخفیف‌ها نسبت به خریدهای مشتری ──
  // تخفیف وفاداری فقط روی (کالا + افزودنی) اعمال می‌شود؛ پیک و خدمات کنار خرید مشمول تخفیف نیستند.
  // جمع تخفیف معرف و وفاداری ممنوع است — فقط بزرگ‌ترِ دو مقدار فاکتور می‌بیند.
  const loyalty = await loyaltyFor({ mobile: d.mobile });
  let referrerPct = 0;
  let referrerCode: string | null = null;
  let partnerCode: string | null = null;
  let firstInvoice = false;
  if (d.referrerCode) {
    if (/^\d{10}$/.test(d.referrerCode)) {
      const ref = await db.customer.findUnique({ where: { nationalId: d.referrerCode }, select: { nationalId: true, fullName: true } });
      if (!ref) {
        return NextResponse.json({ error: 'REFERRAL_INVALID', message: 'کد ملی معرف در سامانه ثبت نشده است' }, { status: 400 });
      }
      referrerCode = d.referrerCode;
      firstInvoice = await isFirstInvoiceAnyDesk({ mobile: d.mobile });
      if (firstInvoice) referrerPct = Math.min(Math.max(parseFloat(s.FIRST_INVOICE_DISCOUNT_PCT || '10') || 10, 0), 100);
    } else {
      // v1.1 — کد معرف همکار/معرف/مدیر (OwnerCode)
      const p = await db.partner.findUnique({ where: { code: d.referrerCode.toUpperCase() }, select: { code: true, active: true } });
      if (!p || !p.active) {
        return NextResponse.json({ error: 'REFERRAL_INVALID', message: 'کد معرف معتبر نیست یا غیرفعال است' }, { status: 400 });
      }
      partnerCode = p.code;
      firstInvoice = await isFirstInvoiceAnyDesk({ mobile: d.mobile });
      if (firstInvoice) referrerPct = Math.min(Math.max(parseFloat(s.PARTNER_FIRST_DISCOUNT_PCT || '10') || 10, 0), 100);
    }
  }
  const pick = pickDiscount({ referralPct: referrerPct, loyaltyPct: loyalty.pct, loyaltyTier: loyalty.tier });
  const discountBase = goodsTotal + markupAmount;
  const loyaltyAmount = Math.round((discountBase * pick.pct) / 100);

  const beforeMin = goodsTotal + markupAmount + courierFee + servicesTotal - loyaltyAmount;
  const minInvoiceAdj = Math.max(0, minInvoice - beforeMin);
  const total = beforeMin + minInvoiceAdj;

  // خرید از ارزان‌ترین انبار (توافقی) — محرمانه؛ فقط در دیتابیس/گزارش بک‌اند
  const purchaseAmount = policy.buyTarget ? policy.buyTarget * d.qty : 0;

  // گارد معرف در بلوک وفاداری بالا انجام شد؛ متغیرها همان‌جا پر می‌شوند
  // کد یکتا ASP-XXXXXX
  let code = `ASP-${Math.floor(100000 + Math.random() * 900000)}`;
  for (let i = 0; i < 5; i++) {
    const ex = await db.productOrder.findUnique({ where: { code }, select: { id: true } });
    if (!ex) break;
    code = `ASP-${Math.floor(100000 + Math.random() * 900000)}`;
  }

  const paySheba = total >= shebaThreshold;
  const po = await db.productOrder.create({
    data: {
      code,
      productId: product.id,
      qty: d.qty,
      unitPrice: sellBase,
      total,
      listTotal: goodsTotal,
      markupPct: expertPct + platformPct,
      expertSharePct: expertPct,
      platformMarginPct: platformPct,
      markupAmount,
      purchaseAmount,
      courierFee,
      minInvoiceAdj,
      fullName: d.fullName,
      mobile: d.mobile,
      address: d.address,
      plaque: d.plaque,
      floor: d.floor,
      unit: d.unit,
      postalCode: d.postalCode ?? null,
      leadTimeDays: product.section === 'SOFTWARE' || product.section === 'OWN' ? '1-3' : '3-7',
      paySheba,
      referrerCode,
      partnerCode, // v1.1: کد معرف همکار/معرف/مدیر
      firstInvoice,
      fundsState: 'HELD', // v1.1: پول مشتری تا تائید نهایی در کیف پول چیزی‌نی
      loyaltyTier: loyalty.tier,
      loyaltyPct: pick.pct,
      loyaltyAmount,
      notes: d.notes ?? null,
      status: 'PENDING',
      services: { create: (d.serviceItems ?? []).map((i) => ({ title: i.title, price: i.price, qty: i.qty })) },
    },
    include: { services: true },
  });

  // v1.0.1: ضدکلاهبرداری — ثبت موقعیت سطح شبکهٔ سفارش کالا (بدون ذخیرهٔ IP خام)
  await logGeo('ORDER', req, code);

  await queueReport(
    'PRODUCT',
    `سفارش کالای جدید ${code} ثبت شد`,
    [
      `کد سفارش: ${code} | کالا: ${product.nameFa} × ${d.qty.toLocaleString('fa-IR')}`,
      `مشتری: ${d.fullName} (${d.mobile})`,
      `آدرس دقیق: ${d.address} — پلاک ${d.plaque}، طبقه ${d.floor}، واحد ${d.unit}${d.postalCode ? `، کدپستی ${d.postalCode}` : ''}`,
      `مبلغ نهایی: ${total.toLocaleString('fa-IR')} تومان${minInvoiceAdj > 0 ? ` (تعدیل حداقل فاکتور +${minInvoiceAdj.toLocaleString('fa-IR')})` : ''}${loyaltyAmount > 0 ? ` — تخفیف وفاداری ${pick.pct.toLocaleString('fa-IR')}٪ (سطح ${LOYALTY_LABELS[loyalty.tier].fa}) −${loyaltyAmount.toLocaleString('fa-IR')}` : ''}`,
      `دریافت: ${paySheba ? 'شبای حساب دریافت (بانک مهر ایران)' : 'درگاه/کارت'}`,
      referrerCode ? `معرف: ${partnerCode ?? referrerCode} — ${firstInvoice ? 'فاکتور اول (تخفیف معرف فقط همین یک‌بار و به‌شرط بزرگ‌تر بودن از وفاداری)' : 'قبلاً فاکتور داشته (بدون تخفیف/پورسانت معرف)'}` : 'بدون معرف',
      po.services.length ? `خدمات کنار خرید: ${po.services.map((x) => x.title).join('، ')}` : '',
      d.notes ? `یادداشت مشتری: ${d.notes}` : '',
      `زمان: ${formatJalaliTime(new Date())}`,
    ].filter(Boolean).join('\n')
  );
  await logActivity('CUSTOMER', `سفارش کالا ${code}`, `کالا: ${product.nameFa} × ${d.qty} | مبلغ: ${total}`);

  // پاسخ — شکل دقیق OrderResult در Products.tsx (بدون هیچ سهم محرمانه)
  return NextResponse.json({
    ok: true,
    code,
    total,
    goodsTotal,
    expertSharePct: expertPct,
    platformMarginPct: platformPct,
    markupPct: expertPct + platformPct,
    expertShareAmount,
    platformMarginAmount,
    warrantyFee,
    markupAmount,
    courierFee,
    servicesTotal,
    minInvoice,
    minInvoiceAdj,
    loyaltyTier: loyalty.tier,
    loyaltyTierFa: LOYALTY_LABELS[loyalty.tier].fa,
    loyaltyPct: pick.pct,
    loyaltyAmount,
    discountSrc: pick.src,
    leadTimeDays: po.leadTimeDays,
    paySheba,
    sheba: paySheba ? (s.SHEBA_RECEIVING || null) : null,
    pol: paySheba ? (s.POL_RECEIVING || null) : null,
    accountName: s.ACCOUNT_NAME || 'چیزی‌نی',
    nameFa: product.nameFa,
  });
}
