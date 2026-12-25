'use client';

// ─── ChiziNi Order (سفارش‌گیر SG) v0.4 — ثبت سفارش الگوبرداری‌شده از مرجع بازار ────
// نام رسمی برنامهٔ سفارش‌گیر: «ChiziNi Order» — همین برنامه بخش ثبت سفارش سایت
// چیزینی را ارتقاء می‌دهد و اپ مستقل APK/Windows/iOS به مسیر /order اشاره می‌کند.
// پیام ۳۶: تمام بخش‌های ثبت سفارش دقیقاً از روی مرجع بازار خدمات
// الگوبرداری شد — جستجوی خدمات → انتخاب خدمت → محل و تماس → ثبت درخواست؛
// پس از ثبت «سفارش برای متخصص‌های حوزه ارسال می‌شود» + «پیگیری سفارش‌ها» +
// نوار وضعیت (ثبت درخواست → پذیرش پیشنهاد → زمان‌بندی → انجام) + کارت پرداخت آفلاین.
// قیمت‌گذاری فقط سمت سرور انجام می‌شود؛ اقلام کارشناسی با برچسب «پس از کارشناسی».
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ArrowLeft, ArrowRight, CheckCircle2, ClipboardList, Loader2, PackageSearch, Plus, Search, Trash2 } from 'lucide-react';
import { useAs } from './store';
import { SgArtTile } from './artwork-sg';
import { SgInvoiceView, type SgOrderView } from './SgInvoice';
import { SG_KIND_FA, SG_GROUPS_FA, SG_GROUPS_EN, SG_SMS_ANNOUNCE_NUMBER, SG_BANK_ACCOUNTS } from '@/lib/sg';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

interface SgSub {
  key: string;
  nameFa: string;
  kind: string;
  unit: string;
  price: number | null;
  priceNote: string;
  needsModel: boolean;
  askModel: string;
}
interface SgSvc {
  key: string;
  nameFa: string;
  nameEn: string;
  groupKey: string;
  icon: string;
  descFa: string;
  scope: string;
  unit: string;
  subs: SgSub[];
}
interface Catalog {
  version: string;
  groups: { key: string; nameFa: string; nameEn: string }[];
  services: SgSvc[];
}
interface CartItem {
  subKey: string;
  titleFa: string;
  serviceName: string;
  model: string;
  details: string;
  unit: string;
  qty: number;
  unitPrice: number | null;
}
interface SgResult {
  code: string;
  total: number;
  subtotal: number;
  quotePending: boolean;
  emailSent?: boolean;
}

const money = (n: number) => n.toLocaleString('fa-IR');
const faNum = (v: number | string) => String(v).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

export default function Sofareshgir({ embedded = false, standalone = false }: { embedded?: boolean; standalone?: boolean }) {
  // embedded: ادغام سفارش‌گیر داخل بخش «ثبت سفارش» (OrderWizard) — بدون حاشیه و عرضِ صفحهٔ مستقل
  // standalone: حالت اپ مستقل ChiziNi Order (مسیر /order) — بدون منوی سایت، با میز محصولات و اعلام واریز آفلاین
  const { lang, setView } = useAs();
  const en = lang === 'en';
  const L = (faTxt: string, enTxt: string) => (en ? enTxt : faTxt);

  const [cat, setCat] = useState<Catalog | null>(null);
  const [loadErr, setLoadErr] = useState(false);
  const [group, setGroup] = useState<string>('all');
  const [q, setQ] = useState('');
  const [svc, setSvc] = useState<SgSvc | null>(null);
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1); // 5 = ثبت‌شده
  const [cart, setCart] = useState<CartItem[]>([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [region, setRegion] = useState('');
  const [timePref, setTimePref] = useState(''); // '' = در اسرع وقت
  const [addr, setAddr] = useState('');
  const [notes, setNotes] = useState('');
  const [source, setSource] = useState<'WEB' | 'APP' | 'PHONE'>('WEB');
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<SgResult | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<SgOrderView | null>(null);

  // ── پیام ۴۰ — باگ «برگشت به صفحه قبل» در اپ مستقل (مسیر /order):
  // کل ویزارد یک ورودی تاریخچه می‌گیرد؛ برگشت سیستم به‌جای خروج از اپ، به کاتالوگ (مرحلهٔ ۱)
  // برمی‌گردد — همان رفتار دکمهٔ «بازگشت» خود اپ. برگشت بین مراحل با دکمه‌های خود ویزارد است.
  const wizEntryRef = useRef(false);
  useEffect(() => {
    if (!standalone || typeof window === 'undefined') return;
    if (!wizEntryRef.current) {
      wizEntryRef.current = true;
      try { window.history.replaceState({ cnWiz: 'root' }, ''); } catch { /* noop */ }
      return;
    }
    if (step > 1 && (window.history.state as { cnWiz?: string } | null)?.cnWiz !== 'wiz') {
      try { window.history.pushState({ cnWiz: 'wiz' }, ''); } catch { /* noop */ }
    }
  }, [step, standalone]);
  useEffect(() => {
    if (!standalone) return;
    const onPop = (e: PopStateEvent) => {
      // back از ویزارد به ریشه: e.state همان ورودی «root» است (نه wiz)
      const st = (e.state ?? null) as { cnWiz?: string } | null;
      if (st?.cnWiz !== 'wiz') {
        // بازگشت کامل به کاتالوگ — بدون خروج از اپ
        setCart([]); setSvc(null); setStep(1); setResult(null); setInvoiceOrder(null); setRegion(''); setTimePref('');
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [standalone]);

  // ── پیگیری سفارش
  const [trackCode, setTrackCode] = useState('');
  const [trackPhone, setTrackPhone] = useState('');
  const [tracking, setTracking] = useState(false);
  const [trackFound, setTrackFound] = useState<SgOrderView | null>(null);

  useEffect(() => {
    fetch('/api/sg/catalog')
      .then((r) => r.json())
      .then((d: Catalog) => setCat(d))
      .catch(() => setLoadErr(true));
  }, []);

  const filtered = useMemo(() => {
    if (!cat) return [];
    const qq = q.trim();
    return cat.services.filter((s) => {
      if (group !== 'all' && s.groupKey !== group) return false;
      if (!qq) return true;
      return s.nameFa.includes(qq) || s.nameEn.toLowerCase().includes(qq.toLowerCase()) || s.subs.some((x) => x.nameFa.includes(qq));
    });
  }, [cat, group, q]);

  const cartCount = cart.reduce((a, c) => a + c.qty, 0);
  const cartSubtotal = cart.reduce((a, c) => a + (c.unitPrice ?? 0) * c.qty, 0);
  const hasExpert = cart.some((c) => c.unitPrice === null);

  const addToCart = (sub: SgSub, svcName: string) => {
    setCart((c) => {
      if (c.some((x) => x.subKey === sub.key)) return c;
      return [
        ...c,
        { subKey: sub.key, titleFa: sub.nameFa, serviceName: svcName, model: '', details: '', unit: sub.unit, qty: 1, unitPrice: sub.price },
      ];
    });
    toast.success(L(`«${sub.nameFa}» به سفارش اضافه شد`, `Added: ${sub.nameFa}`));
  };
  const patchItem = (subKey: string, p: Partial<CartItem>) => setCart((c) => c.map((x) => (x.subKey === subKey ? { ...x, ...p } : x)));
  const removeItem = (subKey: string) => setCart((c) => c.filter((x) => x.subKey !== subKey));

  // v0.4 — الگوبرداری از مرجع: «خدمت مورد نظر و محل خود را مشخص کنید» — شهر برای ارسال به متخصص‌ها الزامی است
  const canNext3 = name.trim().length >= 3 && /^0\d{10}$/.test(phone.trim()) && city.trim().length >= 2;
  // v0.2: مدل دقیق آپشن اختیاری است — هیچ سفارشی بدون مدل رد نمی‌شود

  // v0.4 — ترکیب منطقه/محله در آدرس و زمان انجام در توضیحات (بدون تغییر اسکیمای API)
  const composedAddr = [region.trim() ? `منطقه: ${region.trim()}` : '', addr.trim()].filter(Boolean).join('، ');
  const composedNotes = [`زمان مدنظر: ${timePref.trim() || 'در اسرع وقت'}`, notes.trim()].filter(Boolean).join('\n');

  const submit = useCallback(async () => {
    if (!cat) return;
    setSending(true);
    try {
      const res = await fetch('/api/sg/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cart.map((c) => ({ subKey: c.subKey, qty: c.qty, model: c.model || undefined, details: c.details || undefined })),
          fullName: name.trim(),
          phone: phone.trim(),
          email: email.trim() || undefined,
          city: city.trim() || undefined,
          address: composedAddr || undefined,
          notes: composedNotes || undefined,
          source,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.message ?? 'خطا در ثبت سفارش');
      setResult(d);
      setStep(5);
      toast.success(L('سفارش با موفقیت ثبت شد', 'Order registered successfully'));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : L('خطا در ثبت سفارش', 'Failed to register order'));
    } finally {
      setSending(false);
    }
  }, [cat, cart, name, phone, email, city, addr, region, timePref, notes, source, en, composedAddr, composedNotes]);

  const track = useCallback(async () => {
    setTracking(true);
    setTrackFound(null);
    try {
      const res = await fetch(`/api/sg/orders?code=${encodeURIComponent(trackCode.trim())}&phone=${encodeURIComponent(trackPhone.trim())}`);
      const d = await res.json();
      if (!res.ok) throw new Error(d.message ?? 'یافت نشد');
      setTrackFound(d.order);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : L('سفارش یافت نشد', 'Order not found'));
    } finally {
      setTracking(false);
    }
  }, [trackCode, trackPhone, en]);

  const reset = () => {
    setCart([]);
    setSvc(null);
    setStep(1);
    setResult(null);
    setInvoiceOrder(null);
    setRegion('');
    setTimePref('');
  };

  const resultOrder = useMemo<SgOrderView | null>(() => {
    if (!result) return null;
    return {
      code: result.code,
      fullName: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      city: city.trim(),
      address: composedAddr,
      source,
      notes: composedNotes,
      status: 'NEW',
      quotePending: result.quotePending,
      subtotal: result.subtotal,
      discount: 0,
      total: result.total,
      createdAt: new Date().toISOString(),
      items: cart.map((c) => ({ titleFa: c.titleFa, serviceName: c.serviceName, model: c.model, unit: c.unit, qty: c.qty, unitPrice: c.unitPrice ?? 0, lineTotal: (c.unitPrice ?? 0) * c.qty, details: c.details })),
      payments: [],
    };
  }, [result, name, phone, email, city, addr, region, timePref, notes, source, cart, composedAddr, composedNotes]);

  if (loadErr) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 text-center">
        <p className="font-bold">{L('کاتالوگ سفارش‌گیر در دسترس نیست', 'Order desk catalog is unavailable')}</p>
        <p className="mt-2 text-sm text-muted-foreground">{L('اتصال اینترنت را بررسی و دوباره تلاش کنید.', 'Check your connection and try again.')}</p>
        <Button variant="outline" className="mt-4" onClick={() => { setLoadErr(false); fetch('/api/sg/catalog').then((r) => r.json()).then((d: Catalog) => setCat(d)).catch(() => setLoadErr(true)); }}>
          {L('تلاش مجدد', 'Retry')}
        </Button>
      </div>
    );
  }
  if (!cat) {
    return (
      <div className={cn('flex items-center justify-center text-muted-foreground', embedded ? 'py-10' : 'py-20')}>
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  // ─── نمای نتیجه (ثبت‌شده)
  if (step === 5 && result && resultOrder) {
    return (
      <div className={cn('mx-auto max-w-2xl px-4', embedded ? 'py-4' : 'py-10')}>
        <Card className="relative overflow-hidden">
          <span aria-hidden className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full bg-[#F5B841]/10 blur-2xl" />
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <CheckCircle2 className="h-14 w-14 text-emerald-600" />
            <p className="text-lg font-extrabold">{L('سفارش شما با موفقیت ثبت شد', 'Your order has been registered')}</p>
            <p className="max-w-md text-sm text-muted-foreground">{L('سفارش شما برای متخصص‌های حوزهٔ مربوطه ارسال شد؛ وضعیت و پیشنهاد قیمت را از بخش «پیگیری سفارش‌ها» دنبال کنید. فاکتور نیز روی سرور چیزینی ثبت و به ایمیل شرکت و پنل‌های مدیر/ادمین ارسال شد.', 'Your request has been sent to the relevant specialists; follow status and quotes from "Track your orders". The invoice is also registered on the ChiziNi server and emailed to the company and manager/admin panels.')}</p>
            <p className="text-sm">{L('کد پیگیری', 'Tracking code')}: <b className="ltr-num text-lg text-emerald-700" dir="ltr">{result.code}</b></p>
            <p className="text-sm">
              {L('مبلغ نهایی', 'Final amount')}:{' '}
              <b className="ltr-num" dir="ltr">{result.quotePending ? L('پس از قیمت‌گذاری کارشناسی', 'After expert pricing') : `${money(result.total)} ${L('تومان', 'Toman')}`}</b>
            </p>
            {result.quotePending ? (
              <p className="max-w-md rounded-xl bg-secondary/50 p-3 text-xs leading-6 text-muted-foreground">
                {L('سفارش شما شامل اقلام کارشناسی است؛ کارشناس چیزینی برای قیمت قطعی و هماهنگی با شما تماس می‌گیرد.', 'Your order includes expert-priced items; a ChiziNi expert will call you for exact pricing and coordination.')}
              </p>
            ) : null}
            {/* مراحل بعدی — الگوبرداری از مرجع */}
            <div className="w-full rounded-xl bg-secondary/40 p-3 text-start">
              <p className="text-sm font-extrabold">{L('مراحل بعدی', 'Next steps')}</p>
              <ul className="mt-1.5 space-y-1 text-xs leading-6 text-muted-foreground">
                <li>{money(1)}. {L('متخصص‌های چیزینی درخواست شما را بررسی و پیشنهاد قیمت را در سفارش ثبت می‌کنند.', 'ChiziNi experts review your request and register price quotes on the order.')}</li>
                <li>{money(2)}. {L('از «پیگیری سفارش‌ها» با کد سفارش و شمارهٔ تماسِ همان سفارش، وضعیت را ببینید.', 'From "Track your orders" — with the order code and its phone — follow the status.')}</li>
                <li>{money(3)}. {L('پس از «پذیرش پیشنهاد» هماهنگی و انجام خدمت؛ فاکتور و پرداخت مستقیم با چیزینی.', 'After "offer accepted" we coordinate and perform the service; invoicing and payment are directly with ChiziNi.')}</li>
              </ul>
            </div>
            {/* کارت پرداخت آفلاین (ChiziNi Order v0.3): اعلام واریز با پیامک + دو حساب ثبتی */}
            <div className="w-full rounded-2xl border border-emerald-600/30 bg-emerald-50/50 p-4 text-start dark:bg-emerald-950/20">
              <p className="text-sm font-extrabold">{L('پرداخت غیرآنلاین (کارت‌به‌کارت)', 'Offline payment (card transfer)')}</p>
              <p className="mt-1 text-xs leading-6 text-muted-foreground">
                {L(`کد پیگیری رسید واریزی را به‌همراه مبلغ فاکتور و شمارهٔ همراه سفارش به شمارهٔ ${faNum(SG_SMS_ANNOUNCE_NUMBER)} پیامک کنید — تطبیق خودکار انجام و وضعیت پرداخت فاکتور اعلام می‌شود.`, `Send the deposit tracking code along with the invoice amount and the order phone via SMS to +98 ${SG_SMS_ANNOUNCE_NUMBER} — automatic matching announces the invoice payment status.`)}
              </p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {SG_BANK_ACCOUNTS.map((b) => (
                  <div key={b.card} className="rounded-xl border bg-background/60 p-2.5">
                    <p className="text-xs font-bold">{b.bank} — {b.purpose}</p>
                    <p className="ltr-num mt-1 text-sm font-extrabold" dir="ltr">{b.cardGrouped}</p>
                    <p className="ltr-num text-[10px] text-muted-foreground" dir="ltr">{b.shebaGrouped}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              <Button onClick={() => setInvoiceOrder(resultOrder)}>{L('مشاهدهٔ فاکتور', 'View invoice')}</Button>
              <Button variant="outline" onClick={reset}>{L('ثبت سفارش جدید', 'New order')}</Button>
              <Button variant="ghost" onClick={() => { setStep(1); setResult(null); }}>
                {L('پیگیری سفارش‌ها', 'Track orders')}
              </Button>
            </div>
          </CardContent>
        </Card>
        {invoiceOrder ? <SgInvoiceView order={invoiceOrder} onClose={() => setInvoiceOrder(null)} /> : null}
      </div>
    );
  }

  return (
    <div className={cn('mx-auto', embedded ? 'max-w-3xl' : 'max-w-5xl px-4 py-8')}>
      {/* سربرگ */}
      <div className={cn('mb-5 flex flex-wrap items-center justify-between gap-3', embedded && 'mb-3')}>
        <div className="flex items-center gap-3">
          <SgArtTile subject="clipboard" className="h-12 w-12" />
          <div>
            <h1 className="text-xl font-extrabold">
              <span dir="ltr" className="bg-gradient-to-l from-emerald-600 via-violet-600 to-orange-500 bg-clip-text text-transparent">ChiziNi Order</span>
              <span className="ms-2 text-base font-bold">{L('سفارش‌گیر چیزینی', 'سفارش‌گیر چیزینی')}</span>
            </h1>
            <p className="text-xs text-muted-foreground">
              {L('جستجوی خدمات و ثبت درخواست — دریافت سریع قیمت هر خدمت؛ سفارش شما برای متخصص‌های حوزهٔ مربوطه ارسال می‌شود.', 'Search services and submit a request — quick quotes for every service; your order goes to the relevant specialists.')}
            </p>
          </div>
        </div>
        {cart.length > 0 && step > 1 ? (
          <Badge variant="secondary" className="gap-1 text-sm">
            <ClipboardList className="h-3.5 w-3.5" />
            {L('سبد', 'Cart')}: {money(cartCount)}
          </Badge>
        ) : null}
      </div>

      {/* پیگیری سفارش‌ها — الگوبرداری از مرجع */}
      <Card className={cn('border-dashed', embedded ? 'mb-4' : 'mb-6')}>
        <CardContent className="flex flex-wrap items-end gap-2 py-4">
          <p className="w-full text-sm font-extrabold">{L('پیگیری سفارش‌ها', 'Track your orders')}</p>
          <p className="w-full pb-1 text-[11px] leading-5 text-muted-foreground">
            {L('با کد سفارش (CNR-…) و شمارهٔ تماسِ ثبت‌شده در همان سفارش، وضعیت و پیشنهاد قیمت را ببینید.', 'Use the order code (SG-…) plus the phone registered on that order to see status and quotes.')}
          </p>
          <div className="flex-1 min-w-[150px]">
            <Label htmlFor="sg-track-code" className="text-xs">{L('کد سفارش', 'Order code')}</Label>
            <Input id="sg-track-code" dir="ltr" placeholder="CNR-123456" value={trackCode} onChange={(e) => setTrackCode(e.target.value)} className="ltr-num" />
          </div>
          <div className="flex-1 min-w-[150px]">
            <Label htmlFor="sg-track-phone" className="text-xs">{L('شمارهٔ تماس سفارش', 'Order phone')}</Label>
            <Input id="sg-track-phone" dir="ltr" placeholder="09…" value={trackPhone} onChange={(e) => setTrackPhone(e.target.value)} className="ltr-num" />
          </div>
          <Button variant="outline" onClick={track} disabled={tracking || !/^(CNR|SG)-\d{6}$/.test(trackCode.trim()) || !/^0\d{10}$/.test(trackPhone.trim())} className="gap-2">
            {tracking ? <Loader2 className="h-4 w-4 animate-spin" /> : <PackageSearch className="h-4 w-4" />}
            {L('پیگیری', 'Track')}
          </Button>
        </CardContent>
      </Card>

      {/* مرحله‌ها */}
      <div className="mb-5 flex items-center gap-1.5 text-xs">
        {[
          { n: 1, t: L('جستجوی خدمات', 'Find services') },
          { n: 2, t: L('انتخاب خدمت', 'Choose service') },
          { n: 3, t: L('محل و تماس', 'Location & contact') },
          { n: 4, t: L('ثبت درخواست', 'Submit request') },
        ].map((s, i) => (
          <div key={s.n} className="flex items-center gap-1.5">
            {i > 0 ? <span className="text-muted-foreground/50">›</span> : null}
            <button
              type="button"
              onClick={() => { if (s.n < step || (s.n === 1 && cart.length === 0)) setStep(s.n as 1 | 2 | 3 | 4); else if (s.n === 2 && cart.length > 0) setStep(2); }}
              className={cn(
                'rounded-full px-2.5 py-1 font-bold transition-colors',
                step === s.n ? 'bg-primary text-primary-foreground' : step > s.n ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300' : 'text-muted-foreground hover:bg-secondary'
              )}
            >
              {money(s.n)}. {s.t}
            </button>
          </div>
        ))}
      </div>

      {/* ── مرحله ۱: انتخاب خدمت */}
      {step === 1 ? (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="absolute top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" style={{ insetInlineStart: 10 }} />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={L('جستجوی خدمات — چه خدمتی نیاز دارید؟', 'Search services — what do you need?')} className="pe-3 ps-9" />
            </div>
            <button
              type="button"
              onClick={() => setGroup('all')}
              className={cn('rounded-full px-3 py-1.5 text-xs font-bold', group === 'all' ? 'bg-primary text-primary-foreground' : 'border hover:bg-secondary')}
            >
              {L('همه', 'All')}
            </button>
            {cat.groups.map((g) => (
              <button
                key={g.key}
                type="button"
                onClick={() => setGroup(g.key)}
                className={cn('rounded-full px-3 py-1.5 text-xs font-bold', group === g.key ? 'bg-primary text-primary-foreground' : 'border hover:bg-secondary')}
              >
                {en ? g.nameEn : g.nameFa}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {filtered.map((s) => (
              <Card key={s.key} className="group transition-shadow hover:shadow-md">
                <CardContent className="flex flex-col gap-2 p-4">
                  <SgArtTile subject={s.icon} className="h-14 w-14" />
                  <p className="mt-1 text-sm font-extrabold leading-6">{en ? s.nameEn : s.nameFa}</p>
                  <p className="line-clamp-2 text-[11px] leading-5 text-muted-foreground">{s.descFa}</p>
                  <p className="text-[10px] text-muted-foreground/70">
                    {s.subs.length.toLocaleString('fa-IR')} {L('ریزخدمت', 'sub-services')}
                    {s.scope === 'WORLD' ? ` · ${L('جهانی', 'Global')}` : ''}
                  </p>
                  <Button size="sm" className="mt-auto w-full" onClick={() => { setSvc(s); setStep(2); }}>
                    <Plus className="h-4 w-4" />
                    {L('ثبت سفارش', 'Order')}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
          {filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">{L('موردی با این جستجو یافت نشد — عبارت دیگری را امتحان کنید.', 'Nothing found — try another search term.')}</p>
          ) : null}

          {/* شیوهٔ کار — الگوبرداری از مرجع */}
          <div className="mt-6 rounded-2xl border border-dashed p-4">
            <p className="text-sm font-extrabold">{L('شیوهٔ کار چیزینی', 'How ChiziNi works')}</p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { t: L('ثبت درخواست', 'Submit request'), d: L('از «جستجوی خدمات» سرویس مورد نظر را انتخاب و خدمت و محل خود را مشخص کنید.', 'Pick a service and specify what you need and where.') },
                { t: L('بررسی متخصص‌ها', 'Expert review'), d: L('سفارش شما برای متخصص‌های همان حوزه ارسال و بررسی می‌شود.', 'Your request is sent to specialists of that field for review.') },
                { t: L('دریافت و پذیرش پیشنهاد', 'Get & accept quote'), d: L('پیشنهاد قیمت را بررسی و در صورت تمایل «پذیرش پیشنهاد» را انتخاب کنید.', 'Review the quote and accept the offer you like.') },
                { t: L('انجام خدمت و پرداخت', 'Done & pay'), d: L('پس از هماهنگی، خدمت انجام و فاکتور رسمی روی سرور چیزینی صادر می‌شود.', 'After coordination the service is done and an official invoice is issued.') },
              ].map((x, i) => (
                <div key={i} className="rounded-xl bg-secondary/40 p-3">
                  <p className="text-xs font-extrabold">{money(i + 1)}. {x.t}</p>
                  <p className="mt-1 text-[11px] leading-5 text-muted-foreground">{x.d}</p>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : null}

      {/* ── مرحله ۲: ریزخدمات خدمت انتخابی */}
      {step === 2 && svc ? (
        <>
          <div className="mb-3 flex items-center gap-3">
            <SgArtTile subject={svc.icon} className="h-10 w-10" />
            <div className="flex-1">
              <p className="font-extrabold">{en ? svc.nameEn : svc.nameFa}</p>
              <p className="text-xs text-muted-foreground">{en ? SG_GROUPS_EN[svc.groupKey] : SG_GROUPS_FA[svc.groupKey]}</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setStep(1)} className="gap-1">
              <ArrowRight className="h-4 w-4 rtl:hidden" />
              <ArrowLeft className="h-4 w-4 ltr:hidden" />
              {L('خدمت دیگر', 'Other services')}
            </Button>
          </div>
          <div className="grid gap-2.5">
            {svc.subs.map((sub) => {
              const inCart = cart.find((c) => c.subKey === sub.key);
              const expert = sub.price === null;
              return (
                <Card key={sub.key} className={cn('transition-colors', inCart && 'border-emerald-600/50 bg-emerald-50/40 dark:bg-emerald-950/20')}>
                  <CardContent className="p-3.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold leading-6">
                          {sub.nameFa}
                          <Badge variant="outline" className="ms-2 text-[10px]">{en ? sub.kind : SG_KIND_FA[sub.kind] ?? sub.kind}</Badge>
                          {expert ? (
                            <Badge className="ms-2 bg-[#F5B841]/20 text-amber-800 dark:text-amber-300 text-[10px]">{L('پس از کارشناسی', 'After review')}</Badge>
                          ) : sub.price === 0 ? (
                            <Badge className="ms-2 bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300 text-[10px]">{L('رایگان', 'Free')}</Badge>
                          ) : null}
                        </p>
                        <p className="mt-0.5 text-xs leading-5 text-muted-foreground">{sub.priceNote}</p>
                        {!expert && sub.price ? (
                          <p className="mt-0.5 text-xs font-bold text-emerald-700">{money(sub.price)} {L('تومان /', 'Toman /')} {sub.unit}</p>
                        ) : null}
                      </div>
                      <Button
                        size="sm"
                        variant={inCart ? 'secondary' : 'outline'}
                        onClick={() => (inCart ? removeItem(sub.key) : addToCart(sub, en ? svc.nameEn : svc.nameFa))}
                        className="gap-1.5"
                      >
                        {inCart ? <Trash2 className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                        {inCart ? L('حذف', 'Remove') : L('افزودن', 'Add')}
                      </Button>
                    </div>
                    {inCart ? (
                      <div className="mt-3 grid gap-2 border-t pt-3 sm:grid-cols-2">
                        <div className="flex items-center gap-1.5">
                          <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => patchItem(sub.key, { qty: Math.max(1, inCart.qty - 1) })}>−</Button>
                          <Input className="h-8 w-16 text-center" dir="ltr" value={inCart.qty} onChange={(e) => patchItem(sub.key, { qty: Math.min(99, Math.max(1, parseInt(e.target.value || '1', 10))) })} />
                          <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => patchItem(sub.key, { qty: Math.min(99, inCart.qty + 1) })}>+</Button>
                          <span className="text-xs text-muted-foreground">{sub.unit}</span>
                        </div>
                        <Input
                          dir="ltr"
                          placeholder={sub.askModel || (en ? 'Exact model (optional)' : 'مدل دقیق (اختیاری)')}
                          value={inCart.model}
                          onChange={(e) => patchItem(sub.key, { model: e.target.value })}
                          className="h-9"
                        />
                        <Input
                          placeholder={en ? 'Details (optional)' : 'توضیحات قلم (اختیاری)'}
                          value={inCart.details}
                          onChange={(e) => patchItem(sub.key, { details: e.target.value })}
                          className="h-9 sm:col-span-2"
                        />
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              );
            })}
          </div>
          <div className="sticky bottom-3 mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border bg-background/95 p-3 shadow-lg backdrop-blur">
            <p className="text-sm">
              {L('سبد', 'Cart')}: <b>{money(cartCount)}</b> {L('قلم', 'items')}
              {cartSubtotal > 0 ? ` · ${L('جمع قیمت‌دار', 'Priced subtotal')}: <b>${money(cartSubtotal)}</b> ${L('تومان', 'Toman')}` : ''}
              {hasExpert ? ` · ${L('شامل اقلام کارشناسی', 'Includes expert-priced items')}` : ''}
            </p>
            <Button disabled={cart.length === 0} onClick={() => setStep(3)} className="gap-1.5">
              {L('ادامه', 'Continue')}
              <ArrowLeft className="h-4 w-4 rtl:hidden" />
              <ArrowRight className="h-4 w-4 ltr:hidden" />
            </Button>
          </div>
        </>
      ) : null}

      {/* ── مرحله ۳: محل و تماس — ترتیب مرجع: اول نام شهر، بعد منطقه، آدرس، زمان، توضیحات، سپس تماس */}
      {step === 3 ? (
        <Card>
          <CardContent className="grid gap-3 p-5 sm:grid-cols-2">
            <p className="text-sm font-extrabold sm:col-span-2">{L('محل درخواست', 'Request location')}</p>
            <div>
              <Label htmlFor="sg-city">{en ? 'City name *' : 'نام شهر'} *</Label>
              <Input id="sg-city" value={city} onChange={(e) => setCity(e.target.value)} placeholder={en ? 'e.g. Tehran' : 'مثلاً تهران'} />
            </div>
            <div>
              <Label htmlFor="sg-region">{en ? 'District / neighborhood (optional)' : 'منطقه / محله (اختیاری)'}</Label>
              <Input id="sg-region" value={region} onChange={(e) => setRegion(e.target.value)} placeholder={en ? 'e.g. Saadat-Abad' : 'مثلاً سعادت‌آباد'} />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="sg-addr">{en ? 'Exact address (optional — onsite services)' : 'آدرس دقیق (اختیاری — خدمات در محل)'}</Label>
              <Input id="sg-addr" value={addr} onChange={(e) => setAddr(e.target.value)} placeholder={en ? 'Address (for onsite services)' : 'برای خدمات در محل'} />
            </div>
            <div className="sm:col-span-2">
              <Label>{en ? 'Preferred time' : 'زمان انجام درخواست'}</Label>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setTimePref('')}
                  className={cn('rounded-full px-3 py-1.5 text-xs font-bold', timePref.trim() === '' ? 'bg-primary text-primary-foreground' : 'border hover:bg-secondary')}
                >
                  {L('در اسرع وقت', 'As soon as possible')}
                </button>
                <button
                  type="button"
                  onClick={() => { if (timePref.trim() === '') setTimePref(' '); }}
                  className={cn('rounded-full px-3 py-1.5 text-xs font-bold', timePref.trim() !== '' ? 'bg-primary text-primary-foreground' : 'border hover:bg-secondary')}
                >
                  {L('زمان مشخص', 'Specific time')}
                </button>
                {timePref.trim() !== '' ? (
                  <Input
                    value={timePref}
                    onChange={(e) => setTimePref(e.target.value)}
                    placeholder={en ? 'e.g. Thursday 10 a.m.' : 'مثلاً پنجشنبه ساعت ۱۰ صبح'}
                    className="h-9 w-full sm:w-72"
                  />
                ) : null}
              </div>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="sg-notes">{en ? 'Request description (optional)' : 'توضیحات درخواست (اختیاری)'}</Label>
              <Input id="sg-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={en ? 'Anything the expert should know' : 'هر نکته‌ای که کارشناس باید بداند'} />
            </div>
            <p className="mt-2 text-sm font-extrabold sm:col-span-2">{L('مشخصات تماس', 'Contact details')}</p>
            <div>
              <Label htmlFor="sg-name">{en ? 'Full name' : 'نام و نام خانوادگی'} *</Label>
              <Input id="sg-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={en ? 'Full name' : 'مثلاً رضا محمدی'} />
            </div>
            <div>
              <Label htmlFor="sg-phone">{en ? 'Phone' : 'شمارهٔ تماس'} *</Label>
              <Input id="sg-phone" dir="ltr" className="ltr-num" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="09123456789" />
            </div>
            <div>
              <Label htmlFor="sg-email">{en ? 'Email (optional — invoice copy)' : 'ایمیل (اختیاری — نسخهٔ فاکتور)'}</Label>
              <Input id="sg-email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
            <div className="sm:col-span-2">
              <Label>{en ? 'Order source' : 'منبع ثبت سفارش'}</Label>
              <div className="mt-1 flex gap-1.5">
                {([['WEB', L('وب‌سایت', 'Website')], ['APP', L('برنامه', 'App')], ['PHONE', L('تلفنی — اپراتور', 'Phone — operator')]] as const).map(([v, lbl]) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setSource(v as 'WEB' | 'APP' | 'PHONE')}
                    className={cn('rounded-full px-3 py-1.5 text-xs font-bold', source === v ? 'bg-primary text-primary-foreground' : 'border hover:bg-secondary')}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-1 flex justify-between sm:col-span-2">
              <Button variant="ghost" onClick={() => setStep(2)} className="gap-1">
                <ArrowRight className="h-4 w-4 rtl:hidden" />
                <ArrowLeft className="h-4 w-4 ltr:hidden" />
                {L('بازگشت به سبد', 'Back to cart')}
              </Button>
              <Button disabled={!canNext3} onClick={() => setStep(4)} className="gap-1.5">
                {L('بازبینی و ثبت', 'Review & submit')}
                <ArrowLeft className="h-4 w-4 rtl:hidden" />
                <ArrowRight className="h-4 w-4 ltr:hidden" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* ── مرحله ۴: بازبینی و ثبت */}
      {step === 4 ? (
        <Card>
          <CardContent className="p-5">
            <p className="mb-3 font-extrabold">{L('بازبینی سفارش', 'Order review')}</p>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-secondary/70 text-xs">
                    <th className="border px-2 py-1.5">#</th>
                    <th className="border px-2 py-1.5 text-start">{L('خدمت', 'Service')}</th>
                    <th className="border px-2 py-1.5 text-start">{L('ریزخدمت', 'Sub-service')}</th>
                    <th className="border px-2 py-1.5">{L('تعداد', 'Qty')}</th>
                    <th className="border px-2 py-1.5">{L('جمع', 'Total')}</th>
                    <th className="no-print border px-2 py-1.5" aria-label={L('حذف', 'Remove')} />
                  </tr>
                </thead>
                <tbody>
                  {cart.map((c, i) => (
                    <tr key={c.subKey}>
                      <td className="border px-2 py-1.5 text-center">{money(i + 1)}</td>
                      <td className="border px-2 py-1.5">{c.serviceName}</td>
                      <td className="border px-2 py-1.5">
                        {c.titleFa}
                        {c.model ? <span className="block text-xs text-muted-foreground" dir="ltr">{c.model}</span> : null}
                        {c.details ? <span className="block text-xs text-muted-foreground">{c.details}</span> : null}
                      </td>
                      <td className="border px-2 py-1.5 text-center">{money(c.qty)} {c.unit}</td>
                      <td className="border px-2 py-1.5 text-center font-bold">{c.unitPrice === null ? L('پس از کارشناسی', 'After review') : `${money((c.unitPrice ?? 0) * c.qty)}`}</td>
                      <td className="no-print border px-2 py-1.5 text-center">
                        <button type="button" onClick={() => removeItem(c.subKey)} aria-label={L('حذف قلم', 'Remove item')} className="text-muted-foreground hover:text-destructive">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-3 flex flex-col items-end gap-0.5 text-sm">
              <p>{L('جمع اقلام قیمت‌دار', 'Priced subtotal')}: <b className="ltr-num" dir="ltr">{money(cartSubtotal)}</b> {L('تومان', 'Toman')}</p>
              {hasExpert ? <p className="text-xs text-muted-foreground">{L('قیمت اقلام کارشناسی پس از تماس کارشناس قطعی می‌شود.', 'Expert-priced items are finalized after the expert call.')}</p> : null}
            </div>
            <div className="mt-3 rounded-xl bg-secondary/40 p-3 text-sm leading-6">
              <p><b>{name.trim()}</b> — <span className="ltr-num" dir="ltr">{phone.trim()}</span>{email.trim() ? ` · ${email.trim()}` : ''}</p>
              {city.trim() || region.trim() || addr.trim() ? <p className="text-muted-foreground">{[city.trim(), region.trim() ? `منطقه ${region.trim()}` : '', addr.trim()].filter(Boolean).join('، ')}</p> : null}
              <p className="text-xs text-muted-foreground">{L('زمان انجام', 'Preferred time')}: {timePref.trim() || L('در اسرع وقت', 'As soon as possible')}</p>
              {notes.trim() ? <p className="text-xs text-muted-foreground">{L('توضیحات', 'Notes')}: {notes.trim()}</p> : null}
            </div>
            <div className="mt-4 flex justify-between">
              <Button variant="ghost" onClick={() => setStep(3)}>{L('بازگشت', 'Back')}</Button>
              <Button disabled={sending || cart.length === 0} onClick={submit} className="gap-2 min-w-36">
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                {L('ثبت نهایی سفارش', 'Submit order')}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* نتیجهٔ پیگیری */}
      {trackFound && !invoiceOrder ? <SgInvoiceView order={trackFound} onClose={() => setTrackFound(null)} /> : null}
      {invoiceOrder && !trackFound ? <SgInvoiceView order={invoiceOrder} onClose={() => setInvoiceOrder(null)} /> : null}

      {/* میان‌بر میز کالا — در حالت اپ مستقل، پیوند به سایت چیزینی */}
      {standalone ? (
        <p className="mt-6 text-center text-xs text-muted-foreground">
          {L('میز کالا و میز محصولات در سایت اصلی چیزینی فعال است — برای خرید کالا و دانلود برنامه‌ها به سایت مراجعه کنید.', 'The goods and products desks are available on the main ChiziNi website — visit the site for goods purchases and app downloads.')}
        </p>
      ) : (
        <p className="mt-6 text-center text-xs text-muted-foreground">
          {L('برای خرید کالای مشخص از میز کالای اصلی سایت استفاده کنید.', 'For specific goods purchases, use the main goods desk.')}{' '}
          <button type="button" className="font-bold text-emerald-700 underline underline-offset-4" onClick={() => setView('products')}>
            {L('رفتن به میز کالا', 'Go to goods desk')}
          </button>
        </p>
      )}

      {/* حالت اپ مستقل (ChiziNi Order): میز محصولات + اعلام واریز */}
      {standalone ? (
        <div className="mx-auto mt-4 max-w-2xl rounded-2xl border border-dashed p-4">
          <p className="text-sm font-extrabold">{L('میز محصولات چیزینی — نمونه‌کارها و دانلود برنامه‌ها', 'ChiziNi products desk — portfolio & app downloads')}</p>
          <div className="mt-2 grid gap-2 text-xs leading-6 text-muted-foreground">
            <p>• {L('حسابدارت (موتور حسابداری شخصی‌ساز) و برنامهٔ حسابداری سفارشی چیزینی — اشتراک و خدمت نصب از میز محصولات سایت.', 'HesabDarat engine and the custom ChiziNi accounting app — subscription and installation via the site products desk.')}</p>
            <p>• {L('چیزی‌نی (ChiziNi.ir) — پلتفرم سفارش‌گیری خدمات و بسته‌های پستی با متخصصین تأییدشده.', 'ChiziNi (ChiziNi.ir) — services & postal-parcel ordering platform with verified experts.')}</p>
            <p>• {L('ChiziNi Order — همین برنامهٔ ثبت سفارش؛ نسخهٔ اندروید، ویندوز و iOS دارد.', 'ChiziNi Order — this very order app; Android, Windows and iOS builds are available.')}</p>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {L('اعلام واریز آفلاین: کد پیگیری رسید + مبلغ + شمارهٔ همراه را به شمارهٔ ', 'Offline deposit announce: send the deposit tracking code + amount + phone to ')}
            <b className="ltr-num" dir="ltr">{faNum(SG_SMS_ANNOUNCE_NUMBER)}</b>
            {L(' پیامک کنید.', ' via SMS.')}
          </p>
        </div>
      ) : null}
    </div>
  );
}
