import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { cachedJson, cacheHeaders } from '@/lib/edgeCache';

export const dynamic = 'force-dynamic';

/** پیام ۲۴: ترمینال بازار ایران — نرخ‌های لحظه‌ای ثبت‌شده از tgju.org (عمومی، بدون ورود)
 *  موتور قیمت بروز (pricefeed) نرخ‌ها را با tick شبانه/دکمهٔ ادمین تازه می‌کند.
 *  پیام ۳۰ (سرعت): کش درون-isolate (۲ دقیقه) + کش لبهٔ s-maxage=120/SWR=600 + fallback lastGood */
export async function GET() {
  try {
    const { data, state } = await cachedJson('market:tgju', 2 * 60_000, async () => {
      const quotes = await db.liveQuote.findMany({
        where: { source: 'TGJU' },
        orderBy: { price: 'desc' },
      });
      return {
        ok: true,
        updatedAt: quotes[0]?.fetchedAt ?? null,
        quotes: quotes.map((q) => ({
          slug: q.slug,
          titleFa: q.titleFa,
          price: q.price,
          percentChange: q.percentChange,
          fetchedAt: q.fetchedAt,
        })),
      };
    });
    return NextResponse.json(data, { headers: cacheHeaders(state, 120, 600) });
  } catch (e) {
    return NextResponse.json(
      { ok: false, quotes: [], error: e instanceof Error ? e.message.slice(0, 200) : 'خطا' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
