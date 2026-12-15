// ─── پیام ۲۷ (بازسازی): احراز هویت پنل مدیریتی — دو دسترسی مالک (OWNER) و ادمین (ADMIN)
// نشست با کوکی HttpOnly امضاشده (HMAC-SHA256) نگهداری می‌شود؛ بدون وابستگی خارجی.
// کلید امضای نشست از ADMIN_PASSWORD مشتق می‌شود — با تغییر رمز، همهٔ نشست‌ها بی‌اعتبار می‌شوند.
import { createHash, createHmac, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSettings, setSetting } from '@/lib/settings';

export interface AdminSession {
  id: string;
  username: string;
  role: 'OWNER' | 'ADMIN';
  displayName: string;
}

const COOKIE_NAME = 'aloshetab_session';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // ۱۲ ساعت

export function hashPass(password: string): string {
  // طبق schema: sha256(salt + password) — salt ثابت سطح برنامه
  return createHash('sha256').update(`aloshetab-salt-v1::${password}`).digest('hex');
}

async function sessionSecret(): Promise<string> {
  const s = await getSettings();
  return hashPass(`session::${s.ADMIN_PASSWORD}`);
}

/** ورود — در صورت اشتباه بودن، Error با پیام فارسی پرتاب می‌شود */
export async function loginAdmin(username: string, password: string): Promise<AdminSession> {
  const uname = username.trim().toLowerCase();
  const user = await db.adminUser.findUnique({ where: { username: uname } });
  if (!user || !user.active) throw new Error('نام کاربری یا رمز عبور اشتباه است');
  const h = hashPass(password);
  let ok =
    h.length === user.passHash.length &&
    timingSafeEqual(Buffer.from(h), Buffer.from(user.passHash));
  if (!ok && user.role === 'OWNER') {
    // کلید مرجع مالک: رمز تنظیمات (ADMIN_PASSWORD) همیشه برای حساب OWNER معتبر است؛
    // در صورت استفاده، هش حساب هم هم‌راستا می‌شود (تغییر رمز از پنل → همین کلید به‌روز می‌شود).
    const s = await getSettings();
    const master = hashPass(s.ADMIN_PASSWORD);
    ok = master.length === h.length && timingSafeEqual(Buffer.from(master), Buffer.from(h));
    if (ok) await db.adminUser.update({ where: { id: user.id }, data: { passHash: h } });
  }
  if (!ok) throw new Error('نام کاربری یا رمز عبور اشتباه است');

  await db.adminUser.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  const session: AdminSession = { id: user.id, username: user.username, role: user.role as 'OWNER' | 'ADMIN', displayName: user.displayName };
  await writeSessionCookie(session);
  return session;
}

export async function logoutAdmin(): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_NAME, '', { httpOnly: true, path: '/', maxAge: 0, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' });
}

async function writeSessionCookie(session: AdminSession): Promise<void> {
  const secret = await sessionSecret();
  const payload = Buffer.from(
    JSON.stringify({ ...session, exp: Date.now() + SESSION_TTL_MS })
  ).toString('base64url');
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

/** نشست فعلی — نامعتبر/منقضی/دستکاری‌شده → null */
export async function getSession(): Promise<AdminSession | null> {
  try {
    const store = await cookies();
    const raw = store.get(COOKIE_NAME)?.value;
    if (!raw) return null;
    const [payload, sig] = raw.split('.');
    if (!payload || !sig) return null;
    const secret = await sessionSecret();
    const expected = createHmac('sha256', secret).update(payload).digest('base64url');
    if (expected.length !== sig.length || !timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) return null;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString()) as AdminSession & { exp: number };
    if (!data.exp || Date.now() > data.exp) return null;
    const user = await db.adminUser.findUnique({ where: { id: data.id } });
    if (!user || !user.active) return null;
    return { id: user.id, username: user.username, role: user.role as 'OWNER' | 'ADMIN', displayName: user.displayName };
  } catch {
    return null;
  }
}

/** آیا درخواست‌دهنده وارد پنل شده است؟ */
export async function isAdmin(): Promise<boolean> {
  return (await getSession()) !== null;
}

/** پاسخ استاندارد ۴۰۱ برای مسیرهای پنل */
export function unauthorized(): NextResponse {
  return NextResponse.json({ error: 'UNAUTHORIZED', message: 'ابتدا وارد پنل مدیریت شوید' }, { status: 401 });
}

/** پاسخ استاندارد ۴۰۳ برای مسیرهای فقط-مالک */
export function forbidden(): NextResponse {
  return NextResponse.json({ error: 'FORBIDDEN', message: 'این عملیات فقط با دسترسی مالک مجاز است' }, { status: 403 });
}

/** تغییر رمز — مالک: هر دو؛ ادمین: فقط خودش. تغییر رمز مالک = ابطال همهٔ نشست‌ها */
export async function changePassword(username: string, newPassword: string): Promise<void> {
  const uname = username.trim().toLowerCase();
  const user = await db.adminUser.findUnique({ where: { username: uname } });
  if (!user) throw new Error('کاربر پنل یافت نشد');
  await db.adminUser.update({ where: { id: user.id }, data: { passHash: hashPass(newPassword) } });
  if (user.role === 'OWNER') {
    // رمز بوت‌استریپ مالک هم هم‌راستا می‌شود (منبع سازگاری ورود اول)
    await setSetting('ADMIN_PASSWORD', newPassword);
  }
}
