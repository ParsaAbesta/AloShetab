// ─── پیام ۲۷ (بازسازی): موتور قیمت‌گذاری میز خدمات — ضرایب تقویمی/ساعتی/حالت انجام + پلن ۳۳٪
// قواعد (پیام ۳۳: چت‌بات حذف شد — این قواعد مرجع رسمی قیمت‌گذاری است):
//   قیمت = نرخ پایه × ضریب روز هفته (پنجشنبه ×۱٫۱، جمعه ×۱٫۲) × ضریب ساعت
//          (۸–۱۷ ×۱ | ۱۷–۲۲ ×۱٫۱ | ۲۲–۸ ×۱٫۲۵) × نرخ روز خدمت + افزودنی پلن ۳۳٪ − تخفیف معرف
//   حالت «از راه دور» با ضریب REMOTE_FACTOR (پیش‌فرض ۰٫۷) ارزان‌تر می‌شود.
//   حداقل مبلغ هر فاکتور: MIN_INVOICE_AMOUNT (پیش‌فرض ۵٬۰۰۰٬۰۰۰ تومان) — تعدیل در همین موتور.
import { db } from '@/lib/db';
import { getSettings } from '@/lib/settings';
import { isFirstInvoiceAnyDesk } from '@/lib/referral';
import { loyaltyFor, pickDiscountAmount, LOYALTY_LABELS } from '@/lib/loyalty';
import { tehranDateKey } from '@/lib/jalali';

/** پلن ۳۳٪ میز خدمات — فقط خدمات (میز کالا پلن v3 دارد) — مسیر ادمین هم از همین ثابت می‌خواند */
export const SERVICE_MARKUP_PCT = 0.33;

/** هزینهٔ گارانتی خدمت — درخواست مالک (۱۴۰۵/۰۹/۲۵): روی مبلغ افزوده می‌شود (۴٪ برآورد خام، گرد هزارتومانی) */
export const SERVICE_WARRANTY_PCT = 0.04;

export interface QuoteItemLine {
  key: string;
  nameFa: string;
  nameEn: string;
  qty: number;
  baseRate: number;
  lineTotal: number; // baseRate × qty
  detailsExtra: number; // جمع ریز جزئیات × qty
  isMisc: boolean;
  percentValue: number | null;
  currency: string;
  detailNames: { id: string; nameFa: string; nameEn: string; price: number; qty: number }[];
}

export interface OrderQuote {
  items: QuoteItemLine[];
  factors: { week: number; hour: number; day: number; mode: number };
  subtotal: number; // مجموع (lineTotal + detailsExtra)
  grossTotal: number; // subtotal × ضرایب
  serviceMarkup: number; // پلن ۳۳٪
  discount: number;
  discountPct: number;
  discountSrc: 'REFERRAL' | 'LOYALTY_CUSTOMER' | 'LOYALTY_PARTNER' | 'NONE'; // منبع تخفیف — وفاداری v1.0
  minInvoiceAdj: number;
  minInvoice: number;
  warranty: { pct: number; amount: number }; // هزینهٔ گارانتی خدمت — روی مبلغ
  total: number; // مبلغ نهایی
  needsExpertise: boolean;
  mode: 'ONSITE' | 'REMOTE';
  currency: 'IRT' | 'USD';
}

export function weekFactorFor(date: Date): number {
  const wd = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Tehran', weekday: 'short' }).format(date);
  if (wd === 'Thu') return 1.1; // پنجشنبه
  if (wd === 'Fri') return 1.2; // جمعه
  return 1;
}

export function hourFactorFor(date: Date): number {
  const h = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Tehran', hour: '2-digit', hour12: false }).format(date)) % 24;
  if (h >= 8 && h < 17) return 1;
  if (h >= 17 && h < 22) return 1.1;
  return 1.25; // ۲۲–۸
}

export interface QuoteParams {
  items: { key: string; qty: number; detailIds?: string[] }[];
  mode: 'ONSITE' | 'REMOTE';
  referralCode?: string | null;
  customerNationalId?: string | null; // برای گارد مشتری≠معرف
  applyReferralDiscount?: boolean; // در /rate پیش‌نمایش تخفیف؛ در ثبت قطعی true
}

export interface QuoteResult {
  quote: OrderQuote;
  referral: { ok: boolean; state: 'OK' | 'NOT_FOUND' | 'SELF' | 'NONE'; message?: string; partnerCode?: string | null };
  loyalty: { tier: 'NONE' | 'CUSTOMER' | 'PARTNER'; tierFa: string; tierEn: string; pct: number; spend: number; remaining: number; nextTierFa: string | null };
}

/** محاسبهٔ کامل یک پیش‌فاکتور — از /api/orders/rate و /api/orders استفاده می‌شود */
export async function computeQuote(params: QuoteParams): Promise<QuoteResult> {
  const s = await getSettings();
  const now = new Date();
  const remoteFactor = Math.min(Math.max(parseFloat(s.REMOTE_FACTOR || '0.7') || 0.7, 0.3), 1);
  const minInvoice = parseInt(s.MIN_INVOICE_AMOUNT || '5000000', 10) || 5000000;
  // پلن ۱۹: تخفیف معرف = مبلغ ثابت ۲۰۰٬۰۰۰ تومان برای خرید اول (به‌جای درصد)
  const discountAmt = Math.max(0, parseInt(s.FIRST_INVOICE_DISCOUNT_AMT || '200000', 10) || 200000);

  const keys = params.items.map((i) => i.key);
  const services = await db.service.findMany({ where: { key: { in: keys }, active: true } });
  const svcBy = new Map(services.map((sv) => [sv.key, sv]));

  const allDetailIds = params.items.flatMap((i) => i.detailIds ?? []);
  const details = allDetailIds.length
    ? await db.serviceDetail.findMany({ where: { id: { in: allDetailIds }, active: true } })
    : [];
  const detBy = new Map(details.map((d) => [d.id, d]));

  const dayRateRow = await db.dayRate.findUnique({ where: { date: tehranDateKey(now) } });
  const dayF = dayRateRow?.multiplier ?? 1;
  const weekF = weekFactorFor(now);
  const hourF = hourFactorFor(now);
  const modeF = params.mode === 'REMOTE' ? remoteFactor : 1;
  const factors = weekF * hourF * dayF * modeF;

  const lines: QuoteItemLine[] = [];
  let needsExpertise = false;
  let currency: 'IRT' | 'USD' = 'IRT';

  for (const it of params.items) {
    const sv = svcBy.get(it.key);
    if (!sv) continue;
    const qty = Math.min(Math.max(1, Math.round(it.qty || 1)), 99);
    const selDetails = (it.detailIds ?? []).map((id) => detBy.get(id)).filter((d): d is NonNullable<typeof d> => !!d);
    const perUnitExtra = selDetails.reduce((sum, d) => sum + d.price, 0);
    const lineTotal = sv.baseRate * qty;
    const detailsExtra = perUnitExtra * qty;
    lines.push({
      key: sv.key,
      nameFa: sv.nameFa,
      nameEn: sv.nameEn,
      qty,
      baseRate: sv.baseRate,
      lineTotal,
      detailsExtra,
      isMisc: sv.isMisc,
      percentValue: sv.percentValue,
      currency: sv.currency,
      detailNames: selDetails.map((d) => ({ id: d.id, nameFa: d.nameFa, nameEn: d.nameEn, price: d.price, qty })),
    });
    if (sv.isMisc || sv.percentValue != null) needsExpertise = true;
    if (sv.currency === 'USD') currency = 'USD';
  }

  const subtotal = lines.reduce((sum, l) => sum + l.lineTotal + l.detailsExtra, 0);
  const grossTotal = Math.round(subtotal * factors);
  const warrantyFee = Math.round((grossTotal * SERVICE_WARRANTY_PCT) / 1000) * 1000; // گارانتی — قبل از پورسانت
  const serviceMarkup = Math.round((grossTotal + warrantyFee) * SERVICE_MARKUP_PCT);

  // اعتبارسنجی معرف — گاردها: معرف باید ثبت باشد؛ مشتری ≠ معرف
  // v1.1: دو فضای‌نام کد معرف — کد ملی معرف (۱۰ رقم) و کد معرف همکار/معرف/مدیر (CHIZINI-OWNER | HM-XXXXXX | MR-XXXXXX)
  // پلن ۱۹: کد معرف معتبر در «هر» سفارش ثبت می‌شود (حق معرف = ۵۰٪ سود خالص در هر خرید)،
  // ولی «تخفیف ۲۰۰٬۰۰۰ تومانی» فقط خرید اول مشتری معرفی‌شده است.
  let referral: QuoteResult['referral'] = { ok: false, state: 'NONE' };
  let referralAmt = 0;
  let referralIsFirst = false;
  const code = (params.referralCode ?? '').trim();
  if (code) {
    if (/^\d{10}$/.test(code)) {
      // فضای‌نام قدیم — معرفِ مشتری با کد ملی
      const referrer = await db.customer.findUnique({ where: { nationalId: code }, select: { nationalId: true, fullName: true } });
      if (!referrer) {
        referral = { ok: false, state: 'NOT_FOUND' };
      } else if (params.customerNationalId && params.customerNationalId.trim() === code) {
        referral = { ok: false, state: 'SELF' };
      } else {
        referralIsFirst = await isFirstInvoiceAnyDesk({ nationalId: params.customerNationalId ?? undefined, mobile: undefined });
        referral = { ok: true, state: 'OK', ...(referralIsFirst ? {} : { message: 'این مشتری قبلاً فاکتور داشته است — بدون تخفیف خرید اول' }) };
        // تخفیف ثابت ۲۰۰٬۰۰۰ تومانی فقط فاکتور اول (V4.1: تشخیص یکپارچه بین دو میز)
        if (referralIsFirst && params.applyReferralDiscount) {
          referralAmt = discountAmt;
        }
      }
    } else {
      // فضای‌نام v1.1 — کد معرف همکار/معرف/مدیر (OwnerCode)
      const partner = await db.partner.findUnique({ where: { code: code.toUpperCase() }, select: { code: true, kind: true, active: true, nationalId: true } });
      if (!partner || !partner.active) {
        referral = { ok: false, state: 'NOT_FOUND' };
      } else if (partner.nationalId && params.customerNationalId && partner.nationalId === params.customerNationalId.trim()) {
        referral = { ok: false, state: 'SELF' };
      } else {
        referralIsFirst = await isFirstInvoiceAnyDesk({ nationalId: params.customerNationalId ?? undefined, mobile: undefined });
        referral = { ok: true, state: 'OK', partnerCode: partner.code, ...(referralIsFirst ? {} : { message: 'این مشتری قبلاً فاکتور داشته است — بدون تخفیف خرید اول' }) };
        if (referralIsFirst && params.applyReferralDiscount) {
          // پلن ۱۹: تخفیف خرید اول کد معرف همکار/معرف/مدیر = همان مبلغ ثابت ۲۰۰٬۰۰۰ تومان
          referralAmt = discountAmt;
        }
      }
    }
  }

  // ─── وفاداری v1.0: باقی تخفیف‌ها نسبت به خریدهای خود مشتری ───
  // هر مشتری فقط یک‌بار تخفیف معرف می‌گیرد؛ از فاکتور بعد به بعد، تخفیف از سطح
  // خرید او می‌آید (مشتری ≥ ۵۰۰م / مشتری همکار ≥ ۳ میلیارد). جمع تخفیف‌ها ممنوع؛
  // فقط بزرگ‌ترِ (معرف | وفاداری) اعمال می‌شود.
  const loyalty = params.customerNationalId
    ? await loyaltyFor({ nationalId: params.customerNationalId })
    : { tier: 'NONE' as const, spend: 0, pct: 0, threshold: 0, nextTierFa: null, nextTierEn: null, remaining: 0 };
  // پلن ۱۹: مقایسهٔ مبلغی — بزرگ‌ترِ (تخفیف ثابت معرف | درصد وفاداری) اعمال می‌شود
  const discountBase = grossTotal + warrantyFee + serviceMarkup;
  const pick = pickDiscountAmount({ referralAmt, loyaltyPct: loyalty.pct, base: discountBase, loyaltyTier: loyalty.tier });
  const discountPct = discountBase > 0 ? pick.amount / discountBase : 0;
  const discount = pick.amount;

  let total = grossTotal + warrantyFee + serviceMarkup - discount;
  const minInvoiceAdj = Math.max(0, minInvoice - total);
  total += minInvoiceAdj;

  return {
    quote: {
      items: lines,
      factors: { week: weekF, hour: hourF, day: dayF, mode: modeF },
      subtotal,
      grossTotal,
      serviceMarkup,
      discount,
      discountPct,
      discountSrc: pick.src,
      minInvoiceAdj,
      minInvoice,
      warranty: { pct: SERVICE_WARRANTY_PCT * 100, amount: warrantyFee },
      total,
      needsExpertise,
      mode: params.mode,
      currency,
    },
    referral,
    loyalty: {
      tier: loyalty.tier,
      tierFa: LOYALTY_LABELS[loyalty.tier].fa,
      tierEn: LOYALTY_LABELS[loyalty.tier].en,
      pct: loyalty.pct,
      spend: loyalty.spend,
      remaining: loyalty.remaining,
      nextTierFa: loyalty.nextTierFa,
    },
  };
}
