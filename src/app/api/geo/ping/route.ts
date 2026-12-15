import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { geoFromHeaders } from '@/lib/geo';

export const dynamic = 'force-dynamic';

// ─── v1.0.1: ضدکلاهبرداری — نبض موقعیت زندهٔ کاربران (sendBeacon — متن ساده) ──
// بدون هیچ مجوز و پاپ‌آپی برای کاربر؛ داده فقط در پنل مدیر (OWNER) دیده می‌شود.

interface PingBody {
  sid?: string;
  path?: string;
  kind?: string;
  orderCode?: string;
}

/** POST /api/geo/ping */
export async function POST(req: Request) {
  try {
    const raw = await req.text();
    let body: PingBody = {};
    try {
      body = JSON.parse(raw || '{}') as PingBody;
    } catch {
      body = {};
    }
    const g = await geoFromHeaders(req);
    await db.geoLog.create({
      data: {
        ...g,
        sid: (body.sid ?? '').slice(0, 40) || null,
        path: (body.path ?? '').slice(0, 160) || null,
        kind: body.kind === 'ORDER' || body.kind === 'PAY' ? body.kind : 'PING',
        orderCode: (body.orderCode ?? '').slice(0, 20) || null,
      },
    });
  } catch {
    // بی‌صدا — نبض هرگز نباید خطا به مرورگر برگرداند
  }
  return new NextResponse(null, { status: 204 });
}
