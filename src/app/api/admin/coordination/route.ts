import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getSession, isAdmin, unauthorized, forbidden } from '@/lib/adminAuth';
import { getSettings, setSetting } from '@/lib/settings';
import { logActivity } from '@/lib/reports';

export const dynamic = 'force-dynamic';

// ─── پیام ۲۷ (بازسازی): هماهنگی‌ها — ثبت دستی ادمین، تأیید مالک/ادمین، انتقال به اتوماسیون
// قاعدهٔ پیام ۱۱: تا فعال‌شدن اتوماسیون از سوی مالک، همهٔ امور دستی است؛
// انتقال وقتی مجاز است که مالک فعال کرده باشد و (مالک تأیید کرده باشد یا ادمین تأیید کرده باشد).

/** GET /api/admin/coordination?view=MANUAL|AUTOMATION → { logs, automationEnabled } */
export async function GET(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const view = new URL(req.url).searchParams.get('view') === 'AUTOMATION' ? 'AUTOMATION' : 'MANUAL';
  const s = await getSettings();
  const logs = await db.coordinationLog.findMany({
    where: { movedToAutomation: view === 'AUTOMATION' },
    orderBy: { createdAt: 'desc' },
    take: 120,
  });
  return NextResponse.json({ logs, automationEnabled: s.AUTOMATION_ENABLED === 'true' });
}

const postSchema = z.object({
  kind: z.enum(['CALL', 'SCHEDULE', 'PAYMENT', 'OTHER']).default('CALL'),
  orderId: z.string().trim().optional().nullable(),
  productOrderId: z.string().trim().optional().nullable(),
  summary: z.string().trim().min(3).max(1000),
});

/** POST — ثبت هماهنگی دستی */
export async function POST(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const parsed = postSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT', message: 'خلاصهٔ هماهنگی الزامی است' }, { status: 400 });
  const session = (await getSession())!;
  const log = await db.coordinationLog.create({
    data: {
      kind: parsed.data.kind,
      orderId: parsed.data.orderId || null,
      productOrderId: parsed.data.productOrderId || null,
      summary: parsed.data.summary,
      handledBy: session.displayName || session.username,
      manual: true,
      eligible: true,
    },
  });
  await logActivity('ADMIN', 'ثبت هماهنگی دستی', parsed.data.summary.slice(0, 120));
  return NextResponse.json({ ok: true, id: log.id });
}

const patchSchema = z.object({
  id: z.string().trim().optional(),
  ownerApproved: z.boolean().optional(),
  adminApproved: z.boolean().optional(),
  move: z.boolean().optional(),
  action: z.literal('toggle-automation').optional(),
});

/** PATCH — تأیید مالک/ادمین، انتقال به اتوماسیون، کلید اتوماسیون (فقط مالک) */
export async function PATCH(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const session = (await getSession())!;
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
  const { id, ownerApproved, adminApproved, move, action } = parsed.data;

  // کلید اتوماسیون — فقط مالک
  if (action === 'toggle-automation') {
    if (session.role !== 'OWNER') return forbidden();
    const s = await getSettings();
    const next = s.AUTOMATION_ENABLED === 'true' ? 'false' : 'true';
    await setSetting('AUTOMATION_ENABLED', next);
    await logActivity('ADMIN', `اتوماسیون ${next === 'true' ? 'فعال' : 'غیرفعال'} شد`, 'فقط مالک');
    return NextResponse.json({ ok: true, automationEnabled: next === 'true' });
  }

  if (!id) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
  const log = await db.coordinationLog.findUnique({ where: { id } });
  if (!log) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });

  const data: { ownerApproved?: boolean; adminApproved?: boolean; movedToAutomation?: boolean; movedAt?: Date } = {};
  if (ownerApproved) data.ownerApproved = true;
  if (adminApproved) data.adminApproved = true;

  if (move) {
    const s = await getSettings();
    const autoOn = s.AUTOMATION_ENABLED === 'true';
    const approved = log.ownerApproved || log.adminApproved || ownerApproved || adminApproved;
    if (!autoOn || !approved) {
      return NextResponse.json(
        { error: 'NOT_ELIGIBLE', message: 'انتقال به اتوماسیون نیازمند فعال‌بودن اتوماسیون (مالک) و حداقل یک تأیید است' },
        { status: 400 }
      );
    }
    data.movedToAutomation = true;
    data.movedAt = new Date();
  }

  await db.coordinationLog.update({ where: { id }, data });
  await logActivity('ADMIN', 'بروزرسانی هماهنگی', move ? 'انتقال به اتوماسیون' : 'تأیید ثبت شد');
  return NextResponse.json({ ok: true });
}

/** DELETE — حذف ثبت اشتباه (ادمین) */
export async function DELETE(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const id = new URL(req.url).searchParams.get('id') ?? '';
  if (!id) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
  await db.coordinationLog.delete({ where: { id } }).catch(() => {});
  return NextResponse.json({ ok: true });
}
