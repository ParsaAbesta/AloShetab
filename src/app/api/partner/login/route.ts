import { NextResponse } from 'next/server';
import { z } from 'zod';
import { loginPartner, logoutPartner, getPartnerSession, changePartnerPassword, partnerUnauthorized } from '@/lib/partnerAuth';
import { ensureBootstrap } from '@/lib/bootstrap';
import { logActivity } from '@/lib/reports';

export const dynamic = 'force-dynamic';

const schema = z.object({
  mobile: z.string().trim().min(4).max(20),
  password: z.string().min(1).max(100),
});

/** POST /api/partner/login — ورود همکار/معرف (موبایل یا کد معرف + رمز) */
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'INVALID_INPUT', message: 'موبایل/کد معرف و رمز عبور الزامی است' }, { status: 400 });
  }
  try {
    await ensureBootstrap();
    const session = await loginPartner(parsed.data.mobile, parsed.data.password);
    await logActivity('PARTNER', `ورود پنل همکار (${session.kind === 'HAMKAR' ? 'همکار' : session.kind === 'OWNER' ? 'مدیر' : 'معرف'})`, session.code);
    return NextResponse.json({ ok: true, code: session.code, kind: session.kind, fullName: session.fullName });
  } catch (err) {
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : 'خطای ورود' },
      { status: 401 }
    );
  }
}

/** GET — نشست فعلی */
export async function GET() {
  const s = await getPartnerSession();
  if (!s) return NextResponse.json({ logged: false });
  return NextResponse.json({ logged: true, code: s.code, kind: s.kind, fullName: s.fullName });
}

/** DELETE — خروج */
export async function DELETE() {
  await logoutPartner();
  return NextResponse.json({ ok: true });
}

/** PATCH — تغییر رمز (هر همکار/معرف فقط رمز خودش) */
export async function PATCH(req: Request) {
  const s = await getPartnerSession();
  if (!s) return partnerUnauthorized();
  const body = await req.json().catch(() => null);
  const schema2 = z.object({ newPassword: z.string().min(6).max(60) });
  const parsed = schema2.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'INVALID_INPUT', message: 'رمز جدید باید حداقل ۶ کاراکتر باشد' }, { status: 400 });
  }
  await changePartnerPassword(s.id, parsed.data.newPassword);
  await logActivity('PARTNER', `تغییر رمز پنل همکار — ${s.code}`);
  return NextResponse.json({ ok: true });
}
