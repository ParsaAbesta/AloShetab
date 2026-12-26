// ─── وفاداری — نردبان پنج‌سطحی پلن مالی ۲٫۱ (پیام ۴۱) ────────────────────────
// قواعد پلن ۲٫۱ («ChiziNi Plan Guide v2.1»):
//  ۱) تخفیف کد معرف فقط یک‌بار (فاکتور اول — تشخیص یکپارچهٔ دو میز در referral.ts).
//  ۲) نردبان وفاداری بر پایهٔ جمع خرید ۱۲ ماه اخیر:
//     ● برنزی — همهٔ کاربران: قیمت پایهٔ عادلانه + پوشش پایهٔ واجد شرایط
//     ● نقرهای — از ۲۰٬۰۰۰٬۰۰۰ تومان: تخفیف ۳٪ + پشتیبانی اولویتدار
//     ● طلایی — از ۶۰٬۰۰۰٬۰۰۰ تومان: تخفیف ۵٪ + یک بازانجام رایگان در سال
//     ● پلاتینیوم — از ۱۵۰٬۰۰۰٬۰۰۰ تومان: تخفیف ۷٪ + اعزام اولویتدار + پشتیبانی VIP
//     ● همکار — قرارداد رسمی کسبوکار: تخفیف ۸ تا ۱۲٪ + تسویهٔ اعتباری + مدیر حساب
//  ۳) جمع خرید = فاکتورهای قطعی «خدمات» (PAID/SCHEDULED/IN_PROGRESS/DONE — بدون لغو
//     و بدون در انتظار پرداخت) + فاکتورهای قطعی «کالا» (CONFIRMED/SENT/DELIVERED).
//  ۴) تخفیف‌ها با هم جمع نمی‌شوند — همیشه بزرگ‌ترینِ موجود اعمال می‌گردد.
//  ۵) همهٔ آستانه‌ها و درصدها از تنظیمات خوانده می‌شود (پنل ادمین → تنظیمات):
//     LOYALTY_T2_MIN/PCT | LOYALTY_T3_MIN/PCT | LOYALTY_T4_MIN/PCT |
//     LOYALTY_PARTNER_MIN/PCT
import { db } from '@/lib/db';
import { getSettings } from '@/lib/settings';

export type LoyaltyTier = 'NONE' | 'SILVER' | 'GOLD' | 'PLATINUM' | 'PARTNER';

export interface LoyaltyInfo {
  tier: LoyaltyTier;
  spend: number; // جمع خریدهای قطعی‌شده تا امروز (تومان)
  pct: number; // درصد تخفیف وفاداری (۰ تا ۱۰۰)
  threshold: number; // آستانهٔ سطح بعدی (۰ = بالاترین سطح)
  nextTierFa: string | null;
  nextTierEn: string | null;
  remaining: number; // مبلغ باقی‌مانده تا سطح بعدی (۰ = رسیده/نامعلوم)
}

/** برنزی = NONE (همهٔ کاربران، بدون تخفیف درصدی) */
export const LOYALTY_LABELS: Record<LoyaltyTier, { fa: string; en: string }> = {
  NONE: { fa: 'برنزی', en: 'Bronze' },
  SILVER: { fa: 'نقره‌ای', en: 'Silver' },
  GOLD: { fa: 'طلایی', en: 'Gold' },
  PLATINUM: { fa: 'پلاتینیوم', en: 'Platinum' },
  PARTNER: { fa: 'همکار', en: 'Business partner' },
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

function loyaltyFromSpend(
  spend: number,
  tiers: { tier: LoyaltyTier; min: number; pct: number }[],
): LoyaltyInfo {
  for (let i = tiers.length - 1; i >= 0; i--) {
    const t = tiers[i];
    if (spend >= t.min) {
      const next = tiers[i + 1] ?? null;
      return {
        tier: t.tier,
        spend,
        pct: t.pct,
        threshold: next?.min ?? 0,
        nextTierFa: next ? LOYALTY_LABELS[next.tier].fa : null,
        nextTierEn: next ? LOYALTY_LABELS[next.tier].en : null,
        remaining: next ? Math.max(0, next.min - spend) : 0,
      };
    }
  }
  const first = tiers[0];
  return {
    tier: 'NONE',
    spend,
    pct: 0,
    threshold: first?.min ?? 0,
    nextTierFa: LOYALTY_LABELS[first?.tier ?? 'SILVER'].fa,
    nextTierEn: LOYALTY_LABELS[first?.tier ?? 'SILVER'].en,
    remaining: Math.max(0, (first?.min ?? 0) - spend),
  };
}

/** سطح و درصد تخفیف وفاداری مشتری — نردبان پلن ۲٫۱ — برای پیش‌فاکتور و فاکتور قطعی هر دو میز */
export async function loyaltyFor(p: { nationalId?: string | null; mobile?: string | null }): Promise<LoyaltyInfo> {
  const s = await getSettings();
  const enable = (s.LOYALTY_ENABLE ?? '1') === '1';
  const pctOf = (v: string | undefined, d: number) => {
    const n = parseFloat(v ?? '');
    return Math.min(Math.max(Number.isFinite(n) ? n : d, 0), 100);
  };
  const minOf = (v: string | undefined, d: number) => {
    const n = parseInt(v ?? '', 10);
    return Number.isFinite(n) && n > 0 ? n : d;
  };
  const tiers = [
    { tier: 'SILVER' as LoyaltyTier, min: minOf(s.LOYALTY_T2_MIN, 20_000_000), pct: pctOf(s.LOYALTY_T2_PCT, 3) },
    { tier: 'GOLD' as LoyaltyTier, min: minOf(s.LOYALTY_T3_MIN, 60_000_000), pct: pctOf(s.LOYALTY_T3_PCT, 5) },
    { tier: 'PLATINUM' as LoyaltyTier, min: minOf(s.LOYALTY_T4_MIN, 150_000_000), pct: pctOf(s.LOYALTY_T4_PCT, 7) },
    { tier: 'PARTNER' as LoyaltyTier, min: minOf(s.LOYALTY_PARTNER_MIN, 3_000_000_000), pct: pctOf(s.LOYALTY_PARTNER_PCT, 10) },
  ];
  const spend = await loyaltySpend(p);
  if (!enable) {
    return {
      tier: 'NONE', spend, pct: 0, threshold: tiers[0].min,
      nextTierFa: LOYALTY_LABELS.SILVER.fa, nextTierEn: LOYALTY_LABELS.SILVER.en,
      remaining: Math.max(0, tiers[0].min - spend),
    };
  }
  return loyaltyFromSpend(spend, tiers);
}

/** تصمیم نهایی فاکتور: تخفیف‌ها جمع نمی‌شوند — بزرگ‌ترینِ موجود (پلن ۲٫۱) */
export function pickDiscount(opts: { referralPct?: number; loyaltyPct?: number; loyaltyTier?: LoyaltyTier }): { pct: number; src: 'REFERRAL' | 'LOYALTY' | 'NONE' } {
  const r = Math.max(0, opts.referralPct ?? 0);
  const l = Math.max(0, opts.loyaltyPct ?? 0);
  if (r > 0 && r >= l) return { pct: r, src: 'REFERRAL' };
  if (l > 0) return { pct: l, src: 'LOYALTY' };
  if (r > 0) return { pct: r, src: 'REFERRAL' };
  return { pct: 0, src: 'NONE' };
}

/** پلن ۲٫۱: تصمیم نهایی فاکتور با مقایسهٔ مبلغی — تخفیف معرف مبلغ ثابت (۲۰۰٬۰۰۰ تومان
 *  خرید اول)، تخفیف وفاداری/چیزینی+ درصدی از پایه. فقط بزرگ‌تر اعمال می‌شود؛ هیچ
 *  فاکتوری دو تخفیف هم‌زمان نمی‌بیند و تخفیف هرگز از پایهٔ فاکتور بزرگ‌تر نمی‌شود. */
export function pickDiscountAmount(opts: {
  referralAmt?: number; // مبلغ ثابت تخفیف معرف (تومان) — ۰ یعنی مشمول نیست
  loyaltyPct?: number; // درصد تخفیف وفاداری
  plusPct?: number; // درصد تخفیف همیشگی چیزینی+ (۵٪)
  base: number; // پایهٔ اعمال تخفیف (کالا + افزودنی | اجرت + افزودنی)
  loyaltyTier?: LoyaltyTier;
}): { amount: number; pct: number; src: 'REFERRAL' | 'LOYALTY' | 'PLUS' | 'NONE' } {
  const base = Math.max(0, opts.base);
  const r = Math.min(Math.max(0, Math.round(opts.referralAmt ?? 0)), base);
  const l = Math.min(Math.round((base * Math.max(0, opts.loyaltyPct ?? 0)) / 100), base);
  const p = Math.min(Math.round((base * Math.max(0, opts.plusPct ?? 0)) / 100), base);
  const best = Math.max(r, l, p);
  const pct = base > 0 ? Math.round((best / base) * 1000) / 10 : 0; // برای نمایش — یک رقم اعشار
  if (best <= 0) return { amount: 0, pct: 0, src: 'NONE' };
  if (r >= l && r >= p && r > 0) return { amount: r, pct, src: 'REFERRAL' };
  if (p >= l && p > 0) return { amount: p, pct, src: 'PLUS' };
  if (l > 0) return { amount: l, pct, src: 'LOYALTY' };
  return { amount: 0, pct: 0, src: 'NONE' };
}
