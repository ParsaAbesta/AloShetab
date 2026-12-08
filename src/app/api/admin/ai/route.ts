import { NextResponse } from 'next/server';
import { z } from 'zod';
import { isAdmin, unauthorized } from '@/lib/adminAuth';
import { adminAssistant } from '@/lib/ai/assistant';

export const dynamic = 'force-dynamic';

// ─── پیام ۲۷ (بازسازی): دستیار هوشمند پنل مدیریتی — آمار زنده + موتور قاعده‌محور/LLM

const schema = z.object({ question: z.string().trim().max(1000).default('') });

/** POST /api/admin/ai → { answer, engine } */
export async function POST(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
  try {
    const result = await adminAssistant(parsed.data.question);
    return NextResponse.json({ answer: result.answer, engine: result.engine });
  } catch (e) {
    return NextResponse.json({ error: 'AI_FAIL', message: e instanceof Error ? e.message : 'خطای دستیار' }, { status: 500 });
  }
}
