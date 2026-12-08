import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { ORDER_STATUS } from '@/lib/constants';

export const dynamic = 'force-dynamic';

// ─── پیام ۲۷ (بازسازی): پیگیری سفارش — کد رهگیری + موبایل (AS-… خدمات | ASP-… کالا)
// محرمانگی: سهم‌ها و اطلاعات مالی داخلی هرگز در پاسخ نمی‌آید؛ فقط وضعیت و رویدادها.

function faStatus(s: string): string {
  const map: Record<string, string> = {
    [ORDER_STATUS.PENDING_PAYMENT]: 'در انتظار پرداخت',
    [ORDER_STATUS.EXPERT_REVIEW]: 'در انتظار بررسی و کارشناسی',
    [ORDER_STATUS.PAID]: 'پرداخت‌شده — آمادهٔ زمان‌بندی',
    [ORDER_STATUS.SCHEDULED]: 'زمان‌بندی‌شده',
    [ORDER_STATUS.IN_PROGRESS]: 'در حال انجام',
    [ORDER_STATUS.DONE]: 'انجام‌شده — منتظر ثبت رضایت شما',
    [ORDER_STATUS.CANCELLED]: 'لغو شده',
  };
  return map[s] ?? s;
}

/** GET /api/orders/track?code=AS-123456&mobile=09… */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const codeRaw = (url.searchParams.get('code') ?? '').toUpperCase().replace(/\s+/g, '');
  const mobile = (url.searchParams.get('mobile') ?? '').trim();
  if (!/^(AS|ASP)-\d{6}$/.test(codeRaw) || !/^09\d{9}$/.test(mobile)) {
    return NextResponse.json({ error: 'INVALID_INPUT', message: 'کد رهگیری و موبایل را درست وارد کنید' }, { status: 400 });
  }
  const code = codeRaw.startsWith('ASP-') ? `ASP-${codeRaw.slice(4)}` : `AS-${codeRaw.slice(3)}`;

  try {
    if (code.startsWith('ASP-')) {
      // سفارش کالا
      const po = await db.productOrder.findUnique({
        where: { code },
        include: { product: { select: { nameFa: true, nameEn: true } }, stages: { orderBy: { createdAt: 'asc' } } },
      });
      if (!po || po.mobile !== mobile) {
        return NextResponse.json({ order: null }, { headers: { 'Cache-Control': 'no-store' } });
      }
      return NextResponse.json(
        {
          order: {
            kind: 'PRODUCT',
            code: po.code,
            status: po.status,
            total: po.total,
            createdAt: po.createdAt,
            paidAt: null,
            doneAt: po.status === 'DELIVERED' ? po.updatedAt : null,
            productName: po.product.nameFa,
            leadTimeDays: po.leadTimeDays,
            events: po.stages.map((st) => ({ id: st.id, status: st.stage, noteFa: st.note ?? `مرحله ثبت شد — ${st.stage}`, noteEn: `Stage recorded — ${st.stage}`, createdAt: st.createdAt })),
            rating: null,
          },
        },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    // سفارش خدمات
    const order = await db.order.findUnique({
      where: { code },
      include: {
        customer: true,
        items: { include: { service: { select: { nameFa: true, nameEn: true } } } },
        events: { orderBy: { createdAt: 'asc' }, take: 30 },
        rating: true,
      },
    });
    if (!order || order.customer.mobile !== mobile) {
      return NextResponse.json({ order: null }, { headers: { 'Cache-Control': 'no-store' } });
    }
    return NextResponse.json(
      {
        order: {
          kind: 'SERVICE',
          code: order.code,
          status: order.status,
          statusFa: faStatus(order.status),
          total: order.total,
          createdAt: order.createdAt,
          paidAt: order.paidAt,
          scheduledAt: order.scheduledAt,
          doneAt: order.doneAt,
          needsExpertise: order.needsExpertise,
          mode: order.mode,
          items: order.items.map((i) => ({ name: i.service.nameFa, qty: i.qty })),
          events: order.events.map((ev) => ({ id: ev.id, status: ev.status, noteFa: ev.noteFa, noteEn: ev.noteEn, createdAt: ev.createdAt })),
          rating: order.rating ? { skill: order.rating.skill, ethics: order.rating.ethics, comment: order.rating.comment } : null,
        },
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (e) {
    return NextResponse.json({ error: 'TRACK_FAIL', message: e instanceof Error ? e.message.slice(0, 200) : 'خطا' }, { status: 500 });
  }
}
