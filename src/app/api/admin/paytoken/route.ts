import { NextResponse } from 'next/server';
import { isAdmin, unauthorized } from '@/lib/adminAuth';
import { ensureBootstrap } from '@/lib/bootstrap';
import { queueReport, logActivity } from '@/lib/reports';
import { createPayToken, listPayTokens, revokePayTokens, PAYTOKEN_GATEWAYS, PAYTOKEN_GATEWAY_FA } from '@/lib/paytoken';

export const dynamic = 'force-dynamic';

// ─── ابزار پنل ادمین: ساخت/فهرست/ابطال لینک پرداخت مستقیم (توکن) ─────────
// GET  /api/admin/paytoken?code=AS-123456&mobile=09xxxxxxxxx  → فهرست توکن‌های فعال + payUrl
// POST /api/admin/paytoken { action:'create', code, mobile, gateway, ttl }
// POST /api/admin/paytoken { action:'delete', token }  |  { action:'delete', code, mobile }
// امنیت: گارد نشست ادمین/مالک (isAdmin) — بدون کلید کرن؛ همان قواعد lib/paytoken.ts.
// رابط کاربری ابزار: /admin/paytoken — لینک مستقیم انتقال به صفحهٔ ساخت توکن.

function baseUrl(req: Request): string {
  const h = req.headers;
  const proto = h.get('x-forwarded-proto') ?? 'https';
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? new URL(req.url).host;
  return `${proto}://${host}`;
}

export async function GET(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  await ensureBootstrap();
  const { searchParams } = new URL(req.url);
  const res = await listPayTokens({
    code: searchParams.get('code') ?? '',
    mobile: searchParams.get('mobile') ?? '',
    base: baseUrl(req),
  });
  if (!res.ok) return NextResponse.json({ ok: false, error: res.error, message: res.message }, { status: res.status });
  return NextResponse.json({ ok: true, code: res.code, status: res.statusFlag, tokens: res.tokens });
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  await ensureBootstrap();
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ ok: false, error: 'INVALID_BODY', message: 'بدنهٔ درخواست نامعتبر است' }, { status: 400 });
  }
  const action = String((body as Record<string, unknown>).action ?? '').trim().toLowerCase();
  const base = baseUrl(req);

  if (action === 'create') {
    const b = body as Record<string, unknown>;
    const res = await createPayToken({
      code: String(b.code ?? ''),
      mobile: String(b.mobile ?? ''),
      gateway: String(b.gateway ?? 'shaparak'),
      ttlMinutes: Number(b.ttl ?? 30),
      createdBy: 'ADMIN',
      base,
    });
    if (!res.ok) return NextResponse.json({ ok: false, error: res.error, message: res.message }, { status: res.status });
    await queueReport(
      'PAYMENT',
      `لینک پرداخت مستقیم سفارش ${res.row!.code} از پنل ادمین ساخته شد`,
      [
        `کد سفارش: ${res.row!.code} | مبلغ: ${res.row!.amount!.toLocaleString('fa-IR')} تومان | درگاه: ${res.row!.gatewayFa}`,
        `اعتبار لینک: ${Math.round((new Date(res.expiresAt!).getTime() - Date.now()) / 60_000)} دقیقه (تا ${new Date(res.expiresAt!).toLocaleString('fa-IR')})`,
        `لینک: ${res.row!.payUrl}`,
        `زمان: ${new Date().toLocaleString('fa-IR')}`,
      ].join('\n')
    );
    await logActivity('ADMIN', 'ساخت لینک پرداخت مستقیم از ابزار پنل', `${res.row!.code} — ${res.row!.gatewayFa}`);
    return NextResponse.json({
      ok: true,
      token: res.row!.token,
      payUrl: res.row!.payUrl,
      code: res.row!.code,
      amount: res.row!.amount,
      gateway: res.row!.gateway,
      gatewayFa: res.row!.gatewayFa,
      expiresAt: res.expiresAt,
      ...(res.capped ? { note: `${res.capped} توکن قدیمی به دلیل سقف ۸تایی باطل شد` } : {}),
    });
  }

  if (action === 'delete') {
    const b = body as Record<string, unknown>;
    const res = await revokePayTokens({
      token: typeof b.token === 'string' ? b.token : undefined,
      code: typeof b.code === 'string' ? b.code : undefined,
      mobile: typeof b.mobile === 'string' ? b.mobile : undefined,
    });
    if (!res.ok) return NextResponse.json({ ok: false, error: res.error, message: res.message }, { status: res.status });
    await logActivity('ADMIN', 'ابطال لینک پرداخت مستقیم از پنل', `revoked=${res.revoked ?? 0}`);
    return NextResponse.json({ ok: true, revoked: res.revoked ?? 0, ...(res.alreadyRevoked ? { message: res.message } : {}) });
  }

  return NextResponse.json({ ok: false, error: 'INVALID_ACTION', message: 'action باید create یا delete باشد' }, { status: 400 });
}

// اتصال‌های درگاه مجاز — برای رابط کاربری ابزار
export async function OPTIONS() {
  return NextResponse.json({ ok: true, gateways: PAYTOKEN_GATEWAYS, gatewayFa: PAYTOKEN_GATEWAY_FA });
}
