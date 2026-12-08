import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isAdmin, unauthorized } from '@/lib/adminAuth';
import { getSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

// ─── پیام ۲۷ (بازسازی): داشبورد پنل — آمار زنده (بدون هیچ سهم مالی محرمانه)

/** GET /api/admin/stats */
export async function GET() {
  if (!(await isAdmin())) return unauthorized();

  const s = await getSettings();
  const [
    orders, paidOrders, doneOrders, productOrders, pendingProductOrders,
    pendingPayments, pendingWorkers, unhandledContacts, unpaidReferralsCount,
    productsActive, servicesActive, lastAudit,
  ] = await Promise.all([
    db.order.count(),
    db.order.count({ where: { paidAt: { not: null } } }),
    db.order.count({ where: { status: 'DONE' } }),
    db.productOrder.count(),
    db.productOrder.count({ where: { status: 'PENDING' } }),
    db.payment.count({ where: { status: 'AWAITING_ADMIN' } }),
    db.worker.count({ where: { status: 'PENDING' } }),
    db.contactMessage.count({ where: { handled: false } }),
    db.referral.count({ where: { paid: false } }),
    db.product.count({ where: { active: true } }),
    db.service.count({ where: { active: true, edition: 'IRAN' } }),
    db.auditReport.findFirst({ orderBy: { createdAt: 'desc' } }),
  ]);

  const paidOrdersRows = await db.order.findMany({
    where: { paidAt: { not: null } },
    select: { total: true },
  });
  const goodsRows = await db.productOrder.findMany({
    where: { status: { not: 'CANCELLED' } },
    select: { total: true },
  });

  const byStatusRows = await db.order.groupBy({ by: ['status'], _count: { _all: true } });
  const ordersByStatus: Record<string, number> = {};
  for (const r of byStatusRows) ordersByStatus[r.status] = r._count._all;

  const goodsTotal = goodsRows.reduce((t, o) => t + o.total, 0);

  return NextResponse.json({
    stats: {
      orders,
      paidOrders,
      doneOrders,
      ordersByStatus,
      productOrders,
      pendingProductOrders,
      pendingPayments,
      pendingWorkers,
      unhandledContacts,
      unpaidReferralsCount,
      receiptsTotal: paidOrdersRows.reduce((t, o) => t + o.total, 0) + goodsTotal,
      productsActive,
      servicesActive,
      lastAudit: lastAudit ? { dateShamsi: lastAudit.dateShamsi, status: lastAudit.status, anomalyCount: lastAudit.anomalyCount } : null,
      operationsFrozen: s.OPERATIONS_FROZEN === 'true',
      automationEnabled: s.AUTOMATION_ENABLED === 'true',
      version: s.VERSION,
    },
  });
}
