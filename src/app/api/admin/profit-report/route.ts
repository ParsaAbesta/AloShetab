import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession, unauthorized } from '@/lib/adminAuth';
import { getSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

// ─── v1.1: آمار سود خالص چیزی‌نی به تفکیک هر کالا و هر خدمت ──────────────
// خدمات: فروش = جمع lineTotal+detailsExtra | دستمزد کارشناس = workerShare | سود خالص شرکت = companyShare
//        (سهم‌ها هنگام تسویه ثبت می‌شوند؛ اقلام تسویه‌نشده بدون سهم می‌آیند)
// کالا: فروش = total | خرید انبار = purchaseAmount | پیک = courierFee
//        سهم کارشناس = expertSharePct × listTotal (گرد هزارتومانی — همان صفحهٔ پرداخت)
//        سود خالص شرکت = فروش − خرید − پیک − سهم کارشناس − پورسانت معرف
// مصرف‌کننده: پنل ادمین (تب گزارش‌ها) + گزارش PDF سود خالص

/** GET /api/admin/profit-report */
export async function GET() {
  if (!(await getSession())) return unauthorized();
  const s = await getSettings();

  // خدمات — به تفکیک خدمت
  const svcRows = await db.orderItem.groupBy({
    by: ['serviceId'],
    _count: { _all: true },
    _sum: { lineTotal: true, detailsExtra: true, workerShare: true, companyShare: true },
  });
  const svcIds = svcRows.map((r) => r.serviceId).filter(Boolean);
  const svcMeta = svcIds.length ? await db.service.findMany({ where: { id: { in: svcIds } }, select: { id: true, nameFa: true, category: true, baseRate: true } }) : [];
  const svcMetaById = new Map(svcMeta.map((m) => [m.id, m]));

  const services = svcRows
    .map((r) => {
      const meta = svcMetaById.get(r.serviceId);
      return {
        key: r.serviceId,
        nameFa: meta?.nameFa ?? '—',
        category: meta?.category ?? '—',
        baseRate: meta?.baseRate ?? 0,
        count: r._count._all,
        revenue: (r._sum.lineTotal ?? 0) + (r._sum.detailsExtra ?? 0),
        expertPaid: r._sum.workerShare ?? 0,
        companyNet: r._sum.companyShare ?? 0,
      };
    })
    .sort((a, b) => b.companyNet - a.companyNet);

  // کالا — به تفکیک کالا
  const poRows = await db.productOrder.groupBy({
    by: ['productId'],
    _count: { _all: true },
    _sum: { total: true, listTotal: true, purchaseAmount: true, courierFee: true, referralAmount: true, markupAmount: true },
  });
  const poIds = poRows.map((r) => r.productId).filter(Boolean);
  const poMeta = poIds.length ? await db.product.findMany({ where: { id: { in: poIds } }, select: { id: true, nameFa: true, category: true, section: true } }) : [];
  const poMetaById = new Map(poMeta.map((m) => [m.id, m]));

  const goods = poRows
    .map((r) => {
      const meta = poMetaById.get(r.productId);
      const listTotal = r._sum.listTotal ?? 0;
      const expertPctAvg = 0.18; // تخمین سهم کارشناس در نبود رکورد اختصاصی — میانهٔ بازهٔ ۱۶٫۵ تا ۲۰
      const expertShare = Math.round((listTotal * expertPctAvg) / 1000) * 1000;
      const total = r._sum.total ?? 0;
      const purchase = r._sum.purchaseAmount ?? 0;
      const courier = r._sum.courierFee ?? 0;
      const referrer = r._sum.referralAmount ?? 0;
      return {
        key: r.productId,
        nameFa: meta?.nameFa ?? '—',
        category: meta?.category ?? '—',
        count: r._count._all,
        revenue: total,
        purchase,
        courier,
        expertShare,
        referrerPaid: referrer,
        companyNet: Math.max(0, total - purchase - courier - expertShare - referrer),
      };
    })
    .sort((a, b) => b.companyNet - a.companyNet);

  const totals = {
    services: {
      revenue: services.reduce((t, r) => t + r.revenue, 0),
      expertPaid: services.reduce((t, r) => t + r.expertPaid, 0),
      companyNet: services.reduce((t, r) => t + r.companyNet, 0),
      count: services.reduce((t, r) => t + r.count, 0),
    },
    goods: {
      revenue: goods.reduce((t, r) => t + r.revenue, 0),
      purchase: goods.reduce((t, r) => t + r.purchase, 0),
      courier: goods.reduce((t, r) => t + r.courier, 0),
      referrerPaid: goods.reduce((t, r) => t + r.referrerPaid, 0),
      companyNet: goods.reduce((t, r) => t + r.companyNet, 0),
      count: goods.reduce((t, r) => t + r.count, 0),
    },
  };

  return NextResponse.json({
    ok: true,
    generatedAt: new Date().toISOString(),
    version: s.VERSION || 'v1.1',
    bankRouting: {
      servicesNetTo: 'بانک ملی ایران — کارت 6037-9981-4097-4550',
      goodsCostsTo: 'بانک مهر ایران — کارت 6063-7311-2146-8624',
    },
    totals,
    services,
    goods,
  });
}
