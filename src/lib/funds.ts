// ─── v1.1: کیف پول چیزی‌نی — نگهداشت مبلغ مشتری تا تائید نهایی + آزادسازی بانکی ──
// جریان: پرداخت مشتری → fundsState = HELD (در کیف پول چیزی‌نی می‌ماند)
//   → مدیر/ادمین «تقسیم‌بندی نهایی» را در پنل بررسی و «تائید نهایی» می‌زند → fundsState = APPROVED
//   → تسویهٔ خودکار (سهم‌ها بین کارشناس/معرف/شرکت) → fundsState = RELEASED
// تقسیم بانکی تسویه (پلن ۱۸ — بدون تغییر): سود خالص خدمات → بانک ملی؛ خرید کالا + دستمزد کارشناس + پیک → بانک مهر.
import { db } from '@/lib/db';
import { settleOrder, settleProductDelivery } from '@/lib/settlement';
import { accruePartnerCommission } from '@/lib/partner';
import { logActivity } from '@/lib/reports';

export type ApproveFailReason = 'ORDER_NOT_FOUND' | 'ALREADY_APPROVED' | 'CANCELLED';

/** تائید نهایی مبلغ نگهداشت‌شده یک سفارش خدمات یا کالا — مدیر یا ادمین */
export async function approveFunds(params: {
  type: 'ORDER' | 'PRODUCT';
  id: string;
  approverId: string;
  approverName: string;
  approverRole: string;
}): Promise<{ ok: boolean; reason?: ApproveFailReason; settled?: boolean; settleReason?: string; commissionPaid?: number }> {
  const now = new Date();

  if (params.type === 'ORDER') {
    const order = await db.order.findUnique({ where: { id: params.id } });
    if (!order) return { ok: false, reason: 'ORDER_NOT_FOUND' };
    if (order.status === 'CANCELLED') return { ok: false, reason: 'CANCELLED' };
    if (order.fundsState === 'APPROVED' || order.fundsState === 'RELEASED') return { ok: false, reason: 'ALREADY_APPROVED' };

    await db.order.update({
      where: { id: order.id },
      data: { fundsState: 'APPROVED', approvedById: params.approverId, approvedAt: now },
    });
    await logActivity(params.approverRole, `تائید نهایی کیف پول — سفارش ${order.code}`, `تائیدکننده: ${params.approverName} | مبلغ: ${order.total.toLocaleString('fa-IR')} تومان`);

    // تسویهٔ خودکار در صورت امکان (خدمات: DONE + رضایت) — در غیر این صورت پس از DONE/رضایت تسویه می‌شود
    const settle = await settleOrder(order.id).catch(() => ({ ok: false, reason: 'SETTLE_ERROR' as const }));

    // پورسانت حجمی کد معرف (همکار/معرف/مدیر) — مبنا همان تائید نهایی
    let commissionPaid = 0;
    if (order.partnerCode) {
      const c = await accruePartnerCommission(order.partnerCode, order.code).catch(() => null);
      commissionPaid = c?.paid ?? 0;
    }
    return { ok: true, settled: settle.ok, settleReason: settle.reason, commissionPaid };
  }

  // سفارش کالا
  const po = await db.productOrder.findUnique({ where: { id: params.id } });
  if (!po) return { ok: false, reason: 'ORDER_NOT_FOUND' };
  if (po.status === 'CANCELLED') return { ok: false, reason: 'CANCELLED' };
  if (po.fundsState === 'APPROVED' || po.fundsState === 'RELEASED') return { ok: false, reason: 'ALREADY_APPROVED' };

  await db.productOrder.update({
    where: { id: po.id },
    data: { fundsState: 'APPROVED', approvedById: params.approverId, approvedAt: now },
  });
  await logActivity(params.approverRole, `تائید نهایی کیف پول — سفارش کالای ${po.code}`, `تائیدکننده: ${params.approverName} | مبلغ: ${po.total.toLocaleString('fa-IR')} تومان`);

  const settle = await settleProductDelivery(po.id).catch(() => ({ ok: false, reason: 'SETTLE_ERROR' as const }));
  let commissionPaid = 0;
  if (po.partnerCode) {
    const c = await accruePartnerCommission(po.partnerCode, po.code).catch(() => null);
    commissionPaid = c?.paid ?? 0;
  }
  return { ok: true, settled: settle.ok, settleReason: settle.reason, commissionPaid };
}

/** خلاصهٔ کیف پول چیزی‌نی — مبالغ نگهداشت‌شده در انتظار تائید نهایی */
export async function fundsSummary() {
  const [svcHeld, poHeld, svcApproved, poApproved] = await Promise.all([
    db.order.aggregate({ where: { fundsState: 'HELD', status: { not: 'CANCELLED' }, paidAt: { not: null } }, _sum: { total: true }, _count: { _all: true } }),
    db.productOrder.aggregate({ where: { fundsState: 'HELD', status: { not: 'CANCELLED' } }, _sum: { total: true }, _count: { _all: true } }),
    db.order.aggregate({ where: { fundsState: 'APPROVED', status: { not: 'CANCELLED' } }, _sum: { total: true }, _count: { _all: true } }),
    db.productOrder.aggregate({ where: { fundsState: 'APPROVED', status: { not: 'CANCELLED' } }, _sum: { total: true }, _count: { _all: true } }),
  ]);
  return {
    held: {
      total: (svcHeld._sum.total ?? 0) + (poHeld._sum.total ?? 0),
      services: svcHeld._sum.total ?? 0,
      goods: poHeld._sum.total ?? 0,
      count: (svcHeld._count?._all ?? 0) + (poHeld._count?._all ?? 0),
    },
    approved: {
      total: (svcApproved._sum.total ?? 0) + (poApproved._sum.total ?? 0),
      services: svcApproved._sum.total ?? 0,
      goods: poApproved._sum.total ?? 0,
      count: (svcApproved._count?._all ?? 0) + (poApproved._count?._all ?? 0),
    },
  };
}
