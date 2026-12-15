// ─── v1.1: منطق همکار و معرف — کد معرف، QR، پورسانت حجمی، کیف پول، اعلان سفارش ──
// پورسانت حجمی (قواعد مالک در پیام v1.1):
//   • مشتری همکار (HAMKAR): هر ۵٬۰۰۰٬۰۰۰٬۰۰۰ تومان خریدِ قطعی‌شدهٔ معرفی‌شده‌ها → ۱۰٬۰۰۰٬۰۰۰ تومان
//   • مشتری معرف (MOAREF/OWNER): هر ۱٬۰۰۰٬۰۰۰٬۰۰۰ تومان خریدِ قطعی‌شدهٔ معرفی‌شده‌ها → ۱٬۰۰۰٬۰۰۰ تومان
// مبنای محاسبه: جمع مبالغ سفارش‌های خدمات + کالا با fundsState ∈ {APPROVED, RELEASED}
// (یعنی از کیف پول چیزی‌نی تائید و آزاد شده‌اند) که partnerCode آن‌ها این کد است.
// پلکانی و ضدتکرار: due = ⌊سpend ÷ آستانه⌋ × پاداش؛ پرداخت فقط مابه‌التفاوت نسبت به commissionPaid.
import { db } from '@/lib/db';
import { getSettings } from '@/lib/settings';

export const OWNER_CODE_FALLBACK = 'CHIZINI-OWNER';

export function partnerReferralLink(code: string, origin = 'https://www.chizini.ir'): string {
  return `${origin}/join?ref=${encodeURIComponent(code)}`;
}

/** نوع پورسانت — بر اساس kind حساب */
export function commissionRulesFor(kind: string, s: Record<string, string>) {
  const enable = (s.PARTNER_COMMISSION_ENABLE ?? '1') === '1';
  if (kind === 'HAMKAR') {
    return {
      enable,
      threshold: Math.max(parseInt(s.HAMKAR_VOLUME_THRESHOLD || '5000000000', 10) || 5000000000, 1),
      reward: Math.max(parseInt(s.HAMKAR_VOLUME_REWARD || '10000000', 10) || 10000000, 0),
      labelFa: 'هر ۵ میلیارد تومان خرید معرفی‌شده‌ها → ۱۰ میلیون تومان پورسانت',
    };
  }
  return {
    enable,
    threshold: Math.max(parseInt(s.MOAREF_VOLUME_THRESHOLD || '1000000000', 10) || 1000000000, 1),
    reward: Math.max(parseInt(s.MOAREF_VOLUME_REWARD || '1000000', 10) || 1000000, 0),
    labelFa: 'هر ۱ میلیارد تومان خرید معرفی‌شده‌ها → ۱ میلیون تومان پورسانت',
  };
}

/** جمع خرید قطعی‌شدهٔ معرفی‌شده‌های یک کد معرف (خدمات + کالا) — فقط تائیدشده/آزادشده */
export async function referredApprovedSpend(code: string): Promise<{ services: number; goods: number; invoices: number }> {
  const c = code.trim().toUpperCase();
  const [svc, goods] = await Promise.all([
    db.order.aggregate({
      where: { partnerCode: c, fundsState: { in: ['APPROVED', 'RELEASED'] }, status: { not: 'CANCELLED' } },
      _sum: { total: true },
      _count: { _all: true },
    }),
    db.productOrder.aggregate({
      where: { partnerCode: c, fundsState: { in: ['APPROVED', 'RELEASED'] }, status: { not: 'CANCELLED' } },
      _sum: { total: true },
      _count: { _all: true },
    }),
  ]);
  return {
    services: svc._sum.total ?? 0,
    goods: goods._sum.total ?? 0,
    invoices: (svc._count?._all ?? 0) + (goods._count?._all ?? 0),
  };
}

export interface CommissionResult {
  paid: number; // مبلغ پرداخت‌شده در این فراخوانی (مابه‌التفاوت) — ۰ یعنی چیزی Trigger نشد
  due: number; // کل پورسانت استحقاقی تا امروز
  spend: number; // جمع خرید قطعی معرفی‌شده‌ها
  invoices: number;
}

/** پورسانت حجمی پلکانی — پس از هر تائید نهایی (فundsState→APPROVED) صدا زده می‌شود */
export async function accruePartnerCommission(partnerCode: string, originOrderCode?: string): Promise<CommissionResult> {
  const s = await getSettings();
  const code = partnerCode.trim().toUpperCase();
  const partner = await db.partner.findUnique({ where: { code } });
  if (!partner || !partner.active) return { paid: 0, due: 0, spend: 0, invoices: 0 };

  const spendInfo = await referredApprovedSpend(code);
  const spend = spendInfo.services + spendInfo.goods;
  const rules = commissionRulesFor(partner.kind, s);
  if (!rules.enable || rules.reward <= 0) {
    return { paid: 0, due: 0, spend, invoices: spendInfo.invoices };
  }
  const due = Math.floor(spend / rules.threshold) * rules.reward;
  const delta = Math.max(0, due - partner.commissionPaid);
  if (delta <= 0) return { paid: 0, due, spend, invoices: spendInfo.invoices };

  await db.$transaction([
    db.partner.update({
      where: { id: partner.id },
      data: {
        balance: { increment: delta },
        totalEarned: { increment: delta },
        commissionPaid: due,
      },
    }),
    db.partnerTxn.create({
      data: {
        partnerId: partner.id,
        kind: 'COMMISSION',
        amount: delta,
        note: `پورسانت حجمی — ${rules.labelFa}`,
        orderCode: originOrderCode ?? null,
      },
    }),
  ]);
  return { paid: delta, due, spend, invoices: spendInfo.invoices };
}

/** خلاصهٔ پنل همکار/معرف — داشبورد */
export async function partnerDashboard(partnerId: string, code: string, kind: string) {
  const s = await getSettings();
  const partner = await db.partner.findUnique({ where: { id: partnerId } });
  if (!partner) throw new Error('PARTNER_NOT_FOUND');
  const [spendInfo, txns, unread] = await Promise.all([
    referredApprovedSpend(code),
    db.partnerTxn.findMany({ where: { partnerId }, orderBy: { createdAt: 'desc' }, take: 30 }),
    db.partnerMessage.count({ where: { partnerId, fromSide: 'ADMIN', read: false } }),
  ]);
  const rules = commissionRulesFor(kind, s);
  const due = rules.enable && rules.reward > 0 ? Math.floor((spendInfo.services + spendInfo.goods) / rules.threshold) * rules.reward : 0;
  return {
    partner: { code: partner.code, kind: partner.kind, fullName: partner.fullName, active: partner.active, balance: partner.balance, totalEarned: partner.totalEarned, commissionPaid: partner.commissionPaid, city: partner.city, field: partner.field },
    spend: { services: spendInfo.services, goods: spendInfo.goods, invoices: spendInfo.invoices },
    commission: { due, pendingDelta: Math.max(0, due - partner.commissionPaid), ...rules, threshold: rules.threshold, reward: rules.reward, enable: rules.enable },
    txns,
    unreadMessages: unread,
    link: partnerReferralLink(partner.code),
    walletNote: s.PARTNER_WALLET_NOTE ?? '',
  };
}

/** اتصال همکار فنی به سفارش‌ها — سفارش‌های کارشناسِ متصل (یا هم‌موبایل) */
export async function partnerAssignedOrders(partnerId: string) {
  const partner = await db.partner.findUnique({ where: { id: partnerId } });
  if (!partner) return [];
  let workerId = partner.linkedWorkerId;
  if (!workerId) {
    const w = await db.worker.findFirst({
      where: { OR: [{ mobile: partner.mobile }, ...(partner.nationalId ? [{ nationalId: partner.nationalId }] : [])] },
      select: { id: true },
    });
    workerId = w?.id ?? null;
  }
  if (!workerId) return [];
  const orders = await db.order.findMany({
    where: { items: { some: { workerId } }, status: { not: 'CANCELLED' } },
    include: { items: { include: { service: { select: { nameFa: true, key: true } }, worker: { select: { fullName: true } } } }, customer: { select: { fullName: true, mobile: true, address: true } } },
    orderBy: { updatedAt: 'desc' },
    take: 60,
  });
  return orders;
}
