import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

// ─── پیام ۲۷ (بازسازی): کاتالوگ قطعات برای «سفارش خرید قطعات» در جادوگر سفارش (مدل Part)
export async function GET() {
  try {
    const parts = await db.part.findMany({
      where: { active: true },
      orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }],
      select: {
        key: true, nameFa: true, nameEn: true, category: true,
        basePrice: true, icon: true,
      },
    });
    return NextResponse.json({ parts }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ parts: [] }, { status: 200, headers: { 'Cache-Control': 'no-store' } });
  }
}
