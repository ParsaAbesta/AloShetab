import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession, unauthorized } from '@/lib/adminAuth';
import { getSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

// ─── پلن ۱۹ (۱۴۰۵/۰۹/۲۷): آمار سود خالص چیزی‌نی به تفکیک هر کالا و هر خدمت ──────────────
// خدمات: فروش = جمع lineTotal+detailsExtra | سهم همکار انجام‌دهنده = workerShare (۶۶٪ مبلغ کل دریافتی) | سود خالص شرکت = companyShare
//        (سهم‌ها هنگام تسویه ثبت می‌شوند؛ اقلام تسویه‌نشده بدون سهم می‌آیند)
// کالا (پلن ۱۹): سود خالص = فروش کالا (listTotal) − خرید انبار (purchaseAmount) − پیک
//        حق معرف = ۵۰٪ سود خالص (referralAmount) | سود نهایی چیزی‌نی = سود خالص − حق معرف
//        افزودنی‌های پرداخت (کارشناس/پلتفرم/گارانتی = markupAmount) به‌عنوان درآمد جانبی نمایش داده می‌شوند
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
      const total = r._sum.total ?? 0;
      const purchase = r._sum.purchaseAmount ?? 0;
      const courier = r._sum.courierFee ?? 0;
      const markup = r._sum.markupAmount ?? 0;
      const referrer = r._sum.referralAmount ?? 0;
      // پلن ۱۹: سود خالص کالا = فروش کالا − خرید انبار − پیک؛ حق معرف = ۵۰٪ سود خالص
      const profit = listTotal - purchase - courier;
      return {
        key: r.productId,
        nameFa: meta?.nameFa ?? '—',
        category: meta?.category ?? '—',
        count: r._count._all,
        revenue: total,
        listTotal,
        purchase,
        courier,
        markupReceipts: markup, // افزودنی‌های پرداخت (کارشناس/پلتفرم/گارانتی) — درآمد جانبی
        referrerPaid: referrer,
        profit, // سود خالص پیش از حق معرف
        companyNet: Math.max(0, profit - referrer), // سود نهایی چیزی‌نی
      };
    })
    .sort((a, b) => b.companyNet - a.companyNet);

  const totals = {
    services: {
      revenue: services.reduce((t, r) => t + r.revenue, 0),
      performerPaid: services.reduce((t, r) => t + r.expertPaid, 0),
      companyNet: services.reduce((t, r) => t + r.companyNet, 0),
      count: services.reduce((t, r) => t + r.count, 0),
    },
    goods: {
      revenue: goods.reduce((t, r) => t + r.revenue, 0),
      listTotal: goods.reduce((t, r) => t + r.listTotal, 0),
      purchase: goods.reduce((t, r) => t + r.purchase, 0),
      courier: goods.reduce((t, r) => t + r.courier, 0),
      markupReceipts: goods.reduce((t, r) => t + r.markupReceipts, 0),
      referrerPaid: goods.reduce((t, r) => t + r.referrerPaid, 0),
      profit: goods.reduce((t, r) => t + r.profit, 0),
      companyNet: goods.reduce((t, r) => t + r.companyNet, 0),
      count: goods.reduce((t, r) => t + r.count, 0),
    },
    plan19: {
      performerSharePct: 0.66, // سهم همکار انجام‌دهنده — ۶۶٪ مبلغ کل دریافتی خدمات
      servicesNetSharePct: 0.34, // سود خالص چیزی‌نی از خدمات — ۳۴٪
      referrerOfNetPct: 0.5, // حق معرف — ۵۰٪ سود خالص چیزی‌نی
      goodsProfitRule: 'فروش کالا − خرید انبار − پیک',
      firstInvoiceDiscountAmt: 200000, // تخفیف ثابت خرید اول با کد معرف
    },
  };

  return NextResponse.json({
    ok: true,
    generatedAt: new Date().toISOString(),
    version: s.VERSION || 'v1.3',
    bankRouting: {
      servicesNetTo: 'بانک ملی ایران — کارت 6037-9981-4097-4550',
      goodsCostsTo: 'بانک مهر ایران — کارت 6063-7311-2146-8624',
      note: 'پلن ۱۹: سهم همکار (۶۶٪) + حق معرف + خرید کالا + پیک → بانک مهر | سود خالص چیزی‌نی → بانک ملی',
    },
    totals,
    services,
    goods,
  });
}
