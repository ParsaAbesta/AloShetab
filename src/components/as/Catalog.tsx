'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { BadgeCheck, CircleDollarSign, HandHeart, Share2, Minus, Plus, BookOpen, ShoppingCart, Loader2, RemoteCorner, Search, Sparkles } from './icons';
import { useAs } from './store';
import { t, type Lang } from './i18n';
import { money, faDigits, curLabel, ServiceIconView, svcDesc, svcName, type ServiceLite, type ServiceDetailLite } from './util';
import { ArtTile, ArtWatermark, subjectForService } from './artwork'; // پیام ۲۷ (v11): آیکون طراحی‌شدهٔ هر خدمت
import { GetAppSection } from './GetApp';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const TRUST = [
  { icon: CircleDollarSign, titleKey: 'trust1t' as const, descKey: 'trust1d' as const },
  { icon: BadgeCheck, titleKey: 'trust2t' as const, descKey: 'trust2d' as const },
  { icon: HandHeart, titleKey: 'trust3t' as const, descKey: 'trust3d' as const },
  { icon: Share2, titleKey: 'trust4t' as const, descKey: 'trust4d' as const },
];

const JOURNEY = [
  { titleKey: 'step1t' as const, descKey: 'step1d' as const },
  { titleKey: 'step2t' as const, descKey: 'step2d' as const },
  { titleKey: 'step3t' as const, descKey: 'step3d' as const },
  { titleKey: 'step4t' as const, descKey: 'step4d' as const },
  { titleKey: 'step5t' as const, descKey: 'step5d' as const },
  { titleKey: 'step6t' as const, descKey: 'step6d' as const },
];

function priceLabel(s: ServiceLite, lang: Lang): string {
  if (s.isMisc) return lang === 'fa' ? 'برآورد هوشمند' : 'Smart estimate';
  if (s.percentValue != null) return `${faDigits(s.percentValue.toLocaleString('en-US', { maximumFractionDigits: 2 }))}٪`;
  return `${money(s.baseRate, lang)}${s.currency === 'USD' ? ' $' : ''}`;
}

// ═══ موتور جستجوی فوق‌پیشرفتهٔ فارسی (نرمال‌سازی + امتیازدهی + فازی سبک) ═══
// قواعد: همهٔ مقایسه‌ها روی رشتهٔ نرمال‌شده انجام می‌شود؛ داده فقط سمت کلاینت
// روی آرایهٔ بارگذاری‌شده جستجو می‌شود (جریان بارگذاری خدمات دست‌نخورده می‌ماند).

/** مرتب‌سازی الفبایی فارسی — Collator فارسی (مقاوم به ي/ی و ك/ك و ه/ة) */
const FA_COLLATOR = new Intl.Collator('fa', { sensitivity: 'base', numeric: true });

/** نرمال‌سازی فارسی: ي/ی و ك/ک عربی → فارسی، أ/إ/آ → ا، ة → ه، نیم‌فاصله → فاصله،
 *  حذف اعراب و کشیده، فشرده‌سازی فاصله‌ها، lowercase برای لاتین. */
export function normalizeFa(s: string): string {
  return s
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // اعراب، تنوین، کشیده
    .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '') // کنترل‌کاراکترهای جهت
    .replace(/\u064A|\u0649/g, '\u06CC') // ي ی عربی → ی فارسی
    .replace(/\u0643/g, '\u06A9') // ك → ک
    .replace(/\u0623|\u0625|\u0622/g, '\u0627') // أ إ آ → ا
    .replace(/\u0629/g, '\u0647') // ة → ه
    .replace(/\u200C/g, ' ') // نیم‌فاصله → فاصله
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** فاصلهٔ لونشتاین با سقف (بدون وابستگی) — برای تطبیق فازی توکن‌های ≥۴ حرف */
function levenshtein(a: string, b: string, cap: number): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > cap) return cap + 1;
  const m = a.length;
  const n = b.length;
  let prev = new Array<number>(n + 1);
  let cur = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    cur[0] = i;
    let rowMin = cur[0];
    for (let j = 1; j <= n; j++) {
      const cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (cur[j] < rowMin) rowMin = cur[j];
    }
    if (rowMin > cap) return cap + 1; // خروج زودهنگام
    const tmp = prev;
    prev = cur;
    cur = tmp;
  }
  return prev[n];
}

/** مترادف‌های پرکاربرد مشتریان — تطبیق دوسویه (کلید ↔ مترادف‌ها) */
const SYNONYMS: Record<string, string[]> = {
  'لباسشویی': ['کارواش', 'ماشین لباسشویی'],
  'کولر': ['اسپلیت', 'گازی', 'آبی'],
  'پکیج': ['شوفاژ', 'بوتان', 'رادیاتور'],
  'یخچال': ['فریزر', 'ساید بای ساید'],
  'جک': ['پارکینگ', 'درب اتوماتیک', 'ریموت'],
  'دوربین': ['مداربسته', 'cctv', 'نظارتی'],
  'تی\u200cوی': ['تلویزیون', 'tv'],
  'لوله': ['تاسیسات', 'شیرآلات', 'لوله کشی', 'تخلیه چاه'],
  'برق': ['برقکاری', 'تاسیسات', 'سیم کشی', 'برق ساختمان'],
};

/** نگاشت دوسویهٔ مترادف‌ها — یک‌بار در سطح ماژول ساخته می‌شود */
const SYN_LOOKUP: Map<string, string[]> = (() => {
  const m = new Map<string, string[]>();
  const add = (from: string, tos: string[]) => {
    const k = normalizeFa(from);
    if (!k) return;
    const arr = m.get(k) ?? [];
    for (const t of tos) {
      const nt = normalizeFa(t);
      if (nt && nt !== k && !arr.includes(nt)) arr.push(nt);
    }
    m.set(k, arr);
  };
  for (const [k, vs] of Object.entries(SYNONYMS)) {
    add(k, vs);
    for (const v of vs) add(v, [k, ...vs.filter((x) => x !== v)]);
  }
  return m;
})();

// ═══ خدمات مرتبط (درخواست مالک ۱۴۰۵/۰۹/۲۹) ═══
// مثال مالک: جستجوی «تعمیر کامپیوتر» باید نصب پرینتر، حسابداری، بارکدزن/بارکدخوان،
// برنامه‌های تخصصی، شبکه، ویروس‌یابی و ریزخدمات را هم پیشنهاد دهد.
// سه لایه: (۱) خوشه‌های موضوعی دستچین، (۲) بسط توکنی از واژه‌های مشترک نتایج اصلی،
// (۳) هم‌دسته‌های نتایج برتر. برای مواردی مثل بارکدزن/بارکدخوان که «کالا» هستند،
// خوشهٔ موضوعی فهرست واژهٔ کالایی هم دارد → چیپ «کالاهای مرتبط» با لینک به میز کالا.
const RELATED_TOPICS: { match: string[]; kw: string[]; goods?: string[] }[] = [
  {
    match: ['کامپیوتر', 'لپ تاپ', 'لپتاپ', 'مادربرد', 'اسمبل', 'رایانه', 'پی سی', 'pc', 'laptop', 'computer'],
    kw: ['ویندوز', 'درایور', 'پرینتر', 'اسکنر', 'حسابداری', 'نرم افزار', 'برنامه تخصصی', 'بارکد', 'شبکه', 'وای فای', 'ویروس', 'انتی ویروس', 'امنیت', 'افیس', 'بهینه سازی', 'پشتیبان گیری', 'بکاپ', 'ریکاوری', 'دیتا', 'ارتقا', 'اسمبل', 'تدریس', 'برنامه نویسی', 'طراحی سایت', 'سئو', 'اوتلوک', 'همراهان'],
    goods: ['بارکدزن', 'بارکدخوان', 'پرینتر', 'لپ تاپ', 'کامپیوتر', 'مانیتور', 'هارد', 'ssd', 'رم'],
  },
  {
    match: ['موبایل', 'گوشی', 'تلفن همراه', 'اندروید', 'ایفون', 'iphone', 'android'],
    kw: ['تعمیر گوشی', 'گلاس', 'باتری', 'نصب برنامه', 'نرم افزار', 'ایمیل', 'همراه اول', 'ایرانسل'],
    goods: ['گوشی', 'موبایل', 'شارژر', 'هدفون'],
  },
  {
    match: ['دوربین', 'مداربسته', 'cctv', 'نظارتی'],
    kw: ['دوربین', 'مداربسته', 'نظارتی', 'سرور', 'هارد', 'نصب'],
    goods: ['دوربین', 'هارد'],
  },
  {
    match: ['شبکه', 'وای فای', 'wifi', 'روتر', 'مودم', 'سوئیچ'],
    kw: ['شبکه', 'وای فای', 'روتر', 'مودم', 'کابل کشی', 'سرور', 'ویندوز سرور', 'نصب'],
    goods: ['روتر', 'مودم', 'سوئیچ'],
  },
  {
    match: ['کولر', 'اسپلیت', 'گازی', 'چیلر'],
    kw: ['کولر', 'اسپلیت', 'شارژ گاز', 'سرویس کولر', 'پکیج', 'تاسیسات'],
    goods: ['کولر'],
  },
  {
    match: ['یخچال', 'فریزر', 'ساید'],
    kw: ['یخچال', 'فریزر', 'ساید بای ساید', 'تاسیسات'],
    goods: ['یخچال', 'فریزر'],
  },
  {
    match: ['لباسشویی', 'ظرفشویی', 'ماشین لباسشویی'],
    kw: ['لباسشویی', 'ظرفشویی', 'تاسیسات'],
    goods: ['لباسشویی', 'ظرفشویی'],
  },
  {
    match: ['پکیج', 'شوفاژ', 'بوتان', 'رادیاتور', 'آبگرمکن'],
    kw: ['پکیج', 'شوفاژ', 'رادیاتور', 'بوتان', 'تاسیسات', 'لوله'],
  },
  {
    match: ['سایت', 'وب', 'وبسایت', 'سئو', 'seo', 'برنامه نویسی', 'کدنویسی'],
    kw: ['طراحی سایت', 'سئو', 'تولید محتوا', 'برنامه نویسی', 'تدریس', 'لوگو', 'هاست'],
  },
  {
    match: ['بارکد', 'فروشگاهی', 'صندوق', 'انبار گردانی'],
    kw: ['بارکد', 'حسابداری', 'نرم افزار', 'برنامه تخصصی', 'شبکه', 'پرینتر'],
    goods: ['بارکدزن', 'بارکدخوان', 'پرینتر'],
  },
];

/** اسکن خوشه‌های موضوعی برای پرس‌وجوی نرمال‌شده → واژه‌های مرتبط خدمات + واژه‌های کالایی */
function topicScan(nq: string): { kw: Set<string>; goodsKw: string[] } {
  const tokens = nq.split(' ').filter(Boolean);
  const kw = new Set<string>();
  const goodsKw: string[] = [];
  for (const topic of RELATED_TOPICS) {
    const hit = topic.match.some((m) => {
      const nm = normalizeFa(m);
      if (nq.includes(nm)) return true;
      return tokens.some((t) => t === nm || (nm.length >= 4 && nm.includes(t) && t.length >= 3));
    });
    if (!hit) continue;
    for (const k of topic.kw) kw.add(normalizeFa(k));
    if (topic.goods) for (const g of topic.goods) goodsKw.push(normalizeFa(g));
  }
  return { kw, goodsKw };
}

/** یافتن «خدمات مرتبط» — سه لایه: خوشهٔ موضوعی + بسط توکنی نتایج + هم‌دسته‌های برترها.
 *  خروجی حتماً از نتایج اصلی جدا است (dedupe با کلید). */
function findRelated(
  nq: string,
  services: ServiceLite[],
  matched: ServiceLite[],
  active: { kw: Set<string>; goodsKw: string[] },
  cap = 12
): ServiceLite[] {
  if (nq.length < 3) return [];
  const matchedKeys = new Set(matched.map((s) => s.key));
  const out: { s: ServiceLite; score: number }[] = [];
  const push = (s: ServiceLite, score: number) => {
    if (matchedKeys.has(s.key)) return;
    const at = out.findIndex((x) => x.s.key === s.key);
    if (at >= 0) out[at].score = Math.max(out[at].score, score);
    else out.push({ s, score });
  };
  // لایهٔ ۱ — خوشه‌های موضوعی دستچین
  if (active.kw.size) {
    for (const s of services) {
      const name = normalizeFa(s.nameFa);
      const nameEn = normalizeFa(s.nameEn);
      const cat = normalizeFa(s.category ?? '');
      const sub = normalizeFa(s.subcategory ?? '');
      const desc = normalizeFa(s.descFa);
      let sc = 0;
      for (const k of active.kw) {
        if (name.includes(k)) sc += 5;
        else if (nameEn.includes(k) || cat.includes(k) || sub.includes(k)) sc += 3;
        else if (desc.includes(k)) sc += 1;
      }
      if (sc > 0) push(s, 40 + sc);
    }
  }
  // لایهٔ ۲ — بسط توکنی: واژه‌های پرتکرارِ نام/دستهٔ نتایج اصلی (حداکثر ۸ تا برتر)
  if (out.length < cap && matched.length) {
    const qTokens = new Set(nq.split(' ').filter(Boolean));
    const freq = new Map<string, number>();
    for (const s of matched.slice(0, 8)) {
      const words = `${normalizeFa(s.nameFa)} ${normalizeFa(s.category ?? '')} ${normalizeFa(s.subcategory ?? '')}`.split(' ');
      for (const w of new Set(words)) {
        if (w.length < 3 || qTokens.has(w)) continue;
        freq.set(w, (freq.get(w) ?? 0) + 1);
      }
    }
    const expansion = [...freq.entries()].filter(([, f]) => f >= 2).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([w]) => w);
    for (const s of services) {
      const name = normalizeFa(s.nameFa);
      const cat = normalizeFa(s.category ?? '');
      const sub = normalizeFa(s.subcategory ?? '');
      let sc = 0;
      for (const w of expansion) {
        if (name.includes(w)) sc += 3;
        else if (cat.includes(w) || sub.includes(w)) sc += 2;
      }
      if (sc > 0) push(s, 20 + sc);
    }
  }
  // لایهٔ ۳ — هم‌دسته‌های نتایج برتر (پُرکننده تا سقف)
  if (out.length < cap && matched.length) {
    const topCats = new Set(matched.slice(0, 4).map((s) => s.category).filter(Boolean) as string[]);
    for (const s of services) {
      if (s.category && topCats.has(s.category)) push(s, 8);
    }
  }
  return out.sort((a, b) => b.score - a.score).slice(0, cap).map((x) => x.s);
}

/** امتیاز تطبیق یک خدمت با پرس‌وجوی نرمال‌شده؛ ۰ = بی‌تطبیق.
 *  ترتیب وزن‌ها: عبارت دقیق نام‌فا > شروع‌شدن > شامل‌شدن واژه > مترادف > فازی ≤۲. */
function scoreService(s: ServiceLite, nq: string, tokens: string[]): number {
  if (!nq) return 0;
  const name = normalizeFa(s.nameFa);
  const nameEn = normalizeFa(s.nameEn);
  const cat = normalizeFa(s.category ?? '');
  const sub = normalizeFa(s.subcategory ?? '');
  const desc = normalizeFa(s.descFa);

  // ۱) عبارت دقیق در نام فارسی — بالاترین امتیاز
  if (name.includes(nq)) return 100;
  // ۲) عبارت در نام انگلیسی
  if (nameEn.includes(nq)) return 92;
  // ۳) عبارت کامل در دسته/زیردسته یا توضیح
  if (cat.includes(nq) || sub.includes(nq)) return 75;
  if (desc.includes(nq)) return 60;

  let best = 0;
  for (const tk of tokens) {
    if (tk.length < 2) continue;
    // توکن در نام‌ها
    if (name.startsWith(tk)) best = Math.max(best, 85);
    else if (name.includes(` ${tk}`) || name.includes(`${tk} `)) best = Math.max(best, 78);
    else if (name.includes(tk)) best = Math.max(best, 72);
    if (nameEn.includes(tk)) best = Math.max(best, 80);
    if (cat.includes(tk) || sub.includes(tk)) best = Math.max(best, 65);
    if (desc.includes(tk)) best = Math.max(best, 50);
    // مترادف‌ها — هر دو جهت
    for (const sy of SYN_LOOKUP.get(tk) ?? []) {
      if (name.includes(sy)) best = Math.max(best, 68);
      else if (nameEn.includes(sy)) best = Math.max(best, 66);
      else if (cat.includes(sy) || sub.includes(sy)) best = Math.max(best, 58);
      else if (desc.includes(sy)) best = Math.max(best, 45);
    }
    // فازی سبک: توکن ≥۴ حرف با فاصلهٔ ≤۲ از کلمات نام/دسته
    if (tk.length >= 4) {
      const words = `${name} ${nameEn} ${cat} ${sub}`.split(' ');
      for (const w of words) {
        if (w.length < 3 || Math.abs(w.length - tk.length) > 2) continue;
        const d = levenshtein(tk, w, 2);
        if (d <= 2) best = Math.max(best, 52 - d * 6);
      }
    }
  }
  return best;
}

/** نگاشت نرمال‌سازی با حفظ اندیس کاراکتر خام — برای هایلایت دقیق عبارت منطبق */
function normIndexMap(raw: string): { norm: string; idx: number[] } {
  let norm = '';
  const idx: number[] = [];
  const push = (c: string, i: number) => {
    const lc = c.toLowerCase();
    for (const ch of lc) {
      norm += ch;
      idx.push(i);
    }
  };
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i);
    if ((code >= 0x064b && code <= 0x065f) || code === 0x0670 || code === 0x0640) continue; // اعراب و کشیده
    if (code === 0x200c || code === 0x200e || code === 0x200f || raw[i] === ' ' || raw[i] === '\t' || raw[i] === '\n') {
      if (norm.length > 0 && norm[norm.length - 1] !== ' ') push(' ', i); // فشرده‌سازی فاصله
      continue;
    }
    let out = raw[i];
    if (code === 0x064a || code === 0x0649) out = '\u06cc';
    else if (code === 0x0643) out = '\u06a9';
    else if (code === 0x0623 || code === 0x0625 || code === 0x0622) out = '\u0627';
    else if (code === 0x0629) out = '\u0647';
    push(out, i);
  }
  return { norm, idx };
}

/** یافتن بازهٔ عبارت نرمال‌شده در متن خام — برای <mark class="neon-hit"> */
function findHighlight(raw: string, nq: string): { start: number; end: number } | null {
  if (!nq) return null;
  const { norm, idx } = normIndexMap(raw);
  const at = norm.indexOf(nq);
  if (at < 0 || at >= idx.length) return null;
  const endAt = at + nq.length - 1;
  if (endAt >= idx.length) return null;
  const start = idx[at];
  const end = idx[endAt] + 1;
  if (end <= start) return null;
  return { start, end };
}

/** متن با هایلایت نئونی عبارت منطبق (بولد + سبز نئون) */
function HiText({ text, nq }: { text: string; nq: string }) {
  const n = normalizeFa(nq);
  const hit = n ? findHighlight(text, n) : null;
  if (!hit) return <>{text}</>;
  return (
    <>
      {text.slice(0, hit.start)}
      <mark className="neon-hit">{text.slice(hit.start, hit.end)}</mark>
      {text.slice(hit.end)}
    </>
  );
}

/** پیشنهادهای پرطرفدار برای حالت بی‌نتیجه — نام‌ها از کاتالوگ ۱۴۰۵ نسخهٔ ایران */
const POPULAR_SUGGESTIONS: { fa: string; en: string }[] = [
  { fa: 'لوله‌بازکنی اضطراری (شبانه‌روزی)', en: 'Emergency Drain Opening' },
  { fa: 'نصب کولر گازی (اسپلیت)', en: 'Split AC Installation' },
  { fa: 'شارژ گاز و سرویس کولر گازی', en: 'AC Gas Charge & Service' },
  { fa: 'نصب دوربین مداربسته', en: 'CCTV Installation' },
];

// ─── فرم «[+] افزودن ریز جزئیات» ────────────────────────────
function AddDetailDialog({ svc, lang }: { svc: ServiceLite; lang: Lang }) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [contact, setContact] = useState('');
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);

  async function submit() {
    if (name.trim().length < 3 || !contact.trim()) return;
    setBusy(true);
    try {
      const res = await fetch('/api/detail-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceKey: svc.key,
          name: name.trim(),
          price: price.trim() ? Number(price.replace(/\D/g, '')) : null,
          contact: contact.trim(),
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.message ?? 'error');
      toast.success(t('detailSent', lang));
      setOpen(false);
      setName('');
      setPrice('');
      setContact('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-primary/50 px-3 py-2 text-xs font-bold text-primary transition-colors hover:bg-primary/5">
          <Plus className="h-3.5 w-3.5" />
          {t('addDetailBtn', lang)}
        </button>
      </DialogTrigger>
      <DialogContent className="glass glass-card max-w-md">
        <DialogHeader>
          <DialogTitle>{t('addDetailTitle', lang)}</DialogTitle>
          <DialogDescription className="text-start leading-6">{t('addDetailHint', lang)}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <p className="rounded-lg bg-secondary px-3 py-2 text-xs font-semibold">{svcName(svc, lang)}</p>
          <div className="space-y-1.5">
            <Label>{t('detailName', lang)} *</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
          </div>
          <div className="space-y-1.5">
            <Label>{t('detailPrice', lang)}</Label>
            <Input className="ltr-num text-start" dir="ltr" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ''))} />
          </div>
          <div className="space-y-1.5">
            <Label>{t('yourContact', lang)} *</Label>
            <Input dir="ltr" className="ltr-num text-start" value={contact} onChange={(e) => setContact(e.target.value)} />
          </div>
          <Button className="w-full font-bold" disabled={busy || name.trim().length < 3 || !contact.trim()} onClick={submit}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {t('addDetailBtn', lang)}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── کارت خدمت با ریز جزئیات تیک‌خور ─────────────────────────
function ServiceCard({ s, lang, hlQuery = '' }: { s: ServiceLite; lang: Lang; hlQuery?: string }) {
  const { cart, addToCart, setQty, setCartDetails } = useAs();
  const inCart = cart.find((c) => c.key === s.key);
  const [openDetails, setOpenDetails] = useState(false);
  const [sel, setSel] = useState<Record<string, number>>({}); // detailId -> qty
  const details = s.details ?? [];
  const selIds = Object.keys(sel);
  const selTotal = details.filter((d) => sel[d.id]).reduce((sum, d) => sum + d.price * (sel[d.id] || 1), 0);
  const cur = s.currency === 'USD' ? ' $' : '';

  function toggleDetail(id: string, on: boolean) {
    setSel((prev) => {
      const next = { ...prev };
      if (on) next[id] = 1;
      else delete next[id];
      // اگر خدمت در سبد است، ریز جزئیات را زنده به‌روزرسانی کن
      if (inCart) setCartDetails(s.key, Object.keys(next));
      return next;
    });
  }

  return (
    <Card className="cn-glass cn-tilt3d cn-enter group relative overflow-hidden">
      <CardContent className="p-4 flex flex-col gap-3 h-full">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <ServiceIconView k={s.key} className="h-6 w-6" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3 className="font-bold leading-6">
                <HiText text={svcName(s, lang)} nq={hlQuery} />
              </h3>
              <Dialog>
                <DialogTrigger asChild>
                  <button
                    aria-label="help"
                    className="flex h-6 w-6 items-center justify-center rounded-full bg-secondary text-secondary-foreground hover:bg-primary hover:text-primary-foreground transition-colors"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                  </button>
                </DialogTrigger>
                <DialogContent className="glass glass-card relative max-w-md overflow-hidden">
                  <ArtWatermark subject={subjectForService(s.category ?? '', s.subcategory)} className="rounded-lg" />
                  <DialogHeader className="relative">
                    <DialogTitle className="flex items-center gap-2">
                      <ArtTile subject={subjectForService(s.category ?? '', s.subcategory)} className="h-8 w-8" />
                      {svcName(s, lang)} — {t('helpTitle', lang)}
                    </DialogTitle>
                    <DialogDescription className="text-start leading-7 pt-2">{svcDesc(s, lang)}</DialogDescription>
                  </DialogHeader>
                  <Separator />
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{t('baseRate', lang)}:</span>
                    <span className="font-bold text-primary">
                      {s.isMisc
                        ? (lang === 'fa' ? 'قیمت‌گذاری هوشمند/کارشناسی' : 'AI / expert pricing')
                        : s.percentValue != null
                          ? `${faDigits(s.percentValue.toLocaleString('en-US', { maximumFractionDigits: 2 }))}٪ ${t('percentLbl', lang)}`
                          : `${money(s.baseRate, lang)} ${curLabel(s.currency, lang)}`}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{t('modeLabel', lang)}:</span>
                    <span className="font-semibold">{s.remoteCapable ? t('remoteOk', lang) : t('remoteNo', lang)}</span>
                  </div>
                  {details.length > 0 && (
                    <>
                      <Separator />
                      <p className="text-xs font-bold text-muted-foreground">{t('detailsCount', lang)} ({faDigits(details.length)}):</p>
                      <ul className="max-h-48 overflow-y-auto as-scroll space-y-1 text-xs">
                        {details.map((d) => (
                          <li key={d.id} className="flex items-center justify-between gap-2 rounded-md bg-secondary/60 px-2.5 py-1.5">
                            <span>{lang === 'fa' ? d.nameFa : (d.nameEn || d.nameFa)}</span>
                            <span className="font-semibold text-primary ltr-num" dir="ltr">{money(d.price, lang)}{cur}</span>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </DialogContent>
              </Dialog>
              {s.aiGenerated && (
                <Badge variant="outline" className="text-[10px] gap-1 border-amber-500/50 text-amber-600 dark:text-amber-400">
                  <Sparkles className="h-3 w-3" />
                  {t('aiBadge', lang)}
                </Badge>
              )}
            </div>
            <p className="mt-1 line-clamp-2 text-xs text-muted-foreground leading-5">{svcDesc(s, lang)}</p>
          </div>
        </div>

        {/* ریز جزئیات — تیک + تعداد + قیمت */}
        {details.length > 0 && (
          <div className="rounded-xl border border-primary/25">
            <button
              className="flex w-full items-center justify-between px-3 py-2 text-xs font-bold text-primary"
              onClick={() => setOpenDetails((v) => !v)}
            >
              <span className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                {t('detailsCount', lang)} ({faDigits(details.length)})
                {selIds.length > 0 && <Badge className="h-4 px-1.5 text-[10px]">{faDigits(selIds.length)}</Badge>}
              </span>
              <span className="text-[10px] opacity-80">{openDetails ? '▲' : '▼'}</span>
            </button>
            {openDetails && (
              <div className="border-t border-primary/15 bg-primary/[0.03]">
                <p className="px-3 pt-2 text-[10px] text-muted-foreground">{t('detailsTitle', lang)}</p>
                <div className="max-h-60 overflow-y-auto as-scroll px-2 py-1.5">
                  {details.map((d: ServiceDetailLite) => {
                    const qty = sel[d.id] ?? 0;
                    return (
                      <div key={d.id} className="flex items-center gap-2 rounded-lg px-1.5 py-1.5 hover:bg-secondary/60">
                        <Checkbox
                          id={`dt-${s.key}-${d.id}`}
                          checked={qty > 0}
                          onCheckedChange={(v) => toggleDetail(d.id, !!v)}
                          className="shrink-0"
                        />
                        <label htmlFor={`dt-${s.key}-${d.id}`} className="min-w-0 flex-1 cursor-pointer truncate text-xs font-medium">
                          {lang === 'fa' ? d.nameFa : (d.nameEn || d.nameFa)}
                        </label>
                        <span className="shrink-0 text-[11px] font-bold text-primary ltr-num" dir="ltr">
                          {money(d.price, lang)}{cur}
                        </span>
                        {qty > 0 && (
                          <div className="flex shrink-0 items-center gap-0.5 rounded-md border p-0.5">
                            <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => toggleDetail(d.id, false)} aria-label="minus">
                              <Minus className="h-3 w-3" />
                            </Button>
                            <span className="w-4 text-center text-[11px] font-bold">{faDigits(qty)}</span>
                            <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => setSel((p) => ({ ...p, [d.id]: Math.min(99, qty + 1) }))} aria-label="plus">
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                {selTotal > 0 && (
                  <p className="border-t border-primary/15 px-3 py-2 text-[11px] font-bold text-primary">
                    {lang === 'fa' ? 'جمع ریز جزئیات انتخابی: ' : 'Selected details total: '}
                    <span className="ltr-num" dir="ltr">{money(selTotal, lang)}{cur}</span>
                  </p>
                )}
                <AddDetailDialog svc={s} lang={lang} />
              </div>
            )}
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-2">
          <div>
            <p className="text-sm font-extrabold text-brand-orange">{priceLabel(s, lang)}</p>
            {!s.isMisc && (
              <p className="text-[10px] text-muted-foreground">
                {s.percentValue != null ? t('percentUnit', lang) : curLabel(s.currency, lang)}
              </p>
            )}
          </div>
          {inCart ? (
            <div className="flex items-center gap-1 rounded-lg border p-0.5">
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setQty(s.key, inCart.qty - 1)} aria-label="minus">
                <Minus className="h-3.5 w-3.5" />
              </Button>
              <span className="w-6 text-center text-sm font-bold">{money(inCart.qty, lang)}</span>
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setQty(s.key, inCart.qty + 1)} aria-label="plus">
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </div>
          ) : (
            <Button size="sm" onClick={() => addToCart(s.key, selIds)} className="gap-1.5">
              <Plus className="h-4 w-4" />
              {lang === 'fa' ? 'افزودن' : 'Add'}
            </Button>
          )}
        </div>

        {s.remoteCapable && (
          <Badge variant="secondary" className="absolute top-2.5 end-2.5 text-[10px] gap-1">
            <RemoteCorner className="h-3 w-3" />
            {t('remoteOk', lang)}
          </Badge>
        )}
      </CardContent>
    </Card>
  );
}

/** نمونهٔ سبک کالا برای چیپ‌های «کالاهای مرتبط» (از /api/products) */
type ProductLite = {
  key: string;
  nameFa: string;
  price: number;
  category?: string;
  brand?: string | null;
  model?: string | null;
};

export default function Catalog() {
  const { lang, edition, setEdition, cart, setView } = useAs();
  const fa = lang === 'fa'; // تعریف جاافتاده — رفع باگ مرتب‌سازی دسته‌ها و چیپ‌های جستجو (۱۴۰۵/۰۹/۲۷)
  const [services, setServices] = useState<ServiceLite[] | null>(null);
  const [cat, setCat] = useState<string | null>(null);
  const [sub, setSub] = useState<string | null>(null); // پیام ۲۳: زیرشاخه فعال
  const [q, setQ] = useState('');
  const [dq, setDq] = useState(''); // پرس‌وجوی debounce‌شدهٔ ۱۵۰ میلی‌ثانیه‌ای
  const [aiState, setAiState] = useState<'idle' | 'loading' | 'created' | 'exists' | 'forbidden' | 'fail'>('idle');

  // جستجوی زنده با debounce ~۱۵۰ms — پرس‌وجو فقط روی آرایهٔ بارگذاری‌شده
  useEffect(() => {
    const id = setTimeout(() => setDq(q), 150);
    return () => clearTimeout(id);
  }, [q]);

  const fetchServices = useCallback((ed: 'IRAN' | 'WORLD') => {
    fetch(`/api/services?edition=${ed}`)
      .then((r) => r.json())
      .then((d) => setServices(d.services ?? []))
      .catch(() => setServices([]));
  }, []);

  useEffect(() => {
    fetchServices(edition);
  }, [edition, fetchServices]);

  // مرتب‌سازی دسته‌بندی‌ها (درخواست مالک ۱۴۰۵/۰۹/۲۷) — ترتیب الفبایی فارسی (Collator فارسی، مقاوم به ی/ي و ک/ك)
  const categories = useMemo(() => {
    if (!services) return [];
    const seen: string[] = [];
    for (const s of services) if (s.category && !seen.includes(s.category)) seen.push(s.category);
    return seen.sort(FA_COLLATOR.compare);
  }, [services]);

  // پیام ۲۳: زیرشاخه‌های دستهٔ فعال (الگوی آچاره/خدمت‌ازما) — مرتب الفبایی
  const subCats = useMemo(() => {
    if (!services || !cat) return [];
    const seen: string[] = [];
    for (const s of services) if (s.category === cat && s.subcategory && !seen.includes(s.subcategory)) seen.push(s.subcategory);
    return seen.sort(FA_COLLATOR.compare);
  }, [services, cat]);

  // جستجوی امتیازدهی‌شده: نرمال‌سازی فارسی + مترادف دوسویه + فازی ≤۲ — مرتب‌شده بر اساس امتیاز
  const filtered = useMemo(() => {
    if (!services) return [];
    const nq = normalizeFa(dq);
    const inScope = services.filter((s) => (!cat || s.category === cat) && (!sub || s.subcategory === sub));
    if (!nq) return inScope;
    const tokens = nq.split(' ').filter(Boolean);
    return inScope
      .map((s) => ({ s, score: scoreService(s, nq, tokens) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.s);
  }, [services, cat, sub, dq]);

  // دسته‌های منطبق با پرس‌وجوی جاری — چیپ‌های فیلتر زیر جستجو (مرتب الفبایی)
  const matchedCats = useMemo(() => {
    if (!services) return [];
    const nq = normalizeFa(dq);
    if (!nq) return [];
    const tokens = nq.split(' ').filter(Boolean);
    const out: string[] = [];
    for (const s of services) {
      if (s.category && !out.includes(s.category) && scoreService(s, nq, tokens) > 0) out.push(s.category);
    }
    return out.sort(FA_COLLATOR.compare);
  }, [services, dq]);

  // خدمات مرتبط (درخواست مالک ۱۴۰۵/۰۹/۲۹) — خوشهٔ موضوعی فعال برای پرس‌وجوی جاری
  const relatedActive = useMemo(() => {
    const nq = normalizeFa(dq);
    return nq.length >= 3 ? topicScan(nq) : { kw: new Set<string>(), goodsKw: [] as string[] };
  }, [dq]);

  // فهرست خدمات مرتبط — از نتایج اصلی جداست (dedupe) و مستقل از فیلتر دسته/زیردسته پیشنهاد می‌شود
  const related = useMemo(() => {
    if (!services || !dq.trim()) return [];
    const nq = normalizeFa(dq);
    if (nq.length < 3) return [];
    return findRelated(nq, services, filtered, relatedActive);
  }, [services, dq, filtered, relatedActive]);

  // کالاهای مرتبط — بارگذاری تنبل میز کالا فقط وقتی خوشهٔ فعال واژهٔ کالایی دارد
  const [prodLite, setProdLite] = useState<ProductLite[] | null>(null);
  useEffect(() => {
    if (!relatedActive.goodsKw.length || prodLite !== null) return;
    // بارگذاری با تلاش مجدد — خطای گذرای 500 در isolate سرد Cloudflare (بعد از دیپلوی) نباید چیپ‌ها را از بین ببرد
    const tryFetch = (left: number) => {
      fetch('/api/products')
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((d) => setProdLite([...(d.goods ?? []), ...(d.software ?? [])]))
        .catch(() => { if (left > 0) setTimeout(() => tryFetch(left - 1), 700); else setProdLite([]); });
    };
    tryFetch(2);
  }, [relatedActive, prodLite]);

  const relatedGoods = useMemo(() => {
    if (!prodLite || !relatedActive.goodsKw.length || !dq.trim()) return [];
    const kws = relatedActive.goodsKw;
    return prodLite
      .filter((p) => {
        const t = normalizeFa(`${p.nameFa} ${p.category ?? ''} ${p.brand ?? ''} ${p.model ?? ''}`);
        return kws.some((k) => t.includes(k));
      })
      .slice(0, 10);
  }, [prodLite, relatedActive, dq]);

  /** پاک‌کردن کامل جستجو (Escape یا دکمهٔ ×) */
  function clearSearch() {
    setQ('');
    setDq('');
    setAiState('idle');
  }

  async function createWithAi() {
    if (q.trim().length < 3) return;
    setAiState('loading');
    try {
      const res = await fetch('/api/ai/service', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q.trim(), lang, edition }),
      });
      const d = await res.json();
      if (d.created) {
        setAiState('created');
        toast.success(t('aiMade', lang));
        setCat(null);
        fetchServices(edition);
        setQ('');
      } else if (d.reason === 'EXISTS') {
        setAiState('exists');
        toast.info(t('aiExists', lang));
        setCat(null);
        fetchServices(edition);
        setQ('');
      } else if (d.reason === 'FORBIDDEN') {
        setAiState('forbidden');
        toast.error(t('aiForbidden', lang));
      } else {
        setAiState('fail');
        toast.error(d.message ?? 'AI_FAIL');
      }
    } catch {
      setAiState('fail');
      toast.error('AI_FAIL');
    }
  }

  const cartCount = cart.reduce((s, c) => s + c.qty, 0);

  return (
    <div className="mx-auto max-w-6xl px-3 sm:px-4 pb-10">
      {/* Hero */}
      <section className="relative mt-4 overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-primary/85 to-emerald-800 px-5 py-10 sm:px-10 sm:py-14 text-primary-foreground shadow-lg">
        <div className="cn-float absolute -top-16 -start-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <div className="cn-float absolute -bottom-20 -end-10 h-64 w-64 rounded-full bg-amber-400/20 blur-2xl" style={{ animationDelay: '-3.2s' }} />
        <div className="relative max-w-2xl">
          <h1 className="text-2xl sm:text-4xl font-extrabold leading-snug">{t('heroTitle', lang)}</h1>
          <p className="mt-3 text-sm sm:text-base leading-7 opacity-90">{t('heroSub', lang)}</p>
          <div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold">
            {[t('heroBadge1', lang), t('heroBadge2', lang), t('heroBadge3', lang)].map((b) => (
              <span key={b} className="rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">{b}</span>
            ))}
          </div>
          <Button size="lg" variant="secondary" className="neon-btn mt-6 gap-2 font-bold" onClick={() => setView('order')}>
            <ShoppingCart className="h-5 w-5" />
            {t('goToOrder', lang)}
          </Button>
        </div>
      </section>

      {/* چرا چیزی‌نی */}
      <section className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {TRUST.map((tr, i) => (
          <motion.div key={tr.titleKey} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
            <Card className="cn-glass relative h-full">
              <CardContent className="p-4">
                <tr.icon className="h-6 w-6 text-primary" />
                <p className="mt-2 font-bold text-sm">{t(tr.titleKey, lang)}</p>
                <p className="mt-1 text-xs text-muted-foreground leading-5">{t(tr.descKey, lang)}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </section>

      {/* خدمات */}
      <section className="mt-10">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="cn-gradient-text text-xl sm:text-2xl font-extrabold">{t('chooseServices', lang)}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{t('chooseServicesSub', lang)}</p>
          </div>
          {services && (
            <Badge variant="outline" className="shrink-0">
              {money(services.length, lang)} {t('servicesCount', lang)}
            </Badge>
          )}
        </div>


        {!services ? (
          <div className="mt-8 flex items-center justify-center gap-2 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            {t('loading', lang)}
          </div>
        ) : (
          <>
            {/* فیلتر دسته‌ها + جستجوی فوق‌پیشرفته */}
            <div className="mt-5 flex flex-col gap-3">
              <div className="relative">
                <Search className="absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={q}
                  onChange={(e) => { setQ(e.target.value); setAiState('idle'); }}
                  onKeyDown={(e) => { if (e.key === 'Escape') clearSearch(); }}
                  placeholder={t('searchPh', lang)}
                  aria-label={t('searchPh', lang)}
                  className="neon-search h-10 w-full rounded-xl border bg-background ps-9 pe-10 text-sm outline-none"
                />
                {q && (
                  <button
                    onClick={clearSearch}
                    aria-label={fa ? 'پاک‌کردن جستجو' : 'Clear search'}
                    className="absolute top-1/2 end-2.5 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-secondary text-sm text-muted-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
                  >
                    ×
                  </button>
                )}
              </div>
              {/* شمارندهٔ زندهٔ نتایج */}
              {dq.trim() && (
                <p className="-mt-1.5 text-xs font-bold">
                  <span className="neon-green">{money(filtered.length, lang)}</span>{' '}
                  <span className="text-muted-foreground">
                    {fa ? `نتیجه برای «${dq.trim()}»` : `results for “${dq.trim()}”`}
                  </span>
                </p>
              )}
              {/* چیپ دسته‌های منطبق — فیلتر فوری فهرست */}
              {dq.trim() && matchedCats.length > 0 && (
                <div className="-mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-muted-foreground">{fa ? 'دسته‌های منطبق:' : 'Matched categories:'}</span>
                  {matchedCats.map((c) => (
                    <button
                      key={c}
                      onClick={() => { setCat(cat === c ? null : c); setSub(null); }}
                      className={`rounded-full border px-3 py-1 text-[11px] font-bold transition-colors ${cat === c ? 'neon-border-green bg-primary text-primary-foreground' : 'glass hover:bg-secondary'}`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}
              <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1.5 [scrollbar-width:thin]">
                <button
                  onClick={() => setCat(null)}
                  className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${cat === null ? 'bg-primary text-primary-foreground border-primary' : 'bg-background hover:bg-secondary'}`}
                >
                  {t('catAll', lang)} ({faDigits(services.length)})
                </button>
                {categories.map((c) => (
                  <button
                    key={c}
                    onClick={() => { setCat(cat === c ? null : c); setSub(null); }}
                    className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${cat === c ? 'bg-primary text-primary-foreground border-primary' : 'bg-background hover:bg-secondary'}`}
                  >
                    {c} ({faDigits(services.filter((s) => s.category === c).length)})
                  </button>
                ))}
              </div>
            </div>
            {cat && subCats.length > 0 && (
              <div className="mt-1.5 -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]">
                <button onClick={() => setSub(null)} className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold transition-colors ${sub === null ? 'bg-primary text-primary-foreground border-primary' : 'bg-background hover:bg-secondary'}`}>
                  {t('subcatAll', lang)}
                </button>
                {subCats.map((sc) => (
                  <button key={sc} onClick={() => setSub(sub === sc ? null : sc)} className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold transition-colors ${sub === sc ? 'bg-primary text-primary-foreground border-primary' : 'bg-background hover:bg-secondary'}`}>
                    {sc} ({faDigits(services.filter((s) => s.category === cat && s.subcategory === sc).length)})
                  </button>
                ))}
              </div>
            )}
            {filtered.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-dashed border-primary/40 bg-primary/[0.04] p-6 text-center">
                <Sparkles className="mx-auto h-7 w-7 text-primary" />
                <p className="mt-2 text-sm font-bold">{t('noResult', lang)}</p>
                {dq.trim() && (
                  <p className="mx-auto mt-1 max-w-md text-xs leading-6 text-muted-foreground">
                    {fa
                      ? 'نگران نباشید — عبارت دیگری را امتحان کنید یا یکی از پیشنهادهای پرطرفدار زیر را بزنید:'
                      : 'No worries — try another phrase or pick one of the popular suggestions below:'}
                  </p>
                )}
                {related.length > 0 && (
                  <div className="mt-4 text-start">
                    <p className="text-xs font-bold text-muted-foreground">
                      {fa ? 'اما شاید منظورتان یکی از این‌ها باشد:' : 'But maybe you meant one of these:'}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                      {related.slice(0, 8).map((s) => (
                        <button
                          key={s.key}
                          onClick={() => { const v = fa ? s.nameFa : s.nameEn || s.nameFa; setQ(v); setDq(v); setAiState('idle'); }}
                          className="glass glass-card rounded-full px-3 py-1.5 text-xs font-bold text-primary transition-colors hover:bg-secondary"
                        >
                          {s.nameFa}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {dq.trim() && (
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                    {POPULAR_SUGGESTIONS.map((p) => (
                      <button
                        key={p.fa}
                        onClick={() => { const v = fa ? p.fa : p.en; setQ(v); setDq(v); setAiState('idle'); }}
                        className="glass glass-card neon-border-green rounded-full px-3.5 py-1.5 text-xs font-bold text-primary transition-transform hover:-translate-y-0.5"
                      >
                        <Search className="me-1 inline h-3 w-3" />
                        {fa ? p.fa : p.en}
                      </button>
                    ))}
                  </div>
                )}
                <p className="mx-auto mt-3 max-w-md text-xs leading-6 text-muted-foreground">{t('aiNote', lang)}</p>
                {q.trim().length >= 3 ? (
                  <Button className="mt-4 gap-2 font-bold" onClick={createWithAi} disabled={aiState === 'loading'}>
                    {aiState === 'loading' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                    {aiState === 'loading' ? t('aiMaking', lang) : t('aiMake', lang)}
                  </Button>
                ) : (
                  <p className="mt-3 text-[11px] text-muted-foreground">{t('searchPh', lang)}…</p>
                )}
              </div>
            ) : (
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map((s) => (
                  <ServiceCard key={s.key} s={s} lang={lang} hlQuery={dq.trim()} />
                ))}
              </div>
            )}
            {dq.trim() && related.length > 0 && (
              <div className="mt-9">
                <div className="flex items-baseline gap-2">
                  <h3 className="cn-gradient-text text-base font-extrabold sm:text-lg">
                    {fa ? `خدمات مرتبط با «${dq.trim()}»` : `Related services for “${dq.trim()}”`}
                  </h3>
                  <span className="text-xs font-bold text-muted-foreground">{money(related.length, lang)}</span>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {fa ? 'بر اساس موضوع جستجوی شما — شاید یکی از این‌ها هم کارتان را راه بیندازد.' : 'Based on your topic — one of these may also help.'}
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {related.map((s) => (
                    <ServiceCard key={s.key} s={s} lang={lang} hlQuery={dq.trim()} />
                  ))}
                </div>
              </div>
            )}
            {dq.trim() && relatedGoods.length > 0 && (
              <div className="mt-6">
                <h3 className="text-sm font-extrabold">{fa ? 'کالاهای مرتبط در میز کالا' : 'Related goods in the goods desk'}</h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {relatedGoods.map((p) => (
                    <button
                      key={p.key}
                      onClick={() => setView('products')}
                      className="glass glass-card neon-border-green rounded-full px-3.5 py-1.5 text-xs font-bold transition-transform hover:-translate-y-0.5"
                    >
                      {p.nameFa} · {money(p.price, lang)}
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 text-[11px] text-muted-foreground">
                  {fa ? 'برای دیدن همهٔ کالاها و ریزخدمات نصب، به میز کالا بروید.' : 'Open the goods desk for the full list.'}
                </p>
              </div>
            )}
          </>
        )}
      </section>

      {/* مسیر سفارش */}
      <section className="mt-12">
        <h2 className="cn-gradient-text text-xl sm:text-2xl font-extrabold">{t('steps', lang)}</h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {JOURNEY.map((j, i) => (
            <Card key={j.titleKey} className="cn-glass relative">
              <CardContent className="p-4 flex gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-extrabold">
                  {money(i + 1, lang)}
                </span>
                <div>
                  <p className="font-bold text-sm">{t(j.titleKey, lang)}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground leading-5">{t(j.descKey, lang)}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* دریافت برنامه (لینک + QR) */}
      <GetAppSection />

      {/* نوار سبد شناور */}
      {cartCount > 0 && (
        <motion.div initial={{ y: 60 }} animate={{ y: 0 }} className="fixed bottom-4 inset-x-4 z-30 mx-auto max-w-md">
          <Button size="lg" className="w-full gap-2 shadow-xl text-base font-bold" onClick={() => setView('order')}>
            <ShoppingCart className="h-5 w-5" />
            {t('goToOrder', lang)} ({money(cartCount, lang)} {t('itemsCount', lang)})
          </Button>
        </motion.div>
      )}
    </div>
  );
}
