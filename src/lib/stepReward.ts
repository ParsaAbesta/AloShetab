// ─── پاداش پلهای مشتری — پلن مالی ۲٫۱ (پیام ۴۱) ─────────────────────────────
// هر بار مجموع خرید تجمعی مشتری ۳٬۰۰۰٬۰۰۰٬۰۰۰ تومان بالا برود، علاوه بر تخفیف
// سطح، ۳۰٬۰۰۰٬۰۰۰ تومان اعتبار کیف پولی هدیه می‌گیرد (≈۱٪ — قابل مصرف در هر دو
// میز). واریز پاداش حداکثر تا ۷۲ ساعت پس از عبور از آستانه است.
//
// پیاده‌سازی بدون تغییر اسکیما: دفتر پاداش در جدول Setting با کلید
// STEP_REWARD_LEDGER نگه‌داری می‌شود (JSON — آرایهٔ رکوردهای اعطا). عبور از آستانه
// در لحظهٔ تسویهٔ خدمات/تحویل کالا سمت سرور بررسی می‌شود؛ رکورد «در انتظار واریز»
// ثبت و در گزارش ایمنی مالک اعلام می‌شود (واریز واقعی دستمحور، ≤۷۲ ساعت).
import { db } from '@/lib/db';
import { getSettings, setSetting } from '@/lib/settings';
import { loyaltySpend } from '@/lib/loyalty';
import { queueReport, logActivity } from '@/lib/reports';

export interface StepRewardEntry {
  mobile: string;
  nationalId?: string;
  milestone: number; // چندمین پله (۱، ۲، …)
  amount: number; // ۳۰٬۰۰۰٬۰۰۰ تومان
  spendAtTrigger: number;
  dueAt: string; // مهلت ۷۲ ساعت (ISO)
  createdAt: string;
}

const LEDGER_KEY = 'STEP_REWARD_LEDGER';

function readLedger(raw: string | undefined): StepRewardEntry[] {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw) as StepRewardEntry[];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export async function writeLedger(entries: StepRewardEntry[]): Promise<void> {
  await setSetting(LEDGER_KEY, JSON.stringify(entries));
}

export async function readStepLedger(): Promise<StepRewardEntry[]> {
  const s = await getSettings();
  return readLedger(s[LEDGER_KEY]);
}

/** بررسی عبور از پلهٔ پاداش — پس از هر تسویهٔ قطعی (خدمات) یا تحویل کالا صدا زده می‌شود */
export async function checkStepReward(p: { mobile?: string | null; nationalId?: string | null }): Promise<void> {
  if (!p.mobile && !p.nationalId) return;
  const s = await getSettings();
  const every = Math.max(parseInt(s.STEP_REWARD_EVERY || '3000000000', 10) || 3000000000, 1);
  const amount = Math.max(parseInt(s.STEP_REWARD_AMOUNT || '30000000', 10) || 0, 0);
  if (amount <= 0) return;

  const spend = await loyaltySpend({ mobile: p.mobile, nationalId: p.nationalId });
  const milestone = Math.floor(spend / every); // چندمین پله کامل شده است
  if (milestone <= 0) return;

  const ledger = readLedger(s[LEDGER_KEY]);
  const identity = (p.mobile ?? '').trim() || (p.nationalId ?? '').trim();
  const already = ledger.filter((e) => e.mobile === identity && e.milestone <= milestone).length;
  if (already >= milestone) return; // این پله قبلاً ثبت شده است

  const entry: StepRewardEntry = {
    mobile: identity,
    nationalId: p.nationalId ?? undefined,
    milestone,
    amount,
    spendAtTrigger: spend,
    dueAt: new Date(Date.now() + 72 * 3600 * 1000).toISOString(),
    createdAt: new Date().toISOString(),
  };
  await writeLedger([...ledger, entry]);
  await queueReport(
    'REFERRAL',
    `⚡ پاداش پلهای ${milestone}×${every.toLocaleString('fa-IR')} تومان برای مشتری ${identity} فعال شد`,
    [
      `جمع خرید تجمعی: ${spend.toLocaleString('fa-IR')} تومان — پلهٔ ${milestone}`,
      `اعتبار هدیه: ${amount.toLocaleString('fa-IR')} تومان (≈۱٪)`,
      `مهلت واریز: ۷۲ ساعت (تا ${entry.dueAt}) — به حساب مقصد ادمین/مدیر`,
    ].join('\n')
  );
  await logActivity('SYSTEM', `پاداش پلهای مشتری ${identity} — پلهٔ ${milestone}`, `${amount} تومان اعتبار کیف پولی`);
}
