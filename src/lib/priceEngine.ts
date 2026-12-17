// ─── پلن ۱۹ (۱۴۰۵/۰۹/۲۷): موتور قیمت بروز — تلفیق با ترمینال بازار ایران (tgju.org) ───
// «افزایش قیمت ها بصورت اتومات بوسیله ابزاری مانند ترمینال بازار انجام شود (جوری که دیگر
//  نیاز به تغییر قیمت دستی نباشد)؛ افزایش قیمت ها لحاظ شود، کاهش قیمت ها لحاظ نشود.»
//
// سازوکار:
//  ۱) runFeedCycle (pricefeed.ts) نرخ‌های لحظه‌ای tgju.org را در LiveQuote می‌نویسد.
//  ۲) این موتور دلارِ لحظه‌ای را با «لنگر» آخرین اعمال قیمت (تنظیمات PRICE_ANCHOR_DOLLAR)
//     می‌سنجد؛ اگر اختلاف از آستانه (PRICE_SYNC_THRESHOLD_PCT، پیش‌فرض ۲٪) گذشت:
//       • نرخ ثابت خدمات نسخهٔ ایران فقط اگر افزایش باشد ضریب می‌خورد (گرد به ۵٬۰۰۰ تومان)
//       • قیمت مرجع کالا (refPrice) با ضریب بازار بروز می‌شود (آینهٔ بازار)
//       • قیمت فروش کالا = حداکثرِ (قیمت فعلی، مرجع جدید − ۱٬۰۰۰ تومان) — فقط افزایش،
//         کاهش هرگز (گرد به ۱٬۰۰۰ تومان) — قاعدهٔ پلن ۱۹
//       • قیمت مرجع = تاریخ امروز شمسی ثبت می‌شود (تازگی حفظ می‌ماند)
//  ۳) لنگر به نرخ امروز به‌روز می‌شود — پس اجرای مکرر تعدیل انباشتهٔ اشتباه ندارد.
//  هیچ عدد ساختگی نوشته نمی‌شود؛ تعدیل فقط نسبت ریاضی نرخ واقعی بازار است.
import { db } from '@/lib/db';
import { getSettings, setSetting } from '@/lib/settings';
import { todayJalaliStr } from '@/lib/pricefeed';

export interface PriceSyncResult {
  ran: boolean; // آیا تعدیل واقعاً اعمال شد؟
  reason: string;
  dollarNow: number | null; // تومان
  anchorBefore: number | null;
  factor: number; // ۱.۰۲۳ یعنی +۲٫۳٪
  pctChange: number;
  thresholdPct: number;
  servicesUpdated: number;
  productsUpdated: number;
  date: string;
}

const SERVICE_ROUND = 5000; // گرد کردن نرخ خدمات به ۵٬۰۰۰ تومان
const PRODUCT_ROUND = 1000; // گرد کردن قیمت کالا به ۱٬۰۰۰ تومان

export async function autoSyncPrices(actor = 'SYSTEM'): Promise<PriceSyncResult> {
  const s = await getSettings();
  const thresholdPct = Math.max(parseFloat(s.PRICE_SYNC_THRESHOLD_PCT || '2') || 2, 0.5);
  const date = todayJalaliStr();
  const base: PriceSyncResult = {
    ran: false, reason: '', dollarNow: null, anchorBefore: null,
    factor: 1, pctChange: 0, thresholdPct, servicesUpdated: 0, productsUpdated: 0, date,
  };

  const dollar = await db.liveQuote.findUnique({ where: { slug: 'price_dollar_rl' } });
  if (!dollar || dollar.price <= 0) {
    return { ...base, reason: 'نرخ دلار ترمینال بازار در دسترس نیست — سینک مرجع را اجرا کنید' };
  }
  const anchor = parseFloat(s.PRICE_ANCHOR_DOLLAR || '0');
  if (!Number.isFinite(anchor) || anchor <= 0) {
    // اولین اجرا: فقط لنگر ثبت می‌شود تا تعدیل بعدی نسبت به امروز سنجیده شود
    await setSetting('PRICE_ANCHOR_DOLLAR', String(dollar.price));
    await setSetting('PRICE_ANCHOR_DATE', date);
    return { ...base, reason: 'لنگر اولیه ثبت شد — تعدیل از سینک بعدی نسبت به همین نرخ سنجیده می‌شود', dollarNow: dollar.price };
  }

  const factor = dollar.price / anchor;
  const pctChange = Math.round((factor - 1) * 10000) / 100;
  if (Math.abs(pctChange) < thresholdPct) {
    return { ...base, dollarNow: dollar.price, anchorBefore: anchor, factor, pctChange, reason: `نوسان ${pctChange}٪ زیر آستانهٔ ${thresholdPct}٪ — بدون تغییر` };
  }

  // ۱) خدمات ایران — نرخ ثابت؛ فقط افزایش (پلن ۱۹: کاهش قیمت‌ها لحاظ نمی‌شود)
  //    GREATEST(baseRate, …) تضمین می‌کند نرخ هرگز کم نشود؛ لنگر همچنان به‌روز می‌ماند
  //    تا افزایش بعدی نسبت به نرخِ روزِ بازار سنجیده شود.
  // SQLite توسعه: NOW() ندارد — اما در پروداکشن (Postgres) اجرا می‌شود؛ برای dev محلی همین خطا بی‌ضرر است
  const svc = await db.$executeRaw`
    UPDATE "Service"
    SET "baseRate" = GREATEST("baseRate", ${SERVICE_ROUND}, (ROUND("baseRate" * ${factor} / ${SERVICE_ROUND}) * ${SERVICE_ROUND})::int),
        "updatedAt" = NOW()
    WHERE "edition" = 'IRAN' AND "baseRate" > 0`;

  // ۲) کالاهای فعال (GOODS/SOFTWARE) — پلن ۱۹:
  //    • refPrice (مرجع بازار) آینهٔ بازار می‌شود (هر دو جهت — فقط ثبت بازار)
  //    • basePrice (خرید انبار برآوردی) آینهٔ بازار می‌شود (داخلی)
  //    • قیمت فروش = GREATEST(price, refPrice جدید − undercut) — فقط افزایش، کاهش هرگز
  //      برای کالاهای بدون refPrice: GREATEST(price, price×factor) — فقط افزایش
  const undercut = Math.max(0, parseInt(s.GOODS_MARKET_UNDERCUT || '1000', 10) || 1000);
  const prod = await db.$executeRaw`
    UPDATE "Product"
    SET "refPrice" = CASE WHEN "refPrice" IS NOT NULL THEN GREATEST(${PRODUCT_ROUND}, (ROUND("refPrice" * ${factor} / ${PRODUCT_ROUND}) * ${PRODUCT_ROUND})::int) ELSE NULL END,
        "basePrice" = GREATEST(${PRODUCT_ROUND}, (ROUND("basePrice" * ${factor} / ${PRODUCT_ROUND}) * ${PRODUCT_ROUND})::int),
        "price" = CASE
          WHEN "refPrice" IS NOT NULL THEN GREATEST("price", ${PRODUCT_ROUND}, GREATEST(${PRODUCT_ROUND}, (ROUND("refPrice" * ${factor} / ${PRODUCT_ROUND}) * ${PRODUCT_ROUND})::int) - ${undercut})
          ELSE GREATEST("price", ${PRODUCT_ROUND}, (ROUND("price" * ${factor} / ${PRODUCT_ROUND}) * ${PRODUCT_ROUND})::int)
        END,
        "priceDate" = ${date},
        "priceUpdatedAt" = NOW(),
        "priceStatus" = 'ACTIVE'
    WHERE "section" IN ('GOODS', 'SOFTWARE') AND "priceStatus" = 'ACTIVE' AND "active" = true`;

  // ۳) لنگر جدید + گزارش
  await setSetting('PRICE_ANCHOR_DOLLAR', String(dollar.price));
  await setSetting('PRICE_ANCHOR_DATE', date);
  await setSetting('PRICE_SYNC_LOG', JSON.stringify({
    actor, date, dollarNow: dollar.price, anchorBefore: anchor,
    factor: Math.round(factor * 10000) / 10000, pctChange,
    servicesUpdated: svc, productsUpdated: prod, at: new Date().toISOString(),
  }));

  return {
    ran: true, reason: `تعدیل ${(factor - 1) >= 0 ? '+' : ''}${pctChange}٪ اعمال شد — فقط افزایش‌ها لحاظ شد (پلن ۱۹)`,
    dollarNow: dollar.price, anchorBefore: anchor, factor, pctChange, thresholdPct,
    servicesUpdated: svc, productsUpdated: prod, date,
  };
}
