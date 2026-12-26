'use client';

// ─── پیام ۲۷ (بازسازی): Admin — پنل مدیریت/مالک (مسیر مستقل /admin — پیام ۲۶)
// از برنامهٔ مشتری هیچ لینکی به این پنل نیست؛ ورود فقط از مسیر مستقیم.
// تب‌ها: داشبورد | سفارش‌ها | پرداخت‌ها | سفارش کالا | معرفی‌ها | همکاران | گزارش‌ها | تنظیمات (مالک)
//        + تب‌های افزودهٔ پیام ۱۱ در AdminExtra (موجودی، فروشگاه‌ها، انبارها، قیمت روزانه،
//          پیشنهادها، مراحل فاکتور، هماهنگی، حسابرسی، دستیار هوشمند)
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Loader2, Lock, LogOut, RefreshCw } from 'lucide-react';
import { useAs } from './store';
import { t } from './i18n';
import { money, faDigits } from './util';
import { formatJalaliTime } from '@/lib/jalali';
import {
  InventoryTab, StoresTab, WarehousesTab, DailyPricesTab,
  InvoiceStagesTab, CoordinationTab, AuditTab, AssistantTab, ProposalsTab,
  PriceToolsTab,
} from './AdminExtra';
import { SgTab } from './AdminSg'; // سفارش‌گیر (SG) v0.2
import { SG_BANK_ACCOUNTS } from '@/lib/sg'; // پیام ۴۱ — حساب‌های ملی/مهر برای انتخاب مقصد واریز
import { FundsTab, PartnersTab, GeoTab } from './AdminV11'; // v1.0.1 — کیف پول/همکاران/موقعیت زنده
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((d as { message?: string }).message ?? 'خطا');
  return d as T;
}
function post<T = { ok: boolean }>(url: string, body: unknown) {
  return api<T>(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}
function patch<T = { ok: boolean }>(url: string, body: unknown) {
  return api<T>(url, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}

type Tab =
  | 'dashboard' | 'orders' | 'payments' | 'funds' | 'productOrders' | 'referrals' | 'partners' | 'geo' | 'workers'
  | 'reports' | 'settings' | 'inventory' | 'stores' | 'warehouses' | 'daily'
  | 'proposals' | 'stages' | 'coordination' | 'audit' | 'assistant' | 'sg' | 'prices';

const TABS: { id: Tab; label: string; ownerOnly?: boolean }[] = [
  { id: 'dashboard', label: 'داشبورد' },
  { id: 'orders', label: 'سفارش‌های خدمات' },
  { id: 'sg', label: 'سفارش‌گیر' }, // سفارش‌گیر (SG) v0.2
  { id: 'payments', label: 'پرداخت‌های در انتظار' },
  { id: 'funds', label: 'کیف پول و تأیید نهایی' }, // v1.0.1
  { id: 'productOrders', label: 'سفارش‌های کالا' },
  { id: 'referrals', label: 'معرفی‌ها' },
  { id: 'partners', label: 'معرفان و همکاران' }, // v1.0.1
  { id: 'geo', label: 'موقعیت زنده (ضدکلاهبرداری)', ownerOnly: true }, // v1.0.1 — فقط مدیر
  { id: 'workers', label: 'همکاران' },
  { id: 'stages', label: 'مراحل فاکتور' },
  { id: 'coordination', label: 'هماهنگی‌ها' },
  { id: 'audit', label: 'حسابدار هوشمند' },
  { id: 'inventory', label: 'موجودی کالا' },
  { id: 'prices', label: 'بروزرسانی قیمت', ownerOnly: true }, // پیام ۴۱ — جستجوگر/محاسبه‌گر پلن ۲٫۱
  { id: 'stores', label: 'فروشگاه‌ها' },
  { id: 'warehouses', label: 'انبارها' },
  { id: 'daily', label: 'قیمت روزانه' },
  { id: 'proposals', label: 'پیشنهادهای قیمت' },
  { id: 'reports', label: 'گزارش‌ها' },
  { id: 'assistant', label: 'دستیار هوشمند' },
  { id: 'settings', label: 'تنظیمات', ownerOnly: true },
];

const STATUS_FA: Record<string, string> = {
  PENDING_PAYMENT: 'در انتظار پرداخت', EXPERT_REVIEW: 'نیاز به کارشناسی', PAID: 'پرداخت‌شده',
  SCHEDULED: 'زمان‌بندی‌شده', IN_PROGRESS: 'در حال انجام', DONE: 'انجام‌شده', CANCELLED: 'لغو',
};
const PO_STATUS_FA: Record<string, string> = {
  PENDING: 'در انتظار بررسی', CONFIRMED: 'تأییدشده', SENT: 'ارسال‌شده', DELIVERED: 'تحویل‌شده', CANCELLED: 'لغو',
};

export default function Admin() {
  const { lang } = useAs();
  const fa = lang === 'fa';
  const [session, setSession] = useState<{ role: 'OWNER' | 'ADMIN'; displayName: string; username: string } | null>(null);
  const [checking, setChecking] = useState(true);
  const [tab, setTab] = useState<Tab>('dashboard');

  useEffect(() => {
    api<{ logged: boolean; role?: 'OWNER' | 'ADMIN'; displayName?: string; username?: string }>('/api/admin/login')
      .then((d) => { if (d.logged) setSession({ role: d.role!, displayName: d.displayName!, username: d.username! }); })
      .catch(() => {})
      .finally(() => setChecking(false));
  }, []);

  if (checking) {
    return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
  }

  if (!session) {
    return <LoginScreen onLogin={setSession} />;
  }

  return (
    <div className="mx-auto max-w-5xl px-3 pb-16 pt-4 sm:px-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <Lock className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-extrabold leading-5">{t('adminTitle', lang)}</h1>
          <p className="text-[11px] text-muted-foreground">
            {session.role === 'OWNER' ? 'دسترسی مالک' : 'دسترسی ادمین'} — {session.displayName}
          </p>
        </div>
        <Badge variant={session.role === 'OWNER' ? 'default' : 'secondary'}>{session.role}</Badge>
        <Button size="sm" variant="outline" onClick={async () => { await fetch('/api/admin/login', { method: 'DELETE' }); setSession(null); }}>
          <LogOut className="h-4 w-4" /> {fa ? 'خروج' : 'Logout'}
        </Button>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {TABS.filter((x) => !x.ownerOnly || session.role === 'OWNER').map((x) => (
          <button
            key={x.id}
            onClick={() => setTab(x.id)}
            className={cn(
              'rounded-full border px-3 py-1 text-[11px] font-bold transition-colors',
              tab === x.id ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-secondary'
            )}
          >
            {x.label}
          </button>
        ))}
      </div>

      <div className="mt-4">
        {tab === 'dashboard' && <DashboardTab />}
        {tab === 'orders' && <OrdersTab />}
        {tab === 'sg' && <SgTab />}
        {tab === 'payments' && <PaymentsTab />}
        {tab === 'funds' && <FundsTab />}
        {tab === 'productOrders' && <ProductOrdersTab />}
        {tab === 'referrals' && <ReferralsTab />}
        {tab === 'partners' && <PartnersTab ownerRole={session.role === 'OWNER'} />}
        {tab === 'geo' && session.role === 'OWNER' && <GeoTab />}
        {tab === 'workers' && <WorkersTab />}
        {tab === 'reports' && <ReportsTab />}
        {tab === 'settings' && session.role === 'OWNER' && <SettingsTab />}
        {tab === 'inventory' && <InventoryTab lang={lang} />}
        {tab === 'prices' && session.role === 'OWNER' && <PriceToolsTab lang={lang} />}
        {tab === 'stores' && <StoresTab lang={lang} />}
        {tab === 'warehouses' && <WarehousesTab lang={lang} />}
        {tab === 'daily' && <DailyPricesTab lang={lang} />}
        {tab === 'proposals' && <ProposalsTab lang={lang} />}
        {tab === 'stages' && <InvoiceStagesTab lang={lang} />}
        {tab === 'coordination' && <CoordinationTab lang={lang} role={session.role} />}
        {tab === 'audit' && <AuditTab lang={lang} role={session.role} />}
        {tab === 'assistant' && <AssistantTab lang={lang} />}
      </div>
    </div>
  );
}

// ═══ ورود ═══════════════════════════════════════════════════
function LoginScreen({ onLogin }: { onLogin: (s: { role: 'OWNER' | 'ADMIN'; displayName: string; username: string }) => void }) {
  const { lang } = useAs();
  const fa = lang === 'fa'; // اصلاح v1.1 → سفارش‌گیر v0.2: متغیر fa در صفحهٔ ورود تعریف نشده بود
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <div className="mx-auto max-w-sm px-4 pb-16 pt-10">
      <Card>
        <CardContent className="p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground"><Lock className="h-5 w-5" /></span>
            <div>
              <h1 className="font-extrabold">{t('adminLogin', lang)}</h1>
              <p className="text-[11px] text-muted-foreground">chizini.ir/admin</p>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>{fa ? 'نام کاربری' : 'Username'}</Label>
            <Input dir="ltr" className="ltr-num text-start" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" />
          </div>
          <div className="space-y-1.5">
            <Label>{t('adminPass', lang)}</Label>
            <Input dir="ltr" type="password" className="ltr-num text-start" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" onKeyDown={(e) => e.key === 'Enter' && doLogin()} />
          </div>
          <Button className="w-full font-bold" disabled={busy} onClick={doLogin}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {t('login', lang)}
          </Button>
        </CardContent>
      </Card>
    </div>
  );

  async function doLogin() {
    setBusy(true);
    try {
      const d = await post<{ role: 'OWNER' | 'ADMIN'; displayName: string; username: string }>('/api/admin/login', { username, password });
      toast.success(t('savedOk', lang));
      onLogin(d);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('adminBad', lang));
    } finally {
      setBusy(false);
    }
  }
}

// ═══ داشبورد ════════════════════════════════════════════════
interface Stats {
  orders: number; ordersByStatus: Record<string, number>; paidOrders: number;
  productOrders: number; pendingProductOrders: number;
  pendingPayments: number; pendingWorkers: number; unhandledContacts: number;
  receiptsTotal: number; unpaidReferralsCount: number;
  lastAudit: { dateShamsi: string; status: string; anomalyCount: number } | null;
  operationsFrozen: boolean; version: string; productsActive: number; servicesActive: number;
}
function DashboardTab() {
  const [stats, setStats] = useState<Stats | null>(null);
  const load = useCallback(() => { api<{ stats: Stats }>('/api/admin/stats').then((d) => setStats(d.stats)).catch((e) => toast.error(e.message)); }, []);
  useEffect(load, [load]);
  if (!stats) return <Centered />;
  const cells: [string, string | number][] = [
    ['سفارش خدمات', faDigits(stats.orders)],
    ['پرداخت‌شده', faDigits(stats.paidOrders)],
    ['سفارش کالا', faDigits(stats.productOrders)],
    ['کالای در انتظار', faDigits(stats.pendingProductOrders)],
    ['پرداخت معلق', faDigits(stats.pendingPayments)],
    ['همکار در صف', faDigits(stats.pendingWorkers)],
    ['پیام خوانده‌نشده', faDigits(stats.unhandledContacts)],
    ['خدمات فعال', faDigits(stats.servicesActive)],
    ['کالای فعال', faDigits(stats.productsActive)],
    ['معرف پرداخت‌نشده', faDigits(stats.unpaidReferralsCount)],
  ];
  return (
    <div className="space-y-3">
      {stats.operationsFrozen && (
        <p className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm font-bold text-destructive">🛑 عملیات به‌دلیل حسابرسی متوقف است — تب «حسابدار هوشمند»</p>
      )}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {cells.map(([k, v]) => (
          <Card key={k}><CardContent className="p-3 text-center">
            <p className="text-[10px] text-muted-foreground">{k}</p>
            <p className="mt-1 text-lg font-extrabold ltr-num" dir="ltr">{v}</p>
          </CardContent></Card>
        ))}
      </div>
      <Card><CardContent className="p-3 text-xs leading-6">
        <p>دریافتی کل (خدمات + کالا): <b className="ltr-num" dir="ltr">{money(stats.receiptsTotal, 'fa')}</b> تومان</p>
        <p>آخرین حسابرسی: {stats.lastAudit ? `${stats.lastAudit.dateShamsi} — ${stats.lastAudit.status === 'OK' ? 'سالم' : stats.lastAudit.status === 'RESOLVED' ? 'برطرف‌شده' : 'خطا/توقف'} (${faDigits(stats.lastAudit.anomalyCount)} خطا)` : 'هنوز اجرا نشده'}</p>
        <p>ورژن: <b dir="ltr">{stats.version}</b></p>
      </CardContent></Card>
    </div>
  );
}

// ═══ سفارش‌های خدمات ════════════════════════════════════════
interface OrderRow {
  id: string; code: string; status: string; total: number; mode: string; needsExpertise: boolean;
  createdAt: string; settledAt: string | null;
  customer: { fullName: string; mobile: string; address: string };
  items: { id: string; qty: number; service: { nameFa: string } }[];
  rating: { skill: number; ethics: number } | null;
}
function OrdersTab() {
  const [rows, setRows] = useState<OrderRow[] | null>(null);
  const [status, setStatus] = useState('ALL');
  const load = useCallback(() => {
    api<{ orders: OrderRow[] }>(`/api/admin/orders?status=${status}`).then((d) => setRows(d.orders)).catch((e) => toast.error(e.message));
  }, [status]);
  useEffect(load, [load]);

  async function act(body: Record<string, unknown>, msg: string) {
    try { await post('/api/admin/orders', body); toast.success(msg); load(); } catch (e) { toast.error(e instanceof Error ? e.message : 'خطا'); }
  }

  if (!rows) return <Centered />;
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">همهٔ وضعیت‌ها</SelectItem>
            {Object.entries(STATUS_FA).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button variant="outline" size="sm" onClick={load}><RefreshCw className="h-4 w-4" />بروزرسانی</Button>
      </div>
      {rows.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">{t('noOrders', 'fa')}</p>}
      {rows.map((o) => (
        <Card key={o.id}><CardContent className="p-3 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <b dir="ltr" className="text-sm">{o.code}</b>
            <Badge variant="secondary">{STATUS_FA[o.status] ?? o.status}</Badge>
            {o.needsExpertise && <Badge variant="outline" className="text-amber-600 border-amber-500/40">کارشناسی</Badge>}
            {o.settledAt && <Badge className="bg-emerald-600">تسویه‌شده</Badge>}
            <span className="ms-auto text-xs text-muted-foreground">{o.customer.fullName} — <span className="ltr-num" dir="ltr">{o.customer.mobile}</span></span>
          </div>
          <p className="text-xs text-muted-foreground">{o.items.map((i) => `${i.service.nameFa} ×${faDigits(i.qty)}`).join('، ')}</p>
          <div className="flex flex-wrap items-center gap-2">
            <b className="ltr-num text-primary" dir="ltr">{money(o.total, 'fa')} تومان</b>
            <span className="text-[10px] text-muted-foreground ltr-num" dir="ltr">{new Date(o.createdAt).toLocaleString('fa-IR')}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['SCHEDULED', 'IN_PROGRESS', 'DONE', 'CANCELLED'].map((st) => (
              <Button key={st} size="sm" variant="outline" className="h-7 text-[11px]" disabled={o.status === st}
                onClick={() => act({ action: 'set-status', status: st }, 'وضعیت تغییر کرد')}>
                {STATUS_FA[st]}
              </Button>
            ))}
            {o.status === 'DONE' && o.rating && !o.settledAt && (
              <Button size="sm" className="h-7 text-[11px]" onClick={() => act({ action: 'settle' }, 'تسویه انجام شد')}>تسویه</Button>
            )}
          </div>
        </CardContent></Card>
      ))}
    </div>
  );
}

// ═══ پرداخت‌های معلق ════════════════════════════════════════
function PaymentsTab() {
  const [rows, setRows] = useState<{ payments: { id: string; code: string; mobile: string; method: string; amount: number; rrn: string | null; cardMask: string | null; createdAt: string }[] } | null>(null);
  const load = useCallback(() => { api<{ payments: { payments: { id: string; code: string; mobile: string; method: string; amount: number; rrn: string | null; cardMask: string | null; createdAt: string }[] } }>('/api/admin/orders?pendingPayments=1').then((d) => setRows(d.payments)).catch((e) => toast.error(e.message)); }, []);
  useEffect(load, [load]);
  async function act(paymentId: string, ok: boolean) {
    try { await patch('/api/admin/orders', { action: ok ? 'confirm-payment' : 'reject-payment', paymentId }); toast.success(ok ? 'پرداخت تأیید شد' : 'رد شد'); load(); } catch (e) { toast.error(e instanceof Error ? e.message : 'خطا'); }
  }
  if (!rows) return <Centered />;
  if (rows.payments.length === 0) return <p className="py-6 text-center text-sm text-muted-foreground">{t('noPendingPayments', 'fa')}</p>;
  return (
    <div className="space-y-2">
      {rows.payments.map((p) => (
        <Card key={p.id}><CardContent className="p-3 flex flex-wrap items-center gap-2">
          <b dir="ltr" className="text-sm">{p.code}</b>
          <Badge variant={p.method === 'GATEWAY' ? 'default' : 'secondary'}>{p.method === 'GATEWAY' ? 'درگاه' : 'کارت‌به‌کارت'}</Badge>
          <span className="ltr-num text-xs" dir="ltr">{p.rrn ?? p.cardMask ?? '—'}</span>
          <b className="ltr-num ms-auto text-primary" dir="ltr">{money(p.amount, 'fa')} تومان</b>
          <Button size="sm" className="h-7 text-[11px]" onClick={() => act(p.id, true)}>{t('confirmPay', 'fa')}</Button>
          <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => act(p.id, false)}>{t('rejectPay', 'fa')}</Button>
        </CardContent></Card>
      ))}
    </div>
  );
}

// ═══ سفارش‌های کالا ═════════════════════════════════════════
interface PoRow {
  id: string; code: string; status: string; total: number; qty: number; leadTimeDays: string; createdAt: string;
  fullName: string; mobile: string; address: string;
  product: { nameFa: string };
  referralPaid: boolean; hasReferral: boolean;
  services: { title: string; price: number; qty: number }[];
  stagesCount: number;
}
function ProductOrdersTab() {
  const [rows, setRows] = useState<PoRow[] | null>(null);
  const [status, setStatus] = useState('ALL');
  const load = useCallback(() => { api<{ orders: PoRow[] }>(`/api/admin/product-orders?status=${status}`).then((d) => setRows(d.orders)).catch((e) => toast.error(e.message)); }, [status]);
  useEffect(load, [load]);
  async function act(body: Record<string, unknown>, msg: string) {
    try { await patch('/api/admin/product-orders', body); toast.success(msg); load(); } catch (e) { toast.error(e instanceof Error ? e.message : 'خطا'); }
  }
  if (!rows) return <Centered />;
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">همهٔ وضعیت‌ها</SelectItem>
            {Object.entries(PO_STATUS_FA).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button variant="outline" size="sm" onClick={load}><RefreshCw className="h-4 w-4" />بروزرسانی</Button>
      </div>
      {rows.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">{t('noProductOrders', 'fa')}</p>}
      {rows.map((o) => (
        <Card key={o.id}><CardContent className="p-3 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <b dir="ltr" className="text-sm">{o.code}</b>
            <Badge variant="secondary">{PO_STATUS_FA[o.status] ?? o.status}</Badge>
            {o.hasReferral && <Badge variant="outline">{o.referralPaid ? 'پورسانت معرف پرداخت شد' : 'دارای معرف'}</Badge>}
            <span className="ms-auto text-xs text-muted-foreground">{o.fullName} — <span className="ltr-num" dir="ltr">{o.mobile}</span></span>
          </div>
          <p className="text-xs">{o.product.nameFa} × {faDigits(o.qty)} {o.services.length ? `+ خدمات کنار خرید (${o.services.length})` : ''}</p>
          <p className="text-[11px] text-muted-foreground">{o.address}</p>
          <div className="flex flex-wrap items-center gap-2">
            <b className="ltr-num text-primary" dir="ltr">{money(o.total, 'fa')} تومان</b>
            <span className="text-[10px] text-muted-foreground">مراحل ثبت‌شده: {faDigits(o.stagesCount)}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['CONFIRMED', 'SENT', 'DELIVERED', 'CANCELLED'].map((st) => (
              <Button key={st} size="sm" variant="outline" className="h-7 text-[11px]" disabled={o.status === st}
                onClick={() => act({ id: o.id, action: 'set-status', status: st }, st === 'DELIVERED' ? 'تحویل ثبت شد — تسویهٔ پورسانت انجام می‌شود' : 'وضعیت تغییر کرد')}>
                {PO_STATUS_FA[st]}
              </Button>
            ))}
            {o.hasReferral && !o.referralPaid && o.status === 'DELIVERED' && (
              <Button size="sm" className="h-7 text-[11px]" onClick={() => act({ id: o.id, action: 'mark-referral-paid' }, 'واریز به معرف ثبت شد')}>{t('markPaid', 'fa')}</Button>
            )}
          </div>
        </CardContent></Card>
      ))}
    </div>
  );
}

// ═══ معرفی‌ها ═══════════════════════════════════════════════
function ReferralsTab() {
  const [rows, setRows] = useState<{ referrals: { id: string; code: string; referrerNat: string; paid: boolean; createdAt: string; customerName: string }[]; productReferrals: { id: string; code: string; referrerCode: string; referralPaid: boolean; firstInvoice: boolean; delivered: boolean }[]; note: string } | null>(null);
  const load = useCallback(() => { api('/api/admin/referrals').then((d) => setRows(d as never)).catch((e) => toast.error(e.message)); }, []);
  useEffect(load, [load]);
  if (!rows) return <Centered />;
  return (
    <div className="space-y-3">
      <p className="rounded-xl border border-primary/30 bg-primary/5 p-3 text-xs leading-6">مبالغ پورسانت‌ها محرمانه است و مطابق سیاست پروژه در رابط کاربری نمایش داده نمی‌شود (سیاست پیام ۷). وضعیت‌ها و تاریخ‌ها همین‌جا قابل پیگیری است.</p>
      <Card><CardContent className="p-3 space-y-2">
        <p className="text-sm font-extrabold">پورسانت خدمات</p>
        {rows.referrals.length === 0 && <p className="text-xs text-muted-foreground">—</p>}
        {rows.referrals.map((r) => (
          <div key={r.id} className="flex flex-wrap items-center gap-2 text-xs">
            <b dir="ltr">{r.code}</b>
            <span>معرف: <span className="ltr-num" dir="ltr">{r.referrerNat}</span></span>
            {r.paid ? <Badge className="bg-emerald-600">پرداخت شد</Badge> : <Badge variant="outline">در انتظار واریز</Badge>}
          </div>
        ))}
      </CardContent></Card>
      <Card><CardContent className="p-3 space-y-2">
        <p className="text-sm font-extrabold">پورسانت کالا</p>
        {rows.productReferrals.length === 0 && <p className="text-xs text-muted-foreground">—</p>}
        {rows.productReferrals.map((r) => (
          <div key={r.id} className="flex flex-wrap items-center gap-2 text-xs">
            <b dir="ltr">{r.code}</b>
            <span>معرف: <span className="ltr-num" dir="ltr">{r.referrerCode}</span></span>
            {r.firstInvoice && <Badge variant="secondary">فاکتور اول</Badge>}
            {!r.delivered && <Badge variant="outline">تحویل نشده</Badge>}
            {r.referralPaid ? <Badge className="bg-emerald-600">پرداخت شد</Badge> : r.delivered ? <Badge variant="default">آمادهٔ واریز</Badge> : null}
          </div>
        ))}
      </CardContent></Card>
    </div>
  );
}

// ═══ همکاران ════════════════════════════════════════════════
function WorkersTab() {
  const [rows, setRows] = useState<{ workers: { id: string; fullName: string; nationalId: string; mobile: string; city: string; field: string; resume: string | null; status: string; level: string; points: number; createdAt: string }[] } | null>(null);
  const load = useCallback(() => { api<{ workers: { workers: { id: string; fullName: string; nationalId: string; mobile: string; city: string; field: string; resume: string | null; status: string; level: string; points: number; createdAt: string }[] } }>('/api/admin/workers').then((d) => setRows(d.workers)).catch((e) => toast.error(e.message)); }, []);
  useEffect(load, [load]);
  async function act(id: string, body: Record<string, unknown>, msg: string) {
    try { await patch('/api/admin/workers', { id, ...body }); toast.success(msg); load(); } catch (e) { toast.error(e instanceof Error ? e.message : 'خطا'); }
  }
  if (!rows) return <Centered />;
  return (
    <div className="space-y-2">
      {rows.workers.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">درخواستی نیست</p>}
      {rows.workers.map((w) => (
        <Card key={w.id}><CardContent className="p-3 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <b className="text-sm">{w.fullName}</b>
            <Badge variant={w.status === 'APPROVED' ? 'default' : w.status === 'REJECTED' ? 'destructive' : 'secondary'}>{w.status === 'APPROVED' ? 'تأییدشده' : w.status === 'REJECTED' ? 'رد‌شده' : 'در انتظار'}</Badge>
            <Badge variant="outline">{w.level}</Badge>
            <span className="ms-auto text-[11px] text-muted-foreground">{w.city} — {w.field}</span>
          </div>
          <p className="text-xs text-muted-foreground ltr-num" dir="ltr">{w.nationalId} · {w.mobile}</p>
          {w.resume && <p className="rounded-lg bg-secondary/60 p-2 text-[11px] leading-5">{w.resume}</p>}
          <div className="flex gap-1.5">
            <Button size="sm" className="h-7 text-[11px]" disabled={w.status === 'APPROVED'} onClick={() => act(w.id, { status: 'APPROVED' }, 'تأیید شد')}>{t('approve', 'fa')}</Button>
            <Button size="sm" variant="outline" className="h-7 text-[11px]" disabled={w.status === 'REJECTED'} onClick={() => act(w.id, { status: 'REJECTED' }, 'رد شد')}>{t('reject', 'fa')}</Button>
          </div>
        </CardContent></Card>
      ))}
    </div>
  );
}

// ═══ گزارش‌ها ═══════════════════════════════════════════════
function ReportsTab() {
  const [data, setData] = useState<{ reports: { id: string; type: string; title: string; body: string; sent: boolean; createdAt: string }[]; contactMessages: { id: string; name: string; phone: string; subject: string | null; message: string; handled: boolean; createdAt: string }[]; activities: { id: string; actor: string; action: string; detail: string | null; createdAt: string }[] } | null>(null);
  const load = useCallback(() => { api('/api/admin/reports').then((d) => setData(d as never)).catch((e) => toast.error(e.message)); }, []);
  useEffect(load, [load]);
  if (!data) return <Centered />;
  return (
    <div className="space-y-3">
      <Card><CardContent className="p-3 space-y-2 max-h-96 overflow-y-auto as-scroll">
        <p className="text-sm font-extrabold">{t('reportsSub', 'fa')}</p>
        {data.reports.map((r) => (
          <details key={r.id} className="rounded-lg border p-2">
            <summary className="cursor-pointer text-xs font-bold">{r.title} <Badge variant="outline" className="ms-1 text-[10px]">{r.type}</Badge></summary>
            <pre className="mt-2 whitespace-pre-wrap text-[11px] leading-6 text-muted-foreground">{r.body}</pre>
          </details>
        ))}
      </CardContent></Card>
      <Card><CardContent className="p-3 space-y-2">
        <p className="text-sm font-extrabold">{t('contactMsgs', 'fa')}</p>
        {data.contactMessages.map((m) => (
          <div key={m.id} className="rounded-lg border p-2 text-xs">
            <p className="font-bold">{m.name} — <span className="ltr-num" dir="ltr">{m.phone}</span> {m.subject ? `· ${m.subject}` : ''}</p>
            <p className="mt-1 leading-6 text-muted-foreground">{m.message}</p>
          </div>
        ))}
      </CardContent></Card>
      <Card><CardContent className="p-3 space-y-1">
        <p className="text-sm font-extrabold">{t('activityLog', 'fa')}</p>
        {data.activities.map((a) => (
          <p key={a.id} className="text-[11px] leading-6 text-muted-foreground">
            [{a.actor}] {a.action} {a.detail ? `— ${a.detail}` : ''} <span className="ltr-num" dir="ltr">({new Date(a.createdAt).toLocaleString('fa-IR')})</span>
          </p>
        ))}
      </CardContent></Card>
    </div>
  );
}

// ═══ تنظیمات (فقط مالک) ═════════════════════════════════════
const SETTING_FIELDS: { key: string; label: string; secret?: boolean; note?: string }[] = [
  { key: 'ADMIN_PASSWORD', label: 'رمز بوت‌استریپ مالک', secret: true, note: 'پس از تغییر، همهٔ نشست‌ها باطل می‌شود' },
  { key: 'TICK_SECRET', label: 'کلید کرن شبانه', secret: true, note: '/api/tick?key=… هر شب ۲۱:۳۰' },
  { key: 'VERSION', label: 'ورژن' },
  { key: 'SUPPORT_PHONE', label: 'تلفن پشتیبانی (فوتر)' },
  { key: 'ACCOUNT_NAME', label: 'نام حساب شرکت' },
  { key: 'MIN_INVOICE_AMOUNT', label: 'حداقل مبلغ فاکتور (تومان)' },
  { key: 'FIRST_INVOICE_DISCOUNT_AMT', label: 'تخفیف ثابت خرید اول با کد معرف (تومان) — پلن ۲٫۱' },
  { key: 'SERVICES_EXPERT_PCT', label: 'سهم همکار انجام‌دهنده از مبلغ کل دریافتی (٪) — پلن ۲٫۱', note: 'پیش‌فرض ۶۷ — سود چیزینی ۳۳٪' },
  { key: 'REFERRER_OF_NET_PCT', label: 'حق معرف از سود چیزینی (٪) — پلن ۲٫۱', note: 'پیش‌فرض ۴۰ — واریز پس از پنجرهٔ ۱۴ روزهٔ استرداد' },
  { key: 'GOODS_MARGIN_PCT', label: 'حاشیهٔ شفاف کالا (٪) — پلن ۲٫۱', note: 'پیش‌فرض ۶ — روی میانهٔ فروشگاه‌های معتبر' },
  { key: 'GOODS_MARGIN_PCT_MIN', label: 'کف حاشیهٔ کالا (٪)', note: '۵' },
  { key: 'GOODS_MARGIN_PCT_MAX', label: 'سقف حاشیهٔ کالا (٪)', note: '۸' },
  { key: 'CARE_SERVICE_PCT', label: 'چیزینی کر خدمات (٪) — اختیاری', note: 'انجام مجدد یک‌ماهه — پیش‌فرض ۲' },
  { key: 'CARE_GOODS_PCT', label: 'چیزینی کر کالا (٪) — اختیاری', note: 'تعویض ۷ روزه — پیش‌فرض ۱' },
  { key: 'DISPATCH_FEE_MIN', label: 'هزینهٔ اعزام — کف (تومان)', note: 'فقط در انصراف پس از اعزام — پیش‌فرض ۱۵۰٬۰۰۰' },
  { key: 'DISPATCH_FEE_MAX', label: 'هزینهٔ اعزام — سقف (تومان)', note: 'در انجام کامل از فاکتور کسر می‌شود — پیش‌فرض ۴۰۰٬۰۰۰' },
  { key: 'CHIZINI_PLUS_PRICE', label: 'اشتراک ماهانهٔ چیزینی+ (تومان)', note: 'پیش‌فرض ۱۵۹٬۰۰۰ — ٪۵ تخفیف + خنثی‌سازی ضرایب شب/تعطیل' },
  { key: 'CHIZINI_PLUS_PCT', label: 'تخفیف همیشگی چیزینی+ (٪)', note: 'پیش‌فرض ۵ — با سایر تخفیف‌ها جمع نمی‌شود' },
  { key: 'STEP_REWARD_EVERY', label: 'پاداش پله‌ای — هر چند تومان خرید تجمعی', note: 'پیش‌فرض ۳٬۰۰۰٬۰۰۰٬۰۰۰' },
  { key: 'STEP_REWARD_AMOUNT', label: 'مبلغ اعتبار هر پله (تومان)', note: 'پیش‌فرض ۳۰٬۰۰۰٬۰۰۰ — واریز تا ۷۲ ساعت' },
  { key: 'GOODS_MARKET_UNDERCUT', label: '(منسوخ — پلن ۱۹) زیر مرجع (تومان)', note: 'دیگر استفاده نمی‌شود — حاشیهٔ شفاف جایگزین شد' },
  { key: 'REMOTE_FACTOR', label: 'ضریب از راه دور' },
  { key: 'COURIER_FEE_SMALL', label: 'پیک — کالای سبک (تومان)' },
  { key: 'COURIER_FEE_HEAVY', label: 'پیک — کالای سنگین (تومان)' },
  { key: 'SHEBA_RECEIVING', label: 'شبای حساب دریافت', note: 'عمومی — در صفحهٔ پرداخت نمایش داده می‌شود' },
  { key: 'POL_RECEIVING', label: 'کارت حساب دریافت (اختیاری)' },
  { key: 'PRICE_FRESH_FROM', label: 'مرز تازگی قیمت (ISO)' },
  { key: 'PERIODIC_BONUS_ENABLE', label: 'پاداش دوره‌ای معرف فعال؟ (1/0)', note: 'منسوخ در پلن ۲٫۱ — پیش‌فرض ۰' },
  { key: 'PERIODIC_BONUS_INVOICES', label: 'هر چند فاکتور → پاداش' },
  { key: 'PERIODIC_BONUS_REWARD', label: 'مبلغ هر پاداش (تومان)' },
  { key: 'AUTOMATION_ENABLED', label: 'اتوماسیون فعال؟ (1/0)' },
  { key: 'CARD_1', label: 'کارت تقسیم‌بندی (محرمانه)', secret: true },
  { key: 'CARD_2', label: 'کارت سهم شرکت (محرمانه)', secret: true },
  { key: 'DIGIKALA_COOKIE', label: 'کوکی مرجع قیمت (اختیاری)', secret: true },
];

/** پیام ۴۱ — بند ۲: مقصد واریز به انتخاب ادمین/مدیر — حساب ملی یا مهر */
function SettlementDestBlock({ values, setValues }: {
  values: Record<string, string>;
  setValues: (v: Record<string, string>) => void;
}) {
  const cur = (values.SETTLEMENT_DEST_BANK || 'MEHR').toUpperCase() === 'MELLI' ? 'MELLI' : 'MEHR';
  return (
    <div className="rounded-xl border p-3">
      <p className="text-xs font-bold">مقصد واریز تسویه‌ها — به انتخاب ادمین/مدیر (پلن ۲٫۱)</p>
      <p className="mt-1 text-[10px] text-muted-foreground leading-5">
        واریزها (سهم همکار، حق معرف، خرید کالا و پیک، پاداش پله‌ای) به حساب انتخابی زیر واریز می‌شود.
      </p>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {SG_BANK_ACCOUNTS.map((a) => {
          const key = a.bank.includes('ملی') ? 'MELLI' : 'MEHR';
          const sel = cur === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setValues({ ...values, SETTLEMENT_DEST_BANK: key })}
              className={`rounded-lg border p-2.5 text-start text-[11px] leading-5 transition-colors ${sel ? 'border-primary bg-primary/5' : 'hover:bg-secondary'}`}
            >
              <p className="font-extrabold">{a.bank}{sel ? ' ✓' : ''}</p>
              <p className="ltr-num" dir="ltr">{a.cardGrouped}</p>
              <p className="ltr-num text-muted-foreground" dir="ltr">{a.shebaGrouped}</p>
              <p className="text-[10px] text-muted-foreground">{a.purpose}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** پیام ۴۱ — اشتراک چیزینی+: اهدا/ابطال با موبایل (پلن ۲٫۱) */
function ChiziNiPlusBlock() {
  const [mobile, setMobile] = useState('');
  const [months, setMonths] = useState('1');
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function call(action: 'grant' | 'revoke') {
    if (!/^09\d{9}$/.test(mobile.trim())) { toast.error('موبایل معتبر نیست'); return; }
    setBusy(true);
    try {
      const d = await post<{ ok: boolean; plus?: { expiresAt?: string } | null; months?: number; revoked?: boolean; customer?: string | null; granted?: boolean }>('/api/admin/chizini-plus', {
        action, mobile: mobile.trim(), months: parseInt(months || '1', 10) || 1,
      });
      setStatus(action === 'grant'
        ? `اشتراک ${faDigits(String(d.months ?? 1))} ماهه برای ${d.customer ?? mobile.trim()} فعال شد${d.plus?.expiresAt ? ` — تا ${formatJalaliTime(new Date(d.plus.expiresAt))}` : ''}`
        : `اشتراک ${mobile.trim()} ابطال شد`);
      toast.success(action === 'grant' ? 'چیزینی+ فعال شد' : 'چیزینی+ ابطال شد');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'خطا');
    } finally { setBusy(false); }
  }

  async function check() {
    if (!/^09\d{9}$/.test(mobile.trim())) { toast.error('موبایل معتبر نیست'); return; }
    setBusy(true);
    try {
      const d = await api<{ plus: { expiresAt: string } | null; customer: string | null }>(`/api/admin/chizini-plus?mobile=${encodeURIComponent(mobile.trim())}`);
      setStatus(d.plus ? `فعال تا ${formatJalaliTime(new Date(d.plus.expiresAt))} — مشتری: ${d.customer ?? '—'}` : 'اشتراک فعالی یافت نشد');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'خطا');
    } finally { setBusy(false); }
  }

  return (
    <div className="rounded-xl border p-3">
      <p className="text-xs font-bold">اشتراک چیزینی+ — فعال‌سازی/ابطال (پلن ۲٫۱)</p>
      <p className="mt-1 text-[10px] text-muted-foreground leading-5">
        ٪۵ تخفیف همیشگی + خنثی‌سازی ضریب‌های شب و تعطیل + گارانتی یک‌ماههٔ انجام مجدد + پشتیبانی اولویتدار. پرداخت اشتراک فعلاً کارت‌به‌کارت (دستمحور) است و از اینجا ثبت می‌شود.
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Input dir="ltr" inputMode="numeric" className="ltr-num w-40" placeholder="09xxxxxxxxx" value={mobile} onChange={(e) => setMobile(e.target.value)} />
        <Input dir="ltr" inputMode="numeric" className="ltr-num w-16" placeholder="ماه" value={months} onChange={(e) => setMonths(e.target.value.replace(/\D/g, ''))} />
        <Button size="sm" className="h-8 font-bold" disabled={busy} onClick={() => call('grant')}>فعال‌سازی</Button>
        <Button size="sm" variant="outline" className="h-8" disabled={busy} onClick={() => call('revoke')}>ابطال</Button>
        <Button size="sm" variant="ghost" className="h-8" disabled={busy} onClick={check}>وضعیت</Button>
      </div>
      {status && <p className="mt-2 rounded-lg bg-secondary/50 px-2.5 py-1.5 text-[11px]">{status}</p>}
    </div>
  );
}

function SettingsTab() {
  const [values, setValues] = useState<Record<string, string> | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api<{ settings: Record<string, string> }>('/api/admin/settings').then((d) => setValues(d.settings)).catch((e) => toast.error(e.message));
  }, []);
  if (!values) return <Centered />;
  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs leading-6 text-amber-700 dark:text-amber-400">
          فقط مالک به این تب دسترسی دارد. مقادیر محرمانه (کارت‌ها/رمزها/کلیدها) هرگز به رابط عمومی نمی‌رود.
        </p>
        <SettlementDestBlock values={values} setValues={setValues} />
        <ChiziNiPlusBlock />
        <div className="grid gap-3 sm:grid-cols-2">
          {SETTING_FIELDS.map((f) => (
            <div key={f.key} className="space-y-1">
              <Label className="text-xs">{f.label}</Label>
              <Input
                dir="ltr"
                type={f.secret ? 'password' : 'text'}
                className="ltr-num text-start text-xs"
                value={values[f.key] ?? ''}
                onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                onFocus={(e) => f.secret && e.currentTarget.select()}
              />
              {f.note && <p className="text-[10px] text-muted-foreground">{f.note}</p>}
            </div>
          ))}
        </div>
        <Button className="w-full font-bold" disabled={busy} onClick={async () => {
          setBusy(true);
          try {
            await post('/api/admin/settings', { values });
            toast.success(t('settingsSaved', 'fa'));
          } catch (e) {
            toast.error(e instanceof Error ? e.message : 'خطا');
          } finally { setBusy(false); }
        }}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {t('saveSettings', 'fa')}
        </Button>
        <Separator />
        <p className="text-[10px] text-muted-foreground">آخرین بروزرسانی: {formatJalaliTime(new Date())}</p>
      </CardContent>
    </Card>
  );
}

function Centered() {
  return <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
}
