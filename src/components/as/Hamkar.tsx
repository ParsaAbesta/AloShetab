'use client';

// ─── v1.0.1: پنل همکار و معرف (مسیر مستقل /hamkar) ─────────────────────────
// همکار (HAMKAR): داشبورد درآمد + سفارش‌های تخصیص‌یافته (اصلاح فاکتور قبل از «پایان کار»
//                 + اعلان نوتیفیکیشن سفارش جدید) + پیام/گزارش + کیف پول + تنظیمات
// معرف (MOAREF) و مدیر (OWNER/OwnerCode): همهٔ تب‌ها به‌جز سفارش‌ها
// کد معرف + QR اختصاصی هر شخص → لینک /join?ref=CODE — پورسانت حجمی:
//   همکار: هر ۵ میلیارد تومان → ۱۰ میلیون | معرف: هر ۱ میلیارد تومان → ۱ میلیون
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  Loader2, LogOut, RefreshCw, Wallet, Users, MessageSquare, ClipboardList, Settings,
  QrCode, Copy, Send, Bell, CheckCircle2, Lock, Eye, EyeOff,
} from 'lucide-react';
import { money } from './util';

const moneyL = (v: number, fa: boolean) => money(v, fa ? 'fa' : 'en');
import { useAs } from './store';
import { formatJalaliTime } from '@/lib/jalali';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((d as { message?: string }).message ?? 'خطا');
  return d as T;
}

interface Me {
  partner: { code: string; kind: 'HAMKAR' | 'MOAREF' | 'OWNER'; fullName: string; active: boolean; balance: number; totalEarned: number; commissionPaid: number; city?: string | null; field?: string | null };
  spend: { services: number; goods: number; invoices: number };
  commission: { due: number; pendingDelta: number; threshold: number; reward: number; enable: boolean; labelFa: string };
  txns: { id: string; kind: string; amount: number; note: string | null; orderCode: string | null; createdAt: string }[];
  unreadMessages: number;
  link: string;
  qrUrl: string;
  walletNote: string;
  ownerCodeHint?: string | null;
}

interface POrder {
  id: string; code: string; status: string; mode: string; total: number; grossTotal: number; discount: number;
  fundsState: string; settled: boolean;
  customer: { fullName: string; mobile: string; address: string };
  miscNotes: string | null;
  scheduledAt: string | null; doneAt: string | null; updatedAt: string;
  items: { id: string; nameFa: string; key: string; qty: number; baseRate: number; lineTotal: number; detailsExtra: number; workerName: string | null }[];
}

interface PMessage { id: string; fromSide: string; subject: string; body: string; createdAt: string }

const KIND_LABEL: Record<string, string> = { HAMKAR: 'همکار فنی', MOAREF: 'معرف', OWNER: 'مدیر (OwnerCode)' };
const STATUS_LABEL: Record<string, string> = {
  PENDING_PAYMENT: 'در انتظار پرداخت', EXPERT_REVIEW: 'در انتظار کارشناسی', PAID: 'پرداخت‌شده',
  SCHEDULED: 'هماهنگ‌شده', IN_PROGRESS: 'در حال انجام', DONE: 'پایان کار (در انتظار رضایت/تائید)', CANCELLED: 'لغوشده',
};

export default function Hamkar() {
  const { lang } = useAs();
  return <HamkarInner lang={lang} />;
}

function HamkarInner({ lang }: { lang: 'fa' | 'en' }) {
  const fa = lang === 'fa';
  const [me, setMe] = useState<Me | null>(null);
  const [checking, setChecking] = useState(true);
  const [tab, setTab] = useState<'dash' | 'orders' | 'msgs' | 'wallet' | 'settings'>('dash');

  const loadMe = useCallback(() => {
    api<Me>('/api/partner/me').then(setMe).catch(() => setMe(null));
  }, []);

  useEffect(() => {
    api<{ logged: boolean }>('/api/partner/login')
      .then((d) => { if (!d.logged) setMe(null); else loadMe(); })
      .catch(() => setMe(null))
      .finally(() => setChecking(false));
  }, [loadMe]);

  if (checking) return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
  if (!me) return <LoginScreen fa={fa} onLogin={() => loadMe()} />;

  const canOrders = me.partner.kind === 'HAMKAR' || me.partner.kind === 'OWNER';
  const tabs: { id: typeof tab; label: string; icon: typeof Wallet; show: boolean }[] = [
    { id: 'dash', label: fa ? 'داشبورد' : 'Dashboard', icon: Wallet, show: true },
    { id: 'orders', label: fa ? 'سفارش‌ها' : 'Orders', icon: ClipboardList, show: canOrders },
    { id: 'msgs', label: fa ? 'پیام‌ها' : 'Messages', icon: MessageSquare, show: true },
    { id: 'wallet', label: fa ? 'کیف پول' : 'Wallet', icon: Wallet, show: true },
    { id: 'settings', label: fa ? 'تنظیمات' : 'Settings', icon: Settings, show: true },
  ];

  return (
    <div className="mx-auto max-w-5xl px-3 pb-16 pt-4 sm:px-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground"><Users className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-extrabold leading-5">{fa ? 'پنل همکار چیزی‌نی' : 'ChiziNi Partner Panel'}</h1>
          <p className="text-[11px] text-muted-foreground">{me.partner.fullName} — {KIND_LABEL[me.partner.kind]} · <span dir="ltr">{me.partner.code}</span></p>
        </div>
        <Badge variant="secondary">{fa ? 'v1.0.1' : 'v1.0.1'}</Badge>
        <Button size="sm" variant="outline" onClick={async () => { await fetch('/api/partner/login', { method: 'DELETE' }); setMe(null); }}>
          <LogOut className="h-4 w-4" /> {fa ? 'خروج' : 'Logout'}
        </Button>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {tabs.filter((x) => x.show).map((x) => (
          <button key={x.id} onClick={() => setTab(x.id)}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold transition-colors ${tab === x.id ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-secondary'}`}>
            <x.icon className="h-3.5 w-3.5" />
            {x.label}
            {x.id === 'msgs' && me.unreadMessages > 0 && <Badge className="h-4 rounded-full bg-destructive px-1.5 text-[10px] text-white">{me.unreadMessages}</Badge>}
          </button>
        ))}
      </div>

      <div className="mt-4">
        {tab === 'dash' && <Dashboard me={me} fa={fa} refresh={loadMe} />}
        {tab === 'orders' && canOrders && <OrdersTab fa={fa} />}
        {tab === 'msgs' && <MessagesTab fa={fa} onSent={loadMe} />}
        {tab === 'wallet' && <WalletTab me={me} fa={fa} refresh={loadMe} />}
        {tab === 'settings' && <SettingsTab me={me} fa={fa} onLogout={() => setMe(null)} />}
      </div>
    </div>
  );
}

// ─── ورود ────────────────────────────────────────────────────────────────────
function LoginScreen({ fa, onLogin }: { fa: boolean; onLogin: () => void }) {
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <Card className="cn-glass">
        <CardContent className="space-y-4 p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/15 text-primary"><Users className="h-6 w-6" /></span>
            <div>
              <h1 className="text-lg font-extrabold">{fa ? 'ورود به پنل همکار/معرف' : 'Partner / Referrer login'}</h1>
              <p className="text-xs text-muted-foreground">{fa ? 'شماره موبایل یا کد معرف + رمز عبور' : 'Mobile or referral code + password'}</p>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="hp-mobile">{fa ? 'موبایل یا کد معرف' : 'Mobile / referral code'}</Label>
            <Input id="hp-mobile" dir="ltr" className="ltr-num text-start" value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="09xxxxxxxxx یا HM-XXXXXX" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="hp-pass">{fa ? 'رمز عبور' : 'Password'}</Label>
            <div className="relative">
              <Input id="hp-pass" type={show ? 'text' : 'password'} dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void submit(); }} />
              <button type="button" className="absolute end-2 top-1/2 -translate-y-1/2 text-muted-foreground" onClick={() => setShow(!show)} aria-label="show password">
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <Button className="w-full gap-2 font-bold" disabled={busy || !mobile || !password} onClick={() => void submit()}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
            {fa ? 'ورود' : 'Login'}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            {fa ? 'همکار/معرف نیستید؟ از بخش ' : 'Not a partner yet? Use the '}
            <a href="/join" className="font-bold text-primary hover:underline">{fa ? '«جذب همکار»' : 'Join'}</a>
            {fa ? ' ثبت‌نام کنید و کد معرف اختصاصی بگیرید.' : ' section to sign up and get your referral code.'}
          </p>
        </CardContent>
      </Card>
    </div>
  );

  async function submit() {
    setBusy(true);
    try {
      await api('/api/partner/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mobile: mobile.trim(), password }) });
      toast.success(fa ? 'خوش آمدید!' : 'Welcome!');
      onLogin();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'خطا');
    } finally {
      setBusy(false);
    }
  }
}

// ─── داشبورد ────────────────────────────────────────────────────────────────
function Dashboard({ me, fa, refresh }: { me: Me; fa: boolean; refresh: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label={fa ? 'موجودی کیف پول (قابل برداشت)' : 'Wallet balance'} value={moneyL(me.partner.balance, fa)} unit="تومان" accent />
        <StatCard label={fa ? 'جمع درآمد تا امروز' : 'Total earned'} value={moneyL(me.partner.totalEarned, fa)} unit="تومان" />
        <StatCard label={fa ? 'خرید قطعی معرفی‌شده‌ها' : 'Referred approved spend'} value={moneyL(me.spend.services + me.spend.goods, fa)} unit={`تومان (${me.spend.invoices} فاکتور)`} />
      </div>

      <Card className="border-primary/40">
        <CardContent className="flex flex-wrap items-center gap-4 p-4">
          <img src={me.qrUrl} alt="QR" width={110} height={110} className="rounded-xl border bg-white p-1.5" />
          <div className="min-w-52 flex-1 space-y-1.5">
            <p className="flex items-center gap-1.5 text-sm font-extrabold"><QrCode className="h-4 w-4" /> کد معرف اختصاصی شما</p>
            <p className="select-all rounded-lg bg-secondary/60 px-3 py-1.5 text-center font-extrabold tracking-wider" dir="ltr">{me.partner.code}</p>
            <p className="break-all text-[11px] text-muted-foreground" dir="ltr">{me.link}</p>
            <div className="flex gap-1.5">
              <Button size="sm" variant="outline" className="gap-1.5" onClick={async () => { await navigator.clipboard.writeText(me.link).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
                <Copy className="h-3.5 w-3.5" /> {copied ? (fa ? 'کپی شد!' : 'Copied!') : (fa ? 'کپی لینک معرف' : 'Copy link')}
              </Button>
              <Button size="sm" variant="ghost" onClick={refresh}><RefreshCw className="h-3.5 w-3.5" /></Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-2 p-4 text-sm leading-7">
          <p className="font-extrabold">{fa ? 'قواعد پورسانت شما' : 'Your commission rules'}</p>
          <p className="text-muted-foreground">{me.commission.labelFa} — پورسانت پس از تائید نهایی مدیر/ادمین به کیف پول اضافه می‌شود.</p>
          <p className="text-muted-foreground">
            {fa ? 'پورسانت استحقاقی تا امروز: ' : 'Commission due so far: '}
            <b className="text-foreground">{moneyL(me.commission.due, fa)} تومان</b>
            {me.commission.pendingDelta > 0 && ` — ${moneyL(me.commission.pendingDelta, fa)} تومان در نوبت بعدی تائید واریز می‌شود`}
          </p>
          <p className="text-xs text-muted-foreground">{fa ? 'مشتریِ معرفی‌شده شما در خرید اول ۲۰۰٬۰۰۰ تومان تخفیف می‌گیرد؛ از خریدهای بعدی، تخفیف وفاداری طبق سقف‌های تعیین‌شده اعمال می‌شود. حق معرف شما: ۵۰٪ سود خالص چیزی‌نی از هر خرید معرفی‌شده (به‌جز پورسانت حجمی).' : 'Referred customers get a 200,000-Toman discount on their first purchase; later discounts follow loyalty tiers. Your referral fee: 50% of ChiziNi net profit on every referred purchase (plus volume commission).'}</p>
          {me.ownerCodeHint && <p className="rounded-lg bg-primary/10 p-2 text-xs font-bold text-primary">{me.ownerCodeHint}</p>}
          <p className="text-[11px] text-muted-foreground/80">{me.walletNote}</p>
        </CardContent>
      </Card>

      <TxnList txns={me.txns} fa={fa} title={fa ? 'تراکنش‌های اخیر' : 'Recent transactions'} />
    </div>
  );
}

function StatCard({ label, value, unit, accent }: { label: string; value: string; unit: string; accent?: boolean }) {
  return (
    <Card className={accent ? 'border-primary/50' : ''}>
      <CardContent className="p-4">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className={`mt-1 text-lg font-extrabold ${accent ? 'text-primary' : ''}`}>{value} <span className="text-xs font-normal text-muted-foreground">{unit}</span></p>
      </CardContent>
    </Card>
  );
}

function TxnList({ txns, fa, title }: { txns: Me['txns']; fa: boolean; title: string }) {
  return (
    <div className="space-y-2">
      <h4 className="text-xs font-extrabold">{title}</h4>
      {txns.length === 0 && <p className="text-xs text-muted-foreground">—</p>}
      {txns.map((t) => (
        <div key={t.id} className="flex items-center justify-between gap-2 rounded-xl border p-2.5 text-xs">
          <div>
            <p className="font-bold">{t.kind === 'COMMISSION' ? 'پورسانت حجمی' : t.kind === 'WITHDRAW_REQ' ? 'درخواست برداشت' : t.kind === 'WITHDRAW' ? 'برداشت' : 'تعدیل'}</p>
            <p className="text-muted-foreground">{t.note || ''} {t.orderCode ? `· ${t.orderCode}` : ''}</p>
            <p className="text-[10px] text-muted-foreground/70">{formatJalaliTime(new Date(t.createdAt))}</p>
          </div>
          <span className={`font-extrabold ${t.amount >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>{t.amount >= 0 ? '+' : ''}{moneyL(t.amount, fa)}</span>
        </div>
      ))}
    </div>
  );
}

// ─── سفارش‌ها (همکار فنی) ───────────────────────────────────────────────────
function OrdersTab({ fa }: { fa: boolean }) {
  const [orders, setOrders] = useState<POrder[] | null>(null);
  const seen = useRef<Set<string>>(new Set());
  const first = useRef(true);
  const [notifOn, setNotifOn] = useState(false);

  const load = useCallback(async () => {
    try {
      const d = await api<{ orders: POrder[] }>('/api/partner/orders');
      const fresh = d.orders.filter((o) => !seen.current.has(o.code) && (o.status === 'SCHEDULED' || o.status === 'IN_PROGRESS'));
      d.orders.forEach((o) => seen.current.add(o.code));
      if (!first.current && fresh.length > 0) {
        // اعلان نوتیفیکیشن سفارش جدید — از داخل مرورگر/اپ
        try {
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('چیزی‌نی — سفارش جدید', { body: fresh.map((o) => `${o.code} — ${o.customer.fullName}`).join('\n'), icon: '/icons/icon-192.png' });
          }
        } catch { /* noop */ }
        toast(`${fa ? 'سفارش جدید: ' : 'New order: '}${fresh.map((o) => o.code).join('، ')}`);
      }
      first.current = false;
      setOrders(d.orders);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'خطا');
    }
  }, [fa]);

  useEffect(() => {
    load();
    const t = setInterval(load, 30000); // اعلان سفارش جدید — polling هر ۳۰ ثانیه
    return () => clearInterval(t);
  }, [load]);

  async function enableNotif() {
    try {
      const p = await Notification.requestPermission();
      setNotifOn(p === 'granted');
      toast.success(p === 'granted' ? (fa ? 'اعلان‌ها فعال شد' : 'Notifications on') : (fa ? 'اعلان‌ها رد شد' : 'Notifications denied'));
    } catch { setNotifOn(false); }
  }

  if (!orders) return <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-extrabold">{fa ? 'سفارش‌های تخصیص‌یافته به شما' : 'Assigned orders'}</h3>
        <div className="flex gap-1.5">
          {!notifOn && 'Notification' in window && Notification.permission === 'default' && (
            <Button size="sm" variant="outline" className="gap-1.5" onClick={enableNotif}><Bell className="h-3.5 w-3.5" /> {fa ? 'اعلان سفارش جدید' : 'Notify me'}</Button>
          )}
          <Button size="sm" variant="outline" onClick={load}><RefreshCw className="h-3.5 w-3.5" /></Button>
        </div>
      </div>
      {orders.length === 0 && <p className="rounded-xl border border-dashed p-6 text-center text-xs text-muted-foreground">{fa ? 'هنوز سفارشی به شما تخصیص نیافته است. پس از تخصیص، همین‌جا با اعلان می‌آید.' : 'No assigned orders yet.'}</p>}
      {orders.map((o) => <OrderCard key={o.id + o.updatedAt} o={o} fa={fa} onChanged={load} />)}
    </div>
  );
}

function OrderCard({ o, fa, onChanged }: { o: POrder; fa: boolean; onChanged: () => void }) {
  const editable = (o.status === 'SCHEDULED' || o.status === 'IN_PROGRESS') && !o.settled && o.fundsState !== 'RELEASED';
  const [qtys, setQtys] = useState<Record<string, number>>(() => Object.fromEntries(o.items.map((it) => [it.id, it.qty])));
  const [notes, setNotes] = useState(o.miscNotes ?? '');
  const [busy, setBusy] = useState(false);

  const changed = o.items.some((it) => (qtys[it.id] ?? it.qty) !== it.qty);

  async function save() {
    setBusy(true);
    try {
      const items = o.items.filter((it) => (qtys[it.id] ?? it.qty) !== it.qty).map((it) => ({ id: it.id, qty: qtys[it.id] ?? it.qty }));
      await api(`/api/partner/orders/${o.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items, miscNotes: notes }) });
      toast.success(fa ? 'فاکتور اصلاح شد' : 'Invoice updated');
      onChanged();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'خطا');
    } finally {
      setBusy(false);
    }
  }

  async function finish() {
    setBusy(true);
    try {
      await api(`/api/partner/orders/${o.id}`, { method: 'POST' });
      toast.success(fa ? 'پایان کار ثبت شد — در انتظار رضایت مشتری و تائید نهایی' : 'Finish work submitted');
      onChanged();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'خطا');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-extrabold" dir="ltr">{o.code}</p>
          <Badge variant="outline">{STATUS_LABEL[o.status] ?? o.status}</Badge>
          {o.settled && <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">تسویه‌شده</Badge>}
          <span className="ms-auto text-xs font-bold">{moneyL(o.total, fa)} تومان {o.discount > 0 && <span className="text-muted-foreground">({fa ? 'تخفیف' : 'off'} {moneyL(o.discount, fa)})</span>}</span>
        </div>
        <p className="text-xs text-muted-foreground">{o.customer.fullName} · <span dir="ltr">{o.customer.mobile}</span> · {o.customer.address}</p>
        <div className="space-y-2 rounded-xl bg-secondary/40 p-3">
          {o.items.map((it) => (
            <div key={it.id} className="flex items-center gap-2 text-xs">
              <span className="min-w-36 flex-1 font-bold">{it.nameFa}{it.workerName ? ` — ${it.workerName}` : ''}</span>
              <span className="text-muted-foreground" dir="ltr">{moneyL(it.baseRate, fa)}</span>
              {editable ? (
                <Input className="h-7 w-16 ltr-num text-center" dir="ltr" inputMode="numeric"
                  value={qtys[it.id] ?? it.qty}
                  onChange={(e) => setQtys((q) => ({ ...q, [it.id]: Math.max(1, Math.min(99, Number(e.target.value.replace(/\D/g, '')) || 1)) }))} />
              ) : (
                <span className="w-10 text-center font-bold">×{it.qty}</span>
              )}
              <span className="w-24 text-end font-bold">{moneyL(it.lineTotal + it.detailsExtra, fa)}</span>
            </div>
          ))}
        </div>
        {editable ? (
          <>
            <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={fa ? 'توضیحات متفرقه / گزارش نصب…' : 'Notes…'} />
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" disabled={busy || !changed} onClick={save}>{fa ? 'ذخیرهٔ اصلاح فاکتور' : 'Save invoice'}</Button>
              <Button size="sm" className="gap-1.5" disabled={busy} onClick={finish}><CheckCircle2 className="h-3.5 w-3.5" /> {fa ? 'پایان کار' : 'Finish work'}</Button>
            </div>
            <p className="text-[11px] text-muted-foreground">{fa ? 'اصلاح فاکتور فقط قبل از زدن «پایان کار» ممکن است؛ پس از پایان کار، مبلغ در کیف پول چیزی‌نی تا تائید نهایی مدیر می‌ماند.' : 'Edit before finishing; funds stay in ChiziNi wallet until final approval.'}</p>
          </>
        ) : (
          <p className="text-[11px] text-muted-foreground">{fa ? 'این فاکتور قفل است (پایان کار ثبت شده یا تسویه شده).' : 'Invoice locked.'}</p>
        )}
      </CardContent>
    </Card>
  );
}

// ─── پیام‌ها و گزارش‌ها ──────────────────────────────────────────────────────
function MessagesTab({ fa, onSent }: { fa: boolean; onSent: () => void }) {
  const [msgs, setMsgs] = useState<PMessage[] | null>(null);
  const [form, setForm] = useState({ subject: '', body: '', kind: 'MESSAGE' as 'MESSAGE' | 'REPORT' });
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api<{ messages: PMessage[] }>('/api/partner/messages').then((d) => setMsgs(d.messages)).catch((e) => toast.error(e.message));
  }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-2 p-4">
          <p className="text-sm font-extrabold">{fa ? 'ارسال پیام یا گزارش به پشتیبانی' : 'Message / report to support'}</p>
          <div className="flex gap-1.5">
            <Button size="sm" variant={form.kind === 'MESSAGE' ? 'default' : 'outline'} onClick={() => setForm((f) => ({ ...f, kind: 'MESSAGE' }))}>{fa ? 'پیام' : 'Message'}</Button>
            <Button size="sm" variant={form.kind === 'REPORT' ? 'default' : 'outline'} onClick={() => setForm((f) => ({ ...f, kind: 'REPORT' }))}>{fa ? 'گزارش' : 'Report'}</Button>
          </div>
          <Input placeholder={fa ? 'موضوع' : 'Subject'} value={form.subject} onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))} />
          <Textarea rows={3} placeholder={fa ? 'متن پیام/گزارش…' : 'Body…'} value={form.body} onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))} />
          <Button size="sm" className="gap-1.5" disabled={busy || form.subject.trim().length < 2 || form.body.trim().length < 2}
            onClick={async () => { setBusy(true); try { await api('/api/partner/messages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) }); toast.success(fa ? 'ارسال شد' : 'Sent'); setForm({ subject: '', body: '', kind: 'MESSAGE' }); load(); onSent(); } catch (e) { toast.error(e instanceof Error ? e.message : 'خطا'); } finally { setBusy(false); } }}>
            <Send className="h-3.5 w-3.5" /> {fa ? 'ارسال' : 'Send'}
          </Button>
        </CardContent>
      </Card>

      {!msgs ? <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div> : (
        <div className="space-y-2">
          {msgs.length === 0 && <p className="text-xs text-muted-foreground">—</p>}
          {msgs.map((m) => (
            <div key={m.id} className={`rounded-xl border p-3 text-xs leading-6 ${m.fromSide === 'ADMIN' ? 'border-primary/50 bg-primary/5' : ''}`}>
              <p className="font-bold">{m.fromSide === 'ADMIN' ? (fa ? 'پاسخ پشتیبانی: ' : 'Support: ') : (fa ? 'پیام شما: ' : 'You: ')}{m.subject}</p>
              <p className="whitespace-pre-wrap text-muted-foreground">{m.body}</p>
              <p className="mt-1 text-[10px] text-muted-foreground/70">{formatJalaliTime(new Date(m.createdAt))}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── کیف پول ────────────────────────────────────────────────────────────────
function WalletTab({ me, fa, refresh }: { me: Me; fa: boolean; refresh: () => void }) {
  const [form, setForm] = useState({ amount: '', cardNo: '', holder: '' });
  const [busy, setBusy] = useState(false);
  return (
    <div className="space-y-4">
      <Card className="border-primary/50">
        <CardContent className="flex items-center gap-3 p-4">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/15 text-primary"><Wallet className="h-6 w-6" /></span>
          <div>
            <p className="text-xs text-muted-foreground">{fa ? 'موجودی قابل برداشت' : 'Withdrawable balance'}</p>
            <p className="text-2xl font-extrabold text-primary">{moneyL(me.partner.balance, fa)} <span className="text-xs font-normal text-muted-foreground">تومان</span></p>
          </div>
          <Button size="sm" variant="ghost" className="ms-auto" onClick={refresh}><RefreshCw className="h-4 w-4" /></Button>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-2 p-4">
          <p className="text-sm font-extrabold">{fa ? 'درخواست برداشت' : 'Withdrawal request'}</p>
          <p className="text-[11px] text-muted-foreground">{fa ? 'درخواست برای ادمین ارسال می‌شود؛ پس از واریز، موجودی تعدیل می‌گردد. حداقل ۱۰۰٬۰۰۰ تومان.' : 'Request goes to admin; balance adjusts after transfer. Min 100,000 T.'}</p>
          <div className="grid gap-2 sm:grid-cols-3">
            <Input className="ltr-num text-start" dir="ltr" inputMode="numeric" placeholder={fa ? 'مبلغ (تومان)' : 'Amount (Toman)'} value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value.replace(/[^\d]/g, '') }))} />
            <Input className="ltr-num text-start" dir="ltr" inputMode="numeric" maxLength={16} placeholder="6037-9981-4097-4550" value={form.cardNo} onChange={(e) => setForm((f) => ({ ...f, cardNo: e.target.value.replace(/\D/g, '') }))} />
            <Input placeholder={fa ? 'به نام' : 'Card holder'} value={form.holder} onChange={(e) => setForm((f) => ({ ...f, holder: e.target.value }))} />
          </div>
          <Button size="sm" disabled={busy || !form.amount || form.cardNo.length !== 16 || form.holder.trim().length < 3}
            onClick={async () => { setBusy(true); try { const r = await api<{ message: string }>('/api/partner/withdraw', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ amount: Number(form.amount), cardNo: form.cardNo, holder: form.holder }) }); toast.success(r.message); setForm({ amount: '', cardNo: '', holder: '' }); refresh(); } catch (e) { toast.error(e instanceof Error ? e.message : 'خطا'); } finally { setBusy(false); } }}>
            {fa ? 'ثبت درخواست برداشت' : 'Request withdrawal'}
          </Button>
        </CardContent>
      </Card>

      <TxnList txns={me.txns} fa={fa} title={fa ? 'تراکنش‌های کیف پول' : 'Wallet transactions'} />
    </div>
  );
}

// ─── تنظیمات ────────────────────────────────────────────────────────────────
function SettingsTab({ me, fa, onLogout }: { me: Me; fa: boolean; onLogout: () => void }) {
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-2 p-4">
          <p className="text-sm font-extrabold">{fa ? 'تغییر رمز پنل' : 'Change panel password'}</p>
          <div className="flex gap-1.5">
            <Input type="password" dir="ltr" value={pass} onChange={(e) => setPass(e.target.value)} placeholder={fa ? 'رمز جدید (حداقل ۶ کاراکتر)' : 'New password (min 6)'} />
            <Button size="sm" disabled={busy || pass.length < 6}
              onClick={async () => { setBusy(true); try { await api('/api/partner/login', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ newPassword: pass }) }); toast.success(fa ? 'رمز عوض شد' : 'Password changed'); setPass(''); } catch (e) { toast.error(e instanceof Error ? e.message : 'خطا'); } finally { setBusy(false); } }}>
              {fa ? 'ثبت' : 'Save'}
            </Button>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="space-y-2 p-4 text-xs leading-6 text-muted-foreground">
          <p className="font-extrabold text-foreground">{fa ? 'مشخصات حساب' : 'Account'}</p>
          <p>{fa ? 'نام: ' : 'Name: '}{me.partner.fullName} — {KIND_LABEL[me.partner.kind]} · <span dir="ltr">{me.partner.code}</span></p>
          {me.partner.city && <p>{fa ? 'شهر: ' : 'City: '}{me.partner.city}{me.partner.field ? ` · ${fa ? 'رشته: ' : 'Field: '}${me.partner.field}` : ''}</p>}
          <p>{fa ? 'لینک معرف: ' : 'Referral link: '}<span dir="ltr" className="break-all">{me.link}</span></p>
          <Button size="sm" variant="destructive" onClick={async () => { await fetch('/api/partner/login', { method: 'DELETE' }); onLogout(); }}>
            <LogOut className="h-3.5 w-3.5" /> {fa ? 'خروج از حساب' : 'Logout'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
