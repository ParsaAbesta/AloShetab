import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** موقت — تشخیص خطاهای گذرای اتصال (حذف پس از ریشه‌یابی) */
export async function GET() {
  const steps: Array<{ step: string; ms?: number; err?: string; name?: string; code?: string; stack?: string }> = [];
  const step = (label: string, fn: () => Promise<unknown>) => async () => {
    const t0 = Date.now();
    try {
      await fn();
      steps.push({ step: label, ms: Date.now() - t0 });
    } catch (e) {
      const err = e as { message?: string; name?: string; code?: string; stack?: string };
      steps.push({ step: label, err: String(err?.message ?? e).slice(0, 300), name: err?.name, code: err?.code, stack: String(err?.stack ?? '').slice(0, 400) });
      throw e;
    }
  };
  try {
    await step('raw1', () => db.$queryRaw`SELECT 1`)();
    await step('settings', () => db.setting.findMany({ take: 1 }))();
    await step('count-services', () => db.service.count({ where: { active: true } }))();
    return NextResponse.json({ ok: true, steps }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ ok: false, steps }, { status: 200, headers: { 'Cache-Control': 'no-store' } });
  }
}
