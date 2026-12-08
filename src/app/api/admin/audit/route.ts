import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession, isAdmin, unauthorized } from '@/lib/adminAuth';
import { runAudit, checkFreezeEscalation, resolveFreeze } from '@/lib/audit';
import { getSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

// ─── پیام ۲۷ (بازسازی): حسابدار هوشمند — آرشیو حسابرسی، اجرای دستی، فرمان ادامهٔ عملیات
// محرمانگی: totalsJson/anomaliesJson حاوی جمع‌بندی‌هاست؛ سهم‌ها داخل بدنهٔ گزارش‌ها ماسک می‌شوند
// (مسیر admin/reports) و هرگز مستقیم به UI عمومی نمی‌روند.

/** GET /api/admin/audit → { reports, stats } */
export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  const [reports, s] = await Promise.all([
    db.auditReport.findMany({ orderBy: { createdAt: 'desc' }, take: 30 }),
    getSettings(),
  ]);
  return NextResponse.json({
    reports,
    stats: {
      operationsFrozen: s.OPERATIONS_FROZEN === 'true',
      frozenAt: s.FROZEN_AT || null,
    },
  });
}

/** POST — اجرای حسابرسی کامل (دستی) */
export async function POST() {
  if (!(await isAdmin())) return unauthorized();
  try {
    const result = await runAudit('ADMIN');
    return NextResponse.json({
      ok: true,
      reportId: result.reportId,
      anomalyCount: result.anomalyCount,
      status: result.status,
      frozen: result.frozen,
      dateShamsi: result.dateShamsi,
    });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : 'خطای حسابرسی' }, { status: 500 });
  }
}

/** PATCH — فرمان ادامهٔ عملیات (رفع توقف): مالک همیشه؛ ادمین فقط پس از ۳ ساعت (اسکِیلِیشن) */
export async function PATCH() {
  const session = await getSession();
  if (!(await isAdmin())) return unauthorized();
  await checkFreezeEscalation();
  if (session.role !== 'OWNER') {
    // گارد زمانی ادمین داخل resolveFreeze هم اعمال می‌شود — اینجا پیام واضح می‌دهیم
    const s = await getSettings();
    const frozenAt = s.FROZEN_AT ? new Date(s.FROZEN_AT) : null;
    const threeHours = frozenAt ? Date.now() - frozenAt.getTime() >= 3 * 60 * 60 * 1000 : true;
    if (!threeHours) {
      return NextResponse.json(
        { error: 'ADMIN_WAIT', message: 'تأیید ادمین تا ۳ ساعت پس از توقف مجاز نیست — تأیید مالک لازم است' },
        { status: 403 }
      );
    }
  }
  try {
    await resolveFreeze(session.role, session.displayName || session.username);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: 'RESUME_FAIL', message: e instanceof Error ? e.message : 'خطا' }, { status: 400 });
  }
}
