import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSettings } from '@/lib/settings';
import { SG_VERSION } from '@/lib/sg';
import { ensureBootstrap } from '@/lib/bootstrap';

export const dynamic = 'force-dynamic';

/** پیام ۲۳: معاینهٔ فوری سامانه — برای تشخیص وضعیت دیتابیس و نسخه بدون ورود
 *  GET /api/health → { ok, db, version, counts, error? } */
export async function GET() {
  const out: Record<string, unknown> = { ok: false, db: 'down', at: new Date().toISOString() };
  try {
    await ensureBootstrap(); // v1.1: بوت‌استراپ ایدمپوتنت (مالک/ادمین + OwnerCode)
    const s = await getSettings();
    out.version = s.VERSION;
    const [services, products, orders, sgServices, sgOrders] = await Promise.all([
      db.service.count({ where: { active: true, edition: 'IRAN' } }),
      db.product.count({ where: { active: true } }),
      db.order.count(),
      db.sgService.count({ where: { active: true } }),
      db.sgOrder.count(),
    ]);
    out.db = 'up';
    out.counts = { services, products, orders };
    out.sg = { version: SG_VERSION, services: sgServices, orders: sgOrders }; // سفارش‌گیر (SG) — نسخه از src/lib/sg.ts
    out.ok = true;
    return NextResponse.json(out, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    out.error = e instanceof Error ? e.message.slice(0, 300) : 'خطای دیتابیس';
    // پیام راهنما برای پرتکرارترین علت (اتصال Neon)
    out.hint = 'DATABASE_URL در Worker تنظیم نشده یا پروژهٔ Neon غیرفعال است — پنل Neon و Secret وردر را بررسی کنید.';
    // تشخیص بدون افشای مقدار: فقط بولی و نوع ران‌تایم
    let envSeen = false;
    try {
      const { getCloudflareContext } = await import('@opennextjs/cloudflare');
      const env = getCloudflareContext().env as Record<string, string | undefined>;
      envSeen = !!env?.DATABASE_URL;
    } catch {
      envSeen = !!process.env.DATABASE_URL;
    }
    out.diag = {
      ua: typeof navigator !== 'undefined' ? navigator.userAgent : 'none',
      runtimeEnvHasUrl: envSeen,
      processEnvHasUrl: !!process.env.DATABASE_URL,
    };
    return NextResponse.json(out, { status: 200, headers: { 'Cache-Control': 'no-store' } });
  }
}
