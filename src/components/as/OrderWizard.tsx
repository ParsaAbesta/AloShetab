'use client';

// ─── پیام ۲۷ (بازسازی): OrderWizard — جادوگر ثبت سفارش خدمات (رویای پیام‌های ۱۰ تا ۲۵)
// گام‌ها: ۱ خدمات/سبد → ۲ اطلاعات مشتری → ۳ حالت انجام (حضوری/از راه دور) → ۴ پیش‌فاکتور + کد معرف
//        → ۵ پرداخت (درگاه شبیه‌سازی‌شده یا کارت‌به‌کارت) → ۶ پایان (کد رهگیری)
// قواعد: کد ملی معرف در گام ۴ اعتبارسنجی سروری می‌شود؛ مشتری ≠ معرف؛ تخفیف و پورسانت فقط فاکتور اول؛
// حداقل فاکتور ۵٬۰۰۰٬۰۰۰ تومان؛ متفرقه/درصدی → نیاز به کارشناسی (بدون پرداخت تا قیمت قطعی).
import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Check, ChevronLeft, ChevronRight, Home, Landmark, Loader2, MapPin, Minus, Plus, ShieldCheck, ShoppingCart, Sparkles, CreditCard } from 'lucide-react';
import { useAs, type CartItem } from './store';
import { t } from './i18n';
import { money, moneyLabel, faDigits, svcName, type ServiceLite } from './util';
import { ArtTile, ArtWatermark, subjectForService } from './artwork'; // پیام ۲۷ (v11): آیکون طراحی‌شده + واترمارک هر خدمت
import GatewayDialog from './Gateway';
import Sofareshgir from './Sofareshgir'; // ادغام سفارش‌گیر (SG v0.2): همهٔ آپشن‌ها داخل بخش ثبت سفارش
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

interface Quote {
  items: { key: string; nameFa: string; nameEn: string; qty: number; baseRate: number; lineTotal: number; detailsExtra: number; currency: string }[];
  factors: { week: number; hour: number; day: number; mode: number };
  subtotal: number;
  grossTotal: number;
  serviceMarkup: number;
  discount: number;
  discountPct: number;
  discountSrc?: 'REFERRAL' | 'LOYALTY' | 'PLUS' | 'NONE';
  /** هزینهٔ گارانتی خدمت (تسک ۸) — فقط اگر سرویس قیمت‌گذاری آن را برگرداند */
  warranty?: { pct: number; amount: number };
  care?: { pct: number; amount: number };
  plusActive?: boolean;
  minInvoiceAdj: number;
  minInvoice: number;
  total: number;
  needsExpertise: boolean;
  mode: 'ONSITE' | 'REMOTE';
  currency: 'IRT' | 'USD';
}

type ReferralState = { ok: boolean; state: 'OK' | 'NOT_FOUND' | 'SELF' | 'NONE'; message?: string };
type LoyaltyState = { tier: 'NONE' | 'SILVER' | 'GOLD' | 'PLATINUM' | 'PARTNER'; tierFa: string; tierEn: string; pct: number; spend: number; remaining: number; nextTierFa: string | null };

const STEPS = ['stepServices', 'stepInfo', 'stepMode', 'stepQuote', 'stepPay'] as const;

export default function OrderWizard() {
  const { lang, edition, cart, setQty, removeFromCart, miscNotes, setMiscNotes, clearCart, setLastOrder, setTrackPrefill, setView } = useAs();
  const fa = lang === 'fa';
  const [step, setStep] = useState(0);
  const [services, setServices] = useState<ServiceLite[]>([]);
  const [mode, setMode] = useState<'ONSITE' | 'REMOTE'>('ONSITE');
  const [info, setInfo] = useState({ fullName: '', nationalId: '', mobile: '', landline: '', address: '', plaque: '', floor: '', unit: '' });
  const [quote, setQuote] = useState<Quote | null>(null);
  const [referralCode, setReferralCode] = useState('');
  // v1.0.1: کد معرف از لندینگ لینک معرف (?ref=CODE در /join) — ذخیره‌شده در localStorage
  useEffect(() => {
    try {
      const urlRef = new URLSearchParams(window.location.search).get('ref');
      const saved = localStorage.getItem('chizini-ref');
      const ref = (urlRef ?? saved ?? '').trim().toUpperCase();
      if (ref) setReferralCode(ref);
    } catch { /* noop */ }
  }, []);
  const [referral, setReferral] = useState<ReferralState | null>(null);
  const [loyalty, setLoyalty] = useState<LoyaltyState | null>(null);
  // پیام ۴۱ — چیزینی کر: انجام مجدد یک‌ماهه، اختیاری ٪۲ (پلن ۲٫۱)
  const [care, setCare] = useState(false);
  const [payMethod, setPayMethod] = useState<'GATEWAY' | 'CARD_TRANSFER'>('GATEWAY');
  const [rrn, setRrn] = useState('');
  const [busy, setBusy] = useState(false);
  const [busyPay, setBusyPay] = useState(false);
  const [gatewayOpen, setGatewayOpen] = useState(false);
  const [doneCode, setDoneCode] = useState<string | null>(null);
  // پیام ۴۱ — کانفیگ درگاه واقعی PSP: اگر تنظیم شده باشد، پرداخت با ریدایرکت واقعی انجام می‌شود
  const [pspCfg, setPspCfg] = useState<{ psp: string; pspTest: boolean; label: string } | null>(null);
  useEffect(() => {
    fetch('/api/payments')
      .then((r) => r.json())
      .then((d) => { if (d?.ok && d?.psp) setPspCfg({ psp: d.psp, pspTest: !!d.pspTest, label: d.label ?? '' }); })
      .catch(() => { /* fallback شبیه‌سازی */ });
  }, []);
  // ادغام سفارش‌گیر (SG v0.2): انتخاب کاتالوگ — کامل سفارش‌گیر یا خدمات پایهٔ الو شتاب
  const [catalog, setCatalog] = useState<'base' | 'sg'>('base');

  useEffect(() => {
    fetch(`/api/services?edition=${edition}`)
      .then((r) => r.json())
      .then((d) => setServices(d.services ?? []))
      .catch(() => setServices([]));
  }, [edition]);

  const svcBy = useMemo(() => new Map(services.map((s) => [s.key, s])), [services]);
  const cartItems: (CartItem & { svc: ServiceLite })[] = cart
    .map((c) => ({ ...c, svc: svcBy.get(c.key)! }))
    .filter((c) => c.svc);
  // پیام ۲۷ (v11): تابلوی بصری انتخاب فعلی — واترمارک همهٔ گام‌ها را همراه سفارش می‌کند
  const wmSubject = subjectForService(cartItems[0]?.svc.category ?? '', cartItems[0]?.svc.subcategory);
  const allRemoteCapable = cartItems.length > 0 && cartItems.every((c) => c.svc.remoteCapable);
  const needsExpertise = cartItems.some((c) => c.svc.isMisc || c.svc.percentValue != null);

  async function fetchQuote(applyDiscount: boolean): Promise<Quote | null> {
    try {
      const res = await fetch('/api/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cart.map((c) => ({ key: c.key, qty: c.qty, detailIds: c.details ?? [] })),
          mode,
          referralCode: referralCode.trim() || null,
          customerNationalId: info.nationalId.trim() || null,
          customerMobile: info.mobile.trim() || null,
          care,
          applyReferralDiscount: applyDiscount,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.message ?? t('errGeneric', lang));
      setQuote(d.quote);
      setReferral(d.referral ?? null);
      setLoyalty(d.loyalty ?? null);
      return d.quote as Quote;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('errGeneric', lang));
      return null;
    }
  }

  function validateInfo(): boolean {
    if (info.fullName.trim().length < 3) return false;
    if (!/^\d{10}$/.test(info.nationalId.trim())) return false;
    if (!/^09\d{9}$/.test(info.mobile.trim())) return false;
    if (info.address.trim().length < 10) return false;
    return true;
  }

  async function goQuote() {
    if (!validateInfo()) {
      toast.error(fa ? 'نام، کد ملی ۱۰ رقمی، موبایل ۰۹… و آدرس کامل الزامی است' : 'Name, 10-digit national ID, 09… mobile and full address are required');
      return;
    }
    setBusy(true);
    await fetchQuote(true);
    setBusy(false);
    setStep(3);
  }

  async function submitOrder(): Promise<string | null> {
    setBusy(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cart.map((c) => ({ key: c.key, qty: c.qty, detailIds: c.details ?? [] })),
          mode,
          miscNotes: miscNotes.trim() || null,
          fullName: info.fullName.trim(),
          nationalId: info.nationalId.trim(),
          mobile: info.mobile.trim(),
          landline: info.landline.trim() || null,
          address: info.address.trim(),
          plaque: info.plaque.trim() || null,
          floor: info.floor.trim() || null,
          unit: info.unit.trim() || null,
          referralCode: referral?.ok ? referralCode.trim() : null,
          care,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.message ?? t('errGeneric', lang));
      return d.code as string;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('errGeneric', lang));
      return null;
    } finally {
      setBusy(false);
    }
  }

  function finish(code: string, rrnVal?: string, method: 'GATEWAY' | 'CARD_TRANSFER' = 'GATEWAY') {
    setLastOrder({
      code,
      total: quote?.total ?? 0,
      rrn: rrnVal,
      method,
      needsExpertise: quote?.needsExpertise ?? false,
      mode,
      createdAt: new Date().toISOString(),
    });
    setTrackPrefill(code);
    clearCart();
    setDoneCode(code);
    setStep(5);
  }

  async function payNow() {
    if (!quote) return;
    if (quote.needsExpertise) {
      // متفرقه/کارمزدی: بدون پرداخت — تا قیمت‌گذاری کارشناسی
      const code = await submitOrder();
      if (code) finish(code, undefined, 'GATEWAY');
      return;
    }
    if (payMethod === 'GATEWAY') {
      const code = await submitOrder();
      if (!code) return;
      // پیام ۴۱ — پلن مالی ۲٫۱: درگاه واقعی PSP (zibal/zarinpal) — ریدایرکت + callback
      if (pspCfg) {
        try {
          setBusyPay(true);
          const res = await fetch('/api/payments', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'gateway-start', code, mobile: info.mobile.trim() }),
          });
          const d = await res.json();
          if (!res.ok || !d.redirectUrl) throw new Error(d.message ?? 'آغاز پرداخت ناموفق بود');
          window.location.href = d.redirectUrl;
          return; // پس از callback به /pay-result برمی‌گردیم
        } catch (e) {
          setBusyPay(false);
          toast.error(e instanceof Error ? e.message : t('errGeneric', lang));
          setDoneCode(code);
          setGatewayOpen(true); // fallback شبیه‌سازی تا سفارش بلاتکلیف نماند
          return;
        }
      }
      setDoneCode(code);
      setGatewayOpen(true);
    } else {
      if (rrn.trim().length < 6) {
        toast.error(fa ? 'شمارهٔ پیگیری واریز را وارد کنید' : 'Enter the transfer tracking number');
        return;
      }
      const code = await submitOrder();
      if (!code) return;
      try {
        const res = await fetch('/api/payments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'card-submit', code, mobile: info.mobile.trim(), rrn: rrn.trim() }),
        });
        const d = await res.json();
        if (!res.ok) throw new Error(d.message);
        toast.success(t('transferWait', lang));
        finish(code, rrn.trim(), 'CARD_TRANSFER');
      } catch (e) {
        toast.error(e instanceof Error ? e.message : t('errGeneric', lang));
      }
    }
  }

  const StepBar = (
    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
      {STEPS.map((s, i) => (
        <button
          key={s}
          onClick={() => i < step && setStep(i)}
          className={cn(
            'flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold transition-colors',
            i === step ? 'bg-primary text-primary-foreground border-primary' : i < step ? 'border-primary/40 text-primary' : 'text-muted-foreground'
          )}
        >
          {i < step ? <Check className="h-3 w-3" /> : <span className="ltr-num">{faDigits(i + 1)}</span>}
          {t(s, lang)}
        </button>
      ))}
    </div>
  );

  if (catalog === 'base' && doneCode && step === 5) {
    return (
      <div className="mx-auto max-w-xl px-3 pb-16 pt-8 sm:px-4">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="text-center">
            <CardContent className="flex flex-col items-center gap-3 py-10">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40">
                <Check className="h-7 w-7" />
              </span>
              <h1 className="text-lg font-extrabold">{t('orderRegistered', lang)}</h1>
              <p className="rounded-xl bg-secondary px-4 py-2 text-2xl font-extrabold tracking-wider" dir="ltr">{doneCode}</p>
              <p className="text-xs text-muted-foreground">{t('keepCode', lang)}</p>
              {quote?.needsExpertise && (
                <p className="rounded-xl bg-amber-500/10 p-3 text-xs leading-6 text-amber-700 dark:text-amber-400">{t('miscAiWait', lang)}</p>
              )}
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                <Button onClick={() => setView('track')}>{t('trackIt', lang)}</Button>
                <Button variant="outline" onClick={() => { setDoneCode(null); setStep(0); }}>
                  <Home className="h-4 w-4" />
                  {t('newOrder', lang)}
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-3 pb-16 pt-4 sm:px-4">
      <div className="flex items-center gap-2">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <ShoppingCart className="h-5 w-5" />
        </span>
        <h1 className="text-lg font-extrabold">{t('navOrder', lang)}</h1>
      </div>

      {/* ادغام سفارش‌گیر (SG v0.2): سوییچ کاتالوگ — آپشن‌های کامل سفارش‌گیر یا خدمات پایه */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          onClick={() => setCatalog('sg')}
          className={cn(
            'flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors',
            catalog === 'sg'
              ? 'bg-[#177A67] text-white border-[#177A67]'
              : 'border-[#177A67]/40 text-[#177A67] hover:bg-[#177A67]/10'
          )}
        >
          <Sparkles className="h-3.5 w-3.5" />
          {t('catSg', lang)}
          <span className="hidden text-[10px] font-normal opacity-90 sm:inline">{t('catSgSub', lang)}</span>
        </button>
        <button
          onClick={() => setCatalog('base')}
          className={cn(
            'flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors',
            catalog === 'base'
              ? 'bg-primary text-primary-foreground border-primary'
              : 'border-input text-muted-foreground hover:bg-secondary/60'
          )}
        >
          <ShoppingCart className="h-3.5 w-3.5" />
          {t('catBase', lang)}
        </button>
      </div>

      {catalog === 'sg' ? (
        // نمای کامل سفارش‌گیر — همان آپشن‌های منوی «سفارش‌گیر» و مسیر /sg، این‌بار داخل بخش ثبت سفارش
        <div className="mt-3">
          <Sofareshgir embedded />
        </div>
      ) : (
        <div className="mt-3">{StepBar}</div>
      )}

      {/* گام ۱ — خدمات و سبد */}
      {step === 0 && catalog === 'base' && (
        <Card className="glass-card relative mt-4 overflow-hidden">
          <ArtWatermark subject={wmSubject} className="rounded-xl" />
          <CardContent className="relative p-4 space-y-3">
            {cartItems.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">{t('cartEmpty', lang)}</p>
            ) : (
              cartItems.map((c) => (
                <div key={c.key} className="flex items-center gap-3 rounded-xl border p-2.5">
                  <ArtTile subject={subjectForService(c.svc.category ?? '', c.svc.subcategory)} className="h-10 w-10" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{svcName(c.svc, lang)}</p>
                    {c.details?.length ? (
                      <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
                        {(c.svc.details ?? []).filter((d) => c.details?.includes(d.id)).map((d) => (fa ? d.nameFa : d.nameEn)).join('، ')}
                      </p>
                    ) : null}
                    <p className="mt-0.5 text-xs font-bold text-primary ltr-num" dir="ltr">
                      {money((c.svc.baseRate + (c.svc.details ?? []).filter((d) => c.details?.includes(d.id)).reduce((s, d) => s + d.price, 0)) * c.qty, lang)} {c.svc.currency === 'USD' ? '$' : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 rounded-lg border p-0.5">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setQty(c.key, c.qty - 1)} aria-label="-">
                      <Minus className="h-3.5 w-3.5" />
                    </Button>
                    <span className="w-6 text-center text-sm font-bold">{faDigits(c.qty)}</span>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setQty(c.key, c.qty + 1)} aria-label="+">
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-destructive" onClick={() => removeFromCart(c.key)} aria-label="remove">
                    ×
                  </Button>
                </div>
              ))
            )}
            <Textarea rows={2} value={miscNotes} onChange={(e) => setMiscNotes(e.target.value)} placeholder={t('needsHint', lang)} />
            <p className="rounded-xl bg-amber-500/10 p-3 text-[11px] leading-5 text-amber-700 dark:text-amber-400">{t('catSgHint', lang)}</p>
            <Button className="w-full font-bold" disabled={cartItems.length === 0} onClick={() => setStep(1)}>
              {t('continue', lang)}
              {fa ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* گام ۲ — اطلاعات مشتری */}
      {step === 1 && catalog === 'base' && (
        <Card className="glass-card relative mt-4 overflow-hidden">
          <ArtWatermark subject={wmSubject} className="rounded-xl" />
          <CardContent className="relative p-4 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{t('fullName', lang)} *</Label>
                <Input value={info.fullName} onChange={(e) => setInfo({ ...info, fullName: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>{t('nationalId', lang)} *</Label>
                <Input className="ltr-num text-start" dir="ltr" inputMode="numeric" maxLength={10} value={info.nationalId} onChange={(e) => setInfo({ ...info, nationalId: e.target.value.replace(/\D/g, '') })} />
              </div>
              <div className="space-y-1.5">
                <Label>{t('mobile', lang)} *</Label>
                <Input className="ltr-num text-start" dir="ltr" inputMode="tel" maxLength={11} placeholder="09xxxxxxxxx" value={info.mobile} onChange={(e) => setInfo({ ...info, mobile: e.target.value.replace(/\D/g, '') })} />
              </div>
              <div className="space-y-1.5">
                <Label>{t('landline', lang)}</Label>
                <Input className="ltr-num text-start" dir="ltr" inputMode="tel" value={info.landline} onChange={(e) => setInfo({ ...info, landline: e.target.value.replace(/\D/g, '') })} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5"><MapPin className="h-4 w-4" /> {t('address', lang)} *</Label>
              <Textarea rows={2} value={info.address} onChange={(e) => setInfo({ ...info, address: e.target.value })} />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1.5">
                <Label>پلاک</Label>
                <Input className="ltr-num text-start" dir="ltr" value={info.plaque} onChange={(e) => setInfo({ ...info, plaque: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>طبقه</Label>
                <Input className="ltr-num text-start" dir="ltr" value={info.floor} onChange={(e) => setInfo({ ...info, floor: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>واحد</Label>
                <Input className="ltr-num text-start" dir="ltr" value={info.unit} onChange={(e) => setInfo({ ...info, unit: e.target.value })} />
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setStep(0)}>{t('back', lang)}</Button>
              <Button className="flex-1 font-bold" disabled={busy} onClick={goQuote}>{t('continue', lang)}</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* گام ۳ — حالت انجام */}
      {step === 2 && catalog === 'base' && (
        <Card className="glass-card relative mt-4 overflow-hidden">
          <ArtWatermark subject={wmSubject} className="rounded-xl" />
          <CardContent className="relative p-4 space-y-3">
            <p className="text-sm font-bold">{t('modeTitle', lang)}</p>
            {(['ONSITE', 'REMOTE'] as const).map((m) => (
              <button
                key={m}
                disabled={m === 'REMOTE' && !allRemoteCapable}
                onClick={() => setMode(m)}
                className={cn(
                  'flex w-full items-start gap-3 rounded-xl border p-3 text-start transition-colors disabled:opacity-40',
                  mode === m ? 'border-primary bg-primary/5' : 'hover:bg-secondary/60'
                )}
              >
                <span className={cn('mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border', mode === m ? 'border-primary bg-primary text-primary-foreground' : 'border-input')}>
                  {mode === m && <Check className="h-3 w-3" />}
                </span>
                <span>
                  <span className="block text-sm font-bold">{t(m === 'ONSITE' ? 'onsite' : 'remote', lang)}</span>
                  <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">{t(m === 'ONSITE' ? 'onsiteHint' : 'remoteHint', lang)}</span>
                </span>
              </button>
            ))}
            {!allRemoteCapable && <p className="rounded-lg bg-amber-500/10 p-2.5 text-[11px] leading-5 text-amber-700 dark:text-amber-400">{t('remoteWarn', lang)}</p>}
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setStep(1)}>{t('back', lang)}</Button>
              <Button className="flex-1 font-bold" onClick={() => setStep(3)}>{t('continue', lang)}</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* گام ۴ — پیش‌فاکتور + کد معرف */}
      {step === 3 && catalog === 'base' && (
        <Card className="glass-card relative mt-4 overflow-hidden">
          <ArtWatermark subject={wmSubject} className="rounded-xl" />
          <CardContent className="relative p-4 space-y-3">
            <div className="rounded-xl border border-primary/30 bg-primary/[0.04] p-3">
              <Label className="flex items-center gap-1.5"><Sparkles className="h-4 w-4 text-primary" /> {t('referralTitle', lang)}</Label>
              <div className="mt-2 flex gap-2">
                <Input className="text-start" dir="ltr" maxLength={40} placeholder={t('referralHint', lang)} value={referralCode} onChange={(e) => { setReferralCode(e.target.value.trim().toUpperCase()); setReferral(null); }} />
                <Button variant="outline" disabled={busy || referralCode.trim().length < 4 || referralCode.trim().length > 40} onClick={() => fetchQuote(true).then(() => toast.success(t('quoteUpdated', lang)))}>
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  اعمال
                </Button>
              </div>
              {referral && !referral.ok && referral.state !== 'NONE' && (
                <p className="mt-2 text-[11px] font-bold text-destructive">
                  {referral.state === 'SELF' ? t('referralSelf', lang) : t('referralBad', lang)}
                </p>
              )}
              {referral?.ok && <p className="mt-2 text-[11px] font-bold text-emerald-600">{t('referralOk', lang)}</p>}
            </div>

            {quote && (
              <div className="rounded-xl border p-3 text-sm">
                <p className="mb-2 font-extrabold">{t('proforma', lang)}</p>
                <ul className="space-y-1 text-xs">
                  {quote.items.map((it) => (
                    <li key={it.key} className="flex justify-between gap-2">
                      <span className="min-w-0 truncate">{fa ? it.nameFa : it.nameEn} × {faDigits(it.qty)}</span>
                      <span className="ltr-num shrink-0 font-bold" dir="ltr">{money(it.lineTotal + it.detailsExtra, lang)}</span>
                    </li>
                  ))}
                </ul>
                <Separator className="my-2" />
                <div className="space-y-1 text-xs">
                  <p className="flex justify-between"><span>{t('fSubtotal', lang)}</span><b className="ltr-num" dir="ltr">{money(quote.subtotal, lang)}</b></p>
                  <p className="flex justify-between"><span>{t('fWeek', lang)}</span><b className="ltr-num" dir="ltr">×{quote.factors.week}</b></p>
                  <p className="flex justify-between"><span>{t('fHour', lang)}</span><b className="ltr-num" dir="ltr">×{quote.factors.hour}</b></p>
                  {quote.factors.day !== 1 && <p className="flex justify-between"><span>{t('fDay', lang)}</span><b className="ltr-num" dir="ltr">×{quote.factors.day}</b></p>}
                  {quote.factors.mode !== 1 && <p className="flex justify-between"><span>{t('fMode', lang)}</span><b className="ltr-num" dir="ltr">×{quote.factors.mode}</b></p>}
                  <p className="flex justify-between"><span>{t('fGross', lang)}</span><b className="ltr-num" dir="ltr">{money(quote.grossTotal, lang)}</b></p>
                  {/* هزینهٔ گارانتی خدمت — فقط وقتی سرویس مقدار مثبت برگردانده باشد */}
                  {!!quote.warranty && quote.warranty.amount > 0 && (
                    <p className="flex justify-between">
                      <span>{fa ? `هزینهٔ گارانتی خدمت (${faDigits(quote.warranty.pct)}٪)` : `Service warranty (${quote.warranty.pct}%)`}</span>
                      <b className="ltr-num" dir="ltr">+{money(quote.warranty.amount, lang)}</b>
                    </p>
                  )}
                  <p className="flex justify-between"><span>{t('fServiceMarkup', lang)}</span><b className="ltr-num" dir="ltr">{money(quote.serviceMarkup, lang)}</b></p>
                  {quote.discount > 0 && quote.discountSrc === 'REFERRAL' && <p className="flex justify-between text-emerald-600"><span>{t('fDiscount', lang)}</span><b className="ltr-num" dir="ltr">−{money(quote.discount, lang)}</b></p>}
                  {quote.discount > 0 && quote.discountSrc === 'LOYALTY' && <p className="flex justify-between text-brand-purple"><span>{t('loyaltyDiscountLine', lang)}</span><b className="ltr-num" dir="ltr">−{money(quote.discount, lang)}</b></p>}
                  {quote.discount > 0 && quote.discountSrc === 'PLUS' && <p className="flex justify-between text-emerald-600"><span>{fa ? 'تخفیف همیشگی چیزینی+' : 'ChiziNi+ discount'}</span><b className="ltr-num" dir="ltr">−{money(quote.discount, lang)}</b></p>}
                  {quote.minInvoiceAdj > 0 && <p className="flex justify-between text-amber-600"><span>تعدیل به حداقل فاکتور ({money(quote.minInvoice, lang)})</span><b className="ltr-num" dir="ltr">+{money(quote.minInvoiceAdj, lang)}</b></p>}
                </div>
                {/* سطح وفاداری — مشتری = نارنجی | مشتری همکار = بنفش (v1.0) */}
                {loyalty && loyalty.tier !== 'NONE' && (
                  <div className="mt-2 flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[11px] font-bold">
                    <span className={(loyalty.tier === 'SILVER' ? 'loyalty-badge-customer' : 'loyalty-badge-partner') + ' rounded-full px-2.5 py-1'}>
                      {fa ? loyalty.tierFa : loyalty.tierEn}
                    </span>
                    {loyalty.pct > 0 && <span className="text-muted-foreground">تخفیف همیشگی {faDigits(loyalty.pct)}٪</span>}
                  </div>
                )}
                <Separator className="my-2" />
                <p className="flex justify-between text-base">
                  <span className="font-bold">{t('fTotal', lang)}</span>
                  <b className="ltr-num text-primary" dir="ltr">{money(quote.total, lang)} {moneyLabel(lang)}</b>
                </p>
                <p className="mt-2 rounded-lg bg-secondary/60 p-2 text-[10px] leading-5 text-muted-foreground">{t('quoteNote', lang)}</p>
              </div>
            )}

            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setStep(2)}>{t('back', lang)}</Button>
              <Button className="flex-1 font-bold" disabled={busy || !quote} onClick={() => setStep(4)}>{t('payNow', lang)}</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* گام ۵ — پرداخت */}
      {step === 4 && quote && catalog === 'base' && (
        <Card className="glass-card relative mt-4 overflow-hidden">
          <ArtWatermark subject={wmSubject} className="rounded-xl" />
          <CardContent className="relative p-4 space-y-3">
            {quote.needsExpertise ? (
              <p className="rounded-xl bg-amber-500/10 p-3 text-xs leading-6 text-amber-700 dark:text-amber-400">{t('miscAiWait', lang)}</p>
            ) : (
              <>
                <div className="grid gap-2 sm:grid-cols-2">
                  <button onClick={() => setPayMethod('GATEWAY')} className={cn('flex items-start gap-2.5 rounded-xl border p-3 text-start', payMethod === 'GATEWAY' ? 'border-primary bg-primary/5' : '')}>
                    <CreditCard className="mt-0.5 h-5 w-5 text-primary" />
                    <span>
                      <span className="block text-sm font-bold">{t('payGateway', lang)}</span>
                      <span className="block text-[11px] text-muted-foreground">{t('payGatewayHint', lang)}</span>
                    </span>
                  </button>
                  <button onClick={() => setPayMethod('CARD_TRANSFER')} className={cn('flex items-start gap-2.5 rounded-xl border p-3 text-start', payMethod === 'CARD_TRANSFER' ? 'border-primary bg-primary/5' : '')}>
                    <Landmark className="mt-0.5 h-5 w-5 text-primary" />
                    <span>
                      <span className="block text-sm font-bold">{t('payTransfer', lang)}</span>
                      <span className="block text-[11px] text-muted-foreground">{t('payTransferHint', lang)}</span>
                    </span>
                  </button>
                </div>
                {(quote.care?.amount ?? 0) > 0 || care ? (
                  <button
                    type="button"
                    onClick={() => setCare(!care)}
                    className={cn('flex w-full items-start gap-2.5 rounded-xl border p-3 text-start', care ? 'border-primary bg-primary/5' : '')}
                  >
                    <ShieldCheck className={cn('mt-0.5 h-4 w-4 shrink-0', care ? 'text-primary' : 'text-muted-foreground')} />
                    <span>
                      <span className="block text-sm font-bold">{fa ? 'چیزینی کر یک‌ماهه (اختیاری)' : 'ChiziNi Care — 1 month (optional)'}</span>
                      <span className="block text-[11px] text-muted-foreground">
                        {fa ? 'انجام مجدد رایگان تا یک ماه — ٪۲ مبلغ انجام کار' : 'Free redo within a month — 2% of the work amount'}
                        {(quote.care?.amount ?? 0) > 0 ? <> · <b className="ltr-num" dir="ltr">{money(quote.care?.amount ?? 0, lang)}</b> {t('toman', lang)}</> : null}
                      </span>
                    </span>
                  </button>
                ) : null}
                {payMethod === 'GATEWAY' ? (
                  <Button className="w-full font-bold gap-2" disabled={busy || busyPay} onClick={payNow}>
                    {busyPay ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                    {busyPay ? 'در حال انتقال به درگاه…' : `${t('payNow', lang)} — `}<span className="ltr-num" dir="ltr">{money(quote.total, lang)}</span>
                  </Button>
                ) : (
                  <div className="space-y-2">
                    <div className="rounded-xl border bg-secondary/40 p-3 text-xs leading-6" dir="ltr">
                      <p className="font-bold">IR (Sheba) — در صفحهٔ پرداخت تایید می‌شود</p>
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t('transferRrn', lang)}</Label>
                      <Input className="ltr-num text-start" dir="ltr" value={rrn} onChange={(e) => setRrn(e.target.value)} />
                    </div>
                    <Button className="w-full font-bold" disabled={busy} onClick={payNow}>{t('transferSubmit', lang)}</Button>
                  </div>
                )}
              </>
            )}
            <Button variant="ghost" className="w-full" onClick={() => setStep(3)}>{t('back', lang)}</Button>
          </CardContent>
        </Card>
      )}

      {/* درگاه شبیه‌سازی‌شدهٔ شاپرک/شتاب */}
      {doneCode && quote && (
        <GatewayDialog
          open={gatewayOpen}
          onOpenChange={(o) => { setGatewayOpen(o); if (!o && doneCode && step === 4) finish(doneCode); }}
          code={doneCode}
          mobile={info.mobile}
          amount={quote.total}
          lang={lang}
          onSuccess={(rrnVal) => { setGatewayOpen(false); finish(doneCode, rrnVal, 'GATEWAY'); }}
        />
      )}
    </div>
  );
}
