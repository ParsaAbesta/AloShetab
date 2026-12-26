// ─── پلن مالی ۲٫۱ (۱۴۰۵/۱۰/۰۵ — پیام ۴۱) — قواعد تقسیم و قیمت‌گذاری ──────────
// جایگزین کامل پلن ۱۹ (۱۴۰۵/۰۹/۲۷). متن مرجع: «ChiziNi Plan Guide v2.1».
//
//  ۱) تخفیف کد معرف: «۲۰۰٬۰۰۰ تومان تخفیف برای اولین خرید» — یک‌بار در عمر مشتری
//     (تشخیص یکپارچهٔ دو میز در referral.ts)؛ با سایر تخفیف‌ها جمع نمی‌شود.
//  ۲) سود کل چیزینی از میز خدمات: «۳۳٪ مبلغ انجام کار» — ۶۷٪ مابقی، سهم کارشناس/
//     همکار انجام‌دهنده؛ هیچ افزودنی روی قیمت مشتری ندارد.
//  ۳) حق معرف: «۴۰٪ سود چیزینی» در هر خرید معرفی‌شده (خدمات یا کالا)؛ واریز پس از
//     پنجرهٔ ۱۴ روزهٔ استرداد؛ بدون سقف ماهانه.
//  ۴) قیمت‌گذاری میز کالا: قیمت پایهٔ هر کالا = «میانهٔ قیمت فروشگاه‌های معتبر»
//     (استعلام روزانه و بروزرسانی خودکار با نوسان بازار) + «حاشیهٔ شفاف ۵ تا ۸٪»
//     + هزینهٔ واقعی ارسال. روایت «ارزان‌ترین انبار» و «زیر مرجع» حذف شد.
//  ۵) چیزینی کر: خدمات ۲٪ (انجام مجدد یک‌ماهه) | کالا ۱٪ (تعویض ۷ روزه) — اختیاری.
//     پوشش پایهٔ خدمت (۷ روز عیوب اجرا) رایگان است.
//  ۶) هزینهٔ اعزام و بازدید: ۱۵۰ تا ۴۰۰ هزار تومان (دستمحور) — فقط در انصراف پس
//     از اعزام دریافت و در انجام خدمت کامل از فاکتور کسر می‌شود.
//  ۷) جریان بانکی: واریزها به حساب «ملی یا مهر» به انتخاب ادمین/مدیر
//     (تنظیمات SETTLEMENT_DEST_BANK) انجام می‌شود.
//
// نمونهٔ عددی خدمات (بدون تخفیف — مطابق پلن ۲٫۱): وصولی ۲٬۴۰۰٬۰۰۰ تومان ←
//   کارشناس ۱٬۶۰۸٬۰۰۰ (۶۷٪) | سود چیزینی ۷۹۲٬۰۰۰ (۳۳٪)
//   در صورت معرفی: حق معرف ۳۱۶٬۸۰۰ (۴۰٪ سود چیزینی) | چیزی‌نی ۴۷۵٬۲۰۰
// نمونهٔ کالا (پلن ۲٫۱): میانهٔ بازار لپتاپ ۹۴٬۰۰۰٬۰۰۰ + حاشیهٔ ۵٪ (۴٬۷۰۰٬۰۰۰)
//   + ارسال ۳۵۰٬۰۰۰ = ۹۹٬۰۵۰٬۰۰۰ تومان (با تخفیف خرید اول: ۹۸٬۸۵۰٬۰۰۰)

import { SG_BANK_ACCOUNTS } from '@/lib/sg';

export interface Plan21Settings {
  servicesPerformerPct: number; // 0.67 — سهم همکار انجام‌دهنده از مبلغ کل دریافتی
  chiziniServicesPct: number; // 0.33 — سود کل چیزینی از میز خدمات
  referrerOfProfitPct: number; // 0.40 — حق معرف از سود چیزینی
  goodsMarginPct: number; // 6 — حاشیهٔ شفاف کالا (٪) — باند ۵ تا ۸
  goodsMarginPctMin: number; // 5
  goodsMarginPctMax: number; // 8
  firstInvoiceDiscountAmt: number; // 200000 — تخفیف ثابت خرید اول با کد معرف (تومان)
}

export const PLAN21_DEFAULTS: Plan21Settings = {
  servicesPerformerPct: 0.67,
  chiziniServicesPct: 0.33,
  referrerOfProfitPct: 0.4,
  goodsMarginPct: 6,
  goodsMarginPctMin: 5,
  goodsMarginPctMax: 8,
  firstInvoiceDiscountAmt: 200000,
};

/** سازگاری نام با کدهای قبلی — PLAN19_DEFAULTS همان PLAN21 است */
export const PLAN19_DEFAULTS: Plan21Settings = PLAN21_DEFAULTS;
export type Plan19Settings = Plan21Settings;

export interface ServicesSettlement {
  collected: number; // مبلغ کل دریافتی خدمت (پس از تخفیف‌ها)
  performer: number; // سهم همکار انجام‌دهنده — ۶۷٪ وصولی (پلن ۲٫۱)
  netBeforeReferrer: number; // سود کل چیزینی — ۳۳٪ وصولی
  referrer: number; // حق معرف — ۴۰٪ سود چیزینی؛ در هر خرید معرفی‌شده
  company: number; // سود نهایی چیزینی پس از حق معرف
  performerRate: number;
  referrerRate: number;
  issues: string[];
}

/** تسویهٔ میز خدمات بر پایهٔ پلن ۲٫۱ — مبنای همهٔ نرخ‌ها «مبلغ کل دریافتی» است */
export function settleServices19(params: {
  collected: number;
  referred: boolean;
  settings?: Partial<Plan21Settings>;
}): ServicesSettlement {
  const s = { ...PLAN21_DEFAULTS, ...(params.settings || {}) };
  const issues: string[] = [];
  const collected = Math.max(0, Math.round(params.collected));
  const performer = Math.round(collected * s.servicesPerformerPct); // ۶۷٪ مبلغ کل دریافتی
  const netBeforeReferrer = collected - performer; // ۳۳٪ — سود کل چیزینی
  const referrer = params.referred && collected > 0 ? Math.round(netBeforeReferrer * s.referrerOfProfitPct) : 0;
  const company = netBeforeReferrer - referrer;
  if (company < 0) issues.push('SERVICES_COMPANY_NEGATIVE');
  return { collected, performer, netBeforeReferrer, referrer, company, performerRate: s.servicesPerformerPct, referrerRate: s.referrerOfProfitPct, issues };
}

export interface GoodsSettlement {
  saleTotal: number; // فروش کالا = میانهٔ مرجع + حاشیهٔ پلن ۲٫۱ (listTotal)
  purchaseTotal: number; // میانهٔ قیمت فروشگاه‌های معتبر (مرجع) — ثبت‌شده هنگام سفارش
  marginPct: number; // حاشیهٔ اعمال‌شده (٪)
  courierFee: number; // ارسال
  profit: number; // سود چیزینی از کالا = فروش − مرجع − ارسال
  referrer: number; // حق معرف — ۴۰٪ سود؛ در هر خرید معرفی‌شده
  company: number;
  referrerRate: number;
  ok: boolean;
  issues: string[];
}

/** تسویهٔ میز کالا بر پایهٔ پلن ۲٫۱ — سود = حاشیهٔ شفاف روی میانهٔ مرجع (منهای ارسال) */
export function settleGoods19(params: {
  saleTotal: number;
  purchaseTotal: number;
  courierFee?: number;
  referred?: boolean;
  settings?: Partial<Plan21Settings>;
}): GoodsSettlement {
  const s = { ...PLAN21_DEFAULTS, ...(params.settings || {}) };
  const issues: string[] = [];
  const courierFee = params.courierFee ?? 0;
  const marginPct = s.goodsMarginPct;
  const profit = params.saleTotal - params.purchaseTotal - courierFee;
  const ok = profit > 0;
  if (!ok) issues.push('GOODS_PROFIT_NOT_POSITIVE');
  const referred = !!params.referred;
  const referrer = referred && ok ? Math.round(profit * s.referrerOfProfitPct) : 0;
  const company = ok ? profit - referrer : 0;
  return {
    saleTotal: params.saleTotal,
    purchaseTotal: params.purchaseTotal,
    marginPct,
    courierFee,
    profit,
    referrer,
    company,
    referrerRate: s.referrerOfProfitPct,
    ok,
    issues,
  };
}

export interface BankRouting {
  dest: { name: string; card: string; sheba: string; amount: number }; // حساب واریز به انتخاب ادمین/مدیر
  destLabel: string;
}

/** حساب واریز به انتخاب ادمین/مدیر — «ملی یا مهر» (پیام ۴۱ — بند ۲) */
export function settlementDestFromRecord(rec: Record<string, string>): { bankKey: string; account: (typeof SG_BANK_ACCOUNTS)[number] } {
  const key = (rec.SETTLEMENT_DEST_BANK || 'MEHR').toUpperCase() === 'MELLI' ? 'MELLI' : 'MEHR';
  const account = SG_BANK_ACCOUNTS.find((a) => (key === 'MELLI' ? a.bank.includes('ملی') : a.bank.includes('مهر'))) ?? SG_BANK_ACCOUNTS[0];
  return { bankKey: key, account };
}

/** روتینگ بانکی هر تسویه — مقصد واریز = حساب انتخابی ادمین/مدیر (محرمانه؛ فقط گزارش پنل/ایمیل مالک) */
export function bankRouting19(params: {
  amount: number; // مبلغ قابل واریز (سهم/حق معرف/خرید/پیک — بسته به جریان)
  purposeFa: string; // شرح واریز
  settingsRec?: Record<string, string>;
}): BankRouting {
  const dest = settlementDestFromRecord(params.settingsRec ?? {});
  return {
    dest: {
      name: dest.account.bank,
      card: dest.account.card,
      sheba: dest.account.sheba,
      amount: Math.max(0, params.amount),
    },
    destLabel: `${params.purposeFa} → ${dest.account.bank}`,
  };
}

/** خواندن نرخ‌های پلن ۲٫۱ از رکورد تنظیمات.
 *  کلیدهای منسوخ پلن‌های ۱۷/۱۸ (SERVICES_REFERRER_PCT_FIRST و…) و کلید پلن ۱۹
 *  (GOODS_MARKET_UNDERCUT — روایت «زیر مرجع») دیگر استفاده نمی‌شوند. */
export function plan19SettingsFromRecord(rec: Record<string, string>): Plan21Settings {
  const num = (v: string | undefined, d: number) => {
    const n = parseFloat(v ?? '');
    return Number.isFinite(n) ? n / 100 : d;
  };
  const numPct = (v: string | undefined, d: number) => {
    const n = parseFloat(v ?? '');
    return Number.isFinite(n) && n >= 0 ? n : d;
  };
  const int = (v: string | undefined, d: number) => {
    const n = parseInt(v ?? '', 10);
    return Number.isFinite(n) && n >= 0 ? n : d;
  };
  const margin = Math.min(
    Math.max(numPct(rec.GOODS_MARGIN_PCT, PLAN21_DEFAULTS.goodsMarginPct), numPct(rec.GOODS_MARGIN_PCT_MIN, PLAN21_DEFAULTS.goodsMarginPctMin)),
    numPct(rec.GOODS_MARGIN_PCT_MAX, PLAN21_DEFAULTS.goodsMarginPctMax),
  );
  return {
    servicesPerformerPct: num(rec.SERVICES_EXPERT_PCT, PLAN21_DEFAULTS.servicesPerformerPct),
    chiziniServicesPct: Math.max(0, 1 - num(rec.SERVICES_EXPERT_PCT, PLAN21_DEFAULTS.servicesPerformerPct)),
    referrerOfProfitPct: num(rec.REFERRER_OF_NET_PCT, PLAN21_DEFAULTS.referrerOfProfitPct),
    goodsMarginPct: margin,
    goodsMarginPctMin: numPct(rec.GOODS_MARGIN_PCT_MIN, PLAN21_DEFAULTS.goodsMarginPctMin),
    goodsMarginPctMax: numPct(rec.GOODS_MARGIN_PCT_MAX, PLAN21_DEFAULTS.goodsMarginPctMax),
    firstInvoiceDiscountAmt: int(rec.FIRST_INVOICE_DISCOUNT_AMT, PLAN21_DEFAULTS.firstInvoiceDiscountAmt),
  };
}
