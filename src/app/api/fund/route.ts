import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { queueReport, logActivity } from '@/lib/reports';
import { formatJalaliTime } from '@/lib/jalali';

export const dynamic = 'force-dynamic';

const schema = z.object({
  kind: z.enum(['SUPPORT', 'CONTRIBUTE']),
  fullName: z.string().trim().min(3).max(120),
  mobile: z.string().trim().regex(/^09\d{9}$/, 'تلفن همراه باید با ۰۹ شروع شده و ۱۱ رقم باشد'),
  category: z.enum(['FINANCIAL', 'NON_FINANCIAL', 'SERVICE']).optional().nullable(),
  amount: z.number().int().min(0).max(5_000_000_000_000).optional().nullable(),
  message: z.string().trim().min(10).max(4000),
});

/** POST /api/fund — صندوق حمایت و مشارکت هلدینگ (مدل FundRequest) — پیام ۲۷ بازسازی */
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? 'اطلاعات فرم نامعتبر است';
    return NextResponse.json({ error: 'INVALID_INPUT', message: msg }, { status: 400 });
  }
  const { kind, fullName, mobile, category, amount, message } = parsed.data;

  const row = await db.fundRequest.create({
    data: { kind, fullName, mobile, category: kind === 'CONTRIBUTE' ? category ?? null : null, amount: amount ?? null, message },
  });

  const CATEGORY_FA: Record<string, string> = {
    FINANCIAL: 'مالی',
    NON_FINANCIAL: 'غیرمالی',
    SERVICE: 'خدمتی',
  };
  await queueReport(
    'FUND',
    `${kind === 'SUPPORT' ? 'درخواست حمایت' : 'اعلام مشارکت'} جدید در صندوق — ${fullName}`,
    [
      `نوع: ${kind === 'SUPPORT' ? 'درخواست حمایت' : 'اعلام مشارکت'} | نام: ${fullName} | همراه: ${mobile}`,
      kind === 'CONTRIBUTE' && category ? `نوع مشارکت: ${CATEGORY_FA[category] ?? category}` : '',
      amount ? `مبلغ پیشنهادی: ${amount.toLocaleString('fa-IR')} تومان` : '',
      `متن: ${message}`,
      `زمان: ${formatJalaliTime(new Date())}`,
    ].filter(Boolean).join('\n')
  );
  await logActivity('CUSTOMER', 'ثبت فرم صندوق حمایت', `${kind} — ${fullName}`);

  return NextResponse.json({ ok: true, id: row.id });
}
