import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { rankDocs } from '@/lib/searchEngine';

export const dynamic = 'force-dynamic';

// مسیر موقت عیب‌یابی پیام ۳۵ — هر گام جستجوی سراسری جدا اندازه‌گیری می‌شود تا منبع ۱۱۰۱ مشخص شود.
// بعد از یافتن ریشه حذف می‌شود.

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get('q') ?? '').trim();
  const steps: (string | number)[][] = [];
  const t0 = Date.now();
  try {
    const services = await db.service.findMany({ where: { active: true }, orderBy: { sortOrder: 'asc' } });
    steps.push(['findMany', services.length, Date.now() - t0]);
    const t1 = Date.now();
    const ranked = rankDocs(services, q, 8);
    steps.push(['rank', ranked.length, Date.now() - t1]);
    const t2 = Date.now();
    const hits = ranked.map((s) => ({
      type: 'SERVICE' as const,
      key: s.key,
      titleFa: s.nameFa,
      titleEn: s.nameEn,
      subFa: s.descFa.slice(0, 60),
      price: s.isMisc || s.percentValue != null ? 0 : s.baseRate,
      currency: s.currency,
      edition: s.edition,
      icon: s.icon,
    }));
    steps.push(['map', hits.length, Date.now() - t2]);
    return NextResponse.json({ ok: true, q, steps, first: hits[0] ?? null });
  } catch (e) {
    return NextResponse.json(
      {
        ok: false,
        q,
        steps,
        error: e instanceof Error ? `${e.name}: ${e.message}` : String(e),
        stack: e instanceof Error ? (e.stack ?? '').slice(0, 600) : '',
        elapsed: Date.now() - t0,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
