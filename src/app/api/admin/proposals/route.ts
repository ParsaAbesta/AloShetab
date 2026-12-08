import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { isAdmin, unauthorized } from '@/lib/adminAuth';
import { logActivity } from '@/lib/reports';

export const dynamic = 'force-dynamic';

// ─── پیام ۲۷ (بازسازی): صف پیشنهادها — قیمت کالا + اصلاح قیمت کارشناس + ریز جزئیات مشتریان

/** GET /api/admin/proposals?status=PENDING → { proposals, priceChanges, detailRequests } */
export async function GET(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const status = new URL(req.url).searchParams.get('status') ?? 'PENDING';
  const st = ['PENDING', 'APPROVED', 'REJECTED'].includes(status) ? status : 'PENDING';

  const [proposals, priceChanges, detailRequests] = await Promise.all([
    db.productPriceProposal.findMany({
      where: { status: st },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { product: { select: { nameFa: true, nameEn: true, key: true, section: true } } },
    }),
    db.priceChangeRequest.findMany({
      where: { status: st },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
    db.detailRequest.findMany({
      where: { status: st },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
  ]);

  return NextResponse.json({ proposals, priceChanges, detailRequests });
}

const postSchema = z.object({
  kind: z.enum(['proposal', 'priceChange', 'detailRequest']),
  id: z.string().trim().min(5),
  approve: z.boolean(),
});

/** POST — تصمیم دربارهٔ هر صف؛ تأیید قیمتِ کارشناس روی خدمت/قطعه اعمال می‌شود؛
 *  تأیید ریز جزئیات، ServiceDetail واقعی می‌سازد. */
export async function POST(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const parsed = postSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
  const { kind, id, approve } = parsed.data;
  const now = new Date();

  if (kind === 'proposal') {
    const pr = await db.productPriceProposal.findUnique({ where: { id } });
    if (!pr) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
    if (pr.status !== 'PENDING') return NextResponse.json({ error: 'ALREADY_DECIDED' }, { status: 409 });
    await db.productPriceProposal.update({
      where: { id },
      data: { status: approve ? 'APPROVED' : 'REJECTED', decidedBy: 'ADMIN', decidedAt: now, appliedAt: approve ? now : null },
    });
    if (approve) {
      await db.product.update({ where: { id: pr.productId }, data: { price: pr.newPrice, priceUpdatedAt: now } });
    }
    await logActivity('ADMIN', `${approve ? 'تأیید' : 'رد'} پیشنهاد قیمت کالا`, `${pr.oldPrice} → ${pr.newPrice}`);
    return NextResponse.json({ ok: true });
  }

  if (kind === 'priceChange') {
    const pc = await db.priceChangeRequest.findUnique({ where: { id } });
    if (!pc) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
    if (pc.status !== 'PENDING') return NextResponse.json({ error: 'ALREADY_DECIDED' }, { status: 409 });
    await db.priceChangeRequest.update({ where: { id }, data: { status: approve ? 'APPROVED' : 'REJECTED', decidedAt: now } });
    if (approve) {
      if (pc.targetType === 'SERVICE') {
        await db.service.update({ where: { key: pc.serviceKey }, data: { baseRate: pc.newPrice } });
      } else {
        await db.part.updateMany({ where: { key: pc.serviceKey }, data: { basePrice: pc.newPrice } });
      }
    }
    await logActivity('ADMIN', `${approve ? 'تأیید' : 'رد'} اصلاح قیمت کارشناس`, `${pc.serviceName}: ${pc.oldPrice} → ${pc.newPrice}`);
    return NextResponse.json({ ok: true });
  }

  // detailRequest — تأیید → ساخت ServiceDetail روی خدمت
  const dr = await db.detailRequest.findUnique({ where: { id } });
  if (!dr) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  if (dr.status !== 'PENDING') return NextResponse.json({ error: 'ALREADY_DECIDED' }, { status: 409 });

  if (approve) {
    const svc = await db.service.findUnique({ where: { key: dr.serviceKey }, select: { id: true } });
    if (!svc) return NextResponse.json({ error: 'SERVICE_GONE', message: 'خدمت مربوطه یافت نشد' }, { status: 400 });
    const maxSort = await db.serviceDetail.aggregate({ where: { serviceId: svc.id }, _max: { sortOrder: true } });
    const detail = await db.serviceDetail.create({
      data: {
        serviceId: svc.id,
        nameFa: dr.name,
        nameEn: dr.name,
        price: dr.price ?? 0,
        sortOrder: (maxSort._max.sortOrder ?? 0) + 1,
      },
    });
    await db.detailRequest.update({ where: { id }, data: { status: 'APPROVED', detailId: detail.id } });
  } else {
    await db.detailRequest.update({ where: { id }, data: { status: 'REJECTED' } });
  }
  await logActivity('ADMIN', `${approve ? 'تأیید' : 'رد'} پیشنهاد ریز جزئیات`, `${dr.serviceName} — ${dr.name}`);
  return NextResponse.json({ ok: true });
}
