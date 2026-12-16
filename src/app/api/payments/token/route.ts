import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSettings, setSetting } from '@/lib/settings';
import { ensureBootstrap } from '@/lib/bootstrap';
import { queueReport, logActivity } from '@/lib/reports';
import { ORDER_STATUS, tickKeyValid, DEFAULT_SETTING_VALUES } from '@/lib/constants';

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

const MAX_ACTIVE_PER_ORDER = 8;
const GATEWAYS = ['shaparak', 'zarinpal', 'idpay'] as const;
type Gateway = (typeof GATEWAYS)[number];

const GATEWAY_FA: Record<string, string> = {
  shaparak: 'شاپرک/شتاب',
  zarinpal: 'زرین‌پال',
  idpay: 'آیدی‌پی',
};

/** UUID تصادفی بدون خط تیره (۳۲ نویسهٔ هگز — امن در Worker و Node) */
function newToken(): string {
  const a = globalThis.crypto.randomUUID().replace(/-/g, '');
  const b = globalThis.crypto.randomUUID().replace(/-/g, '');
  return (a + b).slice(0, 32);
}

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

  // ─── ساخت توکن ───────────────────────────────────────────
  if (action === 'create') {
    const code = (searchParams.get('code') ?? '').trim().toUpperCase();
    const mobile = (searchParams.get('mobile') ?? '').trim();
    const gatewayRaw = (searchParams.get('gateway') ?? 'shaparak').trim().toLowerCase();
    const ttlRaw = Number(searchParams.get('ttl') ?? '30');

    if (!/^AS-\d{6}$/.test(code)) return fail(400, 'INVALID_PARAMS', 'کد سفارش باید به شکل AS-XXXXXX باشد');
    if (!/^09\d{9}$/.test(mobile)) return fail(400, 'INVALID_PARAMS', 'شمارهٔ موبایل باید ۱۱ رقم و با 09 شروع شود');
    const gateway: Gateway = (GATEWAYS as readonly string[]).includes(gatewayRaw) ? (gatewayRaw as Gateway) : 'shaparak';
    const ttlMinutes = Number.isFinite(ttlRaw) ? Math.min(1440, Math.max(5, Math.round(ttlRaw))) : 30;

    const order = await db.order.findUnique({ where: { code }, include: { customer: true } });
    if (!order || order.customer.mobile !== mobile) {
      return fail(404, 'NOT_FOUND', 'سفارش با این کد و موبایل یافت نشد');
    }
    if (order.status !== ORDER_STATUS.PENDING_PAYMENT) {
      return fail(409, 'NOT_PAYABLE', `این سفارش در وضعیت قابل پرداخت نیست (وضعیت: ${order.status})`);
    }

    // سقف توکن‌های فعال — قدیمی‌ترین باطل می‌شود
    const active = await db.payToken.findMany({
      where: { orderId: order.id, revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'asc' },
    });
    let capped = 0;
    while (active.length - capped >= MAX_ACTIVE_PER_ORDER) {
      await db.payToken.update({ where: { id: active[capped].id }, data: { revokedAt: new Date() } });
      capped += 1;
    }

    const token = newToken();
    const expiresAt = new Date(Date.now() + ttlMinutes * 60_000);
    await db.payToken.create({
      data: { token, orderId: order.id, gateway, createdBy: 'API', expiresAt },
    });

    const base = baseUrl(req);
    const payUrl = `${base}/pay/${token}`;
    const delUrl = `${base}/api/payments/token?key=${encodeURIComponent(key)}&action=delete&token=${token}`;

    await queueReport(
      'PAYMENT',
      `لینک پرداخت مستقیم سفارش ${order.code} ساخته شد`,
      [
        `کد سفارش: ${order.code} | مشتری: ${order.customer.fullName} (${order.customer.mobile})`,
        `مبلغ: ${order.total.toLocaleString('fa-IR')} تومان | درگاه: ${GATEWAY_FA[gateway]}`,
        `اعتبار لینک: ${ttlMinutes} دقیقه (تا ${expiresAt.toLocaleString('fa-IR')})`,
        `لینک: ${payUrl}`,
        `زمان: ${new Date().toLocaleString('fa-IR')}`,
      ].join('\n')
    );
    await logActivity('SYSTEM', 'ساخت لینک پرداخت مستقیم', `${order.code} — ${GATEWAY_FA[gateway]}`);

    return NextResponse.json({
      ok: true,
      action: 'create',
      token,
      payUrl,
      delUrl,
      code: order.code,
      amount: order.total,
      gateway,
      gatewayFa: GATEWAY_FA[gateway],
      ttlMinutes,
      expiresAt: expiresAt.toISOString(),
      status: order.status,
      ...(capped > 0 ? { note: `${capped} توکن قدیمی به دلیل سقف ${MAX_ACTIVE_PER_ORDER}تایی باطل شد` } : {}),
    });
  }

  // ─── حذف/باطل‌کردن توکن ─────────────────────────────────
  if (action === 'delete') {
    const tok = (searchParams.get('token') ?? '').trim();
    const code = (searchParams.get('code') ?? '').trim().toUpperCase();
    const mobile = (searchParams.get('mobile') ?? '').trim();
    const now = new Date();

    if (tok) {
      const t = await db.payToken.findUnique({ where: { token: tok } });
      if (!t) return fail(404, 'NOT_FOUND', 'توکن یافت نشد');
      if (t.revokedAt) return NextResponse.json({ ok: true, action: 'delete', revoked: 0, message: 'توکن قبلاً باطل شده است' });
      await db.payToken.update({ where: { id: t.id }, data: { revokedAt: now } });
      await logActivity('SYSTEM', 'حذف لینک پرداخت مستقیم', `token=${tok.slice(0, 8)}…`);
      return NextResponse.json({ ok: true, action: 'delete', revoked: 1 });
    }

    if (/^AS-\d{6}$/.test(code) && /^09\d{9}$/.test(mobile)) {
      const order = await db.order.findUnique({ where: { code }, include: { customer: true } });
      if (!order || order.customer.mobile !== mobile) {
        return fail(404, 'NOT_FOUND', 'سفارش با این کد و موبایل یافت نشد');
      }
      const res = await db.payToken.updateMany({
        where: { orderId: order.id, revokedAt: null },
        data: { revokedAt: now },
      });
      await logActivity('SYSTEM', 'باطل‌سازی لینک‌های پرداخت سفارش', `${order.code} — ${res.count} عدد`);
      return NextResponse.json({ ok: true, action: 'delete', revoked: res.count });
    }

    return fail(400, 'INVALID_PARAMS', 'برای حذف، token یا (code و mobile) را بفرستید');
  }

  // ─── فهرست توکن‌های فعال سفارش ──────────────────────────
  if (action === 'list') {
    const code = (searchParams.get('code') ?? '').trim().toUpperCase();
    const mobile = (searchParams.get('mobile') ?? '').trim();
    if (!/^AS-\d{6}$/.test(code) || !/^09\d{9}$/.test(mobile)) {
      return fail(400, 'INVALID_PARAMS', 'کد سفارش و موبایل معتبر لازم است');
    }
    const order = await db.order.findUnique({ where: { code }, include: { customer: true } });
    if (!order || order.customer.mobile !== mobile) {
      return fail(404, 'NOT_FOUND', 'سفارش با این کد و موبایل یافت نشد');
    }
    const base = baseUrl(req);
    const tokens = await db.payToken.findMany({
      where: { orderId: order.id, revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({
      ok: true,
      action: 'list',
      code: order.code,
      status: order.status,
      tokens: tokens.map((t) => ({
        token: t.token,
        payUrl: `${base}/pay/${t.token}`,
        gateway: t.gateway,
        gatewayFa: GATEWAY_FA[t.gateway] ?? t.gateway,
        expiresAt: t.expiresAt.toISOString(),
        createdAt: t.createdAt.toISOString(),
      })),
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
