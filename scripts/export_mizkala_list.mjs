// استخراج دقیق «لیست قیمت + موجودی میز کالا» — بازتولید منطق API /api/products (پلن v3)
// خروجی: /tmp/mizkala_list.json برای ساخت اکسل
import { PrismaClient } from '@prisma/client';
import { writeFileSync } from 'fs';

const db = new PrismaClient();

// ── ابزار تاریخ (کپی از src/lib/inventory.ts) ──
function dateKeyNum(s) {
  if (!s) return null;
  const fa = String(s).replace(/[۰-۹]/g, (c) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c)));
  const m = fa.match(/(\d{4})[/-](\d{1,2})[/-](\d{1,2})/);
  if (!m) return null;
  return parseInt(m[1], 10) * 10000 + parseInt(m[2], 10) * 100 + parseInt(m[3], 10);
}
function toJalali(d) {
  // الگوریتم استاندارد میلادی→شمسی (jalaali)
  const gy = d.getFullYear(), gm = d.getMonth() + 1, gd = d.getDate();
  const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let gy2 = gm > 2 ? gy + 1 : gy;
  let days = 355666 + 365 * gy + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100) + Math.floor((gy2 + 399) / 400) + gd + g_d_m[gm - 1];
  let jy = -1595 + 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) { jy += Math.floor((days - 1) / 365); days = (days - 1) % 365; }
  const jm = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
  const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
  return { jy, jm, jd };
}
const roundPrice = (v) => Math.round(v / 1000) * 1000;

// ── سیاست v3 (کپی از src/lib/policy.ts) ──
const asTs = (v) => new Date(v).getTime();
function freshestPerSource(offers, side) {
  const per = new Map();
  for (const o of offers) {
    if (!o.active || o.offeredPrice <= 0) continue;
    if ((o.side ?? 'STORE') !== side) continue;
    const prev = per.get(o.storeName);
    if (!prev || asTs(o.fetchedAt) > asTs(prev.fetchedAt)) per.set(o.storeName, o);
  }
  return [...per.values()];
}
function computePolicy(offers, expertPct, platformPct) {
  const stores = freshestPerSource(offers, 'STORE');
  const warehouses = freshestPerSource(offers, 'WAREHOUSE');
  let sellBase = 0, sellBaseStore = '';
  for (const o of stores) if (o.offeredPrice > sellBase) { sellBase = o.offeredPrice; sellBaseStore = o.storeName; }
  let buyTarget = Infinity, buyTargetStore = '';
  const warehousePrices = warehouses.map((o) => ({ name: o.storeName, price: o.offeredPrice, stockQty: o.stockQty ?? null, shamsi: o.fetchedShamsi || '' }));
  for (const o of warehouses) {
    const t = o.negotiatedPrice && o.negotiatedPrice > 0 ? Math.min(o.negotiatedPrice, o.offeredPrice) : o.offeredPrice;
    if (t < buyTarget) { buyTarget = t; buyTargetStore = o.storeName; }
  }
  warehousePrices.sort((a, b) => a.price - b.price);
  let freshestStock = null, freshestStockWarehouse = null, freshestStockAt = null;
  for (const o of warehouses) {
    if (o.stockQty == null) continue;
    const t = new Date(o.fetchedAt).toISOString();
    if (!freshestStockAt || t > freshestStockAt) { freshestStockAt = t; freshestStock = o.stockQty; freshestStockWarehouse = o.storeName; }
  }
  return {
    storeCount: stores.length, warehouseCount: warehouses.length,
    sellBase: sellBase || null, sellBaseStore: sellBaseStore || null,
    buyTarget: Number.isFinite(buyTarget) ? buyTarget : null, buyTargetStore: buyTargetStore || null,
    warehousePrices, freshestStock, freshestStockWarehouse, freshestStockAt,
    expertPct, platformPct, markupPct: expertPct + platformPct,
  };
}

const HEAVY = ['یخچال', 'لباسشویی', 'تلویزیون', 'کولر', 'بخاری'];
const courierFeeFor = (category, section, small, heavy) =>
  section === 'SOFTWARE' ? 0 : HEAVY.some((c) => category.includes(c)) ? heavy : small;

// ── تنظیمات (پیش‌فرض‌ها + مقادیر ثبت‌شده) ──
const settingsRows = await db.setting.findMany();
const S = {};
for (const r of settingsRows) S[r.key] = r.value;
const PRICE_FRESH_FROM = S.PRICE_FRESH_FROM || '2026-11-01';
const EXPERT = Math.max((parseFloat(S.EXPERT_SHARE_PCT) || 18) / 100, 0.165);
const PLATFORM = Math.min(Math.max((parseFloat(S.PLATFORM_MARGIN_PCT) || 12) / 100, 0.1), 0.165);
const COURIER_SMALL = parseInt(S.COURIER_FEE_SMALL || '250000', 10);
const COURIER_HEAVY = parseInt(S.COURIER_FEE_HEAVY || '750000', 10);
const MIN_INVOICE = parseInt(S.MIN_INVOICE_AMOUNT || '5000000', 10);

// مرز تازگی → کلید شمسی
const cd = new Date(`${PRICE_FRESH_FROM}T00:00:00Z`);
const j = toJalali(cd);
const cutoffKey = j.jy * 10000 + j.jm * 100 + j.jd;
const cutoffJalali = `${j.jy}/${String(j.jm).padStart(2, '0')}/${String(j.jd).padStart(2, '0')}`;

const products = await db.product.findMany({
  orderBy: [{ section: 'asc' }, { sortOrder: 'asc' }],
  include: { warehouse: { select: { nameFa: true } } },
});
const ids = products.map((p) => p.id);
const offerRows = ids.length ? await db.productOffer.findMany({ where: { productId: { in: ids }, active: true } }) : [];
const offersBy = new Map();
for (const o of offerRows) { const a = offersBy.get(o.productId) ?? []; a.push(o); offersBy.set(o.productId, a); }

const faNum = (n) => (n == null ? '' : n.toLocaleString('fa-IR'));

const visible = []; const pending = []; const inactive = [];
for (const p of products) {
  const offers = offersBy.get(p.id) ?? [];
  const pol = computePolicy(offers, EXPERT, PLATFORM);
  const fresh = (() => { const k = dateKeyNum(p.priceDate); return k != null && k >= cutoffKey; })();
  const sellBase = (pol.sellBase != null ? roundPrice(pol.sellBase) : p.price);
  const stock = pol.freshestStock ?? p.stock;
  const row = {
    key: p.key, nameFa: p.nameFa, section: p.section, category: p.category,
    brand: [p.brand, p.model].filter(Boolean).join(' — '),
    price: sellBase, priceStore: pol.sellBaseStore || p.baseSource || '',
    registeredPrice: p.price,
    stock, stockSource: pol.freshestStockWarehouse || p.warehouse?.nameFa || '',
    warehousePrices: pol.warehousePrices,
    buyTarget: pol.buyTarget, buyTargetStore: pol.buyTargetStore,
    offersCount: pol.storeCount + pol.warehouseCount,
    priceDate: p.priceDate || '', priceStatus: p.priceStatus,
    markupPct: pol.markupPct, expertPct: pol.expertPct, platformPct: pol.platformPct,
    courierFee: courierFeeFor(p.category, p.section, COURIER_SMALL, COURIER_HEAVY),
    fresh, active: p.active,
  };
  if (!p.active) { inactive.push(row); continue; }
  if (fresh) visible.push(row); else pending.push(row);
}

// مرتب‌سازی میز عمومی: کالاها سپس نرم‌افزار (مطابق API)
const sectionRank = (s) => (s === 'GOODS' ? 0 : 1);
const visSorted = [...visible].sort((a, b) => sectionRank(a.section) - sectionRank(b.section));

const out = {
  meta: {
    cutoffIso: PRICE_FRESH_FROM, cutoffJalali,
    expertPct: EXPERT, platformPct: PLATFORM, courierSmall: COURIER_SMALL, courierHeavy: COURIER_HEAVY,
    minInvoice: MIN_INVOICE,
    extractedAt: new Date().toISOString(),
    totals: {
      products: products.length, visible: visSorted.length,
      visibleGoods: visSorted.filter((r) => r.section === 'GOODS').length,
      visibleSoftware: visSorted.filter((r) => r.section === 'SOFTWARE').length,
      pending: pending.length, inactive: inactive.length,
      visibleStock: visSorted.reduce((s, r) => s + r.stock, 0),
    },
  },
  visible: visSorted, pending, inactive,
};
writeFileSync('/tmp/mizkala_list.json', JSON.stringify(out, null, 1), 'utf8');

console.log('مرز تازگی:', cutoffJalali, '| افزودنی:', `${(EXPERT * 100).toFixed(1)}% + ${(PLATFORM * 100).toFixed(1)}%`);
console.log(`میز عمومی: ${visSorted.length} (کالا ${out.meta.totals.visibleGoods} + نرم‌افزار ${out.meta.totals.visibleSoftware}) | در انتظار استعلام: ${pending.length} | غیرفعال: ${inactive.length}`);
console.log('--- نمونهٔ ۵ سطر اول میز عمومی ---');
for (const r of visSorted.slice(0, 5)) console.log(`${r.nameFa} | نمایشی: ${faNum(r.price)} | مرجع: ${r.priceStore} | موجودی: ${r.stock} (${r.stockSource}) | استعلام‌ها: ${r.offersCount}`);
