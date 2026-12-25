import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { queueReport, logActivity } from '@/lib/reports';
import { formatJalaliTime } from '@/lib/jalali';

export const dynamic = 'force-dynamic';

const schema = z.object({
  code: z.string().trim().regex(/^(CN|AS)-\d{6}$/),
  mobile: z.string().trim().regex(/^09\d{9}$/),
  skill: z.number().int().min(0).max(5),
  ethics: z.number().int().min(0).max(5),
  comment: z.string().trim().max(1000).optional().nullable(),
});

/** POST /api/orders/rate — ثبت رضایت مشتری (۵ مهارت + ۵ اخلاق) پس از DONE
 *  امتیازها مبنای سطح همکار (برنز/نقره/طلا) و تسویهٔ خودکار هستند. */
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'INVALID_INPUT', message: 'امتیاز و اطلاعات سفارش را کامل بفرستید' }, { status: 400 });
  }
  const { code, mobile, skill, ethics, comment } = parsed.data;

  const order = await db.order.findUnique({ where: { code }, include: { customer: true, items: { include: { worker: true } } } });
  if (!order || order.customer.mobile !== mobile) {
    return NextResponse.json({ error: 'NOT_FOUND', message: 'سفارش با این کد و موبایل یافت نشد' }, { status: 404 });
  }
  if (order.status !== 'DONE') {
    return NextResponse.json({ error: 'NOT_DONE', message: 'پس از پایان کار می‌توانید رضایت ثبت کنید' }, { status: 400 });
  }

  const rating = await db.rating.upsert({
    where: { orderId: order.id },
    update: { skill, ethics, comment: comment ?? null },
    create: { orderId: order.id, skill, ethics, comment: comment ?? null },
  });

  // امتیاز تجمعی همکار (۵ مهارت + ۵ اخلاق در هر سفارش)
  const workers = new Set(order.items.map((i) => i.workerId).filter(Boolean) as string[]);
  for (const wId of workers) {
    await db.worker.update({
      where: { id: wId },
      data: { points: { increment: skill + ethics } },
    });
  }

  await queueReport(
    'RATING',
    `رضایت مشتری سفارش ${code} — ${skill + ethics}/۱۰`,
    [
      `کد سفارش: ${code} | مشتری: ${order.customer.fullName}`,
      `مهارت: ${skill}/۵ | اخلاق: ${ethics}/۵`,
      comment ? `بازخورد: ${comment}` : '',
      `زمان: ${formatJalaliTime(new Date())}`,
    ].filter(Boolean).join('\n')
  );
  await logActivity('CUSTOMER', `ثبت رضایت ${code}`, `مهارت ${skill} | اخلاق ${ethics}`);

  return NextResponse.json({ ok: true, rating: { skill: rating.skill, ethics: rating.ethics } });
}
