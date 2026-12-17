import { NextResponse } from 'next/server';
import { getSettings, setSetting } from '@/lib/settings';
import { ensureBootstrap } from '@/lib/bootstrap';
import { queueReport, logActivity } from '@/lib/reports';
import { tickKeyValid, DEFAULT_SETTING_VALUES } from '@/lib/constants';
import { createPayToken, listPayTokens, revokePayTokens } from '@/lib/paytoken';

export const dynamic = 'force-dynamic';

// ─── توکن لینک پرداخت مستقیم — ساخت/حذف/فهرست با کلید مالک ──────────────
// GET/POST /api/payments/token?key=<TICK_SECRET>&action=create&code=AS-123456&mobile=09xxxxxxxxx&gateway=zarinpal&ttl=30
//   → { ok, token, payUrl, delUrl, code, amount, gateway, expiresAt }
// GET/POST /api/payments/token?key=...&action=delete&token=<tok>          → حذف یک توکن
//          یا action=delete&code=AS-123456&mobile=09xxxxxxxxx             → باطل‌کردن همهٔ توکن‌های فعال سفارش
// GET/POST /api/payments/token?key=...&action=list&code=AS-123456&mobile=09xxxxxxxxx
//   → { ok, tokens: [{ token, payUrl, gateway, expiresAt }] }
// لینک پرداخت: https://www.chizini.ir/pay/<token> — صفحهٔ پرداخت مشتری با درگاه انتخابی
// (زرین‌پال | آیدی‌پی | شاپرک/شتاب). امنیت: ساخت/حذف فقط با کلید کرن مالک؛
// خودِ لینک تا انقضا معتبر است و با پرداخت موفق/وضعیت غیرقابل‌پرداخت غیرفعال می‌شود.
// منطق مشترک در src/lib/paytoken.ts — ابزار پنل ادمین (/admin/paytoken) هم از همان قواعد اجرا می‌کند.

function baseUrl(req: Request): string {
  const h = req.headers;
  const proto = h.get('x-forwarded-proto') ?? 'https';
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? new URL(req.url).host;
  return `${proto}://${host}`;
}

function fail(status: number, error: string, message: string) {
  return NextResponse.json({ ok: false, error, message }, { status });
}

async function handle(req: Request) {
  const { searchParams } = new URL(req.url);
  const key = searchParams.get('key') ?? '';
  const action = (searchParams.get('action') ?? '').trim().toLowerCase();

  await ensureBootstrap();
  const s = await getSettings();
  const expected = s.TICK_SECRET ?? 'ChiziNi-Tick-1405';
  if (!tickKeyValid(key, expected)) return fail(401, 'INVALID_KEY', 'کلید نامعتبر است');
  if (key === DEFAULT_SETTING_VALUES.TICK_SECRET && expected !== DEFAULT_SETTING_VALUES.TICK_SECRET) {
    await setSetting('TICK_SECRET', DEFAULT_SETTING_VALUES.TICK_SECRET).catch(() => {});
  }
  const base = baseUrl(req);

  // ─── ساخت توکن ───────────────────────────────────────────
  if (action === 'create') {
    const code = (searchParams.get('code') ?? '').trim();
    const mobile = (searchParams.get('mobile') ?? '').trim();
    const gateway = (searchParams.get('gateway') ?? 'shaparak').trim().toLowerCase();
    const ttlMinutes = Number(searchParams.get('ttl') ?? '30');

    const res = await createPayToken({ code, mobile, gateway, ttlMinutes, createdBy: 'API', base });
    if (!res.ok) return fail(res.status, res.error ?? 'ERROR', res.message ?? 'خطا');

    const delUrl = `${base}/api/payments/token?key=${encodeURIComponent(key)}&action=delete&token=${res.row!.token}`;
    await queueReport(
      'PAYMENT',
      `لینک پرداخت مستقیم سفارش ${res.row!.code} ساخته شد`,
      [
        `کد سفارش: ${res.row!.code} | مبلغ: ${res.row!.amount!.toLocaleString('fa-IR')} تومان | درگاه: ${res.row!.gatewayFa}`,
        `اعتبار لینک: ${Math.round((new Date(res.expiresAt!).getTime() - Date.now()) / 60_000)} دقیقه (تا ${new Date(res.expiresAt!).toLocaleString('fa-IR')})`,
        `لینک: ${res.row!.payUrl}`,
        `زمان: ${new Date().toLocaleString('fa-IR')}`,
      ].join('\n')
    );
    await logActivity('SYSTEM', 'ساخت لینک پرداخت مستقیم', `${res.row!.code} — ${res.row!.gatewayFa}`);

    return NextResponse.json({
      ok: true,
      action: 'create',
      token: res.row!.token,
      payUrl: res.row!.payUrl,
      delUrl,
      code: res.row!.code,
      amount: res.row!.amount,
      gateway: res.row!.gateway,
      gatewayFa: res.row!.gatewayFa,
      expiresAt: res.expiresAt,
      status: 'PENDING_PAYMENT',
      ...(res.capped ? { note: `${res.capped} توکن قدیمی به دلیل سقف ۸تایی باطل شد` } : {}),
    });
  }

  // ─── حذف/باطل‌کردن توکن ─────────────────────────────────
  if (action === 'delete') {
    const res = await revokePayTokens({
      token: searchParams.get('token') ?? undefined,
      code: searchParams.get('code') ?? undefined,
      mobile: searchParams.get('mobile') ?? undefined,
    });
    if (!res.ok) return fail(res.status, res.error ?? 'ERROR', res.message ?? 'خطا');
    if (res.alreadyRevoked) return NextResponse.json({ ok: true, action: 'delete', revoked: 0, message: res.message });
    await logActivity('SYSTEM', 'حذف لینک پرداخت مستقیم', `token=${(searchParams.get('token') ?? '').slice(0, 8)}… | revoked=${res.revoked}`);
    return NextResponse.json({ ok: true, action: 'delete', revoked: res.revoked });
  }

  // ─── فهرست توکن‌های فعال سفارش ──────────────────────────
  if (action === 'list') {
    const res = await listPayTokens({
      code: searchParams.get('code') ?? '',
      mobile: searchParams.get('mobile') ?? '',
      base,
    });
    if (!res.ok) return fail(res.status, res.error ?? 'ERROR', res.message ?? 'خطا');
    return NextResponse.json({
      ok: true,
      action: 'list',
      code: res.code,
      status: res.statusFlag,
      tokens: res.tokens,
    });
  }

  return fail(400, 'INVALID_ACTION', 'action باید یکی از create | delete | list باشد');
}

export async function GET(req: Request) {
  return handle(req);
}

export async function POST(req: Request) {
  return handle(req);
}
