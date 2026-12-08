// ─── پیام ۲۷ (بازسازی): تقویم جلالی — الگوریتم استاندارد (بدون وابستگی خارجی)
// توابع موردنیاز کد موجود: toJalali، jalaliToDate، formatJalali، formatJalaliTime، tehranDateKey

const TEHRAN_TZ = 'Asia/Tehran';

/** تبدیل میلادی → جلالی (الگوریتم جلالی دقت-بالا) */
export function toJalali(date: Date): { jy: number; jm: number; jd: number } {
  // بخش تاریخ به وقت تهران (نه UTC) ملاک است
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TEHRAN_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const get = (t: string) => parseInt(parts.find((p) => p.type === t)?.value ?? '0', 10);
  const gy = get('year');
  const gm = get('month');
  const gd = get('day');
  return gregorianToJalali(gy, gm, gd);
}

function gregorianToJalali(gy: number, gm: number, gd: number): { jy: number; jm: number; jd: number } {
  const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days =
    355666 +
    365 * gy +
    Math.floor((gy2 + 3) / 4) -
    Math.floor((gy2 + 99) / 100) +
    Math.floor((gy2 + 399) / 400) +
    gd +
    g_d_m[gm - 1];
  let jy = -1595 + 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  const jm = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
  const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
  return { jy, jm, jd };
}

function jalaliToGregorian(jy: number, jm: number, jd: number): { gy: number; gm: number; gd: number } {
  let days =
    355666 +
    365 * (jy + 621) +
    Math.floor((jy + 624) / 4) -
    Math.floor((jy + 634) / 100) +
    Math.floor((jy + 639) / 400) +
    (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186) +
    jd -
    1;
  let gy = 400 * Math.floor(days / 146097);
  days %= 146097;
  if (days > 36524) {
    gy += 100 * Math.floor(--days / 36524);
    days %= 36524;
    if (days >= 365) days++;
  }
  gy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    gy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  let gd = days + 1;
  const sal_a = [0, 31, (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gm = 0;
  for (gm = 1; gm <= 12 && gd > sal_a[gm]; gm++) gd -= sal_a[gm];
  return { gy, gm, gd };
}

/** تبدیل جلالی → Date (نیمه‌شب تهران) */
export function jalaliToDate(jy: number, jm: number, jd: number): Date {
  const { gy, gm, gd } = jalaliToGregorian(jy, jm, jd);
  // نیمه‌شب تهران ≈ 20:30 UTC روز قبل (UTC+3:30)
  return new Date(Date.UTC(gy, gm - 1, gd, -4, -30, 0));
}

/** قالب تاریخ جلالی — fa با ارقام فارسی، en با ارقام لاتین: ۱۴۰۵/۰۹/۱۵ */
export function formatJalali(date: Date, lang: 'fa' | 'en' = 'fa'): string {
  const { jy, jm, jd } = toJalali(date);
  const s = `${jy}/${String(jm).padStart(2, '0')}/${String(jd).padStart(2, '0')}`;
  return lang === 'fa' ? s.replace(/[0-9]/g, (c) => '۰۱۲۳۴۵۶۷۸۹'[Number(c)]) : s;
}

/** تاریخ + ساعت به وقت تهران — برای گزارش‌ها: ۱۴۰۵/۰۹/۱۵ — ساعت ۲۱:۳۰ */
export function formatJalaliTime(date: Date): string {
  const time = new Intl.DateTimeFormat('fa-IR', {
    timeZone: TEHRAN_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
  return `${formatJalali(date, 'fa')} — ساعت ${time}`;
}

/** کلید تاریخ به وقت تهران (yyyy-mm-dd میلادی) — مبنای DailyPriceReport و حسابرسی شبانه */
export function tehranDateKey(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TEHRAN_TZ }).format(date);
}
