'use client';

import { useEffect, useRef, useState } from 'react';
import { ThemeProvider } from 'next-themes';
import { Zap, Moon, Sun, Languages, Menu, X, MoreHorizontal, Globe2, ShoppingBag, Sparkles, FileText, ChevronRight } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useAs, type View } from './store';
import { t } from './i18n';
import Holding from './Holding';
import Catalog from './Catalog';
import Products from './Products';
import Market from './Market';
import Invest from './Invest';
import Fund from './Fund';
import OrderWizard from './OrderWizard';
import Sofareshgir from './Sofareshgir';
import Track from './Track';
import Help from './Help';
import Contact from './Contact';
import Join from './Join';
import Admin from './Admin';
import Hamkar from './Hamkar'; // v1.0.1 — پنل همکار/معرف
// پیام ۳۳: چت‌بات «پشتیبانی هوشمند» به‌کلی از سایت حذف شد (حذف دخالت هوش مصنوعی به دستور مالک)
import GetAppButton from './GetApp';
import { MIZKALA_PUBLIC_ENABLE, OWN_PUBLIC_ENABLE } from '@/lib/constants';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

function NavButtons({ lang, view, setView, onPick, className }: { lang: 'fa' | 'en'; view: View; setView: (v: View) => void; onPick?: () => void; className?: string }) {
  // پیام ۳۰ (۱۴۰۵/۰۹/۲۹): منو سبک شد — «ترمینال بازار» و «ChiziNi Order» از منوی سایت حذف؛
  // ترمینال فقط در بخش اعمال تغییرات و نوسانات قیمت‌ها (پنل ادمین) و ثبت سفارش کل سایت فقط با موتور ChiziNi Order (/order).
  const go = (v: View) => {
    setView(v);
    onPick?.();
  };
  const primary: { key: View; label: string }[] = [
    { key: 'home', label: t('navHolding', lang) },
    { key: 'services', label: t('navServices', lang) },
    // پیام ۳۰: «ChiziNi Order» از منو حذف شد — ثبت سفارش کل سایت فقط با همان موتور در «ثبت سفارش» (view order) و مسیر /order انجام می‌شود
    // پیام ۳۰: «ترمینال بازار» از منو حذف شد — فقط در بخش اعمال تغییرات و نوسانات قیمت‌ها (تب قیمت روزانهٔ پنل ادمین) باقی می‌ماند
    // پیام ۲۱: تا تأیید قیمت‌ها، میز کالا از منو حذف می‌شود
    ...(MIZKALA_PUBLIC_ENABLE ? [{ key: 'products' as View, label: t('navGoods', lang) }] : []),
    ...(OWN_PUBLIC_ENABLE ? [{ key: 'own' as View, label: t('navOwn', lang) }] : []), // پیام ۲۷: میز محصولات تا تکمیل دیتا از منو پنهان است
    { key: 'invest', label: t('navInvest', lang) },
    { key: 'fund', label: t('navFund', lang) },
  ];
  const secondary: { key: View; label: string }[] = [
    { key: 'track', label: t('navTrack', lang) },
    { key: 'help', label: t('navHelp', lang) },
    { key: 'join', label: t('navJoin', lang) },
    { key: 'hamkar', label: lang === 'fa' ? 'پنل همکار' : 'Partner panel' }, // v1.0.1
    { key: 'contact', label: t('navContact', lang) },
    // پیام ۲۶: ورود ادمین/مالک از برنامهٔ مشتری حذف شد — پنل فقط از مسیر مستقیم /admin (خارج از اپ مشتری)
  ];
  return (
    <div className={className}>
      {primary.map((n) => (
        <Button
          key={n.key}
          variant={view === n.key ? 'default' : 'ghost'}
          size="sm"
          onClick={() => go(n.key)}
        >
          {n.label}
        </Button>
      ))}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant={secondary.some((s) => s.key === view) ? 'default' : 'ghost'} size="sm" aria-label={t('moreMenu', lang)}>
            <MoreHorizontal className="h-4 w-4" />
            <span className="hidden xl:inline">{t('moreMenu', lang)}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          {secondary.map((n) => (
            <DropdownMenuItem key={n.key} onClick={() => go(n.key)} className={view === n.key ? 'bg-secondary font-bold' : ''}>
              {n.label}
            </DropdownMenuItem>
          ))
          }
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

/** سوییچ نسخهٔ ایران (fa) / جهانی (en) — پیام ۱۴ */
function EditionSwitch({ compact = false }: { compact?: boolean }) {
  const { lang, edition, setEdition, setLang } = useAs();
  const pick = (e: 'IRAN' | 'WORLD') => {
    setEdition(e);
    setLang(e === 'WORLD' ? 'en' : 'fa'); // نسخهٔ ایران fa — نسخهٔ جهانی en
  };
  return (
    <div className={`flex items-center rounded-lg border overflow-hidden ${compact ? 'h-9' : 'h-8'}`} role="group" aria-label="edition">
      <button
        type="button"
        className={`flex items-center gap-1 px-2 h-full text-[11px] font-bold transition-colors ${edition === 'IRAN' ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary'}`}
        onClick={() => pick('IRAN')}
      >
        <Globe2 className="h-3 w-3" />
        {t('editionIRAN', lang)}
      </button>
      <button
        type="button"
        className={`flex items-center gap-1 px-2 h-full text-[11px] font-bold transition-colors ${edition === 'WORLD' ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary'}`}
        onClick={() => pick('WORLD')}
      >
        {t('editionWORLD', lang)}
      </button>
    </div>
  );
}

/** پیام ۲۷ (v11): پردهٔ «به‌زودی» میز محصولات + نمونه‌کارها — تا تکمیل دیتا؛ دادهٔ OWN در DB حفظ می‌شود */
function OwnSoon() {
  const { lang, setView: setViewNav } = useAs();
  const fa = lang === 'fa';
  return (
    <div className="mx-auto max-w-2xl px-4 py-14">
      <Card className="cn-glass cn-tilt3d cn-enter relative overflow-hidden text-center">
        <span aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#F5B841]/10 blur-2xl" />
        <CardContent className="flex flex-col items-center gap-4 py-12">
          <span className="cn-float flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-[0_8px_24px_-8px_hsl(var(--primary)/0.45)]">
            <Sparkles className="h-8 w-8" />
          </span>
          <p className="text-lg font-extrabold">
            {fa ? 'میز محصولات و نمونه‌کارها — به‌زودی' : 'Products & portfolio — coming soon'}
          </p>
          <p className="max-w-md text-sm leading-7 text-muted-foreground">
            {fa
              ? 'تا تکمیل دیتای محصولات و نمونه‌کارهای واقعی، این بخش طبق قاعدهٔ طلایی چیزی‌نی با برچسب «به‌زودی» بسته است — چیزی ناقص یا جعلی نمایش داده نمی‌شود. سفارش میز کالا و خدمات کامل فعال است.'
              : 'Until real product and portfolio data is complete, this section stays closed with an honest “coming soon” label — nothing fake is shown. Goods desk and services ordering remain fully active.'}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setViewNav('services')}>{fa ? 'میز خدمات' : 'Services'}</Button>
            <Button variant="outline" onClick={() => setViewNav('products')}>{fa ? 'میز کالا' : 'Goods desk'}</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/** پیام ۲۱: پردهٔ موقت میز کالا — تا تأیید قیمت‌ها */
function MizkalaDisabled() {
  const { lang, setView: setViewNav } = useAs();
  const fa = lang === 'fa';
  return (
    <div className="mx-auto max-w-2xl px-4 py-14">
      <Card className="cn-glass cn-tilt3d cn-enter relative text-center">
        <CardContent className="flex flex-col items-center gap-4 py-12">
          <span className="cn-float flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-[0_8px_24px_-8px_hsl(var(--primary)/0.45)]">
            <ShoppingBag className="h-8 w-8" />
          </span>
          <p className="text-lg font-extrabold">
            {fa ? 'میز کالا موقتاً غیرفعال است' : 'Goods desk is temporarily disabled'}
          </p>
          <p className="max-w-md text-sm leading-7 text-muted-foreground">
            {fa
              ? 'نمایش موجودی و قیمت کالا تا نهایی‌شدن و تأیید قیمت‌ها موقتاً غیرفعال شده است. به‌زودی با قیمت‌های تأییدشده دوباره افتتاح می‌شود. برای مشاوره و خرید، با پشتیبانی تماس بگیرید.'
              : 'Inventory and pricing display is temporarily disabled until prices are confirmed. The goods desk will reopen soon with approved prices. Contact support for purchases.'}
          </p>
          <Button variant="outline" onClick={() => setViewNav('services')}>
            {fa ? 'رفتن به میز خدمات' : 'Go to services desk'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

function Header() {
  const { lang, setLang, view, setView, goBack, edition } = useAs();
  const { setTheme, resolvedTheme } = useTheme();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
  }, [lang]);

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-3 sm:px-4">
        <button className="flex items-center gap-2 shrink-0" onClick={() => setView('home')} aria-label="ChiziNi چیزی‌نی">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Zap className="h-5 w-5" />
          </span>
          <span className="hidden sm:block font-extrabold text-lg tracking-tight">{t('brand', lang)}</span>
        </button>

        <div className="mx-auto hidden md:flex items-center gap-1">
          <NavButtons lang={lang} view={view} setView={setView} />
        </div>

        {/* پیام ۴۱ — دکمهٔ بازگشت: برگشت به نمای قبلی، نه خروج از برنامه */}
        {view !== 'home' && (
          <button
            onClick={goBack}
            aria-label={lang === 'fa' ? 'بازگشت به صفحهٔ قبل' : 'Go back'}
            title={lang === 'fa' ? 'بازگشت به صفحهٔ قبل' : 'Go back'}
            className="flex h-9 items-center gap-1 rounded-xl border bg-background px-2.5 text-xs font-bold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <ChevronRight className="h-4 w-4 rtl:rotate-0 ltr:rotate-180" />
            <span className="hidden sm:inline">{lang === 'fa' ? 'بازگشت' : 'Back'}</span>
          </button>
        )}

        <div className="ms-auto md:ms-0 flex items-center gap-1.5">
          {/* پیام ۲۴: سوییچ نسخه حذف شد — در برنامهٔ ایران نامی از نسخهٔ جهانی نمی‌آید */}
          <GetAppButton />
          <Button
            variant="ghost"
            size="icon"
            aria-label="language"
            onClick={() => setLang(lang === 'fa' ? 'en' : 'fa')}
          >
            <span className="flex items-center gap-1 text-xs font-bold">
              <Languages className="h-4 w-4" />
              {lang === 'fa' ? 'EN' : 'FA'}
            </span>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="theme"
            onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          >
            <Sun className="h-4.5 w-4.5 hidden dark:block" />
            <Moon className="h-4.5 w-4.5 dark:hidden" />
          </Button>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label="menu">
                {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </Button>
            </SheetTrigger>
            <SheetContent side={lang === 'fa' ? 'right' : 'left'} className="cn-glass w-72">
              <SheetTitle className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <Zap className="h-4 w-4" />
                </span>
                {t('brand', lang)}
              </SheetTitle>
              <div className="mt-4 flex flex-col gap-1.5">
                <NavButtons lang={lang} view={view} setView={setView} onPick={() => setOpen(false)} className="flex flex-col gap-1.5 items-stretch [&>button]:justify-center" />
                <div className="mt-1 flex justify-center pb-2">
                  <GetAppButton />
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

function Footer() {
  const { lang, edition } = useAs();
  const [phone, setPhone] = useState('09014700109');
  const [version, setVersion] = useState('');

  // تلفن پشتیبانی فقط همین‌جا (فوتر) نمایش داده می‌شود — طبق پیام ۱۰
  useEffect(() => {
    fetch('/api/settings')
      .then((r) => r.json())
      .then((d) => {
        if (d?.settings?.SUPPORT_PHONE) setPhone(d.settings.SUPPORT_PHONE);
        if (d?.settings?.VERSION) setVersion(d.settings.VERSION);
      })
      .catch(() => {});
  }, []);

  // نسخهٔ ایران fa / نسخهٔ جهانی en — پسوند نسخه طبق نسخهٔ فعال
  const displayVersion = version ? version.replace(/-(IR|WORLD)$/, edition === 'WORLD' ? '-WORLD' : '-IR') : '';

  const fmtPhone = (p: string) => p.replace(/^(\d{4})(\d{3})(\d{4})$/, '$1 $2 $3').replace(/[0-9]/g, (c) => '۰۱۲۳۴۵۶۷۸۹'[Number(c)]);

  return (
    <footer className="mt-auto border-t bg-secondary/50">
      {/* نوار سه‌رنگ برند — پوست و استخوان قالب (v1.0) */}
      <div className="h-1.5 brand-tricolor-bar" />
      <div className="mx-auto max-w-6xl px-4 py-6 grid gap-4 sm:grid-cols-3 text-sm">
        <div>
          <p className="font-bold mb-1.5">{t('brand', lang)}</p>
          <p className="brand-tricolor-text text-xs font-extrabold mb-1.5">{t('slogan', lang)}</p>
          <p className="text-muted-foreground leading-6">{t('tagline', lang)}</p>
          {displayVersion && (
            <p className="mt-1.5 text-xs text-muted-foreground/80">
              {t('versionDomain', lang).replace('{v}', displayVersion)}
            </p>
          )}
        </div>
        <div>
          <p className="font-bold mb-1.5">{t('rules', lang)}</p>
          <p className="text-muted-foreground leading-6">{t('footerRules', lang)}</p>
          {/* راهنمای پلن — معرفی و تخفیف (تسک ۸) — PDF در /docs/ */}
          <a
            href="/docs/ChiziNi-Plan-Guide-v1.0-fa.pdf"
            target="_blank"
            rel="noreferrer"
            className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
          >
            <FileText className="h-3.5 w-3.5" />
            راهنمای پلن — معرفی و تخفیف
          </a>
        </div>
        <div>
          <p className="font-bold mb-1.5">{t('support', lang)}</p>
          <a href={`tel:${phone}`} className="ltr-num block text-primary font-bold leading-6 hover:underline" dir="ltr">{fmtPhone(phone)}</a>
          <p className="text-muted-foreground leading-6 mt-1" dir="ltr">info@chizini.ir</p>
          <p className="text-xs text-muted-foreground/70 mt-2">{t('footerLangs', lang)}</p>
        </div>
      </div>
    </footer>
  );
}

export default function AsApp({ initialView }: { initialView?: View } = {}) {
  const { view, edition, setEdition, setLang, setView } = useAs();

  // پیام ۳۵: پس از رفرش، کاربر روی همان صفحه می‌ماند — صفحه به خانه «نمی‌پرد»
  // پیام ۴۰: اولویت با هش آدرس است (#services و…) تا لینک عمقی هم کار کند؛ بعد localStorage
  const restoredRef = useRef(false);
  useEffect(() => {
    if (restoredRef.current || initialView) return;
    restoredRef.current = true;
    try {
      const valid: View[] = ['home', 'services', 'sg', 'products', 'own', 'market', 'invest', 'fund', 'order', 'track', 'help', 'contact', 'join', 'hamkar'];
      const fromHash = (window.location.hash || '').replace(/^#/, '') as View;
      if (valid.includes(fromHash)) {
        setView(fromHash, 'replace');
        return;
      }
      const saved = localStorage.getItem('chizini-view') as View | null;
      if (saved && valid.includes(saved)) setView(saved, 'replace');
    } catch { /* noop */ }
  }, []);

  // پیام ۳۵: ذخیرهٔ نمای فعلی برای پایداری رفرش
  useEffect(() => {
    try { localStorage.setItem('chizini-view', view); } catch { /* noop */ }
  }, [view]);

  // پیام ۳۵: با تغییر نما اسکرول به بالای صفحه — موقعیت صفحه قابل پیش‌بینی می‌ماند
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view]);

  // v1.0.1: ضدکلاهبرداری — نبض موقعیت زنده (سطح شبکه؛ بدون GPS و بدون مزاحمت کاربر)
  // هر ۶۰ ثانیه + تغییر نمای صفحه؛ شناسهٔ ناشناس نشست در localStorage
  useEffect(() => {
    const SID_KEY = 'chizini-geo-sid';
    let sid = '';
    try {
      sid = localStorage.getItem(SID_KEY) ?? '';
      if (!sid) {
        sid = (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`).slice(0, 36);
        localStorage.setItem(SID_KEY, sid);
      }
    } catch { sid = 'anon'; }
    const ping = (path: string) => {
      try {
        const body = JSON.stringify({ sid, path, kind: 'PING' });
        if (navigator.sendBeacon) {
          navigator.sendBeacon('/api/geo/ping', new Blob([body], { type: 'text/plain' }));
        } else {
          fetch('/api/geo/ping', { method: 'POST', body, keepalive: true }).catch(() => {});
        }
      } catch { /* noop */ }
    };
    ping(window.location.pathname + window.location.search);
    const t = setInterval(() => ping(window.location.pathname + window.location.search), 60000);
    return () => clearInterval(t);
  }, []);

  // نبض روی تغییر نمای صفحه (فرهنگ مکانی «صفحهٔ فعلی» برای ضدکلاهبرداری)
  useEffect(() => {
    try {
      const sid = localStorage.getItem('chizini-geo-sid') ?? '';
      if (sid && navigator.sendBeacon) {
        navigator.sendBeacon('/api/geo/ping', new Blob([JSON.stringify({ sid, path: `view:${view}` })], { type: 'text/plain' }));
      }
    } catch { /* noop */ }
  }, [view]);

  // نمای اولیهٔ اختصاصی (مثلاً مسیر مستقل پنل مدیریت /admin — پیام ۱۴)
  useEffect(() => {
    if (initialView) setView(initialView, 'replace'); // پیام ۴۰: replace — ورودی تاریخچهٔ اضافه نسازد
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // پیام ۴۰ — باگ «برگشت به صفحه قبل»: تا امروز هیچ ورودی تاریخچه‌ای ساخته نمی‌شد و دکمهٔ
  // برگشت (اندروید/مرورگر) به‌جای نمای قبلی به‌کلی از اپ/سایت خارج می‌شد. با pushState در
  // store.setView هر نما ورودی خودش را دارد؛ اینجا popstate همان نما را بازیابی می‌کند.
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const valid: View[] = ['home', 'services', 'sg', 'products', 'own', 'market', 'invest', 'fund', 'order', 'track', 'help', 'contact', 'join', 'admin', 'hamkar'];
      const st = e.state as { cnView?: View } | null;
      const fromHash = (window.location.hash || '').replace(/^#/, '') as View;
      const v = st?.cnView && valid.includes(st.cnView) ? st.cnView : valid.includes(fromHash) ? fromHash : null;
      // v=null یعنی آخرین ورودی مصرف شده است — برگشت بعدی طبق عادت به محیط بیرون اپ می‌رود
      if (v && v !== useAs.getState().view) useAs.setState({ view: v });
      window.scrollTo(0, 0);
    };
    window.addEventListener('popstate', onPop);
    // نخستین ورودی تاریخچه هم شناسنامهٔ نما را بگیرد (replace — ورودی اضافه نمی‌سازد)
    try {
      const cur = useAs.getState().view;
      window.history.replaceState({ cnView: cur }, '', `${window.location.pathname}${window.location.search}#${cur}`);
    } catch { /* noop */ }
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // نسخهٔ ایران fa / نسخهٔ جهانی en — پارامتر آدرس (برای APK نسخهٔ جهانی):
  // ?lang=en&edition=WORLD یا ?lang=fa&edition=IRAN
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const ed = p.get('edition');
    const lg = p.get('lang');
    if (ed === 'WORLD' || ed === 'IRAN') setEdition(ed);
    if (lg === 'fa' || lg === 'en') setLang(lg);
    else if (ed === 'WORLD') setLang('en');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // نصب PWA — ثبت service worker (PRD §12)
  useEffect(() => {
    if ('serviceWorker' in navigator && window.location.protocol === 'https:') {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1">
          {view === 'home' && <Holding />}
          {view === 'services' && <Catalog />}
          {/* سفارش‌گیر (SG) v0.2 — ثبت سفارش خدمات/ریزخدمات + فاکتور مشتری */}
          {view === 'sg' && <Sofareshgir />}
          {/* پیام ۲۱: تا تأیید قیمت‌ها، مسیر میز کالا پردهٔ «موقتاً غیرفعال» می‌گیرد */}
          {view === 'products' && (MIZKALA_PUBLIC_ENABLE ? <Products /> : <MizkalaDisabled />)}
          {/* پیام ۲۷ (v11): میز محصولات تا تکمیل دیتا → صفحهٔ برند‌شدهٔ «به‌زودی» */}
          {view === 'own' && (OWN_PUBLIC_ENABLE ? <Products own /> : <OwnSoon />)}
          {view === 'market' && edition === 'IRAN' && <Market />}
          {view === 'invest' && <Invest />}
          {view === 'fund' && <Fund />}
          {view === 'order' && <OrderWizard />}
          {view === 'track' && <Track />}
          {view === 'help' && <Help />}
          {view === 'join' && <Join />}
          {view === 'hamkar' && <Hamkar />}
          {view === 'contact' && <Contact />}
          {view === 'admin' && <Admin />}
        </main>
        <Footer />
      </div>
    </ThemeProvider>
  );
}
