import { createHash } from 'crypto';
import { db } from '@/lib/db';

// ─── v1.0.1: ضدکلاهبرداری — هستهٔ گزارش مکان غیرفعال (Passive Geo) ──────────
// موقعیت سطح شبکه از Cloudflare خوانده می‌شود — اول از request.cf (شهر/استان/کشور/
// مختصات دقیق لبهٔ شبکه) و در نبودش از هدرهای cf-*؛ استاندارد سیستم‌های ضدکلاهبرداری،
// بدون هیچ مجوز و پاپ‌آپی برای کاربر.
// حریم خصوصی: IP خام هرگز ذخیره نمی‌شود (فقط هش یک‌طرفهٔ ۱۲ کاراکتری).

export function hashIp(ip: string): string {
  return createHash('sha256').update(`chizini-geo::${ip}`).digest('hex').slice(0, 12);
}

export function extractIp(req: Request): string {
  const xff = req.headers.get('x-forwarded-for') ?? '';
  return (xff.split(',')[0] ?? '').trim() || req.headers.get('cf-connecting-ip') || '0.0.0.0';
}

interface GeoParts {
  city: string | null;
  region: string | null;
  country: string | null;
  lat: number | null;
  lon: number | null;
}

/** request.cf در OpenNext/Workers — دقیق‌ترین منبع موقعیت لبهٔ شبکه (import پویا، کش‌شده) */
let cfModP: Promise<{ getCloudflareContext: () => { cf?: Record<string, unknown> } } | null> | null = null;
async function cfObjectGeo(): Promise<GeoParts | null> {
  try {
    cfModP ??= import('@opennextjs/cloudflare')
      .then((m) => m as unknown as { getCloudflareContext: () => { cf?: Record<string, unknown> } })
      .catch(() => null);
    const mod = await cfModP;
    if (!mod?.getCloudflareContext) return null;
    const cf = mod.getCloudflareContext()?.cf;
    if (!cf) return null;
    const num = (v: unknown) => {
      const n = typeof v === 'number' ? v : parseFloat(String(v ?? ''));
      return Number.isFinite(n) ? n : null;
    };
    return {
      city: (cf.city as string) || null,
      region: (cf.region as string) || null,
      country: (cf.country as string) || null,
      lat: num(cf.latitude),
      lon: num(cf.longitude),
    };
  } catch {
    return null;
  }
}

/** استخراج موقعیت — request.cf اول، هدرهای cf-* جایگزین */
export async function geoFromHeaders(req: Request) {
  const h = req.headers;
  const hdrLat = parseFloat(h.get('cf-iplatitude') ?? '');
  const hdrLon = parseFloat(h.get('cf-iplongitude') ?? '');
  const hdr: GeoParts = {
    city: h.get('cf-ipcity') || null,
    region: h.get('cf-ipregion') || null,
    country: h.get('cf-ipcountry') || null,
    lat: Number.isFinite(hdrLat) ? hdrLat : null,
    lon: Number.isFinite(hdrLon) ? hdrLon : null,
  };
  const cf = await cfObjectGeo();
  const merged: GeoParts = {
    city: cf?.city ?? hdr.city,
    region: cf?.region ?? hdr.region,
    country: cf?.country ?? hdr.country,
    lat: cf?.lat ?? hdr.lat,
    lon: cf?.lon ?? hdr.lon,
  };
  return {
    ipHash: hashIp(extractIp(req)),
    ...merged,
    ua: (h.get('user-agent') ?? '').slice(0, 180),
  };
}

/** ثبت گزارش مکان مرتبط با سفارش/پرداخت — از مسیرهای داخلی صدا زده می‌شود؛ هرگز خطا پرتاب نمی‌کند */
export async function logGeo(kind: 'ORDER' | 'PAY', req: Request, orderCode: string, sid?: string | null, path?: string | null): Promise<void> {
  try {
    const g = await geoFromHeaders(req);
    await db.geoLog.create({
      data: { ...g, sid: sid ?? null, path: path ?? null, kind, orderCode },
    });
  } catch {
    // گزارش مکان هرگز نباید ثبت سفارش را بشکند
  }
}
