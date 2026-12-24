import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { cachedJson } from '@/lib/edgeCache';
import { MIZKALA_PUBLIC_ENABLE } from '@/lib/constants';
import { rankDocs, preNormDoc } from '@/lib/searchEngine';

export const dynamic = 'force-dynamic';

// ─── پیام ۳۳: بازنویسی جستجوی سراسری با موتور مشترک میز خدمات ───
// باگ قبلی: `contains` سادهٔ دیتابیس جستجوهای محاوره‌ای را گم می‌کرد («اتوبار»، «بارکدخوان»،
// «تخلیه چاه» صفر نتیجه) و نویز بی‌ربط برمی‌گرداند. حالا همان موتور امتیازدهی/مترادف/
// آستانهٔ ۵۰ که در میز خدمات است اینجا هم اجرا می‌شود و نتایج بر اساس امتیاز مرتب می‌شوند.
// پیام ۳۵ (۱۴۰۵/۱۰/۰۴): رتبه‌بندی پله‌ای واحد — عبارت دقیق > واژهٔ ممتاز > واژهٔ عمومی > مترادف‌ها؛
// rankDocs در Catalog و اینجا یکسان است تا نتایج سراسری و میز خدمات هم‌تراز باشند.
// پیام ۳۱/۳۳: وقتی میز کالا غیرفعال است، کالا و قطعه در نتایج ظاهر نمی‌شوند.
interface Hit {
  type: 'SERVICE' | 'PRODUCT' | 'PART';
  key: string;
  titleFa: string;
  titleEn: string;
  subFa: string;
  price: number;
  currency: string;
  edition: string | null;
  icon: string;
}

/** GET /api/search?q=… → { results, empty }
 *  کش درون-isolate با کلید عبارت جستجو (۶۰ ثانیه) + fallback lastGood */
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get('q') ?? '').trim();
  if (q.length < 2) return NextResponse.json({ results: [], empty: false });
  try {
    const { data } = await cachedJson(`search:${q.toLowerCase()}`, 60_000, async () => {
      // پیام ۳۵: فهرست مشترک همهٔ پرس‌وجوها — یک findMany به ازای هر isolate در هر ۶۰ ثانیه؛
      // نرمال‌سازی هم یک‌بار (preNormDoc) — CPU هر پرس‌وجو به امتیازدهی سبک محدود می‌شود
      // (باگ ۱۱۰۱: findMany کامل × نرمال‌سازی مکرر روی ۱٬۰۶۵ ردیف در سقف CPU Worker می‌خورد).
      const { data: docs } = await cachedJson('search-index', 60_000, async () => {
        const [services, products, parts] = await Promise.all([
          db.service.findMany({
            where: { active: true },
            // پیام ۳۵: فقط ستون‌های لازم برای جستجو
            select: {
              key: true, nameFa: true, nameEn: true, descFa: true, icon: true,
              baseRate: true, isMisc: true, percentValue: true, currency: true,
              edition: true, category: true, subcategory: true,
            },
          }),
          // پیام ۳۱/۳۳: میز کالا غیرفعال → پرس‌وجوی کالا اصلاً اجرا نمی‌شود
          MIZKALA_PUBLIC_ENABLE
            ? db.product.findMany({
                where: { active: true },
                select: { key: true, nameFa: true, nameEn: true, descFa: true, icon: true, price: true, category: true, brand: true, model: true },
              })
            : Promise.resolve([] as never[]),
          MIZKALA_PUBLIC_ENABLE
            ? db.part.findMany({ where: { active: true }, select: { key: true, nameFa: true, nameEn: true, icon: true, basePrice: true, category: true } })
            : Promise.resolve([] as never[]),
        ]);
        return {
          services: services.map((s) => preNormDoc(s)),
          products: products.map((p) => preNormDoc(p)),
          parts: parts.map((p) => preNormDoc(p)),
        };
      });
      const { services, products, parts } = docs;

      // پیام ۳۵: موتور رتبه‌بندی واحد (rankDocs) — همان ترتیبی که مشتری در میز خدمات می‌بیند
      const svcHits = rankDocs(services, q, 8).map((s): Hit => ({
        type: 'SERVICE',
        key: s.key,
        titleFa: s.nameFa,
        titleEn: s.nameEn,
        subFa: s.descFa.slice(0, 60),
        price: s.isMisc || s.percentValue != null ? 0 : s.baseRate,
        currency: s.currency,
        edition: s.edition,
        icon: s.icon,
      }));

      const prodHits = rankDocs(products, q, 4).map((p): Hit => ({
        type: 'PRODUCT',
        key: p.key,
        titleFa: p.nameFa,
        titleEn: p.nameEn,
        subFa: p.descFa.slice(0, 60),
        price: p.price,
        currency: 'IRT',
        edition: null,
        icon: p.icon,
      }));

      const partHits = rankDocs(parts, q, 3).map((p): Hit => ({
        type: 'PART',
        key: p.key,
        titleFa: p.nameFa,
        titleEn: p.nameEn || p.nameFa,
        subFa: p.category,
        price: p.basePrice,
        currency: 'IRT',
        edition: null,
        icon: p.icon,
      }));

      // ادغام بر اساس امتیاز (نتایج هر نوع پیش‌تر مرتب‌شده‌اند) — سقف مجموع ۱۲
      const merged = [...svcHits, ...prodHits, ...partHits].slice(0, 12);
      return { results: merged, empty: merged.length === 0 };
    });
    return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ results: [], empty: true }, { status: 200, headers: { 'Cache-Control': 'no-store' } });
  }
}
