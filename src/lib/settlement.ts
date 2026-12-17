// ─── پلن ۱۹ (۱۴۰۵/۰۹/۲۷): تسویهٔ خودکار تراکنشی — «پلن جدید تقسیم سهم» + پاداش دوره‌ای معرف
// تسویهٔ خدمات فقط پس از رضایت مشتری (Rating) و برای سفارش DONE؛ همه در یک تراکنش.
// پلن ۱۹: سهم همکار انجام‌دهنده = ۶۶٪ مبلغ کل دریافتی → بانک مهر؛
// سود خالص چیزی‌نی = ۳۴٪؛ حق معرف = ۵۰٪ سود خالص در «هر» خرید معرفی‌شده → از سهم شرکت کسر می‌شود.
// کالا: سود خالص = فروش − خرید انبار − پیک؛ حق معرف = ۵۰٪ آن سود.
// محرمانگی: مبالغ سهم‌ها فقط در دیتابیس + بدنهٔ گزارش ایمیل بک‌اند می‌ماند؛
// در پاسخ‌های API هرگز برنمی‌گردند (مسیر admin/reports خطوط مبالغ سهم را ماسک می‌کند).
import { db } from '@/lib/db';
import { getSettings } from '@/lib/settings';
import { plan19SettingsFromRecord, settleServices19, settleGoods19 } from '@/lib/plan19';
import { applyPeriodicBonusAtSettlement } from '@/lib/bonus';
import { queueReport, logActivity } from '@/lib/reports';
import { formatJalaliTime } from '@/lib/jalali';

export type SettleFailReason = 'ORDER_NOT_FOUND' | 'NOT_DONE' | 'NO_RATING' | 'ALREADY_SETTLED' | 'FUNDS_NOT_APPROVED';

/** تسویهٔ سفارش خدمات — مالک/ادمین از پنل یا جریان خودکار پس از رضایت */
export async function settleOrder(orderId: string): Promise<{ ok: boolean; reason?: SettleFailReason }> {
  const order = await db.order.findUnique({
    where: { id: orderId },
    include: { items: { include: { service: true, worker: true } }, customer: true, referral: true, rating: true },
  });
  if (!order) return { ok: false, reason: 'ORDER_NOT_FOUND' };
  if (order.status !== 'DONE') return { ok: false, reason: 'NOT_DONE' };
  if (!order.rating) return { ok: false, reason: 'NO_RATING' };
  if (order.settledAt) return { ok: false, reason: 'ALREADY_SETTLED' };
  // v1.1: پول مشتری تا تائید نهایی مدیر/ادمین در کیف پول چیزی‌نی می‌ماند — تسویه فقط پس از تائید
  if (order.fundsState !== 'APPROVED' && order.fundsState !== 'RELEASED') {
    return { ok: false, reason: 'FUNDS_NOT_APPROVED' };
  }

  const s = await getSettings();
  const plan19 = plan19SettingsFromRecord(s);
  const refNat = order.referralCode ?? order.partnerCode; // کد معرف — هر دو فضای‌نام (کد ملی | کد همکار/معرف/مدیر)
  const referred = !!refNat; // پلن ۱۹: حق معرف در هر خرید معرفی‌شده
  const settle = settleServices19({
    collected: order.total, // مبلغ کل دریافتی خدمت (پس از تخفیف‌ها)
    referred,
    settings: plan19,
  });

  // تخصیص سهم‌ها بین اقلام متناسب با itemAmount — محرمانه؛ فقط ستون‌های سرور
  const sumItems = order.items.reduce((t, i) => t + (i.itemAmount ?? 0), 0) || order.total || 1;
  const now = new Date();
  await db.$transaction(async (tx) => {
    for (const it of order.items) {
      const share = (it.itemAmount ?? 0) / sumItems;
      await tx.orderItem.update({
        where: { id: it.id },
        data: {
          workerShare: Math.round(settle.performer * share), // سهم همکار انجام‌دهنده — ۶۶٪ مبلغ کل دریافتی (پلن ۱۹)
          companyShare: Math.max(0, Math.round((settle.company * share))),
          settledAt: now,
        },
      });
    }
    await tx.order.update({ where: { id: order.id }, data: { settledAt: now, fundsState: 'RELEASED' } });
    // رکورد معرف — پرداخت طبق فرایند داخلی (تب معرفی‌ها)؛ هر دو فضای‌نام یکجا (کد ملی یا کد همکار/معرف)
    if (referred && refNat && !order.referral && settle.referrer > 0) {
      await tx.referral.create({
        data: { orderId: order.id, referrerNat: refNat, amount: settle.referrer, paid: false },
      });
    } else if (referred && order.referral && settle.referrer !== order.referral.amount) {
      await tx.referral.update({ where: { id: order.referral.id }, data: { amount: settle.referrer } });
    }
  });

  // پاداش سقف‌دار دوره‌ای معرف (هر ۵ فاکتور → ۵۰۰ هزار تومان؛ انتقال از ملی به مهر)
  const bonus = await applyPeriodicBonusAtSettlement(order.referralCode ?? order.partnerCode, settle.company);

  const routingNote = [
    `بانک مهر (سهم همکار انجام‌دهنده — ۶۶٪ مبلغ کل دریافتی): ${settle.performer.toLocaleString('fa-IR')} تومان`,
    referred ? `حق معرف (۵۰٪ سود خالص چیزی‌نی): ${settle.referrer.toLocaleString('fa-IR')} تومان` : 'بدون معرف',
    `سود خالص چیزی‌نی — ۳۴٪ مبلغ کل دریافتی منهای حق معرف → بانک ملی: ${Math.max(0, bonus.melliAmount).toLocaleString('fa-IR')} تومان`,
    bonus.triggered ? `⚡ پاداش دوره‌ای معرف در همین تسویه تریگر شد (${bonus.bonusDue.toLocaleString('fa-IR')} تومان)` : '',
    bonus.debtLeft > 0 ? `بدهی پاداش تأمین‌نشدهٔ شرکت: ${bonus.debtLeft.toLocaleString('fa-IR')} تومان` : '',
  ].filter(Boolean).join('\n');

  await queueReport(
    'REFERRAL',
    `تسویهٔ سفارش ${order.code} انجام شد`,
    [
      `سفارش: ${order.code} | مشتری: ${order.customer.fullName}`,
      `مبلغ کل دریافتی خدمت: ${order.total.toLocaleString('fa-IR')} تومان`,
      routingNote,
      `رضایت مشتری: مهارت ${order.rating.skill}/۵ | اخلاق ${order.rating.ethics}/۵`,
      `زمان تسویه: ${formatJalaliTime(now)}`,
    ].join('\n')
  );
  await logActivity('SYSTEM', `تسویهٔ خودکار ${order.code}`, `همکار: ${settle.performer} | معرف: ${settle.referrer} | شرکت: ${settle.company}`);

  return { ok: true };
}

/** تسویهٔ حق معرف کالا هنگام تحویل — پلن ۱۹: حق معرف = ۵۰٪ سود خالص کالا در هر خرید معرفی‌شده */
export async function settleProductDelivery(productOrderId: string): Promise<{ ok: boolean; reason?: string }> {
  const po = await db.productOrder.findUnique({ where: { id: productOrderId } });
  if (!po) return { ok: false, reason: 'NOT_FOUND' };
  if (po.status !== 'DELIVERED') return { ok: false, reason: 'NOT_DELIVERED' };
  if (po.referralPaid) return { ok: false, reason: 'ALREADY_PAID' };
  // v1.1: پول مشتری تا تائید نهایی مدیر/ادمین در کیف پول چیزی‌نی می‌ماند — تسویه فقط پس از تائید
  if (po.fundsState !== 'APPROVED' && po.fundsState !== 'RELEASED') {
    return { ok: false, reason: 'FUNDS_NOT_APPROVED' };
  }
  if (!po.referrerCode && !po.partnerCode) return { ok: true }; // بدون معرف — حق معرفی وجود ندارد

  // خرید از ارزان‌ترین انبار در لحظهٔ ثبت سفارش ذخیره شده است؛ اگر ثبت نشده باشد،
  // برای جلوگیری از پورسانت اشتباه، تسویه متوقف و در گزارش اعلام می‌شود.
  if (po.purchaseAmount <= 0) {
    await queueReport(
      'REFERRAL',
      `تسویهٔ پورسانت کالای ${po.code} متوقف شد`,
      `قیمت خرید انبار برای سفارش ${po.code} ثبت نشده است — قبل از واریز پورسانت، purchaseAmount را کامل کنید.`
    );
    return { ok: false, reason: 'PURCHASE_UNKNOWN' };
  }

  const s = await getSettings();
  const plan19 = plan19SettingsFromRecord(s);
  const settle = settleGoods19({
    saleTotal: po.listTotal || po.total,
    purchaseTotal: po.purchaseAmount,
    courierFee: po.courierFee,
    referred: true,
    settings: plan19,
  });

  if (!settle.ok) {
    await queueReport(
      'REFERRAL',
      `سود کالای ${po.code} نامعتبر است — تسویهٔ پورسانت متوقف شد`,
      `فروش ${settle.saleTotal.toLocaleString('fa-IR')} − خرید ${settle.purchaseTotal.toLocaleString('fa-IR')} − پیک ${settle.courierFee.toLocaleString('fa-IR')} = سود ${settle.profit.toLocaleString('fa-IR')} تومان (باید مثبت باشد)`
    );
    return { ok: false, reason: 'GOODS_PROFIT_NOT_POSITIVE' };
  }

  const now = new Date();
  await db.productOrder.update({
    where: { id: po.id },
    data: { referralAmount: settle.referrer, referralPaid: true, referralPaidAt: now, fundsState: 'RELEASED' },
  });
  // پاداش سقف‌دار دوره‌ای معرف (هر ۵ فاکتور → ۵۰۰ هزار تومان؛ انتقال از ملی به مهر)
  const bonus = await applyPeriodicBonusAtSettlement(po.referrerCode ?? po.partnerCode, settle.company);
  await queueReport(
    'REFERRAL',
    `حق معرف کالای ${po.code} تسویه شد`,
    [
      `سفارش کالا: ${po.code} | معرف: ${po.partnerCode ?? po.referrerCode}`,
      `سود خالص چیزی‌نی از کالا (فروش − خرید انبار − پیک): ${settle.profit.toLocaleString('fa-IR')} تومان`,
      `حق معرف (۵۰٪ سود خالص کالا): ${settle.referrer.toLocaleString('fa-IR')} تومان`,
      `سود خالص چیزی‌نی → بانک ملی: ${Math.max(0, bonus.melliAmount).toLocaleString('fa-IR')} تومان`,
      bonus.debtLeft > 0 ? `بدهی پاداش تأمین‌نشده: ${bonus.debtLeft.toLocaleString('fa-IR')} تومان` : '',
      `زمان: ${formatJalaliTime(now)}`,
    ].filter(Boolean).join('\n')
  );
  await logActivity('SYSTEM', `تسویهٔ پورسانت کالا ${po.code}`, `سود: ${settle.profit} | معرف: ${settle.referrer}`);
  return { ok: true };
}
