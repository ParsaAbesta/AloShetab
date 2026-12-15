import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getPartnerSession, partnerUnauthorized } from '@/lib/partnerAuth';
import { getSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

const schema = z.object({
  amount: z.number().int().min(100000).max(2_000_000_000),
  cardNo: z.string().trim().regex(/^\d{16}$/, 'شماره کارت ۱۶ رقمی برای واریز الزامی است'),
  holder: z.string().trim().min(3).max(80),
});

/** POST /api/partner/withdraw — درخواست برداشت از کیف پول → ثبت پیام به ادمین + تراکنش */
export async function POST(req: Request) {
  const s = await getPartnerSession();
  if (!s) return partnerUnauthorized();
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'INVALID_INPUT', message: parsed.error.issues[0]?.message ?? 'درخواست برداشت نامعتبر است' }, { status: 400 });
  }
  const partner = await db.partner.findUnique({ where: { id: s.id } });
  if (!partner) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  if (parsed.data.amount > partner.balance) {
    return NextResponse.json({ error: 'INSUFFICIENT', message: 'مبلغ درخواست بیشتر از موجودی کیف پول است' }, { status: 400 });
  }
  const sSet = await getSettings();
  await db.$transaction([
    db.partnerTxn.create({
      data: {
        partnerId: s.id,
        kind: 'WITHDRAW_REQ',
        amount: -parsed.data.amount,
        note: `درخواست برداشت به کارت ${parsed.data.cardNo} به نام ${parsed.data.holder} — در انتظار تائید ادمین`,
      },
    }),
    db.partnerMessage.create({
      data: {
        partnerId: s.id,
        fromSide: 'PARTNER',
        subject: `درخواست برداشت ${parsed.data.amount.toLocaleString('fa-IR')} تومان`,
        body: `مبلغ: ${parsed.data.amount.toLocaleString('fa-IR')} تومان\nکارت: ${parsed.data.cardNo}\nبه نام: ${parsed.data.holder}\nموجودی فعلی: ${partner.balance.toLocaleString('fa-IR')} تومان`,
      },
    }),
  ]);
  return NextResponse.json({
    ok: true,
    message: 'درخواست برداشت ثبت شد و برای تائید ادمین ارسال گردید. پس از واریز، موجودی کیف پول به‌روزرسانی می‌شود.',
    supportNote: sSet.PARTNER_WALLET_NOTE ?? '',
  });
}
