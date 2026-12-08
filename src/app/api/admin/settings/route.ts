import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getSession, unauthorized, forbidden } from '@/lib/adminAuth';
import { DEFAULT_SETTING_VALUES } from '@/lib/constants';
import { getSettings, setSettings } from '@/lib/settings';
import { logActivity } from '@/lib/reports';

export const dynamic = 'force-dynamic';

// ─── پیام ۲۷ (بازسازی): تنظیمات مالک — فقط OWNER (ownerOnly)
// کلیدهای مجاز = همان کلیدهای پیش‌فرض پنل؛ کلید ناشناس هرگز نوشته نمی‌شود.
const ALLOWED_KEYS = Object.keys(DEFAULT_SETTING_VALUES);

/** GET /api/admin/settings — همهٔ تنظیمات (فقط مالک) */
export async function GET() {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.role !== 'OWNER') return forbidden();
  const settings = await getSettings();
  return NextResponse.json({ settings });
}

const postSchema = z.object({ values: z.record(z.string(), z.string().max(2000)) });

/** POST — ذخیرهٔ تنظیمات (فقط مالک) */
export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return unauthorized();
  if (session.role !== 'OWNER') return forbidden();
  const parsed = postSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'INVALID_INPUT', message: 'مقادیر نامعتبر است' }, { status: 400 });
  }

  const clean: Record<string, string> = {};
  const rejected: string[] = [];
  for (const [k, v] of Object.entries(parsed.data.values)) {
    if (ALLOWED_KEYS.includes(k)) clean[k] = v;
    else rejected.push(k);
  }
  await setSettings(clean);
  await logActivity('ADMIN', 'بروزرسانی تنظیمات مالک', `کلیدها: ${Object.keys(clean).join('، ').slice(0, 300)}${session.role === 'OWNER' ? '' : ''}`);

  const settings = await getSettings();
  return NextResponse.json({ ok: true, settings, rejected });
}
