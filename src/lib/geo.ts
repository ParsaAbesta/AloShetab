import { createHash } from 'crypto';
import { db } from '@/lib/db';

// ─── v1.0.1: ضدکلاهبرداری — هستهٔ گزارش مکان غیرفعال (Passive Geo) ──────────
// موقعیت سطح شبکه از هدرهای Cloudflare خوانده می‌شود (شهر/استان/کشور + مختصات تقریبی)
// — استاندارد سیستم‌های ضدکلاهبرداری؛ بدون هیچ مجوز و پاپ‌آپی برای کاربر.
// حریم خصوصی: IP خام هرگز ذخیره نمی‌شود (فقط هش یک‌طرفهٔ ۱۲ کاراکتری).

export function hashIp(ip: string): string {
  return createHash('sha256').update(`chizini-geo::${ip}`).digest('hex').slice(0, 12);
}

export function extractIp(req: Request): string {
  const xff = req.headers.get('x-forwarded-for') ?? '';
  return (xff.split(',')[0] ?? '').trim() || req.headers.get('cf-connecting-ip') || '0.0.0.0';
}

/** استخراج موقعیت از هدرهای Cloudflare (Passive — بدون مجوز مرورگر) */
export function geoFromHeaders(req: Request) {
  const h = req.headers;
  const lat = parseFloat(h.get('cf-iplatitude') ?? '');
  const lon = parseFloat(h.get('cf-iplongitude') ?? '');
  return {
    ipHash: hashIp(extractIp(req)),
    city: h.get('cf-ipcity') || null,
    region: h.get('cf-ipregion') || null,
    country: h.get('cf-ipcountry') || null,
    lat: Number.isFinite(lat) ? lat : null,
    lon: Number.isFinite(lon) ? lon : null,
    ua: (h.get('user-agent') ?? '').slice(0, 180),
  };
}

/** ثبت گزارش مکان مرتبط با سفارش/پرداخت — از مسیرهای داخلی صدا زده می‌شود؛ هرگز خطا پرتاب نمی‌کند */
export async function logGeo(kind: 'ORDER' | 'PAY', req: Request, orderCode: string, sid?: string | null, path?: string | null): Promise<void> {
  try {
    const g = geoFromHeaders(req);
    await db.geoLog.create({
      data: { ...g, sid: sid ?? null, path: path ?? null, kind, orderCode },
    });
  } catch {
    // گزارش مکان هرگز نباید ثبت سفارش را بشکند
  }
}
