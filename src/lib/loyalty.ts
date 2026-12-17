// ─── وفاداری مشتری — v1.0 (قواعد مالک) ─────────────────────────────────────────
// ۱) هر مشتری فقط «یک‌بار» از کد معرف تخفیف می‌گیرد (فاکتور اول — تشخیص یکپارچهٔ
//    دو میز در referral.ts). پس از آن هیچ تخفیف معرفی تکرار نمی‌شود.
// ۲) «باقی تخفیف‌ها» نسبت به خریدهای خود مشتری محاسبه می‌شود — سطح‌بندی وفاداری:
//    ● مشتری همکار: جمع خرید ≥ ۳٬۰۰۰٬۰۰۰٬۰۰۰ تومان → تخفیف پیش‌فرض ۱۰٪
//    ● مشتری:       جمع خرید ≥   ۵۰۰٬۰۰۰٬۰۰۰ تومان → تخفیف پیش‌فرض ۵٪
// ۳) جمع خرید = فاکتورهای قطعی «خدمات» (PAID/SCHEDULED/IN_PROGRESS/DONE — بدون لغو
//    و بدون در انتظار پرداخت) + فاکتورهای قطعی «کالا» (CONFIRMED/SENT/DELIVERED).
// ۴) تخفیف وفاداری با تخفیف معرف «جمع نمی‌شود» — فقط بزرگ‌ترِ دو مقدار اعمال می‌گردد
//    (صداقت فاکتور: هیچ فاکتوری دو تخفیف هم‌زمان نمی‌بیند).
// ۵) همهٔ آستانه‌ها و درصدها از تنظیمات خوانده می‌شود (پنل ادمین → تنظیمات):
//    LOYALTY_ENABLE / LOYALTY_CUSTOMER_MIN / LOYALTY_PARTNER_MIN /
//    LOYALTY_CUSTOMER_PCT / LOYALTY_PARTNER_PCT
import { db } from '@/lib/db';
import { getSettings } from '@/lib/settings';

export type LoyaltyTier = 'NONE' | 'CUSTOMER' | 'PARTNER';

export interface LoyaltyInfo {
  tier: LoyaltyTier;
  spend: number; // جمع خریدهای قطعی‌شده تا امروز (تومان)
  pct: number; // درصد تخفیف وفاداری (۰ تا ۱۰۰)
  threshold: number; // آستانهٔ سطح بعدی (۰ = بالاترین سطح)
  nextTierFa: string | null;
  nextTierEn: string | null;
  remaining: number; // مبلغ باقی‌مانده تا سطح بعدی (۰ = رسیده/نامعلوم)
}

export const LOYALTY_LABELS: Record<LoyaltyTier, { fa: string; en: string }> = {
  NONE: { fa: 'مشتری عادی', en: 'Standard customer' },
  CUSTOMER: { fa: 'مشتری', en: 'Customer' },
  PARTNER: { fa: 'مشتری همکار', en: 'Partner customer' },
};

const PAID_SERVICE_STATUSES = ['PAID', 'SCHEDULED', 'IN_PROGRESS', 'DONE'];
const PAID_GOODS_STATUSES = ['CONFIRMED', 'SENT', 'DELIVERED'];

/** جمع خریدهای قطعی‌شدهٔ مشتری (خدمات + کالا) بر اساس کد ملی یا موبایل */
export async function loyaltySpend(p: { nationalId?: string | null; mobile?: string | null }): Promise<number> {
  let customerId: string | null = null;
  if (p.nationalId) {
    const c = await db.customer.findUnique({ where: { nationalId: p.nationalId }, select: { id: true } });
    customerId = c?.id ?? null;
  } else if (p.mobile) {
    const c = await db.customer.findFirst({ where: { OR: [{ mobile: p.mobile }, { landline: p.mobile }] }, select: { id: true } });
    customerId = c?.id ?? null;
  }
  const [svc, goods] = await Promise.all([
    customerId
      ? db.order.aggregate({
          where: { customerId, status: { in: PAID_SERVICE_STATUSES } },
          _sum: { total: true },
        })
      : Promise.resolve({ _sum: { total: null } } as { _sum: { total: number | null } }),
    p.mobile
      ? db.productOrder.aggregate({
          where: { mobile: p.mobile, status: { in: PAID_GOODS_STATUSES } },
          _sum: { total: true },
        })
      : Promise.resolve({ _sum: { total: null } } as { _sum: { total: number | null } }),
  ]);
  return (svc._sum.total ?? 0) + (goods._sum.total ?? 0);
}

/** سطح و درصد تخفیف وفاداری مشتری — برای پیش‌فاکتور و فاکتور قطعی هر دو میز */
export async function loyaltyFor(p: { nationalId?: string | null; mobile?: string | null }): Promise<LoyaltyInfo> {
  const s = await getSettings();
  const enable = (s.LOYALTY_ENABLE ?? '1') === '1';
  const customerMin = Math.max(parseInt(s.LOYALTY_CUSTOMER_MIN || '500000000', 10) || 500000000, 1);
  const partnerMin = Math.max(parseInt(s.LOYALTY_PARTNER_MIN || '3000000000', 10) || 3000000000, customerMin + 1);
  const customerPct = Math.min(Math.max(parseFloat(s.LOYALTY_CUSTOMER_PCT || '5') || 5, 0), 100);
  const partnerPct = Math.min(Math.max(parseFloat(s.LOYALTY_PARTNER_PCT || '10') || 10, 0), 100);

  const spend = await loyaltySpend(p);
  if (!enable) {
    return { tier: 'NONE', spend, pct: 0, threshold: customerMin, nextTierFa: LOYALTY_LABELS.CUSTOMER.fa, nextTierEn: LOYALTY_LABELS.CUSTOMER.en, remaining: Math.max(0, customerMin - spend) };
  }
  if (spend >= partnerMin) {
    return { tier: 'PARTNER', spend, pct: partnerPct, threshold: 0, nextTierFa: null, nextTierEn: null, remaining: 0 };
  }
  if (spend >= customerMin) {
    return { tier: 'CUSTOMER', spend, pct: customerPct, threshold: partnerMin, nextTierFa: LOYALTY_LABELS.PARTNER.fa, nextTierEn: LOYALTY_LABELS.PARTNER.en, remaining: Math.max(0, partnerMin - spend) };
  }
  return { tier: 'NONE', spend, pct: 0, threshold: customerMin, nextTierFa: LOYALTY_LABELS.CUSTOMER.fa, nextTierEn: LOYALTY_LABELS.CUSTOMER.en, remaining: Math.max(0, customerMin - spend) };
}

/** تصمیم نهایی فاکتور: بزرگ‌ترِ تخفیف معرف (فقط فاکتور اول) و تخفیف وفاداری */
export function pickDiscount(opts: { referralPct?: number; loyaltyPct?: number; loyaltyTier?: LoyaltyTier }): { pct: number; src: 'REFERRAL' | 'LOYALTY_CUSTOMER' | 'LOYALTY_PARTNER' | 'NONE' } {
  const r = Math.max(0, opts.referralPct ?? 0);
  const l = Math.max(0, opts.loyaltyPct ?? 0);
  if (r > 0 && r >= l) return { pct: r, src: 'REFERRAL' };
  if (l > 0) return { pct: l, src: opts.loyaltyTier === 'PARTNER' ? 'LOYALTY_PARTNER' : 'LOYALTY_CUSTOMER' };
  if (r > 0) return { pct: r, src: 'REFERRAL' };
  return { pct: 0, src: 'NONE' };
}

/** پلن ۱۹: تصمیم نهایی فاکتور با مقایسهٔ مبلغی — تخفیف معرف حالا مبلغ ثابت است
 *  (۲۰۰٬۰۰۰ تومان خرید اول)، تخفیف وفاداری درصدی از پایه. فقط بزرگ‌تر اعمال می‌شود؛
 *  هیچ فاکتوری دو تخفیف هم‌زمان نمی‌بیند و تخفیف هرگز از پایهٔ فاکتور بزرگ‌تر نمی‌شود. */
export function pickDiscountAmount(opts: {
  referralAmt?: number; // مبلغ ثابت تخفیف معرف (تومان) — ۰ یعنی مشمول نیست
  loyaltyPct?: number; // درصد تخفیف وفاداری
  base: number; // پایهٔ اعمال تخفیف (کالا + افزودنی | اجرت + افزودنی)
  loyaltyTier?: LoyaltyTier;
}): { amount: number; pct: number; src: 'REFERRAL' | 'LOYALTY_CUSTOMER' | 'LOYALTY_PARTNER' | 'NONE' } {
  const base = Math.max(0, opts.base);
  const r = Math.min(Math.max(0, Math.round(opts.referralAmt ?? 0)), base);
  const l = Math.min(Math.round((base * Math.max(0, opts.loyaltyPct ?? 0)) / 100), base);
  const pct = base > 0 ? Math.round((Math.max(r, l) / base) * 1000) / 10 : 0; // برای نمایش — یک رقم اعشار
  if (r > 0 && r >= l) return { amount: r, pct, src: 'REFERRAL' };
  if (l > 0) return { amount: l, pct, src: opts.loyaltyTier === 'PARTNER' ? 'LOYALTY_PARTNER' : 'LOYALTY_CUSTOMER' };
  if (r > 0) return { amount: r, pct, src: 'REFERRAL' };
  return { amount: 0, pct: 0, src: 'NONE' };
}
