import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { cachedJson, cacheHeaders } from '@/lib/edgeCache';

export const dynamic = 'force-dynamic';

/** فهرست خدمات نسخه‌ای — IRAN (v1) یا WORLD (v2.0) — همراه ریز جزئیات
 *  پیام ۳۰ (سرعت): کش درون-isolate + کش لبهٔ s-maxage/SWR + fallback lastGood
 *  پیام ۳۳ (۱۴۰۵/۱۰/۰۳): کش کوتاه‌تر شد (isolate ۶۰ ثانیه | لبه s-maxage=60/SWR=600) —
 *  در ممیزی‌های قیمت، مشتری نباید تا یک روز قیمت کهنه ببیند (SWR قبلی 86400 بود). */
export async function GET(req: Request) {
  const edition = new URL(req.url).searchParams.get('edition') === 'WORLD' ? 'WORLD' : 'IRAN';
  try {
    const { data, state } = await cachedJson(`services:${edition}`, 60_000, async () => {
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
    return NextResponse.json(data, { headers: cacheHeaders(state, 60, 600) });
  } catch (e) {
    return NextResponse.json(
      { edition, services: [], error: e instanceof Error ? e.message.slice(0, 160) : 'خطا' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
