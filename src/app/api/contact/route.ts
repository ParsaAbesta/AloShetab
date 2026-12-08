import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { queueReport, logActivity } from '@/lib/reports';
import { formatJalaliTime } from '@/lib/jalali';

export const dynamic = 'force-dynamic';

const schema = z.object({
  name: z.string().trim().min(3).max(120),
  phone: z.string().trim().min(7).max(20),
  subject: z.string().trim().max(120).optional().nullable(),
  message: z.string().trim().min(5).max(4000),
});

/** پیام «ارتباط با ما» — ثبت در پنل ادمین + صف گزارش ایمیل (پیام ۲۷ بازسازی) */
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'INVALID_INPUT', message: 'نام، تلفن و متن پیام را کامل وارد کنید' }, { status: 400 });
  }
  const { name, phone, subject, message } = parsed.data;
  await db.contactMessage.create({ data: { name, phone, subject: subject ?? null, message } });
  await queueReport(
    'CONTACT',
    `پیام جدید «ارتباط با ما» — ${name}`,
    [
      `نام: ${name} | تلفن: ${phone}`,
      subject ? `موضوع: ${subject}` : '',
      `متن: ${message}`,
      `زمان: ${formatJalaliTime(new Date())}`,
    ].filter(Boolean).join('\n')
  );
  await logActivity('CUSTOMER', 'پیام ارتباط با ما', `${name} — ${phone}`);
  return NextResponse.json({ ok: true });
}
