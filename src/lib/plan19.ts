// ─── پلن ۱۹ (V6.0) — «پلن جدید تقسیم سهم» مالک (۱۴۰۵/۰۹/۲۷) ─────────────────
// جایگزین کامل پلن ۱۸ (V4.0). قواعد جدید مالک:
//
//  ۱) تخفیف کد معرف: «۲۰۰٬۰۰۰ تومان تخفیف برای اولین خرید» (به‌جای ۱۰٪ تخفیف) —
//     فقط یک‌بار در عمر مشتری (تشخیص یکپارچهٔ دو میز در referral.ts)؛
//     تخفیف‌های بعدی برحسب سقف‌های وفاداری مشتری / مشتری همکار اعمال می‌شود.
//  ۲) سود خالص چیزی‌نی:
//     • خدمات: ۳۴٪ از مبلغ کل دریافتی اجرت آن خدمت
//     • کالا:  اختلاف قیمت فروش کالا و قیمت خرید آن از انبار (منهای پیک)
//  ۳) حق معرف: «۵۰٪ سود خالص چیزی‌نی» — در هر خریدِ معرفی‌شده (خدمات یا کالا)،
//     نه فقط فاکتور اول. نیم دیگر سود خالص نزد چیزی‌نی می‌ماند.
//  ۴) سهم همکار انجام‌دهنده (خدمات): «۶۶٪ مبلغ کل دریافتی از اجرت انجام آن خدمت» —
//     همین مبلغ نمایش داده و تسویه می‌شود (مثال مالک: کل ۸٬۰۰۰٬۰۰۰ → همکار ۵٬۲۸۰٬۰۰۰).
//  ۵) گاردها و جریان بانکی (بدون تغییر):
//     • سلف-رفرال ممنوع (معرف ≠ معرفی‌شده) • سود کالا ≤ ۰ → تسویه متوقف/پرچم
//     • بانک ملی ← سود خالص چیزی‌نی • بانک مهر ← سهم همکار + حق معرف + خرید کالا + پیک
//  ۶) قیمت کالا: «۱٬۰۰۰ تومان زیر مرجع بازار (دیجی‌کالا و…)» — فقط افزایش لحاظ
//     می‌شود، کاهش هرگز (گوه‌ی به بالا / ratchet) — در inventory.ts + priceEngine.ts.
//
// نمونهٔ عددی خدمات (بدون تخفیف): وصولی ۸٬۰۰۰٬۰۰۰ →
//   همکار ۵٬۲۸۰٬۰۰۰ (۶۶٪) | سود خالص پیش از حق معرف ۲٬۷۲۰٬۰۰۰ (۳۴٪)
//   حق معرف ۱٬۳۶۰٬۰۰۰ (۵۰٪ سود خالص) | چیزی‌نی ۱٬۳۶۰٬۰۰۰
// با تخفیف ۲۰۰هزار تومانی خرید اول: وصولی ۷٬۸۰۰٬۰۰۰ → همکار ۵٬۱۴۸٬۰۰۰ |
//   سود خالص ۲٬۶۵۲٬۰۰۰ | حق معرف ۱٬۳۲۶٬۰۰۰ | چیزی‌نی ۱٬۳۲۶٬۰۰۰

export interface Plan19Settings {
  servicesPerformerPct: number; // 0.66 — سهم همکار انجام‌دهنده از مبلغ کل دریافتی
  referrerOfNetPct: number; // 0.50 — حق معرف از سود خالص چیزی‌نی
  goodsMarketUndercut: number; // 1000 — فروش کالا = مرجع بازار − ۱٬۰۰۰ تومان
  firstInvoiceDiscountAmt: number; // 200000 — تخفیف ثابت خرید اول با کد معرف (تومان)
}

export const PLAN19_DEFAULTS: Plan19Settings = {
  servicesPerformerPct: 0.66,
  referrerOfNetPct: 0.5,
  goodsMarketUndercut: 1000,
  firstInvoiceDiscountAmt: 200000,
};

export interface ServicesSettlement19 {
  collected: number; // مبلغ کل دریافتی خدمت (پس از تخفیف‌ها)
  performer: number; // سهم همکار انجام‌دهنده — ۶۶٪ وصولی → بانک مهر (نمایش + تسویه)
  netBeforeReferrer: number; // سود خالص چیزی‌نی پیش از کسر حق معرف — ۳۴٪ وصولی
  referrer: number; // حق معرف — ۵۰٪ سود خالص؛ در هر خرید معرفی‌شده
  company: number; // سود خالص نهایی چیزی‌نی → بانک ملی
  performerRate: number;
  referrerRate: number;
  issues: string[];
}

/** تسویهٔ میز خدمات بر پایهٔ پلن ۱۹ — مبنای همهٔ نرخ‌ها «مبلغ کل دریافتی» است */
export function settleServices19(params: {
  collected: number; // order.total — وصولی واقعی پس از تخفیف‌ها
  referred: boolean; // کد معرف روی سفارش ثبت شده باشد
  settings?: Partial<Plan19Settings>;
}): ServicesSettlement19 {
  const s = { ...PLAN19_DEFAULTS, ...(params.settings || {}) };
  const issues: string[] = [];
  const collected = Math.max(0, Math.round(params.collected));
  const performer = Math.round(collected * s.servicesPerformerPct); // ۶۶٪ مبلغ کل دریافتی
  const netBeforeReferrer = collected - performer; // ۳۴٪ — سود خالص چیزی‌نی
  const referrer = params.referred && collected > 0 ? Math.round(netBeforeReferrer * s.referrerOfNetPct) : 0;
  const company = netBeforeReferrer - referrer;
  if (company < 0) issues.push('SERVICES_COMPANY_NEGATIVE');
  return { collected, performer, netBeforeReferrer, referrer, company, performerRate: s.servicesPerformerPct, referrerRate: s.referrerOfNetPct, issues };
}

export interface GoodsSettlement19 {
  saleTotal: number; // فروش کالا (listTotal — بدون افزودنی‌های پرداخت)
  purchaseTotal: number; // خرید از ارزان‌ترین انبار (توافقی)
  courierFee: number; // پیک
  profit: number; // سود خالص چیزی‌نی از کالا = فروش − خرید − پیک
  referrer: number; // حق معرف — ۵۰٪ سود خالص کالا؛ در هر خرید معرفی‌شده
  company: number; // نیم دیگر سود خالص → بانک ملی
  referrerRate: number;
  ok: boolean;
  issues: string[];
}

/** تسویهٔ میز کالا بر پایهٔ پلن ۱۹ — سود خالص = اختلاف فروش و خرید انبار (منهای پیک) */
export function settleGoods19(params: {
  saleTotal: number;
  purchaseTotal: number;
  courierFee?: number;
  referred?: boolean;
  settings?: Partial<Plan19Settings>;
}): GoodsSettlement19 {
  const s = { ...PLAN19_DEFAULTS, ...(params.settings || {}) };
  const issues: string[] = [];
  const courierFee = params.courierFee ?? 0;
  const profit = params.saleTotal - params.purchaseTotal - courierFee;
  const ok = profit > 0;
  if (!ok) issues.push('GOODS_PROFIT_NOT_POSITIVE');
  const referred = !!params.referred;
  const referrer = referred && ok ? Math.round(profit * s.referrerOfNetPct) : 0;
  const company = ok ? profit - referrer : 0;
  return {
    saleTotal: params.saleTotal,
    purchaseTotal: params.purchaseTotal,
    courierFee,
    profit,
    referrer,
    company,
    referrerRate: s.referrerOfNetPct,
    ok,
    issues,
  };
}

export interface BankRouting {
  melli: { name: string; card: string; amount: number }; // سود خالص چیزی‌نی
  mehr: { name: string; card: string; amount: number }; // سهم همکار + حق معرف + خرید کالا + پیک (در گردش)
}

const CARD_MELLI = '6037998140974550';
const CARD_MEHR = '6063731121468624';

/** تقسیم بانکی نهایی هر تسویه — محرمانه؛ فقط در گزارش ایمنی پنل/ایمیل مالک */
export function bankRouting19(params: {
  company: number;
  performer: number; // سهم همکار (خدمات) — در گردش بانک مهر
  referrer: number;
  purchaseTotal?: number;
  courierFee?: number;
}): BankRouting {
  const mehr = params.performer + params.referrer + (params.purchaseTotal ?? 0) + (params.courierFee ?? 0);
  return {
    melli: { name: 'بانک ملی ایران', card: CARD_MELLI, amount: Math.max(0, params.company) },
    mehr: { name: 'بانک مهر ایران', card: CARD_MEHR, amount: mehr },
  };
}

/** خواندن نرخ‌های پلن ۱۹ از رکورد تنظیمات.
 *  کلیدهای منسوخ پلن ۱۸ (SERVICES_REFERRER_PCT_FIRST / GOODS_REFERRER_PCT_FIRST /
 *  FIRST_INVOICE_DISCOUNT_PCT / PARTNER_FIRST_DISCOUNT_PCT) دیگر خوانده نمی‌شوند. */
export function plan19SettingsFromRecord(rec: Record<string, string>): Plan19Settings {
  const num = (v: string | undefined, d: number) => {
    const n = parseFloat(v ?? '');
    return Number.isFinite(n) ? n / 100 : d;
  };
  const int = (v: string | undefined, d: number) => {
    const n = parseInt(v ?? '', 10);
    return Number.isFinite(n) && n >= 0 ? n : d;
  };
  return {
    servicesPerformerPct: num(rec.SERVICES_EXPERT_PCT, PLAN19_DEFAULTS.servicesPerformerPct),
    referrerOfNetPct: num(rec.REFERRER_OF_NET_PCT, PLAN19_DEFAULTS.referrerOfNetPct),
    goodsMarketUndercut: int(rec.GOODS_MARKET_UNDERCUT, PLAN19_DEFAULTS.goodsMarketUndercut),
    firstInvoiceDiscountAmt: int(rec.FIRST_INVOICE_DISCOUNT_AMT, PLAN19_DEFAULTS.firstInvoiceDiscountAmt),
  };
}
