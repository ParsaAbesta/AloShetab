'use client';

// ─── پیام ۲۷ (بازسازی): Track — پیگیری سفارش با کد رهگیری + موبایل؛ خط زمانی؛ رضایت مشتری (۵+۵)
// سفارش خدمات (CN-…) و سفارش کالا (CNP-…) — کدهای قدیمی AS-/ASP- هم پذیرفته می‌شوند.
import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { CheckCircle2, Clock, Loader2, Package, Search, Star, ShieldCheck, CreditCard } from 'lucide-react';
import { useAs } from './store';
import { t } from './i18n';
import { money, moneyLabel, faDigits } from './util';
import GatewayDialog from './Gateway';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';

const STATUS_KEYS: Record<string, string> = {
  PENDING_PAYMENT: 'stPENDING_PAYMENT',
  EXPERT_REVIEW: 'stEXPERT_REVIEW',
  PAID: 'stPAID',
  SCHEDULED: 'stSCHEDULED',
  IN_PROGRESS: 'stIN_PROGRESS',
  DONE: 'stDONE',
  CANCELLED: 'stCANCELLED',
};

interface TrackEvent {
  id: string;
  status: string;
  noteFa: string;
  noteEn: string;
  createdAt: string;
}

interface TrackData {
  kind: 'SERVICE' | 'PRODUCT';
  code: string;
  status: string;
  total: number;
  createdAt: string;
  paidAt: string | null;
  doneAt: string | null;
  needsExpertise?: boolean;
  items?: { name: string; qty: number }[];
  productName?: string;
  leadTimeDays?: string;
  events: TrackEvent[];
  rating: { skill: number; ethics: number; comment: string | null } | null;
}

export default function Track() {
  const { lang, trackPrefill, setTrackPrefill } = useAs();
  const fa = lang === 'fa';
  const [code, setCode] = useState(trackPrefill ?? '');
  const [mobile, setMobile] = useState('');
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState<TrackData | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [skill, setSkill] = useState(5);
  const [ethics, setEthics] = useState(5);
  const [comment, setComment] = useState('');
  const [rateBusy, setRateBusy] = useState(false);
  const [payOpen, setPayOpen] = useState(false);

  const lookup = useCallback(
    async (c: string, m: string) => {
      const codeVal = c.trim().toUpperCase().replace(/\s+/g, '');
      const mobileVal = m.trim();
      if (!/^AS[TP]?-?\d{6}$/.test(codeVal) || !/^09\d{9}$/.test(mobileVal)) {
        toast.error(fa ? 'کد رهگیری و موبایل را درست وارد کنید' : 'Enter a valid tracking code and mobile');
        return;
      }
      setBusy(true);
      setNotFound(false);
      try {
        const res = await fetch(`/api/orders/track?code=${encodeURIComponent(codeVal)}&mobile=${encodeURIComponent(mobileVal)}`);
        const d = await res.json();
        if (!res.ok) throw new Error(d.message ?? t('errGeneric', lang));
        if (!d.order) {
          setData(null);
          setNotFound(true);
          return;
        }
        setData(d.order as TrackData);
        setTrackPrefill(codeVal);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : t('errGeneric', lang));
      } finally {
        setBusy(false);
      }
    },
    [fa, lang, setTrackPrefill]
  );

  // پیش‌پرکردن از جادوگر سفارش (پیام ۲۷)
  useEffect(() => {
    if (trackPrefill && !data) {
      // موبایل کاربر را نمی‌دانیم — فقط کد را پیش‌پر می‌کنیم
      setCode(trackPrefill);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submitRating() {
    if (!data) return;
    setRateBusy(true);
    try {
      const res = await fetch('/api/orders/rate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: data.code, mobile: mobile.trim(), skill, ethics, comment: comment.trim() || null }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.message ?? t('errGeneric', lang));
      toast.success(t('rateDone', lang));
      lookup(data.code, mobile);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('errGeneric', lang));
    } finally {
      setRateBusy(false);
    }
  }

  function Stars({ value, onChange }: { value: number; onChange: (v: number) => void }) {
    return (
      <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((i) => (
          <button key={i} type="button" onClick={() => onChange(i)} aria-label={`${i}`}>
            <Star className={`h-5 w-5 transition-colors ${i <= value ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/40'}`} />
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-3 pb-16 pt-4 sm:px-4">
      <Card>
        <CardContent className="p-4 space-y-3">
          <p className="text-lg font-extrabold">{t('trackTitle', lang)}</p>
          <p className="text-xs text-muted-foreground">{t('trackSub', lang)}</p>
          <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <div className="space-y-1">
              <Label>{t('yourCode', lang)}</Label>
              <Input dir="ltr" className="ltr-num text-start uppercase" placeholder="CN-123456 / CNP-123456" value={code} onChange={(e) => setCode(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>{t('mobile', lang)}</Label>
              <Input dir="ltr" className="ltr-num text-start" inputMode="tel" maxLength={11} placeholder="09xxxxxxxxx" value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))} />
            </div>
            <div className="flex items-end">
              <Button className="w-full font-bold gap-1.5 sm:w-auto" disabled={busy} onClick={() => lookup(code, mobile)}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                {t('trackBtn', lang)}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {notFound && (
        <p className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-center text-sm font-bold text-destructive">{t('trackNotFound', lang)}</p>
      )}

      {data && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-4 space-y-3">
          <Card>
            <CardContent className="p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {data.kind === 'PRODUCT' ? <Package className="h-5 w-5 text-primary" /> : <Clock className="h-5 w-5 text-primary" />}
                  <span className="font-extrabold" dir="ltr">{data.code}</span>
                </div>
                <Badge variant="default">{t(STATUS_KEYS[data.status] ?? 'status', lang)}</Badge>
              </div>
              <Separator />
              {data.kind === 'SERVICE' && data.items && (
                <div className="space-y-1 text-sm">
                  {data.items.map((it, i) => (
                    <p key={i} className="flex justify-between">
                      <span>{it.name} × {faDigits(it.qty)}</span>
                    </p>
                  ))}
                </div>
              )}
              {data.kind === 'PRODUCT' && (
                <div className="text-sm space-y-1">
                  <p className="font-bold">{data.productName}</p>
                  <p className="text-xs text-muted-foreground">{fa ? 'بازهٔ رسیدگی' : 'Lead time'}: <span className="ltr-num" dir="ltr">{data.leadTimeDays}</span></p>
                </div>
              )}
              <p className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{fa ? 'مبلغ سفارش' : 'Order total'}:</span>
                <b className="ltr-num text-primary" dir="ltr">{money(data.total, lang)} {moneyLabel(lang)}</b>
              </p>

              {/* پرداخت معلق — سفارش پرداخت‌نشده قابل پرداخت است (پیام ۲۷) */}
              {data.kind === 'SERVICE' && data.status === 'PENDING_PAYMENT' && !data.needsExpertise && (
                <>
                  <Button className="w-full font-bold gap-2" onClick={() => setPayOpen(true)}>
                    <CreditCard className="h-4 w-4" />
                    {t('payPendingBtn', lang)}
                  </Button>
                  <GatewayDialog open={payOpen} onOpenChange={setPayOpen} code={data.code} mobile={mobile} amount={data.total} lang={lang} onSuccess={() => { setPayOpen(false); lookup(data.code, mobile); }} />
                </>
              )}
              {data.status === 'EXPERT_REVIEW' && (
                <p className="rounded-xl bg-amber-500/10 p-3 text-xs leading-6 text-amber-700 dark:text-amber-400">{t('miscExpertWait', lang)}</p>
              )}
            </CardContent>
          </Card>

          {/* خط زمانی */}
          <Card>
            <CardContent className="p-4">
              <p className="mb-3 font-extrabold">{t('timeline', lang)}</p>
              <ol className="space-y-3">
                {data.events.map((ev) => (
                  <li key={ev.id} className="flex gap-3">
                    <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold leading-5">{fa ? ev.noteFa : ev.noteEn}</p>
                      <p className="text-[10px] text-muted-foreground ltr-num" dir="ltr">
                        {new Date(ev.createdAt).toLocaleString(fa ? 'fa-IR' : 'en-US', { dateStyle: 'short', timeStyle: 'short' })}
                      </p>
                    </div>
                  </li>
                ))}
                {data.events.length === 0 && <p className="text-xs text-muted-foreground">—</p>}
              </ol>
            </CardContent>
          </Card>

          {/* رضایت مشتری — پس از DONE (محرمانگی: امتیاز عمومی است؛ سهم‌ها هرگز اینجا نمی‌آید) */}
          {data.kind === 'SERVICE' && data.status === 'DONE' && !data.rating && (
            <Card>
              <CardContent className="p-4 space-y-3">
                <p className="flex items-center gap-2 font-extrabold"><ShieldCheck className="h-5 w-5 text-primary" /> {t('rateTitle', lang)}</p>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold">{t('rateSkill', lang)}</span>
                  <Stars value={skill} onChange={setSkill} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold">{t('rateEthics', lang)}</span>
                  <Stars value={ethics} onChange={setEthics} />
                </div>
                <Textarea rows={2} placeholder={t('rateComment', lang)} value={comment} onChange={(e) => setComment(e.target.value)} />
                <Button className="w-full font-bold" disabled={rateBusy} onClick={submitRating}>{t('rateSubmit', lang)}</Button>
              </CardContent>
            </Card>
          )}
          {data.kind === 'SERVICE' && data.rating && (
            <p className="rounded-xl bg-emerald-500/10 p-3 text-center text-xs font-bold text-emerald-700 dark:text-emerald-400">{t('rateDone', lang)}</p>
          )}
        </motion.div>
      )}
    </div>
  );
}
