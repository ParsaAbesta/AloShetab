import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getSession, unauthorized, forbidden } from '@/lib/adminAuth';
import { referredApprovedSpend } from '@/lib/partner';

export const dynamic = 'force-dynamic';

/** GET /api/admin/partners — فهرست همکاران و معرفان + آمار + (اختیاری) پیام‌های یک حساب */
export async function GET(req: Request) {
  if (!(await getSession())) return unauthorized();
  const code = new URL(req.url).searchParams.get('code');
  if (code) {
    const p = await db.partner.findUnique({
      where: { code: code.toUpperCase() },
      include: { messages: { orderBy: { createdAt: 'desc' }, take: 100 }, txns: { orderBy: { createdAt: 'desc' }, take: 50 } },
    });
    if (!p) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
    const spend = await referredApprovedSpend(p.code);
    return NextResponse.json({ ok: true, partner: { ...p, passHash: undefined }, spend });
  }
  const partners = await db.partner.findMany({
    orderBy: { createdAt: 'desc' },
    take: 200,
    select: { id: true, code: true, kind: true, fullName: true, mobile: true, nationalId: true, city: true, field: true, active: true, balance: true, totalEarned: true, commissionPaid: true, linkedWorkerId: true, createdAt: true, lastLoginAt: true },
  });
  const spendRows = await Promise.all(partners.map((p) => referredApprovedSpend(p.code)));
  const withStats = partners.map((p, i) => ({
    ...p,
    referredSpend: (spendRows[i].services + spendRows[i].goods),
    referredInvoices: spendRows[i].invoices,
  }));
  return NextResponse.json({ ok: true, partners: withStats });
}

const patchSchema = z.object({
  id: z.string().min(1),
  active: z.boolean().optional(),
  kind: z.enum(['HAMKAR', 'MOAREF', 'OWNER']).optional(),
  linkedWorkerId: z.string().trim().max(40).nullable().optional(),
  newPassword: z.string().min(6).max(60).optional(),
  adjustAmount: z.number().int().optional(),
  adjustNote: z.string().trim().max(300).optional(),
});

/** PATCH /api/admin/partners — تغییر وضعیت/نوع/اتصال کارشناس | (مالک) تغییر رمز و تعدیل کیف پول */
export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session) return unauthorized();
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'INVALID_INPUT', message: 'دادهٔ نامعتبر است' }, { status: 400 });
  }
  const { id, active, kind, linkedWorkerId, newPassword, adjustAmount, adjustNote } = parsed.data;
  const p = await db.partner.findUnique({ where: { id } });
  if (!p) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });

  if ((newPassword || adjustAmount !== undefined) && session.role !== 'OWNER') return forbidden();

  const data: { active?: boolean; kind?: string; linkedWorkerId?: string | null } = {};
  if (active !== undefined) data.active = active;
  if (kind !== undefined) data.kind = kind;
  if (linkedWorkerId !== undefined) data.linkedWorkerId = linkedWorkerId || null;
  if (Object.keys(data).length > 0) await db.partner.update({ where: { id }, data });

  if (newPassword) {
    const { hashPass } = await import('@/lib/adminAuth');
    await db.partner.update({ where: { id }, data: { passHash: hashPass(newPassword) } });
  }
  if (adjustAmount !== undefined && adjustAmount !== 0) {
    await db.$transaction([
      db.partner.update({ where: { id }, data: { balance: { increment: adjustAmount } } }),
      db.partnerTxn.create({ data: { partnerId: id, kind: 'ADJUST', amount: adjustAmount, note: adjustNote ?? 'تعدیل دستی کیف پول توسط مالک' } }),
    ]);
  }
  return NextResponse.json({ ok: true });
}

const postSchema = z.object({
  action: z.enum(['message']),
  partnerId: z.string().min(1),
  subject: z.string().trim().min(2).max(120),
  body: z.string().trim().min(2).max(4000),
});

/** POST — پاسخ ادمین به پیام همکار/معرف */
export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return unauthorized();
  const parsed = postSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'INVALID_INPUT', message: 'موضوع و متن پیام الزامی است' }, { status: 400 });
  }
  await db.partnerMessage.create({
    data: { partnerId: parsed.data.partnerId, fromSide: 'ADMIN', subject: parsed.data.subject, body: parsed.data.body },
  });
  return NextResponse.json({ ok: true });
}
