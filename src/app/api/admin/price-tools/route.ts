import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getSession, unauthorized, forbidden } from '@/lib/adminAuth';
import { getSettings } from '@/lib/settings';
import { logActivity } from '@/lib/reports';
import { todayJalaliStr } from '@/lib/pricefeed';

export const dynamic = 'force-dynamic';

// ─── پیام ۴۱ (بند ۳) — ابزار بروزرسانی قیمت ادمین/مدیر: جستجوگر مرجع + محاسبه‌گر ──
// کنار هر کالا یا خدمت، یک دکمهٔ «بروزرسانی قیمت» این ابزار را باز می‌کند:
//  • جستجوگر: جستجو در مرجع (کالا: استعلام‌های فروشگاه‌های معتبر با تاریخ؛ خدمت: کاتالوگ)
//  • محاسبه‌گر: پیشنهاد قیمت بر پایهٔ پلن ۲٫۱ —
//      کالا = میانهٔ قیمت فروشگاه‌های معتبر × (۱ + حاشیهٔ ۵–۸٪) — گرد به ۱٬۰۰۰ تومان
//      خدمت = نرخ پایهٔ مرجع + پیش‌نمایش ضرایب روز/ساعت فعلی (پنجشنبه ×۱٫۱، جمعه ×۱٫۲…)
//  • بررسی افزایش/کاهش نسبت به قیمت فعلی + ثبت با یادداشت منبع و شمارهٔ تازهٔ قیمت

function median(nums: number[]): number | null {
  const a = nums.filter((n) => Number.isFinite(n) && n > 0).sort((x, y) => x - y);
  if (!a.length) return null;
  const mid = Math.floor(a.length / 2);
  return a.length % 2 ? a[mid] : Math.round((a[mid - 1] + a[mid]) / 2);
}

/** GET — جستجو در مرجع + پیشنهاد محاسبه‌گر
 *  ?kind=product&q=…      → نتایج جستجوی کالا
 *  ?kind=service&q=…      → نتایج جستجوی خدمت
 *  ?kind=refs&id=…        → استعلام‌های مرجع کالا (فروشگاه‌ها + تاریخ‌ها)
 *  ?kind=suggest&id=…&kind2=product|service → پیشنهاد محاسبه‌گر */
export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.role !== 'OWNER') return forbidden();

  const u = new URL(req.url);
  const kind = u.searchParams.get('kind') || '';
  const q = (u.searchParams.get('q') || '').trim();

  if (kind === 'product' || kind === 'service') {
    if (q.length < 2) return NextResponse.json({ items: [] });
    const take = 15;
    if (kind === 'product') {
      const items = await db.product.findMany({
        where: { OR: [{ nameFa: { contains: q } }, { nameEn: { contains: q } }, { key: { contains: q } }] },
        select: { id: true, key: true, nameFa: true, nameEn: true, price: true, refPrice: true, priceDate: true, priceStatus: true, section: true, active: true },
        orderBy: { updatedAt: 'desc' },
        take,
      });
      return NextResponse.json({ items });
    }
    const items = await db.service.findMany({
      where: { OR: [{ nameFa: { contains: q } }, { nameEn: { contains: q } }, { key: { contains: q } }] },
      select: { id: true, key: true, nameFa: true, nameEn: true, baseRate: true, edition: true, active: true },
      orderBy: { updatedAt: 'desc' },
      take,
    });
    return NextResponse.json({ items });
  }

  if (kind === 'refs') {
    const id = u.searchParams.get('id') || '';
    if (!id) return NextResponse.json({ error: 'INVALID_INPUT', message: 'شناسه کالا لازم است' }, { status: 400 });
    const offers = await db.productOffer.findMany({
      where: { productId: id, active: true },
      select: { id: true, storeName: true, side: true, offeredPrice: true, negotiatedPrice: true, fetchedShamsi: true, fetchedAt: true, source: true, note: true },
      orderBy: { fetchedAt: 'desc' },
      take: 30,
    });
    return NextResponse.json({ offers });
  }

  if (kind === 'suggest') {
    const id = u.searchParams.get('id') || '';
    const kind2 = u.searchParams.get('kind2') || 'product';
    if (!id) return NextResponse.json({ error: 'INVALID_INPUT', message: 'شناسه لازم است' }, { status: 400 });
    const s = await getSettings();
    if (kind2 === 'service') {
      const sv = await db.service.findUnique({ where: { id }, select: { id: true, key: true, nameFa: true, baseRate: true } });
      if (!sv) return NextResponse.json({ error: 'NOT_FOUND', message: 'خدمت یافت نشد' }, { status: 404 });
      return NextResponse.json({
        kind: 'service', id: sv.id, nameFa: sv.nameFa, current: sv.baseRate,
        suggestion: sv.baseRate, // مرجع خدمت = نرخ پایهٔ ثبت‌شده؛ تعدیل بازار در سینک خودکار
        marginPct: null, delta: 0, deltaPct: 0, note: 'نرخ پایهٔ مرجع — پیش‌نمایش قیمت مشتری با ضرایب روز/ساعت در پیش‌فاکتور محاسبه می‌شود',
      });
    }
    const p = await db.product.findUnique({ where: { id }, select: { id: true, key: true, nameFa: true, price: true, refPrice: true, priceDate: true } });
    if (!p) return NextResponse.json({ error: 'NOT_FOUND', message: 'کالا یافت نشد' }, { status: 404 });
    const offers = await db.productOffer.findMany({
      where: { productId: id, active: true, side: 'STORE' },
      select: { offeredPrice: true, negotiatedPrice: true },
      orderBy: { fetchedAt: 'desc' },
      take: 30,
    });
    const candidates = offers.map((o) => o.negotiatedPrice ?? o.offeredPrice);
    const medianRef = median(candidates) ?? p.refPrice ?? null;
    if (!medianRef) {
      return NextResponse.json({ kind: 'product', id: p.id, nameFa: p.nameFa, current: p.price, medianRef: null, suggestion: null, delta: null, deltaPct: null, note: 'استعلام مرجع کافی نیست — ابتدا قیمت فروشگاه‌ها را در تب فروشگاه‌ها ثبت کنید' });
    }
    const marginPct = Math.min(
      Math.max(parseFloat(s.GOODS_MARGIN_PCT || '6') || 6, parseFloat(s.GOODS_MARGIN_PCT_MIN || '5') || 5),
      parseFloat(s.GOODS_MARGIN_PCT_MAX || '8') || 8,
    );
    const suggestion = Math.max(1000, Math.round((medianRef * (1 + marginPct / 100)) / 1000) * 1000);
    const delta = suggestion - p.price;
    const deltaPct = p.price > 0 ? Math.round((delta / p.price) * 10000) / 100 : 0;
    return NextResponse.json({
      kind: 'product', id: p.id, nameFa: p.nameFa, current: p.price, medianRef, refCount: candidates.length,
      marginPct, suggestion, delta, deltaPct, priceDate: p.priceDate,
      note: `پلن ۲٫۱: میانهٔ ${candidates.length} استعلام معتبر = ${medianRef.toLocaleString('fa-IR')} تومان + حاشیهٔ شفاف ${marginPct}٪`,
    });
  }

  return NextResponse.json({ error: 'INVALID_KIND', message: 'نوع درخواست نامعتبر است' }, { status: 400 });
}

const applySchema = z.object({
  kind: z.enum(['product', 'service']),
  id: z.string().min(5),
  price: z.number().int().min(1000).max(500_000_000_000),
  note: z.string().max(300).optional().nullable(),
});

/** POST — اعمال قیمت جدید (با ثبت کامل در ActivityLog) */
export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.role !== 'OWNER') return forbidden();
  const parsed = applySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'INVALID_INPUT', message: 'دادهٔ نامعتبر است' }, { status: 400 });
  }
  const { kind, id, price, note } = parsed.data;
  const now = new Date();
  if (kind === 'service') {
    const before = await db.service.findUnique({ where: { id }, select: { key: true, nameFa: true, baseRate: true } });
    if (!before) return NextResponse.json({ error: 'NOT_FOUND', message: 'خدمت یافت نشد' }, { status: 404 });
    await db.service.update({ where: { id }, data: { baseRate: price } });
    await logActivity('ADMIN', `بروزرسانی قیمت خدمت ${before.nameFa} (${before.key})`, `از ${before.baseRate.toLocaleString('fa-IR')} به ${price.toLocaleString('fa-IR')} تومان — ${note ?? 'بدون یادداشت'} — توسط ${session.username}`);
    return NextResponse.json({ ok: true, kind, id, price, nameFa: before.nameFa });
  }
  const before = await db.product.findUnique({ where: { id }, select: { key: true, nameFa: true, price: true } });
  if (!before) return NextResponse.json({ error: 'NOT_FOUND', message: 'کالا یافت نشد' }, { status: 404 });
  await db.product.update({
    where: { id },
    data: { price, priceDate: todayJalaliStr(), priceUpdatedAt: now, priceStatus: 'ACTIVE' },
  });
  await logActivity('ADMIN', `بروزرسانی قیمت کالا ${before.nameFa} (${before.key})`, `از ${before.price.toLocaleString('fa-IR')} به ${price.toLocaleString('fa-IR')} تومان — ${note ?? 'بدون یادداشت'} — توسط ${session.username}`);
  return NextResponse.json({ ok: true, kind, id, price, nameFa: before.nameFa });
}
