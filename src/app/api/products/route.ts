import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSettings } from '@/lib/settings';
import { isPriceFresh, freshCutoffJalaliKey, freshCutoffLabel, courierFeeFor, goodsSellBase, PRICE_RULE_MARKET_UNDERCUT } from '@/lib/inventory';
import { HEAVY_GOODS_CATEGORIES, MIZKALA_PUBLIC_ENABLE } from '@/lib/constants';
import { computeOfferPolicy } from '@/lib/policy';
import { cachedJson, cacheHeaders } from '@/lib/edgeCache';

export const dynamic = 'force-dynamic';

/** فهرست میز محصولات — دو بخش: نرم‌افزار (SOFTWARE) و کالا (GOODS)
 *  پلن ۱۹ (۱۴۰۵/۰۹/۲۷) — پلن جدید قیمت میز کالا:
 *  • پایهٔ فروش هر کالا = «مرجع بازار (دیجی‌کالا و…) − ۱٬۰۰۰ تومان» — فقط افزایش قیمت لحاظ می‌شود، کاهش هرگز
 *  • «لیست بروزترین قیمت بروزترین انبارها» برای هر کالا نمایش داده می‌شود
 *  • «موجودی فقط از بروزترین موجودی انبارها» — عدد موجودی از تازه‌ترین استعلام انبار
 *  • تأمین موجودی از ارزان‌ترین انبار/تأمین‌کننده (قیمت توافقی محرمانه — فقط پنل ادمین)
 *  • افزودنی پرداخت = سهم کارشناس (۱۶٫۵–۲۰٪+) + افزایش قیمت پلتفرم (۱۰–۱۶٫۵٪)
 *    + هزینهٔ ارسال و بسته‌بندی (پیک) — فقط در صفحهٔ پرداخت
 *  فقط قیمت‌های تازه (از ۱۴۰۵/۰۸/۱۰ = ۲۰۲۶/۱۱/۰۱ به بعد) نمایش داده می‌شوند.
 *  پیام ۳۰ (سرعت): کش درون-isolate (۲ دقیقه) + کش لبهٔ s-maxage=120/SWR=3600 + fallback lastGood */
export async function GET() {
  const s = await getSettings();

  // پیام ۲۱: کلید موقت — تا تأیید قیمت‌ها هیچ موجودی و قیمتی به نمایش عمومی نمی‌رود
  if (!MIZKALA_PUBLIC_ENABLE) {
    return NextResponse.json({
      enabled: false,
      products: [],
      goods: [],
      software: [],
      checkout: {
        minInvoice: parseInt(s.MIN_INVOICE_AMOUNT || '5000000', 10) || 5000000,
        freshFromIso: s.PRICE_FRESH_FROM,
        freshFromJalali: freshCutoffLabel(s.PRICE_FRESH_FROM),
      },
      notice: 'میز کالا موقتاً تا تأیید قیمت‌ها غیرفعال است — به‌زودی با قیمت‌های تأییدشده افتتاح می‌شود.',
    });
  }

  try {
    const { data, state } = await cachedJson('products:v1', 2 * 60_000, async () => {
      const cutoff = freshCutoffJalaliKey(s.PRICE_FRESH_FROM);
      const minInvoice = parseInt(s.MIN_INVOICE_AMOUNT || '5000000', 10) || 5000000;
      const courierSmall = parseInt(s.COURIER_FEE_SMALL || '250000', 10) || 250000;
      const courierHeavy = parseInt(s.COURIER_FEE_HEAVY || '750000', 10) || 750000;
      const expertPct = Math.max((parseFloat(s.EXPERT_SHARE_PCT) || 18) / 100, 0.165);
      const platformPct = Math.min(Math.max((parseFloat(s.PLATFORM_MARGIN_PCT) || 12) / 100, 0.1), 0.165);
      // پلن ۱۹: فروش کالا = مرجع بازار − ۱٬۰۰۰ تومان (فقط افزایش)
      const undercut = Math.max(0, parseInt(s.GOODS_MARKET_UNDERCUT || '1000', 10) || 1000);

      const rows = await db.product.findMany({
        where: { active: true, priceStatus: { not: 'FROZEN' } },
        orderBy: [{ section: 'asc' }, { sortOrder: 'asc' }],
        select: {
          id: true, key: true, nameFa: true, nameEn: true, descFa: true, descEn: true,
          price: true, icon: true, warranty: true,
          section: true, category: true, brand: true, model: true,
          basePrice: true, baseSource: true, sourceUrl: true, priceDate: true, priceRule: true,
          refPrice: true, refSource: true,
          priceStatus: true, stock: true, priceUpdatedAt: true,
          warehouse: { select: { nameFa: true, website: true, linkTemplate: true } },
        },
      });

      // پلن v3: پیشنهادهای فعال فروشگاه‌ها + انبارها برای هر کالا
      const ids = rows.map((p) => p.id);
      const offerRows = ids.length
        ? await db.productOffer.findMany({ where: { productId: { in: ids }, active: true } })
        : [];
      const offersBy = new Map<string, typeof offerRows>();
      for (const o of offerRows) {
        const arr = offersBy.get(o.productId) ?? [];
        arr.push(o);
        offersBy.set(o.productId, arr);
      }

      // گیت تازگی — قیمت‌های کهنه (قبل از مرز تنظیم‌شده) نمایش داده نمی‌شوند
      const freshRows = rows.filter((p) => isPriceFresh(p.priceDate, cutoff));

      const products = freshRows.map((p) => {
        const pos = offersBy.get(p.id) ?? [];
        const policy = computeOfferPolicy(
          pos.map((o) => ({
            side: (o.side as 'STORE' | 'WAREHOUSE') ?? 'STORE',
            offeredPrice: o.offeredPrice,
            negotiatedPrice: o.negotiatedPrice,
            stockQty: o.stockQty,
            storeName: o.storeName,
            fetchedAt: o.fetchedAt,
            active: o.active,
            shamsi: o.fetchedShamsi,
          })),
          { expertPct, platformPct }
        );

        // پلن ۱۹: پایهٔ فروش = مرجع بازار (دیجی‌کالا و…) − ۱٬۰۰۰ تومان — فقط افزایش (گوه به بالا)
        // بدون مرجع معتبر ← قیمت ثبت‌شدهٔ کالا (دستی/انبار)
        const gsb = goodsSellBase({ price: p.price, refPrice: p.refPrice, priceDate: p.priceDate }, policy, cutoff, undercut);
        const sellBase = gsb.base;
        // موجودی فقط از بروزترین استعلام انبار (fallback: موجودی ثبت‌شدهٔ کالا)
        const stock = policy.freshestStock ?? p.stock;
        const courierFee = courierFeeFor(p.category, p.section, courierSmall, courierHeavy);
        const cheapestWarehouse = policy.warehousePrices[0] ?? null; // ارزان‌ترین انبار (لیست، بدون قیمت توافقی)

        return {
          ...p,
          price: sellBase, // پایهٔ فروش = مرجع بازار − ۱٬۰۰۰ تومان
          priceRule: gsb.rule || PRICE_RULE_MARKET_UNDERCUT,
          marketRefPrice: gsb.marketRef, // مرجع بازار ملاک امروز (برای شفافیت)
          stock, // موجودی فقط از بروزترین استعلام انبار (fallback: موجودی ثبت‌شدهٔ کالا)
          stockSource: policy.freshestStockWarehouse, // نام انبار بروزترین موجودی
          stockDate: policy.freshestStockAt,
          offersCount: policy.storeCount + policy.warehouseCount, // مجموعه‌های مقایسه‌شده
          sellBaseStore: policy.sellBaseStore, // نام گران‌ترین فروشگاه (مرجع پایهٔ فروش)
          warehousePrices: policy.warehousePrices.map((w) => ({
            name: w.name,
            price: w.price,
            stockQty: w.stockQty,
            shamsi: w.shamsi ?? null,
          })), // لیست بروزترین قیمت بروزترین انبارها — ارزان‌ترین اول (قیمت توافقی محرمانه می‌ماند)
          buyWarehouse: cheapestWarehouse ? { name: cheapestWarehouse.name, price: cheapestWarehouse.price } : null,
          expertSharePct: policy.expertPct,
          platformMarginPct: policy.platformPct,
          markupPct: policy.markupPct,
          courierFee,
          priceHint:
            p.section === 'SOFTWARE' || p.section === 'OWN'
              ? { courierFee: 0, note: p.section === 'OWN' ? 'تولید خودمان — تحویل دیجیتال/رایگان' : 'ارسال دیجیتال — بدون هزینهٔ پیک' }
              : { courierFee, note: HEAVY_GOODS_CATEGORIES.some((c) => p.category.includes(c)) ? 'کالای سنگین' : 'کالای سبک' },
        };
      });

      const goods = products.filter((p) => p.section === 'GOODS');
      const software = products.filter((p) => p.section === 'SOFTWARE');
      const own = products.filter((p) => p.section === 'OWN'); // پیام ۲۳: تولیدات خودمان
      return {
        products,
        goods,
        software,
        own,
        checkout: {
          minInvoice,
          freshFromIso: s.PRICE_FRESH_FROM,
          freshFromJalali: freshCutoffLabel(s.PRICE_FRESH_FROM),
          expertSharePct: expertPct, // سهم کارشناس — ۱۶٫۵ تا ۲۰٪ یا بیشتر
          platformMarginPct: platformPct, // افزایش قیمت پلتفرم — ۱۰ تا ۱۶٫۵٪
          markupPctTotal: expertPct + platformPct,
        },
      };
    });
    return NextResponse.json(data, { headers: cacheHeaders(state, 120, 3600) });
  } catch (e) {
    return NextResponse.json(
      { products: [], goods: [], software: [], own: [], error: e instanceof Error ? e.message.slice(0, 160) : 'خطا' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
