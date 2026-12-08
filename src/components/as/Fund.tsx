'use client';

// ─── پیام ۲۷ (بازسازی): Fund — صندوق حمایت و مشارکت هلدینگ الوشتاب (POST /api/fund)
// دو مسیر: درخواست حمایت (SUPPORT) و اعلام مشارکت (CONTRIBUTE) — مدل FundRequest
import { useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { HandHeart, Send, Loader2, BadgeCheck } from 'lucide-react';
import { useAs } from './store';
import { t } from './i18n';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

const CATEGORIES = [
  { v: 'FINANCIAL', key: 'catFinancial' },
  { v: 'NON_FINANCIAL', key: 'catNonFinancial' },
  { v: 'SERVICE', key: 'catService' },
];

const GOALS = ['fundGoal1', 'fundGoal2', 'fundGoal3', 'fundGoal4'] as const;

export default function Fund() {
  const { lang } = useAs();
  const fa = lang === 'fa';
  const [kind, setKind] = useState<'SUPPORT' | 'CONTRIBUTE'>('SUPPORT');
  const [form, setForm] = useState({ fullName: '', mobile: '', category: 'FINANCIAL', amount: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit() {
    if (form.fullName.trim().length < 3 || !/^09\d{9}$/.test(form.mobile.trim()) || form.message.trim().length < 10) {
      toast.error(t('errField', lang));
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/fund', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind,
          fullName: form.fullName.trim(),
          mobile: form.mobile.trim(),
          category: form.category,
          amount: form.amount.trim() ? parseInt(form.amount.replace(/\D/g, ''), 10) : null,
          message: form.message.trim(),
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.message ?? t('errGeneric', lang));
      toast.success(t('fundDone', lang));
      setDone(true);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('errGeneric', lang));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-3 pb-16 pt-4 sm:px-4">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="mt-2">
          <CardContent className="p-4 sm:p-6 space-y-4">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-600 dark:text-rose-400">
                <HandHeart className="h-6 w-6" />
              </span>
              <div>
                <h1 className="text-lg sm:text-xl font-extrabold">{t('fundTitle', lang)}</h1>
                <p className="mt-0.5 text-xs text-muted-foreground leading-5">{t('fundSub', lang)}</p>
              </div>
            </div>

            {/* اهداف صندوق */}
            <div className="rounded-xl border border-primary/25 bg-primary/[0.04] p-3">
              <p className="mb-2 text-sm font-extrabold text-primary">{t('fundGoalsTitle', lang)}</p>
              <ul className="space-y-1 text-xs leading-6 text-muted-foreground">
                {GOALS.map((g) => (
                  <li key={g} className="flex gap-1.5">
                    <span className="text-primary">•</span>
                    {t(g, lang)}
                  </li>
                ))}
              </ul>
            </div>

            {done ? (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm font-semibold leading-7 text-emerald-700 dark:text-emerald-400">
                <BadgeCheck className="mb-1 h-5 w-5" />
                <p>{t('fundDone', lang)}</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* انتخاب مسیر */}
                <div className="grid gap-2 sm:grid-cols-2">
                  <button
                    onClick={() => setKind('SUPPORT')}
                    className={cn('rounded-xl border p-3 text-start transition-colors', kind === 'SUPPORT' ? 'border-primary bg-primary/5' : 'hover:bg-secondary/60')}
                  >
                    <span className="block text-sm font-bold">{t('fundSupportTitle', lang)}</span>
                    <span className="mt-0.5 block text-[11px] leading-5 text-muted-foreground">{t('fundSupportDesc', lang)}</span>
                  </button>
                  <button
                    onClick={() => setKind('CONTRIBUTE')}
                    className={cn('rounded-xl border p-3 text-start transition-colors', kind === 'CONTRIBUTE' ? 'border-primary bg-primary/5' : 'hover:bg-secondary/60')}
                  >
                    <span className="block text-sm font-bold">{t('fundContributeTitle', lang)}</span>
                    <span className="mt-0.5 block text-[11px] leading-5 text-muted-foreground">{t('fundContributeDesc', lang)}</span>
                  </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>{t('fullName', lang)} *</Label>
                    <Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t('mobile', lang)} *</Label>
                    <Input dir="ltr" className="ltr-num text-start" inputMode="tel" maxLength={11} placeholder="09xxxxxxxxx" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value.replace(/\D/g, '') })} />
                  </div>
                  {kind === 'CONTRIBUTE' ? (
                    <>
                      <div className="space-y-1.5">
                        <Label>{t('fundCategory', lang)}</Label>
                        <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {CATEGORIES.map((c) => (
                              <SelectItem key={c.v} value={c.v}>{t(c.key as 'catFinancial', lang)}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label>{t('fundAmount', lang)}</Label>
                        <Input dir="ltr" className="ltr-num text-start" inputMode="numeric" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value.replace(/\D/g, '') })} />
                      </div>
                    </>
                  ) : null}
                </div>
                <div className="space-y-1.5">
                  <Label>{t('fundMessage', lang)} *</Label>
                  <Textarea rows={3} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
                </div>
                <Button className="w-full gap-2 font-bold" onClick={submit} disabled={busy}>
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {t(kind === 'SUPPORT' ? 'fundSubmitSupport' : 'fundSubmitContribute', lang)}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
