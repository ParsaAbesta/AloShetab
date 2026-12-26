import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getSession, unauthorized, forbidden } from '@/lib/adminAuth';
import { plusKey, plusRecordFor, setPlusRecord, type PlusRecord } from '@/lib/plus';
import { logActivity } from '@/lib/reports';

export const dynamic = 'force-dynamic';

// ─── پیام ۴۱ — اشتراک چیزینی+ (پلن ۲٫۱): اهدا/ابطال توسط مالک/ادمین ─────────
// GET  ?mobile=…          → وضعیت اشتراک (فعال تا کِی)
// POST {action:'grant', mobile, months}   → فعال‌سازی N ماه
// POST {action:'revoke', mobile}          → ابطال
// ذخیره‌سازی: Setting کلید PLUS:<موبایل> و PLUS:<کد ملی> (در دسترس هر دو مسیر)

async function requireOwner() {
  const session = await getSession();
  if (!session) return { session: null, res: unauthorized() };
  if (session.role !== 'OWNER') return { session, res: forbidden() };
  return { session, res: null };
}

export async function GET(req: Request) {
  const { res } = await requireOwner();
  if (res) return res;
  const mobile = (new URL(req.url).searchParams.get('mobile') || '').trim();
  if (!/^09\d{9}$/.test(mobile)) return NextResponse.json({ error: 'INVALID_INPUT', message: 'موبایل معتبر نیست' }, { status: 400 });
  const customer = await db.customer.findFirst({ where: { OR: [{ mobile }, { landline: mobile }] }, select: { nationalId: true, fullName: true } });
  const rec = await plusRecordFor([mobile, customer?.nationalId]);
  return NextResponse.json({ ok: true, mobile, customer: customer?.fullName ?? null, nationalId: customer?.nationalId ?? null, plus: rec });
}

const postSchema = z.object({
  action: z.enum(['grant', 'revoke']),
  mobile: z.string().trim().regex(/^09\d{9}$/),
  months: z.number().int().min(1).max(36).optional(),
  note: z.string().max(200).optional().nullable(),
});

export async function POST(req: Request) {
  const { session, res } = await requireOwner();
  if (res || !session) return res;
  const parsed = postSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT', message: 'دادهٔ نامعتبر است' }, { status: 400 });
  const { action, mobile, months, note } = parsed.data;
  const customer = await db.customer.findFirst({ where: { OR: [{ mobile }, { landline: mobile }] }, select: { nationalId: true, fullName: true } });

  if (action === 'revoke') {
    await setPlusRecord(plusKey(mobile), null);
    if (customer?.nationalId) await setPlusRecord(plusKey(customer.nationalId), null);
    await logActivity('ADMIN', `ابطال اشتراک چیزینی+ ${mobile}`, `مشتری: ${customer?.fullName ?? '—'} — توسط ${session.username}`);
    return NextResponse.json({ ok: true, revoked: true });
  }

  const m = Math.min(Math.max(months ?? 1, 1), 36);
  const rec: PlusRecord = {
    active: true,
    since: new Date().toISOString(),
    expiresAt: new Date(Date.now() + m * 30 * 24 * 3600 * 1000).toISOString(),
    grantedBy: session.role,
    note: note ?? undefined,
  };
  await setPlusRecord(plusKey(mobile), rec);
  if (customer?.nationalId) await setPlusRecord(plusKey(customer.nationalId), rec);
  await logActivity('ADMIN', `اهدا/فعال‌سازی اشتراک چیزینی+ ${mobile}`, `مشتری: ${customer?.fullName ?? 'ثبت‌نشده'} — ${m} ماه تا ${rec.expiresAt} — توسط ${session.username}`);
  return NextResponse.json({ ok: true, granted: true, months: m, expiresAt: rec.expiresAt, customer: customer?.fullName ?? null });
}
