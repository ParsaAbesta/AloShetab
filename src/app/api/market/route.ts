import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** پیام ۲۴: ترمینال بازار ایران — نرخ‌های لحظه‌ای ثبت‌شده از tgju.org (عمومی، بدون ورود)
 *  موتور قیمت بروز (pricefeed) نرخ‌ها را با tick شبانه/دکمهٔ ادمین تازه می‌کند. */
export async function GET() {
  try {
    const quotes = await db.liveQuote.findMany({
      where: { source: 'TGJU' },
      orderBy: { price: 'desc' },
    });
    return NextResponse.json(
      {
        ok: true,
        updatedAt: quotes[0]?.fetchedAt ?? null,
        quotes: quotes.map((q) => ({
          slug: q.slug,
          titleFa: q.titleFa,
          price: q.price,
          percentChange: q.percentChange,
          fetchedAt: q.fetchedAt,
        })),
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (e) {
    return NextResponse.json(
      { ok: false, quotes: [], error: e instanceof Error ? e.message.slice(0, 200) : 'خطا' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
