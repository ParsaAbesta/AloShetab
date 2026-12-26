// ─── پلن مالی ۲٫۱ (پیام ۴۱): موتور سیاست قیمت — فروشگاه‌های معتبر و انبارها ──
//  ۱) «قیمت پایهٔ هر کالا = میانهٔ قیمت فروشگاه‌های معتبر» — تازه‌ترین استعلام هر
//     فروشگاه فعال ملاک است و میانهٔ آن‌ها (نه بیشترین و نه کمترین) پایهٔ قیمت است؛
//     بروزرسانی خودکار با نوسان بازار.
//  ۲) «موجودی فقط از بروزترین موجودی انبارها» — عدد موجودی هر کالا فقط از
//     تازه‌ترین استعلام انبار خوانده می‌شود؛ هرگز از رکوردهای کهنه.
//  ۳) «حاشیهٔ شفاف ۵ تا ۸٪» — قیمت فروش = میانهٔ مرجع × (۱ + حاشیه) — گرد به ۱٬۰۰۰
//     تومان؛ بدون «زیر مرجع» و بدون گوه به بالا (روایت پلن ۱۹ حذف شد).
//  ۴) تأمین (داخلی — محرمانه): هدف خرید/تأمین از انبارها در پنل ادمین نگه داشته می‌شود
//     و هرگز در رابط عمومی نمایش داده نمی‌شود.
//  ۵) «قیمت‌ها از بروزترین‌ها بروز شود» — تازه‌ترین استعلامِ هر مجموعه ملاک است
//     و گیت تازگی (فقط بعد از ۱۴۰۵/۰۸/۱۰) در لایهٔ بالاتر اعمال می‌شود.
// قیمت توافقی خرید (negotiatedPrice) محرمانه است و فقط در پنل ادمین نمایش داده می‌شود.

import { getSettings } from '@/lib/settings';

export type OfferSide = 'STORE' | 'WAREHOUSE';

export interface OfferLike {
  side?: OfferSide; // پیش‌فرض STORE (سازگار با رکوردهای پیام ۱۳)
  offeredPrice: number;
  negotiatedPrice?: number | null;
  stockQty?: number | null;
  storeName: string;
  fetchedAt: Date | string;
  active: boolean;
}

/** یک سطر «لیست بروزترین قیمت انبارها» در میز محصولات */
export interface WarehousePriceLine {
  name: string;
  price: number; // قیمت انبار (ارائه‌شده) — عمومی
  stockQty: number | null; // موجودی ثبت‌شده در همان استعلام
  fetchedAt: string; // ISO
  shamsi?: string; // تاریخ شمسی (در صورت پاس دادن)
}

export interface OfferPolicy {
  storeCount: number; // تعداد فروشگاه‌های فعال
  warehouseCount: number; // تعداد انبارهای فعال
  medianRef: number | null; // میانهٔ قیمت فروشگاه‌های معتبر — مرجع پلن ۲٫۱
  sellBase: number | null; // قیمت فروش = میانهٔ مرجع × (۱ + حاشیهٔ ۵–۸٪) — گرد ۱٬۰۰۰
  sellBaseStore: string | null; // برچسب مرجع (میانهٔ N فروشگاه معتبر)
  marginPct: number; // حاشیهٔ شفاف اعمال‌شده (٪) — باند ۵ تا ۸
  storePrices: WarehousePriceLine[]; // لیست تازه‌ترین قیمت فروشگاه‌های معتبر (شفاف برای کاربر)
  buyTarget: number | null; // هدف تأمین داخلی از انبارها (محرمانه — فقط ادمین)
  buyTargetStore: string | null;
  margin: number | null; // اختلاف فروش و هدف تأمین — محرمانه داخلی ادمین
  warehousePrices: WarehousePriceLine[]; // لیست قیمت انبارها (محرمانه — فقط پنل ادمین)
  freshestStock: number | null; // موجودی فقط از بروزترین انبار
  freshestStockWarehouse: string | null;
  freshestStockAt: string | null;
  freshestAt: string | null; // ISO تازه‌ترین استعلام
}

const asTs = (v: Date | string): number => new Date(v).getTime();

function medianOf(nums: number[]): number | null {
  const a = nums.filter((n) => Number.isFinite(n) && n > 0).sort((x, y) => x - y);
  if (!a.length) return null;
  const mid = Math.floor(a.length / 2);
 return a.length % 2 ? a[mid] : Math.round((a[mid - 1] + a[mid]) / 2);
}

async function goodsMarginPct(): Promise<number> {
  const s = await getSettings();
  return Math.min(
    Math.max(parseFloat(s.GOODS_MARGIN_PCT || '6') || 6, parseFloat(s.GOODS_MARGIN_PCT_MIN || '5') || 5),
    parseFloat(s.GOODS_MARGIN_PCT_MAX || '8') || 8,
  );
}

/** بروزترین استعلامِ هر مجموعه (قیمت‌ها از بروزترین‌ها بروز شود) */
function freshestPerSource(offers: OfferLike[], side: OfferSide): OfferLike[] {
  const per = new Map<string, OfferLike>();
  for (const o of offers) {
    if (!o.active || o.offeredPrice <= 0) continue;
    if ((o.side ?? 'STORE') !== side) continue;
    const prev = per.get(o.storeName);
    if (!prev || asTs(o.fetchedAt) > asTs(prev.fetchedAt)) per.set(o.storeName, o);
  }
  return [...per.values()];
}

/** سیاست پلن ۲٫۱ از روی پیشنهادهای فعال فروشگاه‌ها و انبارها */
export async function computeOfferPolicy(
  offers: OfferLike[],
  opts?: { marginPct?: number }
): Promise<OfferPolicy> {
  const marginPct = opts?.marginPct ?? await goodsMarginPct();
  const empty: OfferPolicy = {
    storeCount: 0, warehouseCount: 0,
    medianRef: null, sellBase: null, sellBaseStore: null, marginPct,
    storePrices: [], buyTarget: null, buyTargetStore: null, margin: null,
    warehousePrices: [], freshestStock: null, freshestStockWarehouse: null, freshestStockAt: null,
    freshestAt: null,
  };

  // ── فروش (پلن ۲٫۱): بروزترین استعلام هر فروشگاه → میانهٔ قیمت‌های معتبر × (۱ + حاشیه) ──
  const stores = freshestPerSource(offers, 'STORE');
  const storePrices: WarehousePriceLine[] = stores.map((o) => ({
    name: o.storeName,
    price: o.offeredPrice,
    stockQty: o.stockQty ?? null,
    fetchedAt: new Date(o.fetchedAt).toISOString(),
    shamsi: (o as { shamsi?: string }).shamsi,
  }));
  storePrices.sort((a, b) => a.price - b.price);
  const medianRef = medianOf(stores.map((o) => o.offeredPrice));
  const sellBase = medianRef != null ? Math.max(1000, Math.round((medianRef * (1 + marginPct / 100)) / 1000) * 1000) : null;
  const sellBaseStore = medianRef != null ? `میانهٔ ${stores.length} فروشگاه معتبر` : null;

  // ── خرید: بروزترین استعلام هر انبار → ارزان‌ترین قیمت (توافقی اگر ثبت شده) ──
  const warehouses = freshestPerSource(offers, 'WAREHOUSE');
  let buyTarget = Infinity;
  let buyTargetStore = '';
  const warehousePrices: WarehousePriceLine[] = warehouses.map((o) => ({
    name: o.storeName,
    price: o.offeredPrice,
    stockQty: o.stockQty ?? null,
    fetchedAt: new Date(o.fetchedAt).toISOString(),
    shamsi: (o as { shamsi?: string }).shamsi,
  }));
  for (const o of warehouses) {
    const t = o.negotiatedPrice && o.negotiatedPrice > 0 ? Math.min(o.negotiatedPrice, o.offeredPrice) : o.offeredPrice;
    if (t < buyTarget) {
      buyTarget = t;
      buyTargetStore = o.storeName;
    }
  }
  warehousePrices.sort((a, b) => a.price - b.price); // ترتیب هدف تأمین داخلی (محرمانه)

  // ── موجودی: فقط از بروزترین استعلام انبار (مستقل از ارزان‌ترین قیمت) ──
  let freshestStock: number | null = null;
  let freshestStockWarehouse: string | null = null;
  let freshestStockAt: string | null = null;
  for (const o of warehouses) {
    if (o.stockQty == null) continue;
    const t = new Date(o.fetchedAt).toISOString();
    if (!freshestStockAt || t > freshestStockAt) {
      freshestStockAt = t;
      freshestStock = o.stockQty;
      freshestStockWarehouse = o.storeName;
    }
  }

  const freshestAll = [...stores, ...warehouses];
  const freshestAt = freshestAll.length
    ? freshestAll.reduce<string | null>((acc, o) => {
        const t = new Date(o.fetchedAt).toISOString();
        return !acc || t > acc ? t : acc;
      }, null)
    : null;

  return {
    storeCount: stores.length,
    warehouseCount: warehouses.length,
    medianRef,
    sellBase,
    sellBaseStore,
    marginPct,
    storePrices,
    buyTarget: Number.isFinite(buyTarget) ? buyTarget : null,
    buyTargetStore: buyTargetStore || null,
    margin: Number.isFinite(buyTarget) && sellBase != null ? sellBase - buyTarget : null,
    warehousePrices,
    freshestStock, freshestStockWarehouse, freshestStockAt,
    freshestAt,
  };
}
