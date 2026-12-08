import { NextResponse } from 'next/server';
import { getSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

// ─── پیام ۲۷ (بازسازی): تنظیمات عمومی — فقط فیلدهای مجاز عمومی
// محرمانگی: رمزها/کلیدها/کارت‌های داخلی/کوکی‌ها هرگز از این مسیر خارج نمی‌شوند (تصمیم ۳ و ۷ مالک).
const PUBLIC_KEYS = [
  'SUPPORT_PHONE',
  'EMAIL_1',
  'EMAIL_2',
  'VERSION',
  'ACCOUNT_NAME',
  'MIN_INVOICE_AMOUNT',
  'FIRST_INVOICE_DISCOUNT_PCT',
  'SERVICES_REFERRER_PCT_FIRST',
  'GOODS_REFERRER_PCT_FIRST',
  'SERVICES_EXPERT_PCT',
  'EXPERT_SHARE_PCT',
  'PLATFORM_MARGIN_PCT',
  'SERVICE_MARKUP_PCT',
  'REMOTE_FACTOR',
  'COURIER_FEE_SMALL',
  'COURIER_FEE_HEAVY',
  'SHEBA_RECEIVING', // شبای حساب دریافت — طبق constants عمومی است (مقصد پرداخت مشتری)
  'POL_RECEIVING',
  'SHEBA_THRESHOLD',
  'PRICE_FRESH_FROM',
] as const;

/** GET /api/settings → { settings } — مصرف‌کننده: فوتر (SUPPORT_PHONE، VERSION) و جادوگر سفارش */
export async function GET() {
  try {
    const s = await getSettings();
    const settings: Record<string, string> = {};
    for (const k of PUBLIC_KEYS) settings[k] = s[k] ?? '';
    return NextResponse.json(
      { settings },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json({ settings: {} }, { status: 200, headers: { 'Cache-Control': 'no-store' } });
  }
}
