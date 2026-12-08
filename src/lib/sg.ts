// ─── سفارش‌گیر (SG) v0.2 — ثابت‌ها، کد پیگیری و کمک‌تابع‌ها ─────────────────
// پیکربندی کامل در PROMPT-SOFARESHGIR-v0.2.md — کد، حقیقت است.
import { formatJalali, formatJalaliTime } from '@/lib/jalali';

export const SG_VERSION = 'v0.2';
export const SG_PRICE_DATE = '1405/09/16';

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

export const SG_STATUS_FA: Record<string, string> = {
  NEW: 'ثبت‌شده — در انتظار بررسی',
  CONFIRMED: 'تأییدشده',
  SCHEDULED: 'زمان‌بندی‌شده',
  IN_PROGRESS: 'در حال انجام',
  DONE: 'انجام‌شده',
  CANCELLED: 'لغوشده',
};

export const SG_STATUS_EN: Record<string, string> = {
  NEW: 'Registered — under review',
  CONFIRMED: 'Confirmed',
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

/** کد پیگیری سفارش سفارش‌گیر — SG-XXXXXX (۶ رقم) */
export function sgOrderCode(): string {
  return `SG-${Math.floor(100000 + Math.random() * 900000)}`;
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
