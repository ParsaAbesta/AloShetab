import { NextResponse } from 'next/server';
import { getPartnerSession, partnerUnauthorized } from '@/lib/partnerAuth';
import { partnerAssignedOrders } from '@/lib/partner';

export const dynamic = 'force-dynamic';

/** GET /api/partner/orders — سفارش‌های تخصیص‌یافته به همکار فنی + اعلان سفارش جدید (polling) */
export async function GET() {
  const s = await getPartnerSession();
  if (!s) return partnerUnauthorized();
  if (s.kind === 'MOAREF') {
    return NextResponse.json({ ok: true, orders: [], note: 'معرف به سفارش‌ها دسترسی ندارد — فقط درآمد و پیام‌ها' });
  }
  const orders = await partnerAssignedOrders(s.id);
  return NextResponse.json({
    ok: true,
    orders: orders.map((o) => ({
      id: o.id,
      code: o.code,
      status: o.status,
      mode: o.mode,
      total: o.total,
      grossTotal: o.grossTotal,
      discount: o.discount,
      fundsState: o.fundsState,
      settled: !!o.settledAt,
      customer: o.customer,
      miscNotes: o.miscNotes,
      scheduledAt: o.scheduledAt,
      doneAt: o.doneAt,
      createdAt: o.createdAt,
      updatedAt: o.updatedAt,
      items: o.items.map((it) => ({
        id: it.id,
        nameFa: it.service?.nameFa ?? 'خدمت',
        key: it.service?.key ?? '',
        qty: it.qty,
        baseRate: it.baseRate,
        lineTotal: it.lineTotal,
        detailsExtra: it.detailsExtra,
        workerName: it.worker?.fullName ?? null,
      })),
    })),
  });
}
