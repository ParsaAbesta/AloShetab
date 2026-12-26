import { NextResponse } from 'next/server';
import { z } from 'zod';
import { computeQuote } from '@/lib/pricing';

export const dynamic = 'force-dynamic';

const schema = z.object({
  items: z.array(z.object({
    key: z.string().trim().min(2).max(80),
    qty: z.number().int().min(1).max(99),
    detailIds: z.array(z.string().max(40)).max(30).optional(),
  })).min(1).max(20),
  mode: z.enum(['ONSITE', 'REMOTE']),
  referralCode: z.string().trim().regex(/^\d{10}$/).optional().nullable(),
  customerNationalId: z.string().trim().regex(/^\d{10}$/).optional().nullable(),
  applyReferralDiscount: z.boolean().optional(),
  care: z.boolean().optional(), // چیزینی کر اختیاری — پلن ۲٫۱
  customerMobile: z.string().trim().regex(/^09\d{9}$/).optional().nullable(),
});

/** POST /api/quote — پیش‌فاکتور زندهٔ جادوگر سفارش (بدون ثبت) — پیام ۲۷ بازسازی
 *  اعتبارسنجی معرف سمت سرور: معرف باید ثبت باشد؛ مشتری ≠ معرف؛ تخفیف فقط فاکتور اول.
 *  محرمانگی: هیچ سهم مالی در پاسخ نمی‌آید (تصمیم ۷ مالک). */
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'INVALID_INPUT', message: 'دادهٔ نامعتبر' }, { status: 400 });
  }
  try {
    const result = await computeQuote({
      items: parsed.data.items,
      mode: parsed.data.mode,
      referralCode: parsed.data.referralCode,
      customerNationalId: parsed.data.customerNationalId,
      applyReferralDiscount: parsed.data.applyReferralDiscount ?? true,
      care: parsed.data.care ?? false,
      customerMobile: parsed.data.customerMobile ?? null,
    });
    return NextResponse.json({ quote: result.quote, referral: result.referral, loyalty: result.loyalty });
  } catch (e) {
    return NextResponse.json({ error: 'QUOTE_FAIL', message: e instanceof Error ? e.message : 'خطای محاسبهٔ قیمت' }, { status: 500 });
  }
}
