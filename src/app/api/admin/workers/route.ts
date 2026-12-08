import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { isAdmin, unauthorized } from '@/lib/adminAuth';
import { queueReport, logActivity } from '@/lib/reports';
import { formatJalaliTime } from '@/lib/jalali';

export const dynamic = 'force-dynamic';

// ─── پیام ۲۷ (بازسازی): مدیریت همکاران — تأیید/رد درخواست جذب + سطح و امتیاز

/** GET /api/admin/workers?status=… */
export async function GET(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const status = new URL(req.url).searchParams.get('status') ?? '';
  const workers = await db.worker.findMany({
    where: status && status !== 'ALL' ? { status } : {},
    orderBy: { createdAt: 'desc' },
    take: 150,
  });
  return NextResponse.json({ workers });
}

const patchSchema = z.object({
  id: z.string().trim().min(5),
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional(),
  level: z.enum(['BRONZE', 'SILVER', 'GOLD']).optional(),
  points: z.number().int().min(0).max(100000).optional(),
});

/** PATCH — تغییر وضعیت/سطح/امتیاز همکار */
export async function PATCH(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
  const { id, status, level, points } = parsed.data;

  const w = await db.worker.findUnique({ where: { id } });
  if (!w) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });

  const data: { status?: string; level?: string; points?: number } = {};
  if (status) data.status = status;
  if (level) data.level = level;
  if (points !== undefined) data.points = points;
  const updated = await db.worker.update({ where: { id }, data });

  if (status) {
    await queueReport(
      'WORKER',
      status === 'APPROVED' ? `همکاری ${w.fullName} تأیید شد` : status === 'REJECTED' ? `درخواست همکاری ${w.fullName} رد شد` : `وضعیت ${w.fullName} به در انتظار برگشت`,
      [
        `نام: ${w.fullName} | کد ملی: ${w.nationalId} | موبایل: ${w.mobile}`,
        `شهر: ${w.city} | رشته: ${w.field}`,
        status === 'APPROVED' ? 'پس از تأیید، در تسویهٔ سفارش‌ها به‌عنوان مجری قابل انتخاب است.' : '',
        `زمان: ${formatJalaliTime(new Date())}`,
      ].filter(Boolean).join('\n')
    );
    await logActivity('ADMIN', `${status === 'APPROVED' ? 'تأیید' : status === 'REJECTED' ? 'رد' : 'بروزرسانی'} همکار ${w.fullName}`);
  }
  return NextResponse.json({ ok: true, worker: { id: updated.id, status: updated.status, level: updated.level, points: updated.points } });
}
