import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { isAdmin, unauthorized } from '@/lib/adminAuth';
import { generateDailyReport, applyDailyReport } from '@/lib/inventory';
import { logActivity } from '@/lib/reports';

export const dynamic = 'force-dynamic';

// ─── پیام ۲۷ (بازسازی): گزارش روزانهٔ قیمت — تولید / تأیید و لحاظ / رد

/** GET /api/admin/daily-prices → { reports } */
export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  const reports = await db.dailyPriceReport.findMany({ orderBy: { createdAt: 'desc' }, take: 60 });
  return NextResponse.json({ reports });
}

const postSchema = z.object({
  action: z.enum(['generate', 'approve', 'reject']),
  reportId: z.string().trim().optional(),
});

/** POST — generate (تولید امروز) | approve (تأیید و لحاظ قیمت‌ها) | reject */
export async function POST(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const parsed = postSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
  const { action, reportId } = parsed.data;

  if (action === 'generate') {
    const result = await generateDailyReport('ADMIN');
    if (result.skipped) {
      return NextResponse.json({ ok: true, skipped: true, message: 'گزارش امروز قبلاً تولید شده است', reportId: result.reportId });
    }
    return NextResponse.json({ ok: true, reportId: result.reportId, itemCount: result.itemCount });
  }

  if (!reportId) return NextResponse.json({ error: 'INVALID_INPUT', message: 'شناسهٔ گزارش الزامی است' }, { status: 400 });
  const report = await db.dailyPriceReport.findUnique({ where: { id: reportId } });
  if (!report) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });

  if (action === 'approve') {
    if (report.status !== 'PENDING') {
      return NextResponse.json({ error: 'NOT_PENDING', message: 'این گزارش قبلاً بررسی شده است' }, { status: 409 });
    }
    const applied = await applyDailyReport(reportId);
    return NextResponse.json({ ok: true, applied });
  }

  // reject
  if (report.status !== 'PENDING') {
    return NextResponse.json({ error: 'NOT_PENDING', message: 'این گزارش قبلاً بررسی شده است' }, { status: 409 });
  }
  await db.dailyPriceReport.update({ where: { id: reportId }, data: { status: 'REJECTED', approvedBy: 'ADMIN', approvedAt: new Date() } });
  await logActivity('ADMIN', 'رد گزارش روزانهٔ قیمت', report.dateShamsi);
  return NextResponse.json({ ok: true });
}
