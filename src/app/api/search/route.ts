import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { cachedJson } from '@/lib/edgeCache';
import { MIZKALA_PUBLIC_ENABLE } from '@/lib/constants';
import { scoreDoc, prepareQuery, SEARCH_MIN_SCORE } from '@/lib/searchEngine';

export const dynamic = 'force-dynamic';

// ─── پیام ۳۳ (۱۴۰۵/۱۰/۰۳): بازنویسی جستجوی سراسری با موتور مشترک میز خدمات ───
// باگ قبلی: `contains` سادهٔ دیتابیس جستجوهای محاوره‌ای را گم می‌کرد («اتوبار»، «بارکدخوان»،
// «تخلیه چاه» صفر نتیجه) و نویز بی‌ربط برمی‌گرداند. حالا همان موتور امتیازدهی/مترادف/
// آستانهٔ ۵۰ که در میز خدمات است اینجا هم اجرا می‌شود و نتایج بر اساس امتیاز مرتب می‌شوند.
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
      const { nq, tokens } = prepareQuery(q);
      const [services, products, parts] = await Promise.all([
        db.service.findMany({
          where: { active: true },
          orderBy: { sortOrder: 'asc' },
        }),
        // پیام ۳۱/۳۳: میز کالا غیرفعال → پرس‌وجوی کالا اصلاً اجرا نمی‌شود
        MIZKALA_PUBLIC_ENABLE
          ? db.product.findMany({
              where: { active: true },
              orderBy: { sortOrder: 'asc' },
            })
          : Promise.resolve([] as never[]),
        MIZKALA_PUBLIC_ENABLE
          ? db.part.findMany({ where: { active: true } })
          : Promise.resolve([] as never[]),
      ]);

      const score = (doc: { nameFa: string; nameEn?: string | null; descFa?: string | null; category?: string | null; subcategory?: string | null }) =>
        scoreDoc(doc, nq, tokens);

      const svcHits = services
        .map((s) => ({ s, sc: score({ nameFa: s.nameFa, nameEn: s.nameEn, descFa: s.descFa, category: s.category, subcategory: s.subcategory }) }))
        .filter((x) => x.sc >= SEARCH_MIN_SCORE)
        .sort((a, b) => b.sc - a.sc)
        .slice(0, 8)
        .map(({ s }): Hit => ({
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

      const prodHits = products
        .map((p) => ({ p, sc: score({ nameFa: p.nameFa, nameEn: p.nameEn, descFa: `${p.descFa ?? ''} ${p.brand ?? ''} ${p.model ?? ''}`, category: p.category }) }))
        .filter((x) => x.sc >= SEARCH_MIN_SCORE)
        .sort((a, b) => b.sc - a.sc)
        .slice(0, 4)
        .map(({ p }): Hit => ({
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

      const partHits = parts
        .map((p) => ({ p, sc: score({ nameFa: p.nameFa, nameEn: p.nameEn, category: p.category }) }))
        .filter((x) => x.sc >= SEARCH_MIN_SCORE)
        .sort((a, b) => b.sc - a.sc)
        .slice(0, 3)
        .map(({ p }): Hit => ({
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
