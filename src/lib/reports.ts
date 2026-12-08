// ─── پیام ۲۷ (بازسازی): صف گزارش ایمیل + لاگ فعالیت
// گزارش‌ها در ReportItem ذخیره می‌شوند (پنل ادمین ← تب گزارش‌ها می‌بیند؛ ارسال ایمیل
// در فرایند بک‌اند انجام می‌شود — هیچ محتوایی به رابط عمومی نمی‌رود).
import { db } from '@/lib/db';
import { getSettings } from '@/lib/settings';

/** صف‌کردن گزارش برای ایمیل شرکت + آرشیو پنل */
export async function queueReport(type: string, title: string, body: string): Promise<void> {
  let emails = '';
  try {
    const s = await getSettings();
    emails = [s.EMAIL_1, s.EMAIL_2].filter(Boolean).join(',');
  } catch {
    emails = '';
  }
  await db.reportItem.create({ data: { type, title, body, emails } });
}

/** لاگ فعالیت‌ها (CUSTOMER | ADMIN | SYSTEM) */
export async function logActivity(actor: string, action: string, detail?: string | null): Promise<void> {
  await db.activityLog.create({ data: { actor, action, detail: detail ?? null } });
}
