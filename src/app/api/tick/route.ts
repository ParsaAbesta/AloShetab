import { tickKeyValid, DEFAULT_SETTING_VALUES } from '@/lib/constants';
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { generateDailyReport } from '@/lib/inventory';
import { runAudit, checkFreezeEscalation } from '@/lib/audit';
import { getSettings, setSetting } from '@/lib/settings';
import { ensureBootstrap } from '@/lib/bootstrap';
import { runFeedCycle } from '@/lib/pricefeed';
import { autoSyncPrices } from '@/lib/priceEngine';

export const dynamic = 'force-dynamic';

/** 🕐 کرن داخلی — برای زمان‌بندی خارجی (Task Scheduler / cron / uptime-monitor):
 *   GET /api/tick?key=CHIZINI_TICK_SECRET
 *  هر فراخوانی:
 *   ۱) اگر امروز گزارش روزانهٔ قیمت تولید نشده → تولید و ارسال به پنل + ایمیل ادمین
 *   ۲) اگر گزارش حسابرسی «شبانهٔ» امروز ثبت نشده (پس از ۲۱:۰۰ تهران) → اجرای حسابدار هوشمند
 *   ۳) بررسی اسکِیلِیشن توقف حسابرسی (۳ ساعت)
 *  مالک می‌تواند با Task Scheduler ویندوز هر شب ساعت ۲۱:۳۰ این آدرس را صدا بزند. */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const key = searchParams.get('key') ?? '';
  await ensureBootstrap(); // v1.1: کرن شبانه، بوت‌استراپ را هم تضمین می‌کند
  const s = await getSettings();
  // کلید کرن در تنظیمات نگهداری می‌شود؛ مقدار پیش‌فرض ثابت برای استقرار اولیه.
  // v1.1.1: کلید جدید ChiziNi-Tick-1405 + پذیرش موقت کلید قدیمی (تا بروزرسانی URL کرن مالک)؛
  // اگر رکورد تنظیمات هنوز کلید قدیمی را دارد، با اولین درخواست با کلید جدید خودکار مهاجرت می‌شود.
  const expected = s.TICK_SECRET ?? 'ChiziNi-Tick-1405';
  if (!tickKeyValid(key, expected)) {
    return NextResponse.json({ error: 'INVALID_KEY' }, { status: 401 });
  }
  if (key === DEFAULT_SETTING_VALUES.TICK_SECRET && expected !== DEFAULT_SETTING_VALUES.TICK_SECRET) {
    await setSetting('TICK_SECRET', DEFAULT_SETTING_VALUES.TICK_SECRET).catch(() => {});
  }

  const results: Record<string, unknown> = { tick: new Date().toISOString() };

  // ۰) پیام ۱۳: اتصال به سایت نوسان قیمت — نرخ‌های لحظه‌ای مرجع (tgju.org)
  //    «قیمت‌ها از بروزترین‌ها بروز شود» — وضعیت اتصال در پنل ادمین ثبت می‌شود
  try {
    results.liveFeed = await runFeedCycle();
  } catch (e) {
    results.liveFeedError = e instanceof Error ? e.message : 'خطا';
  }

  // ۰٫۵) پیام ۲۳: موتور قیمت بروز — نسبت به تغییر ترمینال بازار (tgju.org)،
  //     اگر از لنگر آخرین اعمال بیش از آستانه فاصله افتاده باشد، خدمات و کالاها تعدیل می‌شوند
  try {
    results.priceSync = await autoSyncPrices('TICK');
  } catch (e) {
    results.priceSyncError = e instanceof Error ? e.message : 'خطا';
  }

  // ۱) گزارش روزانهٔ قیمت (تکرار در یک روز خودکار جلوگیری می‌شود)
  try {
    results.dailyReport = await generateDailyReport('SYSTEM');
  } catch (e) {
    results.dailyReportError = e instanceof Error ? e.message : 'خطا';
  }

  // ۲) حسابرسی شبانه پس از ۲۱:۰۰ تهران (یک بار در روز)
  const now = new Date();
  const tehranHour = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Tehran', hour: '2-digit', hour12: false }).format(now)) % 24;
  if (tehranHour >= 21) {
    const todayKey = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tehran' }).format(now);
    const existing = await db.auditReport.findFirst({ where: { dateKey: todayKey } });
    if (!existing) {
      try {
        results.audit = await runAudit('SYSTEM');
      } catch (e) {
        results.auditError = e instanceof Error ? e.message : 'خطا';
      }
    } else {
      results.audit = { skipped: 'امروز قبلاً حسابرسی اجرا شده', status: existing.status };
    }
  }

  // ۳) اسکِیلِیشن توقف
  results.escalated = await checkFreezeEscalation();

  return NextResponse.json(results);
}
