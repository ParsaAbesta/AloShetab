import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getSession, unauthorized } from '@/lib/adminAuth';
import { approveFunds, fundsSummary } from '@/lib/funds';

export const dynamic = 'force-dynamic';

/** GET /api/admin/funds — کیف پول چیزی‌نی: مبالغ نگهداشت‌شده (HELD) و تائیدشده (APPROVED) */
export async function GET() {
  if (!(await getSession())) return unauthorized();
  const summary = await fundsSummary();
  const [svcHeld, poHeld, svcApproved, poApproved] = await Promise.all([
    db.order.findMany({
      where: { fundsState: 'HELD', status: { not: 'CANCELLED' } },
      include: { customer: { select: { fullName: true, mobile: true } } },
      orderBy: { updatedAt: 'desc' },
      take: 60,
    }),
    db.productOrder.findMany({
      where: { fundsState: 'HELD', status: { not: 'CANCELLED' } },
      orderBy: { updatedAt: 'desc' },
      take: 60,
    }),
    db.order.findMany({
      where: { fundsState: { in: ['APPROVED', 'RELEASED'] } },
      include: { customer: { select: { fullName: true } } },
      orderBy: { updatedAt: 'desc' },
      take: 25,
    }),
    db.productOrder.findMany({
      where: { fundsState: { in: ['APPROVED', 'RELEASED'] } },
      orderBy: { updatedAt: 'desc' },
      take: 25,
    }),
  ]);
  const slim = (o: {
    id: string; code: string; total: number; status: string; fundsState: string;
    approvedAt?: Date | null; settledAt?: Date | null; updatedAt: Date;
    customer?: { fullName: string; mobile?: string } | null; fullName?: string; mobile?: string;
    partnerCode?: string | null;
  }) => ({
    id: o.id, code: o.code, total: o.total, status: o.status, fundsState: o.fundsState,
    approvedAt: o.approvedAt ?? null, settledAt: o.settledAt ?? null, updatedAt: o.updatedAt,
    customerName: o.customer?.fullName ?? (o as { fullName?: string }).fullName ?? '—',
    customerMobile: o.customer?.mobile ?? (o as { mobile?: string }).mobile ?? '',
    partnerCode: o.partnerCode ?? null,
  });
  return NextResponse.json({
    ok: true,
    summary,
    held: {
      services: svcHeld.map(slim),
      goods: poHeld.map(slim),
    },
    approved: {
      services: svcApproved.map(slim),
      goods: poApproved.map(slim),
    },
  });
}

const schema = z.object({
  type: z.enum(['ORDER', 'PRODUCT']),
  id: z.string().min(1),
});

/** POST /api/admin/funds — تائید نهایی مدیر یا ادمین → آزادسازی از کیف پول + تسویهٔ خودکار + پورسانت معرف */
export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return unauthorized();
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'INVALID_INPUT', message: 'نوع و شناسه سفارش الزامی است' }, { status: 400 });
  }
  const result = await approveFunds({
    type: parsed.data.type,
    id: parsed.data.id,
    approverId: session.id,
    approverName: session.displayName || session.username,
    approverRole: session.role === 'OWNER' ? 'OWNER' : 'ADMIN',
  });
  if (!result.ok) {
    const msg = result.reason === 'ALREADY_APPROVED' ? 'این سفارش قبلاً تائید نهایی شده است' : result.reason === 'ORDER_NOT_FOUND' ? 'سفارش یافت نشد' : 'امکان تائید نیست';
    return NextResponse.json({ error: result.reason, message: msg }, { status: 409 });
  }
  return NextResponse.json({
    ok: true,
    settled: result.settled ?? false,
    settleReason: result.settleReason,
    commissionPaid: result.commissionPaid ?? 0,
    message: result.settled
      ? 'تائید شد و تسویهٔ خودکار انجام شد (سود خالص خدمات → بانک ملی | خرید کالا و دستمزد کارشناس → بانک مهر)'
      : 'تائید شد. تسویه پس از تحقق شرایط (پایان کار + رضایت مشتری برای خدمات؛ تحویل برای کالا) انجام می‌شود.',
  });
}
