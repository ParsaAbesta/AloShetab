// ─── پلن ۱۹ / v1.3: توکن لینک پرداخت مستقیم — منطق مشترک API مالک و ابزار پنل ادمین ──
// استخراج‌شده از api/payments/token/route.ts تا ابزار «ساخت توکن» پنل ادمین
// (/admin/paytoken) دقیقاً همان قواعد را اجرا کند: گارد موبایل، وضعیت قابل پرداخت،
// سقف ۸ توکن فعال با ابطال قدیمی‌ترین‌ها، انقضای ۵ تا ۱۴۴۰ دقیقه.
// لینک پرداخت: https://www.chizini.ir/pay/<token> — صفحهٔ پرداخت مشتری با درگاه انتخابی.
import { db } from '@/lib/db';
import { ORDER_STATUS } from '@/lib/constants';

export const MAX_ACTIVE_PER_ORDER = 8;
export const PAYTOKEN_GATEWAYS = ['shaparak', 'zarinpal', 'idpay'] as const;
export type PayTokenGateway = (typeof PAYTOKEN_GATEWAYS)[number];

export const PAYTOKEN_GATEWAY_FA: Record<string, string> = {
  shaparak: 'شاپرک/شتاب',
  zarinpal: 'زرین‌پال',
  idpay: 'آیدی‌پی',
};

/** UUID تصادفی بدون خط تیره (۳۲ نویسهٔ هگز — امن در Worker و Node) */
export function newPayToken(): string {
  const a = globalThis.crypto.randomUUID().replace(/-/g, '');
  const b = globalThis.crypto.randomUUID().replace(/-/g, '');
  return (a + b).slice(0, 32);
}

export function isValidOrderCode(code: string): boolean {
  return /^(CN|AS)-\d{6}$/.test(code);
}

export function isValidMobile(mobile: string): boolean {
  return /^09\d{9}$/.test(mobile);
}

export function clampTtlMinutes(ttl: number): number {
  return Number.isFinite(ttl) ? Math.min(1440, Math.max(5, Math.round(ttl))) : 30;
}

export function normalizeGateway(raw: string): PayTokenGateway {
  return (PAYTOKEN_GATEWAYS as readonly string[]).includes(raw) ? (raw as PayTokenGateway) : 'shaparak';
}

export interface PayTokenRow {
  token: string;
  payUrl: string;
  gateway: string;
  gatewayFa: string;
  expiresAt: string;
  createdAt?: string;
  code?: string;
  amount?: number;
}

/** ساخت توکن پرداخت — گاردها: سفارش + موبایل مشتری باید منطبق و PENDING_PAYMENT باشد */
export async function createPayToken(params: {
  code: string;
  mobile: string;
  gateway: string;
  ttlMinutes: number;
  createdBy: string; // API | ADMIN
  base: string; // https://www.chizini.ir
}): Promise<{ ok: boolean; status: number; error?: string; message?: string; row?: PayTokenRow; capped?: number; expiresAt?: string }> {
  const code = params.code.trim().toUpperCase();
  const mobile = params.mobile.trim();
  if (!isValidOrderCode(code)) return { ok: false, status: 400, error: 'INVALID_PARAMS', message: 'کد سفارش باید به شکل AS-XXXXXX باشد' };
  if (!isValidMobile(mobile)) return { ok: false, status: 400, error: 'INVALID_PARAMS', message: 'شمارهٔ موبایل باید ۱۱ رقم و با 09 شروع شود' };
  const gateway = normalizeGateway(params.gateway);
  const ttlMinutes = clampTtlMinutes(params.ttlMinutes);

  const order = await db.order.findUnique({ where: { code }, include: { customer: true } });
  if (!order || order.customer.mobile !== mobile) {
    return { ok: false, status: 404, error: 'NOT_FOUND', message: 'سفارش با این کد و موبایل یافت نشد' };
  }
  if (order.status !== ORDER_STATUS.PENDING_PAYMENT) {
    return { ok: false, status: 409, error: 'NOT_PAYABLE', message: `این سفارش در وضعیت قابل پرداخت نیست (وضعیت: ${order.status})` };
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

  const token = newPayToken();
  const expiresAt = new Date(Date.now() + ttlMinutes * 60_000);
  await db.payToken.create({
    data: { token, orderId: order.id, gateway, createdBy: params.createdBy, expiresAt },
  });

  const base = params.base.replace(/\/$/, '');
  return {
    ok: true,
    status: 200,
    capped,
    expiresAt: expiresAt.toISOString(),
    row: {
      token,
      payUrl: `${base}/pay/${token}`,
      code: order.code,
      amount: order.total,
      gateway,
      gatewayFa: PAYTOKEN_GATEWAY_FA[gateway] ?? gateway,
      expiresAt: expiresAt.toISOString(),
    },
  };
}

/** فهرست توکن‌های فعال سفارش */
export async function listPayTokens(params: { code: string; mobile: string; base: string }): Promise<{
  ok: boolean; status: number; error?: string; message?: string; code?: string; statusFlag?: string; tokens?: PayTokenRow[];
}> {
  const code = params.code.trim().toUpperCase();
  const mobile = params.mobile.trim();
  if (!isValidOrderCode(code) || !isValidMobile(mobile)) {
    return { ok: false, status: 400, error: 'INVALID_PARAMS', message: 'کد سفارش و موبایل معتبر لازم است' };
  }
  const order = await db.order.findUnique({ where: { code }, include: { customer: true } });
  if (!order || order.customer.mobile !== mobile) {
    return { ok: false, status: 404, error: 'NOT_FOUND', message: 'سفارش با این کد و موبایل یافت نشد' };
  }
  const base = params.base.replace(/\/$/, '');
  const tokens = await db.payToken.findMany({
    where: { orderId: order.id, revokedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: 'desc' },
  });
  return {
    ok: true,
    status: 200,
    code: order.code,
    statusFlag: order.status,
    tokens: tokens.map((t) => ({
      token: t.token,
      payUrl: `${base}/pay/${t.token}`,
      gateway: t.gateway,
      gatewayFa: PAYTOKEN_GATEWAY_FA[t.gateway] ?? t.gateway,
      expiresAt: t.expiresAt.toISOString(),
      createdAt: t.createdAt.toISOString(),
    })),
  };
}

/** ابطال توکن (تکی) یا همهٔ توکن‌های فعال یک سفارش (کد + موبایل) */
export async function revokePayTokens(params: { token?: string; code?: string; mobile?: string }): Promise<{
  ok: boolean; status: number; error?: string; message?: string; revoked?: number; alreadyRevoked?: boolean;
}> {
  const now = new Date();
  const tok = (params.token ?? '').trim();
  const code = (params.code ?? '').trim().toUpperCase();
  const mobile = (params.mobile ?? '').trim();

  if (tok) {
    const t = await db.payToken.findUnique({ where: { token: tok } });
    if (!t) return { ok: false, status: 404, error: 'NOT_FOUND', message: 'توکن یافت نشد' };
    if (t.revokedAt) return { ok: true, status: 200, revoked: 0, alreadyRevoked: true, message: 'توکن قبلاً باطل شده است' };
    await db.payToken.update({ where: { id: t.id }, data: { revokedAt: now } });
    return { ok: true, status: 200, revoked: 1 };
  }

  if (isValidOrderCode(code) && isValidMobile(mobile)) {
    const order = await db.order.findUnique({ where: { code }, include: { customer: true } });
    if (!order || order.customer.mobile !== mobile) {
      return { ok: false, status: 404, error: 'NOT_FOUND', message: 'سفارش با این کد و موبایل یافت نشد' };
    }
    const res = await db.payToken.updateMany({
      where: { orderId: order.id, revokedAt: null },
      data: { revokedAt: now },
    });
    return { ok: true, status: 200, revoked: res.count };
  }

  return { ok: false, status: 400, error: 'INVALID_PARAMS', message: 'برای حذف، token یا (code و mobile) را بفرستید' };
}
