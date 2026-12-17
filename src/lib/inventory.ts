// ─── پیام ۲۷ (بازسازی): لایهٔ موجودی و قیمت کالا — پلن v3 (پیام ۱۴) + گزارش روزانه
// «فروش به گران‌ترین فروشگاه | خرید از ارزان‌ترین انبار | موجودی فقط از بروزترین استعلام»
import { db } from '@/lib/db';
import { getSettings } from '@/lib/settings';
import { queueReport, logActivity } from '@/lib/reports';
import { formatJalali, tehranDateKey } from '@/lib/jalali';
import { HEAVY_GOODS_CATEGORIES } from '@/lib/constants';
import { computeOfferPolicy } from '@/lib/policy';

/** برچسب قاعدهٔ قیمت نسخهٔ v3 */
export const PRICE_RULE_V3 = 'SELL=MAX(STORE) · STOCK=FRESHEST(WAREHOUSE) · BUY=MIN(WAREHOUSE)';

/** پلن ۱۹ — قاعدهٔ قیمت میز کالا: فروش = مرجع بازار − ۱٬۰۰۰ تومان، فقط افزایش (گوه به بالا)
 *  مرجع بازار = قیمت مرجع ثبت‌شده (دیجی‌کالا/ترب و…) یا گران‌ترین فروشگاه فعال —
 *  هر‌کدام تازه‌تر/بزرگ‌تر ملاک است؛ قیمت نمایشی هرگز کاهش نمی‌یابد. */
export const PRICE_RULE_MARKET_UNDERCUT = 'SELL=MAX(PRICE, MARKET_REF−UNDERCUT) · RATCHET-UP-ONLY · BUY=MIN(WAREHOUSE) · STOCK=FRESHEST(WAREHOUSE)';

/** محاسبهٔ پایهٔ فروش کالا بر پایهٔ پلن ۱۹ — مشترک بین فهرست عمومی و صفحهٔ پرداخت
 *  تا قیمت نمایشی و قیمت تسویه هرگز اختلاف نداشته باشند.
 *  بازار مرجع: بزرگ‌ترینِ (قیمت مرجع تازه، گران‌ترین فروشگاه فعال) — بدون مرجع معتبر ← قیمت ثبت‌شده */
export function goodsSellBase(
  p: { price: number; refPrice: number | null; priceDate?: string | null; priceRule?: string | null },
  policy: { sellBase: number | null },
  cutoffJalali: string,
  undercut: number
): { base: number; rule: string; marketRef: number | null } {
  const fresh = isPriceFresh(p.priceDate, cutoffJalali);
  let marketRef = 0;
  if (fresh && p.refPrice && p.refPrice > 0) marketRef = p.refPrice;
  if (fresh && policy.sellBase && policy.sellBase > marketRef) marketRef = policy.sellBase;
  if (marketRef <= 0) {
    return { base: p.price, rule: p.priceRule || PRICE_RULE_MARKET_UNDERCUT, marketRef: null };
  }
  const target = roundPrice(marketRef - Math.max(0, undercut)); // مرجع − ۱٬۰۰۰ تومان
  // گوه به بالا: فقط افزایش نسبت به قیمت نمایشی فعلی لحاظ می‌شود؛ کاهش هرگز
  return { base: Math.max(p.price, target), rule: PRICE_RULE_MARKET_UNDERCUT, marketRef };
}

/** گیت تازگی — قیمت فقط بعد از مرز شمسی تنظیم‌شده معتبر است (مقایسهٔ رشته‌ای ۱۴۰۵/۰۸/۱۰) */
function normJalali(v: string | null | undefined): string {
  return (v ?? '').replace(/[-.]/g, '/');
}
export function isPriceFresh(priceDate: string | null | undefined, cutoffJalali: string): boolean {
  const p = normJalali(priceDate);
  if (!p) return false;
  return p >= cutoffJalali;
}

/** تبدیل مرز ISO (۲۰۲۶-۱۱-۰۱) به کلید شمسی قابل مقایسه (۱۴۰۵/۰۸/۱۰) */
export function freshCutoffJalaliKey(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return '1405/08/10';
  return formatJalali(d, 'en');
}

/** برچسب نمایشی مرز تازگی برای کاربر */
export function freshCutoffLabel(iso: string): string {
  return formatJalali(new Date(`${iso}T00:00:00`), 'fa');
}

/** گرد کردن قیمت به ۱٬۰۰۰ تومان (پلن v3) */
export function roundPrice(v: number): number {
  return Math.max(0, Math.round(v / 1000) * 1000);
}

/** مُهر تاریخ امروز شمسی (لاتین، قابل مقایسه با مرز تازگی) — پیش‌فرض استعلام‌های جدید */
export function priceStamp(): string {
  return formatJalali(new Date(), 'en');
}

/** هزینهٔ ارسال و بسته‌بندی (پیک) — پیام ۱۲ */
export function courierFeeFor(category: string, section: string, small: number, heavy: number): number {
  if (section === 'SOFTWARE' || section === 'OWN') return 0; // تحویل دیجیتال
  if (HEAVY_GOODS_CATEGORIES.some((c) => (category || '').includes(c))) return heavy;
  return small;
}

export interface DailyReportItem {
  productId: string;
  title: string;
  listPrice: number;
  oldPrice: number;
  basePrice: number;
  refPrice: number | null;
  rule: string;
  source: string;
  priceDate: string;
  fresh: boolean;
  changed: boolean;
}

/** گزارش روزانهٔ قیمت — هر روز یک‌بار (کلید dateKey یونیک)؛ در tick و پنل ادمین */
export async function generateDailyReport(actor = 'SYSTEM'): Promise<{ reportId?: string; skipped?: boolean; itemCount?: number; dateShamsi?: string }> {
  const dateKey = tehranDateKey();
  const existing = await db.dailyPriceReport.findUnique({ where: { dateKey } });
  if (existing) return { skipped: true, reportId: existing.id, itemCount: existing.itemCount, dateShamsi: existing.dateShamsi };

  const s = await getSettings();
  const cutoff = freshCutoffJalaliKey(s.PRICE_FRESH_FROM);
  const products = await db.product.findMany({
    where: { active: true, section: { in: ['GOODS', 'SOFTWARE'] } },
    orderBy: [{ section: 'asc' }, { sortOrder: 'asc' }],
  });
  const ids = products.map((p) => p.id);
  const offers = ids.length ? await db.productOffer.findMany({ where: { productId: { in: ids }, active: true } }) : [];

  const items: DailyReportItem[] = products.map((p) => {
    const pos = offers.filter((o) => o.productId === p.id);
    const policy = computeOfferPolicy(
      pos.map((o) => ({
        side: (o.side as 'STORE' | 'WAREHOUSE') ?? 'STORE',
        offeredPrice: o.offeredPrice,
        negotiatedPrice: o.negotiatedPrice,
        stockQty: o.stockQty,
        storeName: o.storeName,
        fetchedAt: o.fetchedAt,
        active: o.active,
      }))
    );
    // پلن ۱۹: پایهٔ فروش = مرجع بازار − ۱٬۰۰۰ تومان، فقط افزایش (گوه به بالا)
    const undercut = Math.max(0, parseInt(s.GOODS_MARKET_UNDERCUT || '1000', 10) || 1000);
    const gsb = goodsSellBase({ price: p.price, refPrice: p.refPrice, priceDate: p.priceDate }, policy, cutoff, undercut);
    const fresh = isPriceFresh(p.priceDate, cutoff);
    return {
      productId: p.id,
      title: p.nameFa,
      listPrice: gsb.base,
      oldPrice: p.price,
      basePrice: p.basePrice,
      refPrice: p.refPrice,
      rule: gsb.rule,
      source: p.baseSource ?? '—',
      priceDate: p.priceDate ?? '',
      fresh,
      changed: gsb.base !== p.price,
    };
  });

  const dateShamsi = formatJalali(new Date(), 'fa');
  const report = await db.dailyPriceReport.create({
    data: {
      dateKey,
      dateShamsi,
      itemsJson: JSON.stringify(items),
      itemCount: items.length,
      status: 'PENDING',
    },
  });
  const changed = items.filter((i) => i.changed && i.fresh);
  await queueReport(
    'PRODUCT',
    `گزارش روزانهٔ قیمت میز کالا — ${dateShamsi}`,
    [
      `تعداد اقلام: ${items.length.toLocaleString('fa-IR')} | تازهٔ معتبر: ${items.filter((i) => i.fresh).length.toLocaleString('fa-IR')}`,
      changed.length
        ? `اقلام با قیمت جدید نسبت به دیروز:\n${changed.map((i) => `• ${i.title}: ${i.oldPrice.toLocaleString('fa-IR')} ← ${i.listPrice.toLocaleString('fa-IR')} تومان`).join('\n')}`
        : 'تغییری نسبت به ثبت قبلی نبود.',
      'قاعدهٔ پلن ۱۹: فروش = مرجع بازار (دیجی‌کالا و…) − ۱٬۰۰۰ تومان — فقط افزایش قیمت لحاظ می‌شود، کاهش هرگز؛ افزودنی پرداخت و پیک فقط در صفحهٔ پرداخت اعمال می‌شود.',
    ].join('\n')
  );
  await logActivity(actor, 'گزارش روزانهٔ قیمت تولید شد', `اقلام: ${items.length} | تغییر: ${changed.length}`);
  return { reportId: report.id, itemCount: items.length, dateShamsi };
}

/** اعمال گزارش روزانهٔ تأییدشده — قیمت نمایشی هر قلم = قیمت مرجع تازه (بدون افزودنی) */
export async function applyDailyReport(reportId: string): Promise<number> {
  const report = await db.dailyPriceReport.findUnique({ where: { id: reportId } });
  if (!report || report.status === 'APPLIED') return 0;
  const items = JSON.parse(report.itemsJson) as DailyReportItem[];
  let applied = 0;
  for (const it of items) {
    if (!it.fresh || it.listPrice <= 0 || it.listPrice === it.oldPrice) continue;
    await db.product.update({
      where: { id: it.productId },
      data: { price: roundPrice(it.listPrice), priceUpdatedAt: new Date(), priceStatus: 'ACTIVE' },
    });
    applied += 1;
  }
  await db.dailyPriceReport.update({
    where: { id: reportId },
    data: { status: 'APPLIED', approvedBy: 'ADMIN', approvedAt: new Date() },
  });
  await logActivity('ADMIN', 'اعمال گزارش روزانهٔ قیمت', `اقلام به‌روزشده: ${applied}`);
  return applied;
}
