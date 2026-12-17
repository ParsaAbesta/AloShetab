import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { createPartner, partnerCodeValid } from '@/lib/partnerAuth';
import { ensureBootstrap } from '@/lib/bootstrap';
import { getSettings } from '@/lib/settings';
import { logActivity } from '@/lib/reports';
import { partnerReferralLink } from '@/lib/partner';

export const dynamic = 'force-dynamic';

const schema = z.object({
  kind: z.enum(['HAMKAR', 'MOAREF']),
  fullName: z.string().trim().min(3).max(120),
  mobile: z.string().trim().regex(/^09\d{9}$/, 'تلفن همراه باید ۱۱ رقم و با ۰۹ شروع شود'),
  nationalId: z.string().trim().regex(/^\d{10}$/).optional().nullable(),
  password: z.string().min(6).max(60),
  city: z.string().trim().max(60).optional().nullable(),
  field: z.string().trim().max(80).optional().nullable(),
});

/** POST /api/join — بخش جذب همکار: ثبت‌نام همکار (فنی) یا معرف + صدور کد معرف و QR */
export async function POST(req: Request) {
  await ensureBootstrap();
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'INVALID_INPUT', message: parsed.error.issues[0]?.message ?? 'اطلاعات ثبت‌نام ناقص است' }, { status: 400 });
  }
  const d = parsed.data;

  const dupMobile = await db.partner.findUnique({ where: { mobile: d.mobile }, select: { id: true } });
  if (dupMobile) {
    return NextResponse.json({ error: 'DUPLICATE', message: 'این شماره موبایل قبلاً ثبت شده است — وارد پنل همکار شوید' }, { status: 409 });
  }
  if (d.nationalId) {
    const dupNat = await db.partner.findUnique({ where: { nationalId: d.nationalId }, select: { id: true } });
    if (dupNat) {
      return NextResponse.json({ error: 'DUPLICATE', message: 'این کد ملی قبلاً ثبت شده است' }, { status: 409 });
    }
  }

  const created = await createPartner({
    kind: d.kind,
    fullName: d.fullName,
    mobile: d.mobile,
    nationalId: d.nationalId ?? null,
    password: d.password,
    city: d.city ?? null,
    field: d.field ?? null,
  });
  await logActivity('PARTNER', `ثبت‌نام جدید ${d.kind === 'HAMKAR' ? 'همکار فنی' : 'معرف'} — ${created.code}`, d.fullName);

  const origin = process.env.PUBLIC_BASE_URL || 'https://www.chizini.ir';
  const link = partnerReferralLink(created.code, origin);
  return NextResponse.json({
    ok: true,
    code: created.code,
    kind: d.kind,
    link,
    qrUrl: `/api/qr?text=${encodeURIComponent(link)}`,
    panelUrl: '/hamkar',
    rules: d.kind === 'HAMKAR'
      ? 'هر ۵٬۰۰۰٬۰۰۰٬۰۰۰ تومان خرید معرفی‌شده‌های شما → ۱۰٬۰۰۰٬۰۰۰ تومان پورسانت + تخفیف ۲۰۰٬۰۰۰ تومانی خرید اول معرفی‌شده‌ها + حق معرف ۵۰٪ سود خالص هر خرید'
      : 'هر ۱٬۰۰۰٬۰۰۰٬۰۰۰ تومان خرید معرفی‌شده‌های شما → ۱٬۰۰۰٬۰۰۰ تومان پورسانت + تخفیف ۲۰۰٬۰۰۰ تومانی خرید اول معرفی‌شده‌ها + حق معرف ۵۰٪ سود خالص هر خرید',
  });
}

/** GET /api/join?code=XXX — اعتبارسنجی کد معرف (برای لندینگ لینک معرف) */
export async function GET(req: Request) {
  await ensureBootstrap();
  const code = new URL(req.url).searchParams.get('code') ?? '';
  if (!code) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
  const v = await partnerCodeValid(code);
  if (!v.ok) return NextResponse.json({ ok: false }, { status: 404 });
  const s = await getSettings();
  return NextResponse.json({
    ok: true,
    code: code.toUpperCase(),
    kind: v.kind,
    name: v.name,
    owner: code.toUpperCase() === (s.OWNER_REFERRAL_CODE || 'CHIZINI-OWNER'),
  });
}
