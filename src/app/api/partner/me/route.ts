import { NextResponse } from 'next/server';
import { getPartnerSession, partnerUnauthorized } from '@/lib/partnerAuth';
import { partnerDashboard, partnerReferralLink } from '@/lib/partner';
import { ensureBootstrap } from '@/lib/bootstrap';

export const dynamic = 'force-dynamic';

/** GET /api/partner/me — داشبورد همکار/معرف: کیف پول، پورسانت، لینک معرف، تراکنش‌ها */
export async function GET() {
  const s = await getPartnerSession();
  if (!s) return partnerUnauthorized();
  await ensureBootstrap();
  const d = await partnerDashboard(s.id, s.code, s.kind);
  const origin = process.env.PUBLIC_BASE_URL || 'https://www.chizini.ir';
  return NextResponse.json({
    ok: true,
    ...d,
    link: partnerReferralLink(d.partner.code, origin),
    qrUrl: `/api/qr?text=${encodeURIComponent(partnerReferralLink(d.partner.code, origin))}`,
    ownerCodeHint: s.kind === 'OWNER' ? 'این کد، OwnerCode مدیر است — لینک معرف مدیر همین لینک بالاست.' : null,
  });
}
