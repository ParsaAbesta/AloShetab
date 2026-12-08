import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { queueReport, logActivity } from '@/lib/reports';
import { formatJalaliTime } from '@/lib/jalali';

export const dynamic = 'force-dynamic';

const schema = z.object({
  serviceKey: z.string().trim().min(2).max(80),
  name: z.string().trim().min(3).max(120),
  price: z.number().int().min(0).max(5_000_000_000).optional().nullable(),
  contact: z.string().trim().min(5).max(80),
});

/** درخواست «[+] افزودن ریز جزئیات» از میز خدمات — صف تأیید پشتیبانی (پیام ۱۰) */
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'INVALID_INPUT', message: 'نام جزئیات و راه ارتباطی الزامی است' }, { status: 400 });
  }
  const { serviceKey, name, price, contact } = parsed.data;
  const svc = await db.service.findUnique({ where: { key: serviceKey }, select: { nameFa: true } });
  const reqRow = await db.detailRequest.create({
    data: { serviceKey, serviceName: svc?.nameFa ?? serviceKey, name, price: price ?? null, contact },
  });
  await queueReport(
    'CONTACT',
    `پیشنهاد ریز جزئیات جدید برای «${reqRow.serviceName}»`,
    [
      `خدمت: ${reqRow.serviceName} (${serviceKey})`,
      `نام پیشنهادی: ${name}`,
      price ? `قیمت پیشنهادی: ${price.toLocaleString('fa-IR')} تومان` : 'قیمت پیشنهادی: ثبت نشده',
      `راه ارتباطی: ${contact}`,
      `زمان: ${formatJalaliTime(new Date())}`,
    ].join('\n')
  );
  await logActivity('CUSTOMER', 'پیشنهاد ریز جزئیات', `${reqRow.serviceName} — ${name}`);
  return NextResponse.json({ ok: true, id: reqRow.id });
}
