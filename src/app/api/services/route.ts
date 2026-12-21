import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { cachedJson, cacheHeaders } from '@/lib/edgeCache';

export const dynamic = 'force-dynamic';

/** فهرست خدمات نسخه‌ای — IRAN (v1) یا WORLD (v2.0) — همراه ریز جزئیات
 *  پیام ۳۰ (سرعت): کش درون-isolate (۵ دقیقه) + کش لبهٔ s-maxage=300/SWR=86400 + fallback lastGood */
export async function GET(req: Request) {
  const edition = new URL(req.url).searchParams.get('edition') === 'WORLD' ? 'WORLD' : 'IRAN';
  try {
    const { data, state } = await cachedJson(`services:${edition}`, 5 * 60_000, async () => {
      const services = await db.service.findMany({
        where: { active: true, edition },
        orderBy: { sortOrder: 'asc' },
        include: { details: { where: { active: true }, orderBy: { sortOrder: 'asc' } } },
      });
      return {
        edition,
        services: services.map((s) => ({
          key: s.key,
          nameFa: s.nameFa,
          nameEn: s.nameEn,
          descFa: s.descFa,
          descEn: s.descEn,
          icon: s.icon,
          baseRate: s.baseRate,
          remoteCapable: s.remoteCapable,
          isMisc: s.isMisc,
          category: s.category,
          subcategory: s.subcategory, // پیام ۲۳
          percentValue: s.percentValue,
          edition: s.edition,
          currency: s.currency,
          aiGenerated: s.aiGenerated,
          pendingReview: s.pendingReview,
          updatedAt: s.updatedAt, // تازگی قیمت/اطلاعات خدمت — درخواست مالک (گزارش تازگی قیمت‌ها)
          details: s.details.map((d) => ({ id: d.id, nameFa: d.nameFa, nameEn: d.nameEn, price: d.price, createdAt: d.createdAt })),
        })),
      };
    });
    return NextResponse.json(data, { headers: cacheHeaders(state, 300, 86400) });
  } catch (e) {
    return NextResponse.json(
      { edition, services: [], error: e instanceof Error ? e.message.slice(0, 160) : 'خطا' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
