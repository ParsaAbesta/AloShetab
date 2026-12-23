import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { SG_VERSION } from '@/lib/sg';
import { MIZKALA_PUBLIC_ENABLE } from '@/lib/constants';

export const dynamic = 'force-dynamic';

// ─── سفارش‌گیر (SG) v0.2: کاتالوگ عمومی خدمات و ریزخدمات ────────────────────
// GET /api/sg/catalog → { version, groups, services:[{…, subs:[…]}] }
// فقط اقلام فعال، مرتب بر اساس sortOrder — بدون دادهٔ محرمانه.
// پیام ۳۱ (۱۴۰۵/۱۰/۰۱): تا اطلاع ثانوی گروه «میز کالا» هم از کاتالوگ حذف می‌شود.
export async function GET() {
  try {
    const [services, subs] = await Promise.all([
      db.sgService.findMany({ where: { active: true }, orderBy: { sortOrder: 'asc' } }),
      db.sgSubService.findMany({ where: { active: true }, orderBy: { sortOrder: 'asc' } }),
    ]);
    const byService = new Map<string, typeof subs>();
    for (const s of subs) {
      const arr = byService.get(s.serviceId) ?? [];
      arr.push(s);
      byService.set(s.serviceId, arr);
    }
    return NextResponse.json(
      {
        version: SG_VERSION,
        groups: [
          { key: 'tech', nameFa: 'فنی و مهندسی', nameEn: 'Technical & Engineering' },
          { key: 'home', nameFa: 'خانه و ساختمان', nameEn: 'Home & Building' },
          { key: 'biz', nameFa: 'کسب‌وکار و اداری', nameEn: 'Business & Office' },
          { key: 'project', nameFa: 'پروژه‌ها و دانشجویی', nameEn: 'Projects & Academic' },
          { key: 'auto', nameFa: 'خودرو و حمل‌ونقل', nameEn: 'Automotive & Transport' },
          { key: 'global', nameFa: 'جهانی و هماهنگی‌ها', nameEn: 'Global & Coordination' },
          // پیام ۳۱: میز کالا تا اطلاع ثانوی از کاتالوگ سفارش‌گیر حذف است
          ...(MIZKALA_PUBLIC_ENABLE ? [{ key: 'goods', nameFa: 'میز کالا', nameEn: 'Goods Desk' }] : []),
        ],
        services: services
          // پیام ۳۱: خدمات گروه کالا هم تا اطلاع ثانوی پنهان می‌شوند
          .filter((s) => MIZKALA_PUBLIC_ENABLE || s.groupKey !== 'goods')
          .map((s) => ({
          key: s.key,
          nameFa: s.nameFa,
          nameEn: s.nameEn,
          groupKey: s.groupKey,
          icon: s.icon,
          descFa: s.descFa,
          scope: s.scope,
          unit: s.unit,
          subs: (byService.get(s.id) ?? []).map((x) => ({
            key: x.key,
            nameFa: x.nameFa,
            kind: x.kind,
            unit: x.unit,
            price: x.price, // null = پس از کارشناسی؛ ۰ = رایگان
            priceNote: x.priceNote,
            needsModel: x.needsModel,
            askModel: x.askModel,
          })),
        })),
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (e) {
    return NextResponse.json(
      { error: 'CATALOG_DOWN', message: e instanceof Error ? e.message.slice(0, 200) : 'خطای دیتابیس' },
      { status: 500 }
    );
  }
}
