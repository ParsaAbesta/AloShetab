import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { isAdmin, unauthorized } from '@/lib/adminAuth';
import { logActivity } from '@/lib/reports';
import { formatJalaliTime } from '@/lib/jalali';

export const dynamic = 'force-dynamic';

// ─── پیام ۲۷ (بازسازی): مراحل فاکتور — ثبت اجباری مسیر پرداخت/هماهنگی/انبار/پیک/واریز
// هر دو نوع سفارش: کالا (ASP-…) و خدمات (AS-…)

/** GET /api/admin/invoice-stages?kind=PRODUCT|SERVICE&q=… → { orders } */
export async function GET(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const url = new URL(req.url);
  const kind = url.searchParams.get('kind') === 'SERVICE' ? 'SERVICE' : 'PRODUCT';
  const q = (url.searchParams.get('q') ?? '').trim();

  if (kind === 'PRODUCT') {
    const orders = await db.productOrder.findMany({
      where: {
        status: { not: 'CANCELLED' },
        ...(q ? { OR: [{ code: { contains: q } }, { fullName: { contains: q } }] } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        product: { select: { nameFa: true, baseSource: true, sourceUrl: true } },
        services: { select: { id: true, title: true, price: true, qty: true } },
        stages: { orderBy: { createdAt: 'asc' } },
      },
    });
    return NextResponse.json({
      orders: orders.map((o) => ({
        id: o.id,
        code: o.code,
        kind: 'PRODUCT' as const,
        status: o.status,
        total: o.total,
        createdAt: o.createdAt,
        fullName: o.fullName,
        mobile: o.mobile,
        address: o.address,
        plaque: o.plaque,
        floor: o.floor,
        unit: o.unit,
        postalCode: o.postalCode,
        leadTimeDays: o.leadTimeDays,
        paySheba: o.paySheba,
        servicesTotal: o.services.reduce((t, s) => t + s.price * s.qty, 0),
        product: o.product,
        services: o.services,
        stages: o.stages,
      })),
    });
  }

  const orders = await db.order.findMany({
    where: {
      status: { not: 'CANCELLED' },
      ...(q ? { OR: [{ code: { contains: q } }, { customer: { is: { fullName: { contains: q } } } }] } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: {
      customer: { select: { fullName: true, mobile: true, address: true, plaque: true, floor: true, unit: true, postalCode: true } },
      stages: { orderBy: { createdAt: 'asc' } },
    },
  });
  return NextResponse.json({
    orders: orders.map((o) => ({
      id: o.id,
      code: o.code,
      kind: 'SERVICE' as const,
      status: o.status,
      total: o.total,
      createdAt: o.createdAt,
      customer: o.customer,
      stages: o.stages,
    })),
  });
}

const postSchema = z.object({
  kind: z.enum(['PRODUCT', 'SERVICE']),
  refId: z.string().trim().min(5),
  stage: z.string().trim().min(2).max(40),
  amount: z.number().int().min(0).max(5_000_000_000).optional().nullable(),
  accountRef: z.string().trim().max(60).optional().nullable(),
  toName: z.string().trim().max(120).optional().nullable(),
  operator: z.string().trim().max(120).optional().nullable(),
  note: z.string().trim().max(500).optional().nullable(),
});

/** POST — ثبت مرحلهٔ فاکتور */
export async function POST(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const parsed = postSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT', message: 'دادهٔ مرحله نامعتبر است' }, { status: 400 });
  const d = parsed.data;

  if (d.kind === 'PRODUCT') {
    const po = await db.productOrder.findUnique({ where: { id: d.refId }, select: { code: true } });
    if (!po) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
    await db.invoiceStage.create({
      data: {
        productOrderId: d.refId,
        stage: d.stage,
        amount: d.amount ?? null,
        accountRef: d.accountRef ?? null,
        toName: d.toName ?? null,
        operator: d.operator ?? null,
        note: d.note ?? null,
        doneBy: 'ADMIN',
      },
    });
    await logActivity('ADMIN', `ثبت مرحلهٔ فاکتور کالا ${po.code}`, d.stage);
    return NextResponse.json({ ok: true });
  }

  const order = await db.order.findUnique({ where: { id: d.refId }, select: { code: true } });
  if (!order) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  await db.invoiceStage.create({
    data: {
      orderId: d.refId,
      stage: d.stage,
      amount: d.amount ?? null,
      accountRef: d.accountRef ?? null,
      toName: d.toName ?? null,
      operator: d.operator ?? null,
      note: d.note ?? null,
      doneBy: 'ADMIN',
    },
  });
  await logActivity('ADMIN', `ثبت مرحلهٔ فاکتور خدمات ${order.code}`, d.stage);
  return NextResponse.json({ ok: true });
}
