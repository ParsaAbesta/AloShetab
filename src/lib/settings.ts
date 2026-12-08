// ─── پیام ۲۷ (بازسازی): لایهٔ تنظیمات — خواندن (ادغام با پیش‌فرض‌ها) و نوشتن
import { db } from '@/lib/db';
import { DEFAULT_SETTING_VALUES } from '@/lib/constants';

/** همهٔ تنظیمات — رکوردهای دیتابیس روی مقادیر پیش‌فرض سوار می‌شوند */
export async function getSettings(): Promise<Record<string, string>> {
  const rows = await db.setting.findMany();
  const map: Record<string, string> = { ...(DEFAULT_SETTING_VALUES as unknown as Record<string, string>) };
  for (const r of rows) map[r.key] = r.value;
  return map;
}

/** ثبت/بروزرسانی یک تنظیم */
export async function setSetting(key: string, value: string): Promise<void> {
  await db.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
}

/** ثبت دسته‌ای تنظیمات (پنل مالک) */
export async function setSettings(values: Record<string, string>): Promise<void> {
  const keys = Object.keys(values);
  for (const key of keys) {
    await setSetting(key, values[key]);
  }
}
