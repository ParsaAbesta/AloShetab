'use client';

import { motion } from 'framer-motion';
import { Briefcase, ShoppingBag, TrendingUp, HeartHandshake, ArrowLeft, ArrowRight, ShieldCheck, Search, Package, Wrench, Loader2, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAs } from './store';
import { t } from './i18n';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { money } from './util';
import { MIZKALA_PUBLIC_ENABLE } from '@/lib/constants';
import GetAppButton from './GetApp';

const PILLARS = [
  // سه‌رنگ مهندسی‌شدهٔ برند: خدمات = سبز (هویت اصلی) | کالا = بنفش (لایهٔ ویژه) | سرمایه‌گذاری = نارنجی (انرژی/رشد) | صندوق حمایت = پیوند بنفش→نارنجی
  { view: 'services' as const, icon: Briefcase, tKey: 'pillar1t' as const, dKey: 'pillar1d' as const, accent: 'from-brand-green to-brand-green-deep' },
  { view: 'products' as const, icon: ShoppingBag, tKey: 'pillar2t' as const, dKey: 'pillar2d' as const, accent: 'from-brand-purple to-violet-800' },
  { view: 'invest' as const, icon: TrendingUp, tKey: 'pillar3t' as const, dKey: 'pillar3d' as const, accent: 'from-brand-orange to-orange-700' },
  { view: 'fund' as const, icon: HeartHandshake, tKey: 'pillar4t' as const, dKey: 'pillar4d' as const, accent: 'from-brand-purple to-brand-orange' },
];

interface SearchHit {
  type: 'SERVICE' | 'PRODUCT' | 'PART';
  key: string;
  titleFa: string;
  titleEn: string;
  subFa: string;
  price: number;
  currency: string;
  edition: string | null;
  icon: string;
}

/** نوار جستجوی سراسری — طبق پیام ۱۱ زیر اسلایدر سایت، تقریباً بالای صفحه */
function GlobalSearchBar({ lang }: { lang: 'fa' | 'en' }) {
  const { setView, setEdition, edition } = useAs();
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<SearchHit[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [aiHint, setAiHint] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const fa = lang === 'fa';

  useEffect(() => {
    if (q.trim().length < 2) {
      setHits(null);
      setAiHint(false);
      return;
    }
    setBusy(true);
    const id = setTimeout(async () => {
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(q.trim())}`);
        const d = await r.json();
        setHits(d.results ?? []);
        setAiHint(!!d.empty);
        setOpen(true);
      } catch {
        setHits([]);
      } finally {
        setBusy(false);
      }
    }, 300);
    return () => clearTimeout(id);
  }, [q]);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  function go(hit: SearchHit) {
    if (hit.type === 'SERVICE') {
      if (hit.edition === 'WORLD') setEdition('WORLD');
      else setEdition('IRAN');
      setView('services');
    } else {
      setView('products');
    }
    setOpen(false);
  }

  return (
    <div ref={boxRef} className="relative mt-5">
      <div className="relative">
        <Search className="absolute top-1/2 start-4 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => hits && setOpen(true)}
          placeholder={fa ? 'جستجوی خدمات، کالا و نرم‌افزار — مثلاً: نصب ویندوز، لپ‌تاپ، یخچال…' : 'Search services, goods and software — e.g. Windows install, laptop, fridge…'}
          aria-label={fa ? 'جستجوی سراسری' : 'Global search'}
          className="neon-search w-full rounded-2xl border bg-background/95 py-3.5 ps-12 pe-12 text-sm shadow-md outline-none ring-primary/30 transition"
        />
        {busy && <Loader2 className="absolute top-1/2 end-4 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
      </div>

      {open && hits && (q.trim().length >= 2) && (
        <div className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border bg-background shadow-xl as-scroll max-h-80 overflow-y-auto">
          {hits.length === 0 ? (
            <div className="p-4 text-center text-xs leading-6 text-muted-foreground">
              {fa ? 'نتیجه‌ای یافت نشد.' : 'No results.'}{' '}
              {aiHint && (
                <span className="flex items-center justify-center gap-1.5 font-bold text-primary">
                  <Sparkles className="h-3.5 w-3.5" />
                  {fa ? 'در میز خدمات دکمهٔ «افزودن خدمت جدید» را بزنید تا هوش مصنوعی آن را بسازد.' : 'Use “Add new service” in the services desk so the AI can create it.'}
                </span>
              )}
            </div>
          ) : (
            <div className="divide-y">
              {hits.filter((h) => edition === 'WORLD' || h.edition !== 'WORLD').map((h) => ( // پیام ۲۵: در نسخهٔ ایران، نتیجهٔ جهانی نمی‌آید
                <button
                  key={`${h.type}-${h.key}`}
                  className="flex w-full items-center gap-3 p-3 text-start text-sm hover:bg-secondary/60 transition-colors"
                  onClick={() => go(h)}
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    {h.type === 'SERVICE' ? <Wrench className="h-4.5 w-4.5" /> : <Package className="h-4.5 w-4.5" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{fa ? h.titleFa : h.titleEn}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">{h.subFa}{h.edition === 'WORLD' ? (fa ? ' · نسخهٔ جهانی v2.0' : ' · World v2.0') : ''}</span>
                  </span>
                  <Badge variant="secondary" className="text-[10px] shrink-0">
                    {h.type === 'SERVICE' ? (fa ? 'خدمت' : 'Service') : h.type === 'PRODUCT' ? (fa ? 'کالا' : 'Product') : (fa ? 'قطعه' : 'Part')}
                  </Badge>
                  {h.price > 0 && <span className="shrink-0 text-xs font-extrabold text-primary ltr-num" dir="ltr">{money(h.price, lang)}</span>}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function Holding() {
  const { lang, setView } = useAs();
  const fa = lang === 'fa';
  const Arrow = fa ? ArrowLeft : ArrowRight;
  const [heroImgOk, setHeroImgOk] = useState(true);

  return (
    <div className="mx-auto max-w-6xl px-3 sm:px-4 pb-10">
      {/* Hero — پوستهٔ سه‌رنگ رسمی چیزی‌نی (سبز → بنفش → نارنجی) + شعار برند + تصویر برند */}
      <section className="relative mt-4 overflow-hidden rounded-3xl brand-tricolor-bg px-5 py-10 sm:px-10 sm:py-14 text-primary-foreground shadow-lg">
        <div className="absolute inset-x-0 top-0 h-1.5 brand-tricolor-bar" />
        <div className="absolute -top-16 -start-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-20 -end-10 h-64 w-64 rounded-full bg-[#7C3AED]/30 blur-2xl" />
        <div className="absolute top-10 -end-16 h-40 w-40 rounded-full bg-[#F97316]/25 blur-2xl" />
        <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center">
          <div className="max-w-2xl flex-1">
            <Badge className="bg-white/15 text-primary-foreground backdrop-blur border-0">{fa ? 'هلدینگ چیزی‌نی' : 'ChiziNi Holding'}</Badge>
            <h1 className="mt-3 text-2xl sm:text-4xl font-extrabold leading-snug">{t('holdingHeroTitle', lang)}</h1>
            <div className="mt-3 flex items-start gap-2.5">
              <span className="mt-2.5 hidden h-1.5 w-14 shrink-0 rounded-full brand-tricolor-bar sm:inline-block" />
              <p className="text-sm sm:text-lg font-extrabold text-white">{t('slogan', lang)}</p>
            </div>
            <p className="mt-3 text-sm sm:text-base leading-7 opacity-90">{t('holdingHeroSub', lang)}</p>
            <div className="mt-5 flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="rounded-full bg-white/15 px-3 py-1.5 backdrop-blur flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" /> {fa ? 'پرداخت امن شاپرک/شتاب' : 'Secure Shaparak/Shetab payment'}
              </span>
              <span className="neon-border-orange rounded-full bg-[#F97316]/25 px-3 py-1.5 backdrop-blur flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                {fa ? '۲۰۰٬۰۰۰ تومان تخفیف خرید اول با کد معرف' : '200,000 T off first purchase with referral code'}
              </span>
              <span className="rounded-full bg-white/15 px-3 py-1.5 backdrop-blur flex items-center gap-1.5">
                {fa ? 'تخفیف وفاداری تا ۱۰٪ برای مشتریان همکار' : 'Loyalty discount up to 10% for partner customers'}
              </span>
            </div>
            <div className="mt-6">
              <GetAppButton
                label={t('installEarn', lang)}
                className="gap-1.5 rounded-full border-0 bg-[#F97316] px-4 py-2.5 text-sm font-extrabold text-white shadow-md hover:bg-[#EA580C]"
              />
            </div>
          </div>
          {/* تصویر برند — درخواست مالک (۱۴۰۵/۰۹/۲۷): UI زیباتر با تصاویر */}
          <div className="relative hidden shrink-0 lg:block">
            {heroImgOk ? (
              <img
                src="/brand/hero.png"
                alt={fa ? 'بازارگاه خدمات و کالای چیزی‌نی — سفارش آنلاین خدمات و کالا' : 'ChiziNi services and goods marketplace'}
                width={560}
                height={320}
                loading="eager"
                className="w-[560px] rounded-3xl border-4 border-white/20 bg-white/95 object-cover shadow-2xl"
                onError={() => setHeroImgOk(false)}
              />
            ) : (
              <div className="flex w-[560px] items-center justify-center rounded-3xl border-4 border-white/20 bg-white/95 p-16 text-2xl">🛠️🛒</div>
            )}
          </div>
        </div>
      </section>

      {/* نوار جستجو — زیر اسلایدر (پیام ۱۱) */}
      <GlobalSearchBar lang={lang} />

      {/* ستون‌های هلدینگ — پیام ۲۱: تا تأیید قیمت‌ها، کارت میز کالا از صفحهٔ اصلی حذف می‌شود */}
      <section className={`mt-8 grid gap-3 sm:grid-cols-2 ${MIZKALA_PUBLIC_ENABLE ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
        {PILLARS.filter((p) => MIZKALA_PUBLIC_ENABLE || p.view !== 'products').map((p, i) => (
          <motion.div key={p.view} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
            <Card className="glass-card group h-full cursor-pointer transition-all hover:shadow-lg hover:-translate-y-1" onClick={() => setView(p.view)}>
              <CardContent className="flex h-full flex-col gap-3 p-5">
                <span className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${p.accent} text-white shadow-sm`}>
                  <p.icon className="h-6 w-6" />
                </span>
                <h2 className="text-lg font-extrabold">{t(p.tKey, lang)}</h2>
                <p className="flex-1 text-xs leading-6 text-muted-foreground">{t(p.dKey, lang)}</p>
                <span className="flex items-center gap-1 text-sm font-bold text-primary">
                  {t('holdingEnter', lang)}
                  <Arrow className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
                </span>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </section>

      {/* نکتهٔ واحد بودن حساب‌ها */}
      <Card className="mt-6 border-primary/20 bg-primary/5">
        <CardContent className="flex items-start gap-3 p-4">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <p className="text-sm leading-6 text-muted-foreground">{t('holdingNote', lang)}</p>
        </CardContent>
      </Card>
    </div>
  );
}
