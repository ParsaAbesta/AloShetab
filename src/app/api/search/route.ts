import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { cachedJson } from '@/lib/edgeCache';

export const dynamic = 'force-dynamic';

// ─── پیام ۲۷ (بازسازی): جستجوی سراسری خدمات/کالا/قطعه — نوار جستجوی هلدینگ (پیام ۱۱)
// نسخهٔ جهانی در نتایج می‌آید ولی در برنامهٔ ایران سمت کلاینت فیلتر می‌شود (پیام ۲۵).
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
 *  پیام ۳۰ (سرعت): کش درون-isolate با کلید عبارت جستجو (۶۰ ثانیه) + fallback lastGood */
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get('q') ?? '').trim();
  if (q.length < 2) return NextResponse.json({ results: [], empty: false });
  try {
    const { data } = await cachedJson(`search:${q.toLowerCase()}`, 60_000, async () => {
    const [services, products, parts] = await Promise.all([
      db.service.findMany({
        where: {
          active: true,
          OR: [
            { nameFa: { contains: q } },
            { nameEn: { contains: q } },
            { descFa: { contains: q } },
            { category: { contains: q } },
          ],
        },
        orderBy: { sortOrder: 'asc' },
        take: 8,
      }),
      db.product.findMany({
        where: {
          active: true,
          OR: [
            { nameFa: { contains: q } },
            { nameEn: { contains: q } },
            { descFa: { contains: q } },
            { brand: { contains: q } },
            { model: { contains: q } },
          ],
        },
        orderBy: { sortOrder: 'asc' },
        take: 8,
      }),
      db.part.findMany({
        where: {
          active: true,
          OR: [{ nameFa: { contains: q } }, { nameEn: { contains: q } }],
        },
        take: 6,
      }),
    ]);

    const results: Hit[] = [
      ...services.map((s) => ({
        type: 'SERVICE' as const,
        key: s.key,
        titleFa: s.nameFa,
        titleEn: s.nameEn,
        subFa: s.descFa.slice(0, 60),
        price: s.isMisc || s.percentValue != null ? 0 : s.baseRate,
        currency: s.currency,
        edition: s.edition,
        icon: s.icon,
      })),
      ...products.map((p) => ({
        type: 'PRODUCT' as const,
        key: p.key,
        titleFa: p.nameFa,
        titleEn: p.nameEn,
        subFa: p.descFa.slice(0, 60),
        price: p.price,
        currency: 'IRT',
        edition: null,
        icon: p.icon,
      })),
      ...parts.map((p) => ({
        type: 'PART' as const,
        key: p.key,
        titleFa: p.nameFa,
        titleEn: p.nameEn || p.nameFa,
        subFa: p.category,
        price: p.basePrice,
        currency: 'IRT',
        edition: null,
        icon: p.icon,
      })),
    ];
    return { results, empty: results.length === 0 };
    });
    return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ results: [], empty: true }, { status: 200, headers: { 'Cache-Control': 'no-store' } });
  }
}
