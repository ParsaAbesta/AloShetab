'use client';

// ─── پیام ۲۷ (بازسازی): Invest — فرم جذب سرمایه‌گذار هلدینگ الوشتاب (POST /api/invest)
import { useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { TrendingUp, Send, Loader2, BadgeCheck } from 'lucide-react';
import { useAs } from './store';
import { t } from './i18n';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const RANGES = [
  { v: 'UNDER_50M', key: 'amountOpt1' },
  { v: 'M_50_200', key: 'amountOpt2' },
  { v: 'M_200_1B', key: 'amountOpt3' },
  { v: 'OVER_1B', key: 'amountOpt4' },
];

export default function Invest() {
  const { lang } = useAs();
  const fa = lang === 'fa';
  const [form, setForm] = useState({ fullName: '', mobile: '', nationalId: '', message: '' });
  const [range, setRange] = useState('M_50_200');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit() {
    if (form.fullName.trim().length < 3 || !/^09\d{9}$/.test(form.mobile.trim())) {
      toast.error(t('errField', lang));
      return;
    }
    if (form.nationalId.trim() && !/^\d{10}$/.test(form.nationalId.trim())) {
      toast.error(fa ? 'کد ملی باید ۱۰ رقم باشد' : 'National ID must be 10 digits');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/invest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: form.fullName.trim(),
          mobile: form.mobile.trim(),
          nationalId: form.nationalId.trim() || null,
          amountRange: range,
          message: form.message.trim() || null,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.message ?? t('errGeneric', lang));
      toast.success(t('invDone', lang));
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
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                <TrendingUp className="h-6 w-6" />
              </span>
              <div>
                <h1 className="text-lg sm:text-xl font-extrabold">{t('invTitle', lang)}</h1>
                <p className="mt-0.5 text-xs text-muted-foreground leading-5">{t('invSub', lang)}</p>
              </div>
            </div>

            {done ? (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm font-semibold leading-7 text-emerald-700 dark:text-emerald-400">
                <BadgeCheck className="mb-1 h-5 w-5" />
                <p>{t('invDone', lang)}</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>{t('fullName', lang)} *</Label>
                    <Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t('mobile', lang)} *</Label>
                    <Input dir="ltr" className="ltr-num text-start" inputMode="tel" maxLength={11} placeholder="09xxxxxxxxx" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value.replace(/\D/g, '') })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t('nationalId', lang)}</Label>
                    <Input dir="ltr" className="ltr-num text-start" inputMode="numeric" maxLength={10} value={form.nationalId} onChange={(e) => setForm({ ...form, nationalId: e.target.value.replace(/\D/g, '') })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t('invAmount', lang)} *</Label>
                    <Select value={range} onValueChange={setRange}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {RANGES.map((r) => (
                          <SelectItem key={r.v} value={r.v}>{t(r.key as 'amountOpt1', lang)}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>{t('message', lang)}</Label>
                  <Textarea rows={3} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder={fa ? 'زمینهٔ همکاری، تجربه و انتظار شما…' : 'Your background and expectations…'} />
                </div>
                <Button className="w-full gap-2 font-bold" onClick={submit} disabled={busy}>
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {t('invSubmit', lang)}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
