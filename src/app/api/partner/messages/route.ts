import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getPartnerSession, partnerUnauthorized } from '@/lib/partnerAuth';

export const dynamic = 'force-dynamic';

/** GET /api/partner/messages — پیام‌ها و گزارش‌های ردوبدل همکار/معرف با پشتیبانی */
export async function GET() {
  const s = await getPartnerSession();
  if (!s) return partnerUnauthorized();
  const msgs = await db.partnerMessage.findMany({
    where: { partnerId: s.id },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  // خواندن پیام‌های ادمین — علامت‌گذاری
  await db.partnerMessage.updateMany({ where: { partnerId: s.id, fromSide: 'ADMIN', read: false }, data: { read: true } });
  return NextResponse.json({ ok: true, messages: msgs });
}

const postSchema = z.object({
  subject: z.string().trim().min(2).max(120),
  body: z.string().trim().min(2).max(4000),
  kind: z.enum(['MESSAGE', 'REPORT']).default('MESSAGE'),
});

/** POST — ارسال پیام/گزارش به پشتیبانی چیزی‌نی */
export async function POST(req: Request) {
  const s = await getPartnerSession();
  if (!s) return partnerUnauthorized();
  const parsed = postSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'INVALID_INPUT', message: 'موضوع و متن پیام الزامی است' }, { status: 400 });
  }
  const msg = await db.partnerMessage.create({
    data: {
      partnerId: s.id,
      fromSide: 'PARTNER',
      subject: parsed.data.kind === 'REPORT' ? `گزارش: ${parsed.data.subject}` : parsed.data.subject,
      body: parsed.data.body,
    },
  });
  return NextResponse.json({ ok: true, id: msg.id });
}
