import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { isAdmin, unauthorized } from '@/lib/adminAuth';
import { logActivity } from '@/lib/reports';

export const dynamic = 'force-dynamic';

// ─── پیام ۲۷ (بازسازی): انبارها و مراجع قیمت — راه‌های ارتباطی، تأیید فعال بودن، لیست تازه
const KIND_FA: Record<string, string> = {
  COMPUTER: 'کامپیوتر', APPLIANCE: 'لوازم خانگی', MARKETPLACE: 'بازارگاه آنلاین',
  SERVICES: 'خدمات', PRICE_AGGREGATOR: 'مرجع مقایسه قیمت', GOODS: 'کالا',
};

/** GET /api/admin/warehouses → { warehouses } (+ شمار کالاهای هر انبار) */
export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  const warehouses = await db.warehouse.findMany({
    orderBy: [{ kind: 'asc' }, { nameFa: 'asc' }],
    include: { _count: { select: { products: true } } },
  });
  return NextResponse.json({
    warehouses: warehouses.map((w) => ({
      id: w.id, key: w.key, nameFa: w.nameFa, nameEn: w.nameEn, kind: w.kind,
      kindFa: KIND_FA[w.kind] ?? w.kind,
      website: w.website, phone: w.phone, address: w.address, city: w.city,
      linkTemplate: w.linkTemplate, active: w.active, priceListFresh: w.priceListFresh,
      verified: w.verified, verifiedAt: w.verifiedAt, notes: w.notes,
      _count: w._count,
    })),
  });
}

const upsertSchema = z.object({
  action: z.literal('upsert'),
  key: z.string().trim().min(2).max(60),
  nameFa: z.string().trim().min(2).max(120),
  nameEn: z.string().trim().max(120).default(''),
  kind: z.enum(['COMPUTER', 'APPLIANCE', 'MARKETPLACE', 'SERVICES', 'PRICE_AGGREGATOR', 'GOODS']).default('GOODS'),
  website: z.string().trim().max(200).optional().nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  address: z.string().trim().max(400).optional().nullable(),
  city: z.string().trim().max(60).default('تهران'),
  linkTemplate: z.string().trim().max(300).optional().nullable(),
  active: z.boolean().default(true),
  priceListFresh: z.boolean().default(true),
  verified: z.boolean().default(false),
  notes: z.string().trim().max(400).optional().nullable(),
});

const patchSchema = z.object({
  action: z.literal('patch'),
  id: z.string().trim().min(1),
  active: z.boolean().optional(),
  verified: z.boolean().optional(),
  priceListFresh: z.boolean().optional(),
  phone: z.string().trim().max(40).optional().nullable(),
  website: z.string().trim().max(200).optional().nullable(),
  address: z.string().trim().max(400).optional().nullable(),
  linkTemplate: z.string().trim().max(300).optional().nullable(),
  notes: z.string().trim().max(400).optional().nullable(),
});

/** POST — ثبت/ویرایش انبار یا تغییر پرچم‌های تأیید/فعال بودن */
export async function POST(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const body = await req.json().catch(() => null);

  const up = upsertSchema.safeParse(body);
  if (up.success) {
    const { action: _a, ...d } = up.data;
    const wh = await db.warehouse.upsert({
      where: { key: d.key },
      update: d,
      create: { ...d, verifiedAt: d.verified ? new Date() : null },
    });
    await logActivity('ADMIN', `ثبت/بروزرسانی انبار ${wh.nameFa}`);
    return NextResponse.json({ ok: true, warehouse: wh });
  }

  const patch = patchSchema.safeParse(body);
  if (patch.success) {
    const { id, action: _action, ...data } = patch.data;
    const p: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(data)) if (v !== undefined) p[k] = v;
    if (patch.data.verified) p.verifiedAt = new Date();
    const wh = await db.warehouse.update({ where: { id }, data: p });
    await logActivity('ADMIN', `بروزرسانی انبار ${wh.nameFa}`);
    return NextResponse.json({ ok: true, warehouse: wh });
  }

  return NextResponse.json({ error: 'INVALID_ACTION', message: 'عملیات نامعتبر است' }, { status: 400 });
}
