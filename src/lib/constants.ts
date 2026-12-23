// ─── ثابت‌ها و وضعیت‌های سیستم ──────────────────────────────

export const ORDER_STATUS = {
  PENDING_PAYMENT: 'PENDING_PAYMENT',
  EXPERT_REVIEW: 'EXPERT_REVIEW',
  PAID: 'PAID',
  SCHEDULED: 'SCHEDULED',
  IN_PROGRESS: 'IN_PROGRESS',
  DONE: 'DONE',
  CANCELLED: 'CANCELLED',
} as const;
export type OrderStatus = keyof typeof ORDER_STATUS;

export const ORDER_STATUS_FLOW: OrderStatus[] = [
  'PENDING_PAYMENT', 'PAID', 'SCHEDULED', 'IN_PROGRESS', 'DONE',
];

// ─── پلن ۱۹ (۱۴۰۵/۰۹/۲۷) — پلن جدید تقسیم سهم مالک (جایگزین سهم‌بندی ۷/۷) ────
// سهم همکار انجام‌دهنده = ۶۶٪ مبلغ کل دریافتی اجرت | سود خالص چیزی‌نی از خدمات = ۳۴٪
// حق معرف = ۵۰٪ سود خالص چیزی‌نی (در هر خرید معرفی‌شده، نه فقط فاکتور اول)
// سود خالص چیزی‌نی از کالا = اختلاف قیمت فروش و قیمت خرید از انبار
// موتور: src/lib/plan19.ts — این ثابت‌ها فقط برای نمایش/گزارش‌اند
export const PERFORMER_SHARE = 0.66; // سهم همکار انجام‌دهنده — ۶۶٪ مبلغ کل دریافتی
export const SERVICES_NET_SHARE = 0.34; // سود خالص چیزی‌نی از خدمات — ۳۴٪ مبلغ کل
export const REFERRER_OF_NET_SHARE = 0.5; // حق معرف — ۵۰٪ سود خالص چیزی‌نی
export const GOODS_MARKET_UNDERCUT_DEFAULT = 1000; // فروش کالا = مرجع بازار (دیجی‌کالا و…) − ۱٬۰۰۰ تومان
export const FIRST_INVOICE_DISCOUNT_AMT_DEFAULT = 200000; // تخفیف ثابت خرید اول با کد معرف (تومان)
// منسوخ (پلن ۷/۷ قدیمی) — فقط برای سازگاری نگه داشته شده؛ در هیچ جریان فعلی خوانده نمی‌شود:
export const WORKER_SHARE = PERFORMER_SHARE; // (قبلاً ۴/۷)
export const REFERRAL_SHARE = 0.17; // معادل ۵۰٪×۳۴٪ در خدمات (قبلاً ۱/۷)
export const COMPANY_SHARE = SERVICES_NET_SHARE; // (قبلاً ۲/۷)

export const PAYMENT_METHOD = { GATEWAY: 'GATEWAY', CARD_TRANSFER: 'CARD_TRANSFER' } as const;
export const PAYMENT_STATUS = { PENDING: 'PENDING', SUCCESS: 'SUCCESS', FAILED: 'FAILED', AWAITING_ADMIN: 'AWAITING_ADMIN' } as const;

export const WORKER_LEVEL = { BRONZE: 'BRONZE', SILVER: 'SILVER', GOLD: 'GOLD' } as const;

// ─── پیام ۱۱: حساب‌های مالی (بررسی‌شده با کد — صحیح) ─────────
// شبای حساب دریافت: IR43 0170 0000 0034 5884 8410 04 — بانک مهر ایران (کد ۰۱۷) — mod-97 ✔
export const SHEBA_RECEIVING_DEFAULT = 'IR430170000000345884841004';
// کارت مبالغ تصمیم‌گیری/تقسیم‌بندی (حق معرفی، خرید کالا، دستمزد کارشناس): بانک ملی — Luhn ✔
export const CARD_DIVISION_DEFAULT = '6037998140974550';
// کارت سهم شرکت: بانک قرض‌الحسنه مهر ایران — Luhn ✔
export const CARD_COMPANY_DEFAULT = '6063731121468624';
// ─── پیام ۱۲ (اصلاح ۱۴۰۵/۰۸/۲۶): حداقل مبلغ هر فاکتور ────────
// «حداقل مبلغ دریافتی از هر فاکتور باید ۵٬۰۰۰٬۰۰۰ تومان باشد» —
// در صفحهٔ پرداخت به این سقف تعدیل می‌شود؛ چون همهٔ فاکتورها ≥ ۵م هستند،
// دریافت همیشه از طریق شبای حساب دریافت (بانک مهر ایران) انجام می‌شود.
export const MIN_INVOICE_DEFAULT = '5000000';
export const SHEBA_THRESHOLD_DEFAULT = '5000000';

// ─── پیام ۱۲: تازگی قیمت‌ها — فقط از ۱ نوامبر ۲۰۲۶ (۱۴۰۵/۰۸/۱۰) به بعد ──
export const PRICE_FRESH_FROM_DEFAULT = '2026-11-01'; // ISO — معادل شمسی: ۱۴۰۵/۰۸/۱۰

// ─── پیام ۱۴ (v3.0): پلن جدید قیمت‌گذاری — جایگزین کامل پلن ۳۳٪ ──
// «۱۶٫۵ تا ۲۰ درصد یا بیشتر از کارشناس، مابقی (۱۰ تا ۱۶٫۵ درصد) افزایش قیمت»
export const EXPERT_SHARE_PCT_DEFAULT = '18'; // سهم کارشناس — پیش‌فرض ۱۸٪
export const PLATFORM_MARGIN_PCT_DEFAULT = '12'; // افزایش قیمت پلتفرم — پیش‌فرض ۱۲٪
export const EXPERT_SHARE_MIN = 16.5; // کمترین سهم کارشناس («یا بیشتر» = بدون سقف)
export const PLATFORM_MARGIN_MIN = 10; // کمترین افزایش قیمت
export const PLATFORM_MARGIN_MAX = 16.5; // بیشترین افزایش قیمت

/** اعتبارسنجی پلن v3: سهم کارشناس ≥ ۱۶٫۵ | افزایش قیمت در بازهٔ ۱۰ تا ۱۶٫۵ */
export function validateMarkupPlan(expertPct: number, platformPct: number): { ok: boolean; message?: string } {
  if (!Number.isFinite(expertPct) || expertPct < EXPERT_SHARE_MIN) {
    return { ok: false, message: `سهم کارشناس باید حداقل ${EXPERT_SHARE_MIN} درصد باشد (یا بیشتر)` };
  }
  if (!Number.isFinite(platformPct) || platformPct < PLATFORM_MARGIN_MIN || platformPct > PLATFORM_MARGIN_MAX) {
    return { ok: false, message: `افزایش قیمت پلتفرم باید بین ${PLATFORM_MARGIN_MIN} و ${PLATFORM_MARGIN_MAX} درصد باشد` };
  }
  return { ok: true };
}

// ─── پیام ۱۲: هزینهٔ ارسال و بسته‌بندی (پیک) — در صفحهٔ پرداخت ────
export const COURIER_FEE_SMALL_DEFAULT = '250000'; // کالای سبک/متوسط
export const COURIER_FEE_HEAVY_DEFAULT = '750000'; // کالای سنگین (یخچال، لباسشویی، تلویزیون، کولر، بخاری، ...)

// دسته‌های کالای سنگین برای هزینهٔ پیک
export const HEAVY_GOODS_CATEGORIES = ['یخچال', 'لباسشویی', 'تلویزیون', 'کولر', 'بخاری'];

// ─── پیام ۲۱→۲۲ (v5.2): کلید نمایش میز کالا ─────────────────
// «نمایش موجودی میز کالا موقتاً تا تأیید قیمت‌ها غیرفعال شود» —
// پیام ۲۲ (۱۴۰۵/۰۹/۱۴): قیمت خرید (ارزان‌ترین انبار) و فروش (هم‌تراز مرجع معتبر)
// همهٔ کالاها با منبع/تاریخ ثبت و تأیید شد (scripts/seed_p22_14050914.mjs) → افتتاح مجدد.
// پیام ۳۱ (۱۴۰۵/۱۰/۰۱): دستور مالک — «تا اطلاع ثانوی، میز کالا غیرفعال و غیرقابل‌نمایش».
// با false بودن این کلید: از منو حذف، کارت هلدینگ حذف، مسیر مستقیم پردهٔ «موقتاً غیرفعال»،
// API فهرست بدون هیچ کالا و سفارش کالا (POST) هم با ۴۰۳ بسته است.
// برای بازگشایی فقط true کنید — دادهٔ DB دست‌نخورده می‌ماند.
export const MIZKALA_PUBLIC_ENABLE = false; // پیام ۳۱ (۱۴۰۵/۱۰/۰۱): غیرفعال تا اطلاع ثانوی — با true دوباره افتتاح می‌شود

// ─── پیام ۲۷ (v11): میز محصولات (تولیدات خودمان) + نمونه‌کارها موقتاً غیرفعال تا تکمیل دیتا ───
// صفحهٔ برند‌شدهٔ «به‌زودی» روی مسیر مستقیم می‌آید؛ دادهٔ OWN در DB حفظ می‌شود. برای فعال‌سازی true کنید.
export const OWN_PUBLIC_ENABLE = false;

export const DEFAULT_SETTING_VALUES = {
  ACCOUNT_NAME: 'چیزی‌نی',
  CARD_1: '6037998140974550', // کارت تقسیم‌بندی (ملی) — محرمانه/داخلی
  CARD_2: '6063731121468624', // کارت سهم شرکت (مهر ایران) — محرمانه/داخلی
  SUPPORT_PHONE: '09014700109',
  // چیزی‌نی v1.0 — ایمیل دامنهٔ رسمی برند (پس از اتصال DNS فعال می‌شود)
  EMAIL_1: 'info@chizini.ir',
  EMAIL_2: 'support@chizini.ir',
  REFERRAL_PERCENT: '5',
  REMOTE_FACTOR: '0.7',
  ADMIN_PASSWORD: 'ChiziNiOwner1405', // رمز مالک پنل مدیریت — v1.1 (قابل تغییر از پنل؛ با تغییر، رمز جدید مرجع می‌شود)
  ADMIN_PASSWORD_2: 'ChiziNiAdmin1405', // رمز حساب ادمین (ADMIN) — v1.1
  VERSION: 'v1.0.1', // چیزی‌نی v1.0.1 — پنل همکار/معرف + کیف پول + تأیید نهایی + جذب همکار
  // پیام ۱۹/۲۰ (V4.1→V5.0): قفل «سود بلاصاحب → بانک ملی» + پاداش سقف‌دار دوره‌ای معرف
  // پیام ۲۰ (V5.0): هر ۵ فاکتور قطعی‌شده از جانب هر معرف → ۵۰۰٬۰۰۰ تومان پاداش ثابت
  PERIODIC_BONUS_ENABLE: '1', // فعال/غیرفعال پاداش دوره‌ای
  PERIODIC_BONUS_INVOICES: '5', // هر چند فاکتور از جانب معرف → یک پاداش
  PERIODIC_BONUS_REWARD: '500000', // مبلغ ثابت (سقف‌دار) هر پاداش دوره‌ای (تومان)
  COMPANY_BONUS_DEBT: '0', // پیام ۲۰: بدهی پاداش تأمین‌نشده — از واریزی‌های ملی بعدی کسر می‌شود
  PERIODIC_BONUS_PERIODS: '', // دوره‌های بسته‌شده (کلید '1405-08' جدا با کاما) — نهایی‌سازی تکراری ممنوع
  // پیام ۱۱:
  SHEBA_RECEIVING: SHEBA_RECEIVING_DEFAULT, // شبای حساب دریافت (بانک مهر ایران) — عمومی
  POL_RECEIVING: '', // شماره کارت حساب دریافت (در صورت تمایل ادمین تکمیل کند)
  SHEBA_THRESHOLD: SHEBA_THRESHOLD_DEFAULT,
  AUTOMATION_ENABLED: 'false', // فعلاً امور دستی توسط ادمین؛ مالک فعال می‌کند
  OPERATIONS_FROZEN: 'false', // توقف عملیات توسط حسابدار هوشمند
  FROZEN_AT: '', // زمان توقف (ISO)
  // پیام ۱۴ (v3.0): پلن جدید — سهم کارشناس + افزایش قیمت (پلن ۳۳٪ از میز کالا حذف شد)
  EXPERT_SHARE_PCT: EXPERT_SHARE_PCT_DEFAULT, // سهم کارشناس ۱۶٫۵ تا ۲۰+ درصد — فقط میز کالا
  PLATFORM_MARGIN_PCT: PLATFORM_MARGIN_PCT_DEFAULT, // افزایش قیمت پلتفرم ۱۰ تا ۱۶٫۵ درصد — فقط میز کالا
  SERVICE_MARKUP_PCT: '33', // پلن ۳۳٪ — فقط در میز خدمات باقی می‌ماند (اصلاح مالک)
  // ─── پلن ۱۹ (۱۴۰۵/۰۹/۲۷): پلن جدید تقسیم سهم مالک (جایگزین کامل V4.0) ──
  // سهم همکار = ۶۶٪ مبلغ کل دریافتی | سود خالص چیزی‌نی = ۳۴٪ (خدمات) / اختلاف خرید−فروش (کالا)
  // حق معرف = ۵۰٪ سود خالص چیزی‌نی در هر خرید معرفی‌شده | تخفیف معرف = ۲۰۰٬۰۰۰ تومان فقط خرید اول
  SERVICES_EXPERT_PCT: '66', // سهم همکار انجام‌دهنده خدمات = ۶۶٪ مبلغ کل دریافتی → بانک مهر (پلن ۱۹)
  REFERRER_OF_NET_PCT: '50', // حق معرف = ۵۰٪ سود خالص چیزی‌نی (پلن ۱۹)
  GOODS_MARKET_UNDERCUT: String(GOODS_MARKET_UNDERCUT_DEFAULT), // فروش کالا = مرجع بازار − ۱٬۰۰۰ تومان (پلن ۱۹)
  FIRST_INVOICE_DISCOUNT_AMT: String(FIRST_INVOICE_DISCOUNT_AMT_DEFAULT), // تخفیف ثابت ۲۰۰٬۰۰۰ تومانی خرید اول با کد معرف (پلن ۱۹)
  // کلیدهای منسوخ پلن ۱۸ — فقط برای سازگاری پنل تنظیمات؛ در هیچ جریان فعلی خوانده نمی‌شوند:
  SERVICES_REFERRER_PCT_NORMAL: '0',
  SERVICES_REFERRER_PCT_FIRST: '0',
  GOODS_REFERRER_PCT_NORMAL: '0',
  GOODS_REFERRER_PCT_FIRST: '0',
  FIRST_INVOICE_DISCOUNT_PCT: '0',
  PARTNER_FIRST_DISCOUNT_PCT: '0',
  // ─── وفاداری v1.0: کد معرف یک‌بار؛ باقی تخفیف‌ها نسبت به خریدهای مشتری ───
  LOYALTY_ENABLE: '1',
  LOYALTY_CUSTOMER_MIN: '500000000', // سطح «مشتری»: جمع خرید ≥ ۵۰۰٬۰۰۰٬۰۰۰ تومان
  LOYALTY_PARTNER_MIN: '3000000000', // سطح «مشتری همکار»: جمع خرید ≥ ۳٬۰۰۰٬۰۰۰٬۰۰۰ تومان
  LOYALTY_CUSTOMER_PCT: '5', // تخفیف سطح مشتری (٪)
  LOYALTY_PARTNER_PCT: '10', // تخفیف سطح مشتری همکار (٪) — با تخفیف معرف جمع نمی‌شود؛ فقط بزرگ‌تر اعمال می‌شود
  TICK_SECRET: 'ChiziNi-Tick-1405', // کلید کرن شبانه /api/tick و کلید API توکن پرداخت
  // کلیدهای قدیمی که تا بروزرسانی URL کرنِ مالک همچنان پذیرفته می‌شوند (انتقالی — بعداً حذف شود):
  LEGACY_TICK_KEYS: ['AloShetab-Tick-1405'],
  // ─── v1.1: پنل همکار و معرف — کد معرف، کیف پول، پورسانت حجمی ──
  PARTNER_COMMISSION_ENABLE: '1', // فعال/غیرفعال پورسانت حجمی
  HAMKAR_VOLUME_THRESHOLD: '5000000000', // مشتری همکار: هر ۵٬۰۰۰٬۰۰۰٬۰۰۰ تومان خرید معرفی‌شده‌ها
  HAMKAR_VOLUME_REWARD: '10000000', // ← ۱۰٬۰۰۰٬۰۰۰ تومان پورسانت
  MOAREF_VOLUME_THRESHOLD: '1000000000', // مشتری معرف: هر ۱٬۰۰۰٬۰۰۰٬۰۰۰ تومان خرید معرفی‌شده‌ها
  MOAREF_VOLUME_REWARD: '1000000', // ← ۱٬۰۰۰٬۰۰۰ تومان پورسانت
  // تخفیف خرید اول کد معرف همکار/معرف/مدیر = همان FIRST_INVOICE_DISCOUNT_AMT پلن ۱۹ (۲۰۰٬۰۰۰ تومان)
  OWNER_REFERRAL_CODE: 'CHIZINI-OWNER', // کد معرف مدیر (OwnerCode) — لینک: https://www.chizini.ir/join?ref=CHIZINI-OWNER
  PARTNER_WALLET_NOTE: 'تا تائید نهایی مدیر یا ادمین، مبلغ پرداختی مشتری در کیف پول چیزی‌نی می‌ماند.',
  // پیام ۱۲ (اصلاح ۱۴۰۵/۰۸/۲۶):
  MIN_INVOICE_AMOUNT: MIN_INVOICE_DEFAULT, // حداقل مبلغ دریافتی هر فاکتور (تومان)
  PRICE_FRESH_FROM: PRICE_FRESH_FROM_DEFAULT, // فقط قیمت‌های بعد از این تاریخ معتبرند
  COURIER_FEE_SMALL: COURIER_FEE_SMALL_DEFAULT, // هزینهٔ ارسال و بسته‌بندی — کالای سبک
  COURIER_FEE_HEAVY: COURIER_FEE_HEAVY_DEFAULT, // هزینهٔ ارسال و بسته‌بندی — کالای سنگین
  // پیام ۱۳ — اتصال لحظه‌ای:
  LIVE_FEED_STATUS: '', // وضعیت آخرین چرخهٔ اتصال (JSON داخلی)
  DIGIKALA_COOKIE: '', // کوکی معتبر api.digikala.com — برای عبور از چالش CDN (اختیاری، توسط مالک ثبت می‌شود)
  PLAN19_MIGRATED: '0', // پلن ۱۹ — مهاجرت یک‌بارمصرف نرخ‌ها (bootstrap) — هم‌ترازسازی قیمت کالا در هر بوت اجرا می‌شود
} as const;

export function orderCode(): string {
  return `AS-${Math.floor(100000 + Math.random() * 900000)}`;
}

/** ماسک شماره کارت برای نمایش: ****-****-****-4550 */
export function maskCard(card: string): string {
  const digits = card.replace(/\D/g, '');
  if (digits.length < 4) return '****';
  return `****-****-****-${digits.slice(-4)}`;
}

// ─── پیام ۱۱: مراحل فاکتور ──────────────────────────────────
export const INVOICE_STAGES = [
  'PAID_FROM_ACCOUNT', // پرداخت از حساب
  'PAID_TO_ACCOUNT', // پرداخت به شماره حساب
  'COORDINATION_PHONE', // تلفن هماهنگی
  'OPERATOR_INFO', // مشخصات اپراتور
  'ADDRESS_CONFIRMED', // آدرس دقیق مشتری
  'WAREHOUSE_PRICE', // قیمت انبار
  'SITE_PRICE', // قیمت کالا در سایت
  'HANDED_TO_COURIER', // به پیک تحویل داده شد
  'DEPOSITED_TO_ACCOUNT', // واریزی مبلغ کالا به شماره حساب ... به نام ...
  'DONE', // با موفقیت انجام شد
] as const;
export type InvoiceStageKey = (typeof INVOICE_STAGES)[number];

export const INVOICE_STAGE_LABELS_FA: Record<string, string> = {
  PAID_FROM_ACCOUNT: 'پرداخت از حساب انجام شد',
  PAID_TO_ACCOUNT: 'پرداخت به شماره حساب انجام شد',
  COORDINATION_PHONE: 'تلفن هماهنگی ثبت/تماس گرفته شد',
  OPERATOR_INFO: 'مشخصات اپراتور ثبت شد',
  ADDRESS_CONFIRMED: 'آدرس دقیق مشتری (پلاک، طبقه، واحد) ثبت شد',
  WAREHOUSE_PRICE: 'قیمت انبار ثبت شد',
  SITE_PRICE: 'قیمت کالا در سایت ثبت شد',
  HANDED_TO_COURIER: 'به پیک تحویل داده شد',
  DEPOSITED_TO_ACCOUNT: 'واریزی مبلغ کالا به شماره حساب ... به نام ... انجام شد',
  DONE: 'با موفقیت انجام شد',
};

// ─── پیام ۱۱: بازهٔ زمانی رسیدگی (روز) ──────────────────────
export const SERVICE_LEAD_DAYS = '1-3'; // امور خدمات — با هماهنگی و تأیید ساعت/زمان مشتری
export const GOODS_LEAD_DAYS = '3-7'; // امور کالا

/** اعتبارسنجی کلید کرن/API — کلید ذخیره‌شده در تنظیمات، کلید پیش‌فرض فعلی و کلیدهای قدیمی انتقالی */
export function tickKeyValid(key: string, stored?: string): boolean {
  const valid = new Set<string>([
    ...(stored ? [stored] : []),
    DEFAULT_SETTING_VALUES.TICK_SECRET,
    ...(DEFAULT_SETTING_VALUES.LEGACY_TICK_KEYS as unknown as string[]),
  ]);
  return valid.has(key);
}
