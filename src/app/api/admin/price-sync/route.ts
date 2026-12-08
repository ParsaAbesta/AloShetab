import { NextResponse } from 'next/server';
import { isAdmin, unauthorized } from '@/lib/adminAuth';
import { runFeedCycle } from '@/lib/pricefeed';
import { autoSyncPrices } from '@/lib/priceEngine';

export const dynamic = 'force-dynamic';

/** پیام ۲۳: تعدیل قیمت‌ها با ترمینال بازار ایران — از پنل ادمین
 *  POST /api/admin/price-sync → اول نرخ‌های tgju.org تازه می‌شود، بعد اگر از
 *  لنگر آخرین اعمال بیش از آستانه فاصله داشته باشد، خدمات و کالاها ضریب می‌خورند. */
export async function POST() {
  if (!(await isAdmin())) return unauthorized();
  try {
    const feed = await runFeedCycle();
    const sync = await autoSyncPrices('ADMIN');
    return NextResponse.json({ ok: true, feed, sync });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : 'خطا' }, { status: 500 });
  }
}
