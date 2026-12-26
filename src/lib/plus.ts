// ─── چیزینی+ — اشتراک اختیاری ماهانه (پلن مالی ۲٫۱ — پیام ۴۱) ────────────────
// اشتراک ۱۵۹٬۰۰۰ تومانی: ٪۵ تخفیف همیشگی از روز اول (بدون آستانه) + خنثی‌سازی
// ضریب‌های شب و تعطیل + گارانتی یک‌ماههٔ انجام مجدد بدون هزینه + پشتیبانی اولویتدار.
// نقطهٔ سربه‌سر: خرید ماهانهٔ حدود ۳٬۱۸۰٬۰۰۰ تومان.
//
// ذخیره‌سازی بدون تغییر اسکیما: رکورد اشتراک در جدول Setting با کلید PLUS:<شناسه>
// (کد ملی یا موبایل نرمال‌شده) به‌صورت JSON ذخیره می‌شود؛ اهدا/ابطال توسط مالک/
// ادمین از پنل مدیریت. اعتبارسنجی انقضا سمت سرور در لحظهٔ پیش‌فاکتور انجام می‌شود.
import { getSettings, setSetting } from '@/lib/settings';

export interface PlusRecord {
  active: boolean;
  since: string; // ISO
  expiresAt: string; // ISO — انقضای ماه اشتراک
  grantedBy: string; // 'OWNER' | 'ADMIN'
  note?: string;
}

export function plusKey(id: string): string {
  return `PLUS:${id.trim().toUpperCase()}`;
}

export function plusPriceFromRecord(rec: Record<string, string>): number {
  const n = parseInt(rec.CHIZINI_PLUS_PRICE || '159000', 10);
  return Number.isFinite(n) && n > 0 ? n : 159000;
}

export function plusPctFromRecord(rec: Record<string, string>): number {
  const n = parseFloat(rec.CHIZINI_PLUS_PCT || '5');
  return Number.isFinite(n) && n >= 0 && n <= 100 ? n : 5;
}

/** فعال بودن چیزینی+ برای هر یک از شناسه‌ها (کد ملی | موبایل) — با کنترل انقضا */
export async function plusRecordFor(ids: (string | null | undefined)[]): Promise<PlusRecord | null> {
  if (!ids.some(Boolean)) return null;
  const s = await getSettings();
  for (const id of ids) {
    if (!id) continue;
    const raw = s[plusKey(id)];
    if (!raw) continue;
    try {
      const rec = JSON.parse(raw) as PlusRecord;
      if (rec?.active && new Date(rec.expiresAt).getTime() > Date.now()) return rec;
    } catch {
      /* رکورد خراب — نادیده گرفته می‌شود */
    }
  }
  return null;
}

export async function setPlusRecord(key: string, rec: PlusRecord | null): Promise<void> {
  await setSetting(key, rec ? JSON.stringify(rec) : '');
}
