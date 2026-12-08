'use client';

// ─── پیام ۲۴: ترمینال بازار ایران — تلفیق سورس اپ «ترمینال بازار» داخل الوشتاب ───
// نرخ‌های لحظه‌ای ارز/طلا/سکه از موتور قیمت بروز (tgju.org) — فقط نسخهٔ ایران
import { useCallback, useEffect, useState } from 'react';
import { Banknote, Clock, Coins, Loader2, RefreshCw, TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { t } from './i18n';
import { faDigits, money } from './util';
import { useAs } from './store';

interface Quote {
  slug: string;
  titleFa: string;
  price: number;
  percentChange: number | null;
  fetchedAt: string;
}

const CURRENCY = ['price_dollar_rl', 'price_eur', 'price_aed'];
const GOLD = ['sekee', 'nim', 'rob', 'gerami', 'geram18'];

function QuoteRow({ q, fa }: { q: Quote; fa: boolean }) {
  const up = (q.percentChange ?? 0) >= 0;
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg bg-secondary/40 px-3 py-2.5">
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-bold">{fa ? q.titleFa : q.slug}</span>
        {q.percentChange != null && (
          <Badge variant={up ? 'default' : 'secondary'} className={`mt-1 w-fit text-[9px] ${up ? '' : 'text-red-600'}`}>
            {up ? '▲' : '▼'} {faDigits(Math.abs(q.percentChange).toFixed(2))}٪
          </Badge>
        )}
      </div>
      <span className="shrink-0 text-base font-extrabold text-primary ltr-num" dir="ltr">
        {money(q.price, fa ? 'fa' : 'en')}
      </span>
    </div>
  );
}

export default function Market() {
  const { lang } = useAs();
  const fa = lang === 'fa';
  const [quotes, setQuotes] = useState<Quote[] | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setBusy(true);
    fetch('/api/market')
      .then((r) => r.json())
      .then((d) => {
        setQuotes(d.quotes ?? []);
        setUpdatedAt(d.updatedAt ?? null);
      })
      .catch(() => setQuotes([]))
      .finally(() => setBusy(false));
  }, []);
  useEffect(load, [load]);

  const pick = (slugs: string[]) => (quotes ?? []).filter((q) => slugs.includes(q.slug));
  const timeFa = updatedAt ? new Date(updatedAt).toLocaleString('fa-IR') : '';

  return (
    <div className="mx-auto w-full max-w-3xl px-3 pb-16 pt-4 sm:px-4">
      {/* سرصفحه */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
          <TrendingUp className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-extrabold leading-6">{t('marketTitle', lang)}</h1>
          <p className="mt-0.5 text-[11px] leading-4 text-muted-foreground">{t('marketSub', lang)}</p>
        </div>
        <Button size="sm" variant="outline" className="gap-1.5" onClick={load} disabled={busy}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          <span className="hidden sm:inline">{fa ? 'بروزرسانی' : 'Refresh'}</span>
        </Button>
      </div>

      {quotes === null ? (
        <div className="mt-10 flex items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : quotes.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-primary/40 bg-primary/[0.04] p-6 text-center">
          <TrendingUp className="mx-auto h-7 w-7 text-primary" />
          <p className="mt-2 text-sm font-bold">{t('marketEmpty', lang)}</p>
        </div>
      ) : (
        <>
          <div className="mt-4 flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            {t('marketUpdated', lang)}: <span className="ltr-num" dir="ltr">{timeFa}</span>
          </div>

          {/* ارز */}
          <div className="mt-3 rounded-2xl border border-primary/25 p-3">
            <p className="mb-2 flex items-center gap-1.5 text-sm font-extrabold text-primary">
              <Banknote className="h-4 w-4" />
              {t('marketCurrency', lang)}
            </p>
            <div className="grid gap-1.5">
              {pick(CURRENCY).map((q) => <QuoteRow key={q.slug} q={q} fa={fa} />)}
            </div>
          </div>

          {/* طلا و سکه */}
          <div className="mt-3 rounded-2xl border border-primary/25 p-3">
            <p className="mb-2 flex items-center gap-1.5 text-sm font-extrabold text-primary">
              <Coins className="h-4 w-4" />
              {t('marketGold', lang)}
            </p>
            <div className="grid gap-1.5">
              {pick(GOLD).map((q) => <QuoteRow key={q.slug} q={q} fa={fa} />)}
            </div>
          </div>

          <p className="mt-4 rounded-xl bg-secondary/50 p-2.5 text-[11px] leading-5 text-muted-foreground">
            {t('marketSource', lang)}
          </p>
        </>
      )}
    </div>
  );
}
