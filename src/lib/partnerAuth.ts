// ─── v1.1: احراز هویت پنل همکار/معرف — نشست کوکی HttpOnly امضاشده (HMAC-SHA256) ──
// الگوی همان adminAuth؛ اما برای حساب‌های Partner (همکار HAMKAR / معرف MOAREF / مدیر OWNER).
// کلید امضا از تنظیمات مشتق می‌شود؛ نشست‌ها ۱۲ ساعت اعتبار دارند.
import { createHmac, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSettings, setSetting } from '@/lib/settings';
import { hashPass } from '@/lib/adminAuth';

export interface PartnerSession {
  id: string;
  code: string;
  kind: 'HAMKAR' | 'MOAREF' | 'OWNER';
  fullName: string;
}

const COOKIE_NAME = 'chizini_partner_session';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // ۱۲ ساعت

async function sessionSecret(): Promise<string> {
  const s = await getSettings();
  return hashPass(`partner-session::${s.ADMIN_PASSWORD}::${s.TICK_SECRET ?? ''}`);
}

async function writeSessionCookie(session: PartnerSession): Promise<void> {
  const secret = await sessionSecret();
  const payload = Buffer.from(JSON.stringify({ ...session, exp: Date.now() + SESSION_TTL_MS })).toString('base64url');
  const sig = createHmac('sha256', secret).update(payload).digest('base64url');
  const store = await cookies();
  store.set(COOKIE_NAME, `${payload}.${sig}`, {
    httpOnly: true,
    path: '/',
    maxAge: SESSION_TTL_MS / 1000,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
}

/** ورود همکار/معرف — موبایل + رمز */
export async function loginPartner(mobile: string, password: string): Promise<PartnerSession> {
  const m = mobile.trim();
  const user = await db.partner.findFirst({ where: { OR: [{ mobile: m }, { code: m.toUpperCase() }] } });
  if (!user || !user.active) throw new Error('کد معرف/موبایل یا رمز عبور اشتباه است');
  const h = hashPass(password);
  const ok = h.length === user.passHash.length && timingSafeEqual(Buffer.from(h), Buffer.from(user.passHash));
  if (!ok) throw new Error('کد معرف/موبایل یا رمز عبور اشتباه است');
  await db.partner.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  const session: PartnerSession = { id: user.id, code: user.code, kind: user.kind as PartnerSession['kind'], fullName: user.fullName };
  await writeSessionCookie(session);
  return session;
}

export async function logoutPartner(): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_NAME, '', { httpOnly: true, path: '/', maxAge: 0, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' });
}

/** نشست فعلی همکار/معرف — نامعتبر/منقضی/دستکاری‌شده → null */
export async function getPartnerSession(): Promise<PartnerSession | null> {
  try {
    const store = await cookies();
    const raw = store.get(COOKIE_NAME)?.value;
    if (!raw) return null;
    const [payload, sig] = raw.split('.');
    if (!payload || !sig) return null;
    const secret = await sessionSecret();
    const expected = createHmac('sha256', secret).update(payload).digest('base64url');
    if (expected.length !== sig.length || !timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) return null;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString()) as PartnerSession & { exp: number };
    if (!data.exp || Date.now() > data.exp) return null;
    const user = await db.partner.findUnique({ where: { id: data.id } });
    if (!user || !user.active) return null;
    return { id: user.id, code: user.code, kind: user.kind as PartnerSession['kind'], fullName: user.fullName };
  } catch {
    return null;
  }
}

export async function isPartner(): Promise<boolean> {
  return (await getPartnerSession()) !== null;
}

export function partnerUnauthorized(): NextResponse {
  return NextResponse.json({ error: 'UNAUTHORIZED', message: 'ابتدا وارد پنل همکار شوید' }, { status: 401 });
}

/** تغییر رمز همکار/معرف — هر کاربر فقط رمز خودش */
export async function changePartnerPassword(partnerId: string, newPassword: string): Promise<void> {
  await db.partner.update({ where: { id: partnerId }, data: { passHash: hashPass(newPassword) } });
}

/** اعتبار کد معرف — برای صفحهٔ جذب همکار و پیش‌فاکتور (عمومی، بدون نشست) */
export async function partnerCodeValid(code: string): Promise<{ ok: boolean; kind?: string; name?: string }> {
  const c = code.trim().toUpperCase();
  const p = await db.partner.findUnique({ where: { code: c }, select: { kind: true, fullName: true, active: true } });
  if (!p || !p.active) return { ok: false };
  return { ok: true, kind: p.kind, name: p.fullName };
}

/** ساخت حساب همکار/معرف جدید — از /api/join (بخش جذب همکار) */
export async function createPartner(p: {
  kind: 'HAMKAR' | 'MOAREF';
  fullName: string;
  mobile: string;
  nationalId?: string | null;
  password: string;
  city?: string | null;
  field?: string | null;
}): Promise<{ id: string; code: string }> {
  const prefix = p.kind === 'HAMKAR' ? 'HM' : 'MR';
  // کد یکتا با تلاش مجدد
  let code = '';
  for (let i = 0; i < 8; i++) {
    code = `${prefix}-${Math.floor(100000 + Math.random() * 900000)}`;
    const ex = await db.partner.findUnique({ where: { code }, select: { id: true } });
    if (!ex) break;
  }
  await setSetting('PARTNER_LAST_SIGNUP_AT', new Date().toISOString()); // سیگنال برای پنل ادمین
  const created = await db.partner.create({
    data: {
      code,
      kind: p.kind,
      fullName: p.fullName,
      mobile: p.mobile,
      nationalId: p.nationalId ?? null,
      passHash: hashPass(p.password),
      city: p.city ?? null,
      field: p.field ?? null,
      active: true,
    },
  });
  return { id: created.id, code: created.code };
}
