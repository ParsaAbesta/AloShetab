import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession, unauthorized, forbidden } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

// ─── v1.0.1: ضدکلاهبرداری — مشاهدهٔ موقعیت زندهٔ کاربران (فقط مدیر/OWNER) ──
// «کاربران زنده» = نشست‌های دارای نبض در ۵ دقیقهٔ اخیر؛ به‌همراه آخرین ۳۰۰ رخداد.

/** GET /api/admin/geo */
export async function GET() {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.role !== 'OWNER') return forbidden(); // فقط مدیر — حریم خصوصی/ضدکلاهبرداری

  const since = new Date(Date.now() - 5 * 60 * 1000);
  const [recent, live] = await Promise.all([
    db.geoLog.findMany({ orderBy: { createdAt: 'desc' }, take: 300 }),
    db.geoLog.findMany({ where: { createdAt: { gte: since } }, orderBy: { createdAt: 'desc' }, take: 500 }),
  ]);

  // گروه‌بندی کاربران زنده بر اساس نشست (sid) یا هش IP
  const byKey = new Map<string, { key: string; city: string | null; region: string | null; country: string | null; lat: number | null; lon: number | null; path: string | null; lastAt: Date; pings: number; hasOrder: boolean; kind: string }>();
  for (const g of live) {
    const key = g.sid || g.ipHash || 'unknown';
    const cur = byKey.get(key);
    if (cur) {
      cur.pings += 1;
      cur.hasOrder = cur.hasOrder || g.kind !== 'PING';
      if (g.createdAt > cur.lastAt) {
        cur.lastAt = g.createdAt;
        cur.path = g.path ?? cur.path;
      }
    } else {
      byKey.set(key, {
        key,
        city: g.city, region: g.region, country: g.country, lat: g.lat, lon: g.lon,
        path: g.path, lastAt: g.createdAt, pings: 1, hasOrder: g.kind !== 'PING', kind: g.kind,
      });
    }
  }
  const liveUsers = Array.from(byKey.values()).sort((a, b) => b.lastAt.getTime() - a.lastAt.getTime());

  const slim = (g: (typeof recent)[number]) => ({
    id: g.id, createdAt: g.createdAt, sid: g.sid, ipHash: g.ipHash, city: g.city, region: g.region,
    country: g.country, lat: g.lat, lon: g.lon, path: g.path, kind: g.kind, orderCode: g.orderCode,
  });

  return NextResponse.json({
    ok: true,
    liveCount: liveUsers.length,
    liveUsers,
    recent: recent.map(slim),
    note: 'موقعیت سطح شبکه (شهر تقریبی) — استاندارد ضدکلاهبرداری؛ IP خام ذخیره نمی‌شود.',
  });
}

/** DELETE /api/admin/geo — پاکسازی رخدادهای قدیمی‌تر از ۷ روز */
export async function DELETE() {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.role !== 'OWNER') return forbidden();
  const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const res = await db.geoLog.deleteMany({ where: { createdAt: { lt: cutoff } } });
  return NextResponse.json({ ok: true, deleted: res.count });
}
