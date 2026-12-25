// ─── سفارش‌گیر (SG) — ثابت‌ها، کد پیگیری و کمک‌تابع‌ها ─────────────────
// v0.3 (۱۴۰۵/۹/۲۱): نام رسمی برنامهٔ سفارش‌گیر «ChiziNi Order» شد؛ همین برنامه
// بخش ثبت سفارش سایت چیزینی را ارتقاء می‌دهد و اپ‌های مستقل APK/Windows/iOS
// به مسیر /order اشاره می‌کنند. پیکربندی کامل در PROMPT-SOFARESHGIR-v0.2.md — کد، حقیقت است.
import { formatJalali, formatJalaliTime } from '@/lib/jalali';

export const SG_VERSION = 'v0.4'; // v0.4: الگوبرداری دقیق ثبت سفارش از مرجع بازار و مرجع بازار
export const SG_PRICE_DATE = '1405/09/16';

// ─── هویت رسمی برنامهٔ سفارش‌گیر (ChiziNi Order) ───
export const SG_BRAND_FA = 'ChiziNi Order — سفارش‌گیر چیزینی';
export const SG_BRAND_EN = 'ChiziNi Order';

// ─── پرداخت آفلاین (قواعد چیزینی): اعلام واریز با پیامک کد پیگیری رسید ───
// تطبیق خودکار «کد پیگیری + مبلغ فاکتور + شمارهٔ همراه» و اعلام تسویه سفارش.
export const SG_SMS_ANNOUNCE_NUMBER = '09014700109';

// ─── دو حساب ثبتی چیزینی (شباء با IBAN mod-97 محاسبه و تأیید شده) ───
export const SG_BANK_ACCOUNTS = [
  {
    bank: 'بانک ملی ایران',
    card: '6037998140974550',
    cardGrouped: '6037-9981-4097-4550',
    sheba: 'IR400170000000998140974550',
    shebaGrouped: 'IR40 0170 0000 0099 8140 9745 50',
    purpose: 'سود چیزی‌نی',
  },
  {
    bank: 'بانک مهر ایران',
    card: '6063731121468624',
    cardGrouped: '6063-7311-2146-8624',
    sheba: 'IR350600000000731121468624',
    shebaGrouped: 'IR35 0600 0000 0073 1121 4686 24',
    purpose: 'مبالغ نیازمند تصمیم و تقسیم',
  },
] as const;

/** وضعیت‌های سفارش سفارش‌گیر */
export const SG_STATUS = {
  NEW: 'NEW',
  CONFIRMED: 'CONFIRMED',
  SCHEDULED: 'SCHEDULED',
  IN_PROGRESS: 'IN_PROGRESS',
  DONE: 'DONE',
  CANCELLED: 'CANCELLED',
} as const;
export type SgStatus = keyof typeof SG_STATUS;

export const SG_STATUS_FLOW: SgStatus[] = ['NEW', 'CONFIRMED', 'SCHEDULED', 'IN_PROGRESS', 'DONE'];

// v0.4 — برچسب‌ها با واژگان رسمی مرجع بازار (پیگیری سفارش‌ها + پذیرش پیشنهاد)
export const SG_STATUS_FA: Record<string, string> = {
  NEW: 'ثبت‌شده — در انتظار بررسی متخصص‌ها',
  CONFIRMED: 'پذیرش پیشنهاد — در حال هماهنگی',
  SCHEDULED: 'زمان‌بندی‌شده',
  IN_PROGRESS: 'در حال انجام',
  DONE: 'انجام‌شده',
  CANCELLED: 'لغوشده',
};

/** برچسب کوتاه برای نوار وضعیت پیگیری سفارش‌ها (الگوبرداری از مرجع) */
export const SG_STATUS_SHORT_FA: Record<string, string> = {
  NEW: 'ثبت درخواست',
  CONFIRMED: 'پذیرش پیشنهاد',
  SCHEDULED: 'زمان‌بندی',
  IN_PROGRESS: 'در حال انجام',
  DONE: 'انجام شد',
  CANCELLED: 'لغو شد',
};
export const SG_STATUS_SHORT_EN: Record<string, string> = {
  NEW: 'Request submitted',
  CONFIRMED: 'Offer accepted',
  SCHEDULED: 'Scheduled',
  IN_PROGRESS: 'In progress',
  DONE: 'Done',
  CANCELLED: 'Cancelled',
};

export const SG_STATUS_EN: Record<string, string> = {
  NEW: 'Registered — awaiting expert review',
  CONFIRMED: 'Offer accepted — coordinating',
  SCHEDULED: 'Scheduled',
  IN_PROGRESS: 'In progress',
  DONE: 'Done',
  CANCELLED: 'Cancelled',
};

export const SG_PAY_METHOD_FA: Record<string, string> = {
  GATEWAY: 'درگاه پرداخت',
  CARD_TRANSFER: 'کارت‌به‌کارت',
  CASH: 'نقدی',
  ONLINE: 'پرداخت آنلاین',
};

export const SG_KIND_FA: Record<string, string> = {
  SERVICE: 'خدمت',
  GOODS: 'کالا',
  PROJECT: 'پروژه',
  COORDINATION: 'هماهنگی',
  INSTALL: 'نصب و راه‌اندازی',
  REPAIR: 'تعمیر',
  SALE: 'فروش',
};

export const SG_GROUPS_FA: Record<string, string> = {
  tech: 'فنی و مهندسی',
  home: 'خانه و ساختمان',
  biz: 'کسب‌وکار و اداری',
  project: 'پروژه‌ها و دانشجویی',
  auto: 'خودرو و حمل‌ونقل',
  global: 'جهانی و هماهنگی‌ها',
  goods: 'میز کالا',
};

export const SG_GROUPS_EN: Record<string, string> = {
  tech: 'Technical & Engineering',
  home: 'Home & Building',
  biz: 'Business & Office',
  project: 'Projects & Academic',
  auto: 'Automotive & Transport',
  global: 'Global & Coordination',
  goods: 'Goods Desk',
};

/** کد پیگیری سفارش سفارش‌گیر — CNR-XXXXXX (۶ رقم) — کدهای قدیمی SG- در پیگیری پذیرفته می‌مانند */
export function sgOrderCode(): string {
  return `CNR-${Math.floor(100000 + Math.random() * 900000)}`;
}

/** شمارهٔ فاکتور — SGF-XXXXXX-YY (YY = سال شمسی دو رقمی) */
export function sgInvoiceNo(): string {
  const { jy } = (() => {
    const p = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Tehran', year: 'numeric' }).formatToParts(new Date());
    const y = parseInt(p.find((x) => x.type === 'year')?.value ?? '2026', 10);
    return { jy: y - 621 };
  })();
  const yy = String(jy % 100).padStart(2, '0');
  return `SGF-${Math.floor(100000 + Math.random() * 900000)}-${yy}`;
}

/** تاریخ و ساعت شمسی فاکتور — برای نمایش و ایمیل */
export function sgStamp(date: Date = new Date()): { dateFa: string; timeFa: string } {
  return { dateFa: formatJalali(date, 'fa'), timeFa: formatJalaliTime(date) };
}

/** اعتبارسنجی موبایل/ثابت — ۰۹… یا کد شهر */
export function sgValidPhone(p: string): boolean {
  return /^0\d{10}$/.test(p.trim());
}

/** جداکنندهٔ هزارگان + اعداد فارسی برای نمایش فاکتور */
export function sgMoney(n: number): string {
  return n.toLocaleString('fa-IR');
}
