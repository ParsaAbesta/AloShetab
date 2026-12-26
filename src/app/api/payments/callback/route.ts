import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { queueReport, logActivity } from '@/lib/reports';
import { ORDER_STATUS } from '@/lib/constants';
import { logGeo } from '@/lib/geo';
import { pspConfig, pspVerify, pspLabel } from '@/lib/psp';

export const dynamic = 'force-dynamic';

// ─── پیام ۴۱ (پلن مالی ۲٫۱) — callback واقعی درگاه پرداخت ───────────────────
// GET /api/payments/callback?paymentId=…&trackId=…&success=1&status=1   (zibal)
// GET /api/payments/callback?paymentId=…&Authority=…&Status=OK          (zarinpal)
// نتیجهٔ قطعی فقط از verify سمت سرور می‌آید؛ پارامترهای callback صرفاً یافتن
// تراکنش است. پس از verify موفق: Payment SUCCESS + Order PAID + گزارش — و
// ریدایرکت مرورگر مشتری به صفحهٔ رسید /pay-result.
function originOf(req: Request): string {
  const proto = req.headers.get('x-forwarded-proto') || 'https';
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  return host ? `${proto}://${host}` : new URL(req.url).origin;
}

export async function GET(req: Request) {
  const u = new URL(req.url);
  const paymentId = (u.searchParams.get('paymentId') || '').trim();
  const cfg = pspConfig();
  const base = originOf(req);
  const back = (status: 'ok' | 'fail', extra: Record<string, string>) => {
    const q = new URLSearchParams({ status, ...extra });
    return NextResponse.redirect(`${base}/pay-result?${q.toString()}`, { status: 302 });
  };
  if (!cfg) return back('fail', { reason: 'PSP_NOT_CONFIGURED' });
  if (!paymentId) return back('fail', { reason: 'MISSING_PAYMENT' });

  const payment = await db.payment.findUnique({
    where: { id: paymentId },
    include: { order: { include: { customer: true, items: { include: { service: true } } } } },
  });
  if (!payment) return back('fail', { reason: 'NOT_FOUND' });

  // Idempotent — پرداخت قبلاً تأیید شده
  if (payment.status === 'SUCCESS') {
    return back('ok', { code: payment.order.code, rrn: payment.rrn ?? '', psp: cfg.provider, test: cfg.isTest ? '1' : '0' });
  }

  const token = u.searchParams.get('trackId') || u.searchParams.get('Authority') || u.searchParams.get('authority') || '';
  if (!token) return back('fail', { reason: 'MISSING_TOKEN', code: payment.order.code });

  const v = await pspVerify({ cfg, amountToman: payment.amount, token });
  if (!v.ok) {
    if (payment.status === 'PENDING') {
      await db.payment.update({ where: { id: payment.id }, data: { status: 'FAILED' } });
      await logActivity('CUSTOMER', `پرداخت درگاه واقعی ${payment.order.code} ناموفق/لغو شد`, `${pspLabel(cfg)} — track ${token.slice(0, 8)}…`);
    }
    return back('fail', { reason: 'VERIFY_FAILED', code: payment.order.code });
  }

  const now = new Date();
  await db.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: { status: 'SUCCESS', rrn: v.refId, cardMask: v.cardMask ?? payment.cardMask ?? null, confirmedAt: now },
    });
    await tx.order.update({
      where: { id: payment.orderId },
      data: { paidAt: now, status: payment.order.status === ORDER_STATUS.PENDING_PAYMENT ? ORDER_STATUS.PAID : payment.order.status },
    });
    await tx.orderEvent.create({
      data: {
        orderId: payment.orderId,
        status: ORDER_STATUS.PAID,
        noteFa: `پرداخت موفق از ${pspLabel(cfg)} — مبلغ ${payment.amount.toLocaleString('fa-IR')} تومان (رسید ${v.refId})`,
        noteEn: `Real PSP payment succeeded — ${payment.amount} Toman (RRN ${v.refId})`,
      },
    });
  });
  await logGeo('PAY', req, payment.order.code);
  await queueReport(
    'PAYMENT',
    `پرداخت موفق سفارش ${payment.order.code} (درگاه واقعی)`,
    [
      `کد سفارش: ${payment.order.code} | مشتری: ${payment.order.customer.fullName} (${payment.order.customer.mobile})`,
      `مبلغ: ${payment.amount.toLocaleString('fa-IR')} تومان | ${pspLabel(cfg)}`,
      `کارت: ${v.cardMask ?? '—'} | رسید: ${v.refId}`,
      `خدمات: ${payment.order.items.map((i) => `${i.service.nameFa} ×${i.qty}`).join('، ')}`,
      `زمان: ${now.toLocaleString('fa-IR')}`,
    ].join('\n')
  );
  await logActivity('CUSTOMER', `پرداخت موفق (درگاه واقعی) ${payment.order.code}`, `${payment.amount} تومان — RRN ${v.refId}`);
  return back('ok', { code: payment.order.code, rrn: v.refId, psp: cfg.provider, test: cfg.isTest ? '1' : '0' });
}
