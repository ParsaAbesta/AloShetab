'use client';

// ─── v1.0.1: جذب همکار — دو مسیر + کد معرف و QR اختصاصی + OwnerCode ──────────
// ۱) همکار فنی (تعمیرکار) — ثبت درخواست در پنل ادمین (فرم قبلی)
// ۲) همکار بازاریابی / معرف — ثبت‌نام فوری، کد معرف HM-XXXXXX / MR-XXXXXX + QR + لینک اختصاصی
//    پورسانت: همکار هر ۵ میلیارد تومان خرید معرفی‌شده‌ها → ۱۰ میلیون | معرف هر ۱ میلیارد → ۱ میلیون
//    مشتری معرفی‌شده: خرید اول ۱۰٪ تخفیف؛ بعد از آن طبق سقف‌های وفاداری
// کد معرف مدیر (OwnerCode): CHIZINI-OWNER → لینک https://www.chizini.ir/join?ref=CHIZINI-OWNER
// لینک معرف (?ref=CODE) در همین صفحه اعتبارسنجی و برای سفارش‌ها ذخیره می‌شود.
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Loader2, HandHeart, BadgeCheck, Send, Users, QrCode, Copy, Sparkles, Wallet } from 'lucide-react';
import { useAs } from './store';
import { t } from './i18n';

const REF_KEY = 'chizini-ref';

export default function Join() {
  const { lang } = useAs();
  const isFa = lang === 'fa';
  const [mode, setMode] = useState<'tech' | 'partner'>('partner');

  // لندینگ لینک معرف — ?ref=CODE
  const [refInfo, setRefInfo] = useState<{ code: string; name?: string; kind?: string; owner?: boolean } | null>(null);
  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get('ref');
    if (!ref) return;
    fetch(`/api/join?code=${encodeURIComponent(ref)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        setRefInfo(d);
        localStorage.setItem(REF_KEY, d.code);
        toast.success(isFa ? `دعوت از طرف: ${d.name ?? d.code}` : `Invited by: ${d.name ?? d.code}`);
      })
      .catch(() => {
        toast.error(isFa ? 'کد معرف نامعتبر است' : 'Invalid referral code');
      });
  }, [isFa]);

  return (
    <div className="mx-auto max-w-2xl px-3 sm:px-4 pb-16">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        {refInfo && (
          <Card className="mt-6 border-primary/50">
            <CardContent className="flex items-center gap-3 p-4">
              <Sparkles className="h-5 w-5 text-primary" />
              <p className="text-sm font-bold">
                {isFa ? 'شما با لینک معرف دعوت شده‌اید — کد ' : 'Invited via referral link — code '}
                <span dir="ltr" className="text-primary">{refInfo.code}</span>
                {isFa ? ' روی سفارش اول شما ۲۰۰٬۰۰۰ تومان تخفیف اعمال می‌کند.' : ' gives you a 200,000-Toman discount on your first order.'}
                {refInfo.owner && isFa ? ' (این کد معرف مدیر است)' : ''}
              </p>
            </CardContent>
          </Card>
        )}

        {/* قواعد پورسانت — مالک v1.0.1 */}
        <Card className="mt-6">
          <CardContent className="space-y-2 p-4 text-sm leading-7">
            <p className="flex items-center gap-2 font-extrabold"><Wallet className="h-4 w-4 text-primary" /> {isFa ? 'با کد معرف خود درآمد داشته باشید' : 'Earn with your referral code'}</p>
            <p className="text-muted-foreground">
              {isFa
                ? 'هر شخص (همکار یا معرف) یک کد معرف و QR اختصاصی می‌گیرد. از لینک/کد خود برای دوستان استفاده کنید:'
                : 'Every partner/referrer gets a personal referral code + QR. Share your link/code:'}
            </p>
            <ul className="list-inside list-disc space-y-1 text-xs text-muted-foreground">
              <li>{isFa ? 'مشتری همکار: هر ۵٬۰۰۰٬۰۰۰٬۰۰۰ تومان خرید معرفی‌شده‌ها → ۱۰٬۰۰۰٬۰۰۰ تومان پورسانت' : 'Partner-referred customers: every 5,000,000,000 T of approved purchases → 10,000,000 T commission'}</li>
              <li>{isFa ? 'مشتری معرف: هر ۱٬۰۰۰٬۰۰۰٬۰۰۰ تومان خرید معرفی‌شده‌ها → ۱٬۰۰۰٬۰۰۰ تومان پورسانت' : 'Referrer customers: every 1,000,000,000 T → 1,000,000 T commission'}</li>
              <li>{isFa ? 'خرید اول مشتریِ معرفی‌شده: ۲۰۰٬۰۰۰ تومان تخفیف — بعد از آن طبق سقف‌های وفاداری' : 'Referred customer: 200,000 T off first purchase; loyalty tiers after that'}</li>
              <li>{isFa ? 'حق معرف: ۵۰٪ سود خالص چیزی‌نی از هر خرید معرفی‌شده (خدمات یا کالا) — علاوه بر پورسانت حجمی' : 'Referral fee: 50% of ChiziNi net profit on every referred purchase (services or goods) — on top of volume commission'}</li>
              <li>{isFa ? 'پورسانت‌ها در کیف پول چیزی‌نی تا تائید نهایی مدیر/ادمین شمرده و قابل برداشت می‌شوند' : 'Commissions accrue to your ChiziNi wallet after final approval; withdrawable'}</li>
            </ul>
            <p className="text-[11px] text-muted-foreground/80" dir="ltr">
              OwnerCode: CHIZINI-OWNER → https://www.chizini.ir/join?ref=CHIZINI-OWNER
            </p>
          </CardContent>
        </Card>

        {/* انتخاب مسیر */}
        <div className="mt-4 flex gap-2">
          <Button variant={mode === 'partner' ? 'default' : 'outline'} className="flex-1 gap-2" onClick={() => setMode('partner')}>
            <Users className="h-4 w-4" /> {isFa ? 'همکار بازاریابی / معرف (ثبت‌نام فوری)' : 'Referrer — instant signup'}
          </Button>
          <Button variant={mode === 'tech' ? 'default' : 'outline'} className="flex-1 gap-2" onClick={() => setMode('tech')}>
            <HandHeart className="h-4 w-4" /> {isFa ? 'همکار فنی (تعمیرکار)' : 'Technical partner'}
          </Button>
        </div>

        {mode === 'tech' ? <TechJoin isFa={isFa} lang={lang} /> : <PartnerJoin isFa={isFa} />}
      </motion.div>
    </div>
  );
}

// ─── فرم همکار فنی (قبلی) ────────────────────────────────────────────────────
function TechJoin({ isFa, lang }: { isFa: boolean; lang: 'fa' | 'en' }) {
  const [form, setForm] = useState({ fullName: '', nationalId: '', mobile: '', city: '', field: '', resume: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (form.fullName.trim().length < 3) e.fullName = isFa ? 'نام و نام خانوادگی کامل را وارد کنید' : 'Enter full name';
    if (!/^\d{10}$/.test(form.nationalId.trim())) e.nationalId = isFa ? 'کد ملی باید دقیقاً ۱۰ رقم باشد' : 'National ID must be exactly 10 digits';
    if (!/^09\d{9}$/.test(form.mobile.trim())) e.mobile = isFa ? 'تلفن همراه باید ۱۱ رقم و با ۰۹ شروع شود' : 'Mobile must be 11 digits starting with 09';
    if (form.city.trim().length < 2) e.city = isFa ? 'شهر را وارد کنید' : 'Enter your city';
    if (form.field.trim().length < 2) e.field = isFa ? 'رشتهٔ تخصصی را وارد کنید' : 'Enter your specialty';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit() {
    if (!validate()) return;
    setBusy(true);
    try {
      const res = await fetch('/api/workers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: form.fullName.trim(),
          nationalId: form.nationalId.trim(),
          mobile: form.mobile.trim(),
          city: form.city.trim(),
          field: form.field.trim(),
          resume: form.resume.trim() || null,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.message ?? t('errGeneric', lang));
      setDone(d.status === 'APPROVED' ? 'approved' : 'pending');
      toast.success(d.message ?? t('joinDone', lang));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('errGeneric', lang));
    } finally {
      setBusy(false);
    }
  }

  const Err = ({ k }: { k: string }) =>
    errors[k] ? <p className="mt-1 text-xs font-semibold text-destructive">{errors[k]}</p> : null;

  return (
    <Card className="mt-4">
      <CardContent className="p-4 sm:p-6 space-y-4">
        {done ? (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm font-semibold leading-7 text-emerald-700 dark:text-emerald-400">
            <BadgeCheck className="mb-1 h-5 w-5" />
            <p>{done === 'approved' ? t('joinDupApproved', lang) : t('joinDone', lang)}</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="j-name">{t('fullName', lang)} *</Label>
                <Input id="j-name" value={form.fullName} onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))} autoComplete="name" />
                <Err k="fullName" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="j-nid">{t('nationalId', lang)} *</Label>
                <Input id="j-nid" className="ltr-num text-start" dir="ltr" inputMode="numeric" maxLength={10} value={form.nationalId} onChange={(e) => setForm((f) => ({ ...f, nationalId: e.target.value.replace(/\D/g, '') }))} />
                <Err k="nationalId" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="j-mobile">{t('mobile', lang)} *</Label>
                <Input id="j-mobile" className="ltr-num text-start" dir="ltr" inputMode="tel" maxLength={11} placeholder="09xxxxxxxxx" value={form.mobile} onChange={(e) => setForm((f) => ({ ...f, mobile: e.target.value.replace(/\D/g, '') }))} />
                <Err k="mobile" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="j-city">{t('joinCity', lang)} *</Label>
                <Input id="j-city" value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} />
                <Err k="city" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="j-field">{t('joinField', lang)} *</Label>
              <Input id="j-field" value={form.field} onChange={(e) => setForm((f) => ({ ...f, field: e.target.value }))} placeholder={t('joinFieldHint', lang)} />
              <Err k="field" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="j-resume">{t('joinResume', lang)}</Label>
              <Textarea id="j-resume" rows={4} value={form.resume} onChange={(e) => setForm((f) => ({ ...f, resume: e.target.value }))} placeholder={t('joinResumeHint', lang)} />
            </div>
            <Button className="w-full gap-2 font-bold" onClick={submit} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {t('joinSubmit', lang)}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ─── ثبت‌نام فوری همکار/معرف + صدور کد معرف و QR ────────────────────────────
function PartnerJoin({ isFa }: { isFa: boolean }) {
  const [kind, setKind] = useState<'HAMKAR' | 'MOAREF'>('MOAREF');
  const [form, setForm] = useState({ fullName: '', mobile: '', nationalId: '', password: '', city: '', field: '' });
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ code: string; link: string; qrUrl: string; rules: string } | null>(null);
  const [copied, setCopied] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      const res = await fetch('/api/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind,
          fullName: form.fullName.trim(),
          mobile: form.mobile.trim(),
          nationalId: form.nationalId.trim() || null,
          password: form.password,
          city: form.city.trim() || null,
          field: kind === 'HAMKAR' ? (form.field.trim() || null) : null,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.message ?? 'خطا');
      setResult(d);
      toast.success(isFa ? `کد معرف شما: ${d.code}` : `Your code: ${d.code}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'خطا');
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    return (
      <Card className="mt-4 border-primary/60">
        <CardContent className="space-y-3 p-5 text-center">
          <BadgeCheck className="mx-auto h-10 w-10 text-primary" />
          <p className="text-sm font-bold">{isFa ? 'ثبت‌نام کامل شد — کد معرف اختصاصی شما:' : 'Signup complete — your referral code:'}</p>
          <p className="mx-auto w-fit select-all rounded-xl bg-secondary/70 px-4 py-2 text-xl font-extrabold tracking-widest" dir="ltr">{result.code}</p>
          <img src={result.qrUrl} alt="QR" width={140} height={140} className="mx-auto rounded-xl border bg-white p-2" />
          <p className="break-all text-[11px] text-muted-foreground" dir="ltr">{result.link}</p>
          <p className="mx-auto max-w-md text-xs leading-6 text-muted-foreground">{result.rules}</p>
          <div className="flex justify-center gap-2">
            <Button size="sm" variant="outline" className="gap-1.5" onClick={async () => { await navigator.clipboard.writeText(result.link).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
              <Copy className="h-3.5 w-3.5" /> {copied ? (isFa ? 'کپی شد!' : 'Copied') : (isFa ? 'کپی لینک' : 'Copy link')}
            </Button>
            <Button size="sm" className="gap-1.5" onClick={() => { window.location.href = '/hamkar'; }}>
              <QrCode className="h-3.5 w-3.5" /> {isFa ? 'ورود به پنل همکار' : 'Open partner panel'}
            </Button>
          </div>
          <p className="text-[11px] text-muted-foreground/80">{isFa ? 'رمز انتخابی + کد معرف را نگه دارید؛ ورود پنل: /hamkar' : 'Keep your password + code; panel login at /hamkar'}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mt-4">
      <CardContent className="space-y-4 p-4 sm:p-6">
        <div className="flex gap-2">
          <Button size="sm" variant={kind === 'MOAREF' ? 'default' : 'outline'} onClick={() => setKind('MOAREF')}>{isFa ? 'معرف (بازاریابی)' : 'Referrer'}</Button>
          <Button size="sm" variant={kind === 'HAMKAR' ? 'default' : 'outline'} onClick={() => setKind('HAMKAR')}>{isFa ? 'همکار (فنی+بازاریابی)' : 'Partner'}</Button>
        </div>
        <p className="text-xs leading-6 text-muted-foreground">
          {kind === 'MOAREF'
            ? (isFa ? 'کد معرف MR-XXXXXX می‌گیرید — هر ۱ میلیارد تومان خرید معرفی‌شده‌ها → ۱ میلیون تومان پورسانت.' : 'You get MR-XXXXXX — every 1B T referred spend → 1M T commission.')
            : (isFa ? 'کد معرف HM-XXXXXX می‌گیرید — هر ۵ میلیارد تومان خرید معرفی‌شده‌ها → ۱۰ میلیون تومان پورسانت + امکان دریافت سفارش فنی در پنل.' : 'You get HM-XXXXXX — every 5B T referred spend → 10M T commission + technical jobs in the panel.')}
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>{isFa ? 'نام و نام خانوادگی *' : 'Full name *'}</Label>
            <Input value={form.fullName} onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))} />
          </div>
          <div className="space-y-1.5">
            <Label>{isFa ? 'موبایل *' : 'Mobile *'}</Label>
            <Input className="ltr-num text-start" dir="ltr" inputMode="tel" maxLength={11} placeholder="09xxxxxxxxx" value={form.mobile} onChange={(e) => setForm((f) => ({ ...f, mobile: e.target.value.replace(/\D/g, '') }))} />
          </div>
          <div className="space-y-1.5">
            <Label>{isFa ? 'کد ملی (اختیاری — برای اتصال به سفارش‌های فنی)' : 'National ID (optional)'}</Label>
            <Input className="ltr-num text-start" dir="ltr" inputMode="numeric" maxLength={10} value={form.nationalId} onChange={(e) => setForm((f) => ({ ...f, nationalId: e.target.value.replace(/\D/g, '') }))} />
          </div>
          <div className="space-y-1.5">
            <Label>{isFa ? 'رمز عبور پنل * (حداقل ۶)' : 'Panel password * (min 6)'}</Label>
            <Input type="password" dir="ltr" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} />
          </div>
          <div className="space-y-1.5">
            <Label>{isFa ? 'شهر' : 'City'}</Label>
            <Input value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} />
          </div>
          {kind === 'HAMKAR' && (
            <div className="space-y-1.5">
              <Label>{isFa ? 'رشتهٔ تخصصی فنی' : 'Technical field'}</Label>
              <Input value={form.field} onChange={(e) => setForm((f) => ({ ...f, field: e.target.value }))} />
            </div>
          )}
        </div>
        <Button className="w-full gap-2 font-bold" onClick={submit} disabled={busy || form.fullName.trim().length < 3 || !/^09\d{9}$/.test(form.mobile) || form.password.length < 6}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Users className="h-4 w-4" />}
          {isFa ? 'دریافت کد معرف + QR' : 'Get my referral code + QR'}
        </Button>
        <p className="text-[11px] text-muted-foreground">
          {isFa ? 'کد معرف مدیر (OwnerCode) برای دعوت: ' : 'Manager OwnerCode for invites: '}
          <span dir="ltr" className="font-bold text-foreground">CHIZINI-OWNER</span>
          <span dir="ltr"> — https://www.chizini.ir/join?ref=CHIZINI-OWNER</span>
        </p>
      </CardContent>
    </Card>
  );
}
