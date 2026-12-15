'use client';

// ─── v1.0.1: تب‌های افزودهٔ پنل مدیریت — کیف پول و تأیید | معرفان و همکاران | موقعیت زنده ──
// FundsTab: مبالغ نگهداشت‌شده در کیف پول چیزی‌نی + تائید نهایی مدیر/ادمین (تسویهٔ خودکار + پورسانت معرف)
// PartnersTab: فهرست همکاران/معرفان + پاسخ پیام + تعدیل کیف پول + تغییر رمز (مالک)
// GeoTab (فقط مالک): موقعیت زندهٔ کاربران — ضدکلاهبرداری (سطح شبکه؛ بدون IP خام)
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Loader2, RefreshCw, Wallet, CheckCircle2, Users, Send, MapPin, Trash2, ShieldAlert, KeyRound } from 'lucide-react';
import { money } from './util';

const moneyL = (v: number) => money(v, 'fa'); // پنل مدیریت فارسی است

 // پنل مدیریت فارسی است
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
function post<T = { ok: boolean }>(url: string, body: unknown) {
  return api<T>(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}
function patch<T = { ok: boolean }>(url: string, body: unknown) {
  return api<T>(url, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}

const FUNDS_BADGE: Record<string, { fa: string; cls: string }> = {
  HELD: { fa: 'در کیف پول (نگهداشت)', cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-400' },
  APPROVED: { fa: 'تائید نهایی', cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-400' },
  RELEASED: { fa: 'تسویه/واریز بانکی', cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400' },
};

interface FundsOrder {
  id: string; code: string; total: number; status: string; fundsState: string;
  approvedAt: string | null; settledAt: string | null; updatedAt: string;
  customerName: string; customerMobile: string; partnerCode: string | null;
}

// ─── تب ۱: کیف پول و تأیید ────────────────────────────────────────────────
export function FundsTab() {
  const [data, setData] = useState<{
    summary: { held: { total: number; services: number; goods: number; count: number }; approved: { total: number; services: number; goods: number; count: number } };
    held: { services: FundsOrder[]; goods: FundsOrder[] };
    approved: { services: FundsOrder[]; goods: FundsOrder[] };
  } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(() => {
    api<typeof data>('/api/admin/funds').then(setData).catch((e) => toast.error(e.message));
  }, []);
  useEffect(() => { load(); }, [load]);

  async function approve(type: 'ORDER' | 'PRODUCT', id: string, code: string) {
    setBusy(id);
    try {
      const r = await post<{ message: string }>('/api/admin/funds', { type, id });
      toast.success(`${code}: ${r.message}`);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'خطا');
    } finally {
      setBusy(null);
    }
  }

  if (!data) return <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;

  const Row = ({ o, type }: { o: FundsOrder; type: 'ORDER' | 'PRODUCT' }) => (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border p-3 text-sm">
      <div className="min-w-40 flex-1">
        <p className="font-bold">{o.code} <span className="text-xs font-normal text-muted-foreground">— {o.customerName}</span></p>
        <p className="text-[11px] text-muted-foreground">
          {moneyL(o.total)} تومان | {o.status}
          {o.partnerCode ? ` | کد معرف: ${o.partnerCode}` : ''}
          {` | ${formatJalaliTime(new Date(o.updatedAt))}`}
        </p>
      </div>
      <Badge className={FUNDS_BADGE[o.fundsState]?.cls ?? ''}>{FUNDS_BADGE[o.fundsState]?.fa ?? o.fundsState}</Badge>
      {o.fundsState === 'HELD' && (
        <Button size="sm" className="gap-1.5" disabled={busy === o.id} onClick={() => approve(type, o.id, o.code)}>
          {busy === o.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
          تائید نهایی
        </Button>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Card className="border-amber-500/40">
          <CardContent className="flex items-center gap-3 p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600"><Wallet className="h-5 w-5" /></span>
            <div>
              <p className="text-xs text-muted-foreground">نگهداشت در کیف پول چیزی‌نی (در انتظار تائید نهایی)</p>
              <p className="text-lg font-extrabold">{moneyL(data.summary.held.total)} تومان <span className="text-xs font-normal">({data.summary.held.count} سفارش — خدمات {moneyL(data.summary.held.services)} | کالا {moneyL(data.summary.held.goods)})</span></p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-sky-500/40">
          <CardContent className="flex items-center gap-3 p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600"><CheckCircle2 className="h-5 w-5" /></span>
            <div>
              <p className="text-xs text-muted-foreground">تائیدشده — در جریان تسویه (خدمات → بانک ملی | خرید/دستمزد → بانک مهر)</p>
              <p className="text-lg font-extrabold">{moneyL(data.summary.approved.total)} تومان <span className="text-xs font-normal">({data.summary.approved.count} سفارش)</span></p>
            </div>
          </CardContent>
        </Card>
      </div>

      <p className="text-xs text-muted-foreground leading-6">
        تا تائید نهایی مدیر یا ادمین، مبلغ پرداختی مشتری در کیف پول چیزی‌نی می‌ماند. با «تائید نهایی»، تسویهٔ خودکار
        (سود خالص خدمات → بانک ملی؛ خرید کالا + دستمزد کارشناس + پیک → بانک مهر) و پورسانت حجمی کد معرف اجرا می‌شود.
      </p>

      <div className="flex items-center justify-between">
        <h3 className="text-sm font-extrabold">در انتظار تائید نهایی — سفارش‌های خدمات</h3>
        <Button size="sm" variant="outline" onClick={load}><RefreshCw className="h-3.5 w-3.5" /> بروزرسانی</Button>
      </div>
      {data.held.services.length === 0 ? <p className="text-xs text-muted-foreground">موردی نیست.</p> : <div className="space-y-2">{data.held.services.map((o) => <Row key={o.id} o={o} type="ORDER" />)}</div>}

      <h3 className="text-sm font-extrabold">در انتظار تائید نهایی — سفارش‌های کالا</h3>
      {data.held.goods.length === 0 ? <p className="text-xs text-muted-foreground">موردی نیست.</p> : <div className="space-y-2">{data.held.goods.map((o) => <Row key={o.id} o={o} type="PRODUCT" />)}</div>}

      <h3 className="text-sm font-extrabold">تائیدشده‌های اخیر</h3>
      <div className="space-y-2">
        {[...data.approved.services.map((o) => ({ o, t: 'ORDER' as const })), ...data.approved.goods.map((o) => ({ o, t: 'PRODUCT' as const }))]
          .slice(0, 12)
          .map(({ o, t }) => <Row key={o.id} o={o} type={t} />)}
      </div>
    </div>
  );
}

// ─── تب ۲: معرفان و همکاران ───────────────────────────────────────────────
interface PartnerRow {
  id: string; code: string; kind: string; fullName: string; mobile: string; active: boolean;
  balance: number; totalEarned: number; commissionPaid: number; referredSpend: number; referredInvoices: number;
  city?: string | null; field?: string | null; lastLoginAt?: string | null;
}
interface PartnerDetail extends PartnerRow {
  messages: { id: string; fromSide: string; subject: string; body: string; read: boolean; createdAt: string }[];
  txns: { id: string; kind: string; amount: number; note: string | null; orderCode: string | null; createdAt: string }[];
  spend: { services: number; goods: number; invoices: number };
}

const KIND_LABEL: Record<string, string> = { HAMKAR: 'همکار فنی', MOAREF: 'معرف', OWNER: 'مدیر (OwnerCode)' };

export function PartnersTab({ ownerRole }: { ownerRole: boolean }) {
  const [rows, setRows] = useState<PartnerRow[] | null>(null);
  const [sel, setSel] = useState<PartnerDetail | null>(null);
  const [reply, setReply] = useState({ subject: '', body: '' });
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api<{ partners: PartnerRow[] }>('/api/admin/partners').then((d) => setRows(d.partners)).catch((e) => toast.error(e.message));
  }, []);
  useEffect(() => { load(); }, [load]);

  async function open(code: string) {
    try {
      const d = await api<{ partner: PartnerDetail }>(`/api/admin/partners?code=${encodeURIComponent(code)}`);
      setSel(d.partner);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'خطا');
    }
  }

  if (!rows) return <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-extrabold"><Users className="h-4 w-4" /> همکاران و معرفان ({rows.length})</h3>
        <Button size="sm" variant="outline" onClick={load}><RefreshCw className="h-3.5 w-3.5" /></Button>
      </div>
      <div className="space-y-2">
        {rows.length === 0 && <p className="text-xs text-muted-foreground">هنوز همکار/معرفی ثبت نشده است.</p>}
        {rows.map((p) => (
          <button key={p.id} onClick={() => open(p.code)} className={`flex w-full flex-wrap items-center gap-2 rounded-xl border p-3 text-start text-sm transition-colors hover:bg-secondary ${sel?.code === p.code ? 'border-primary' : ''}`}>
            <div className="min-w-44 flex-1">
              <p className="font-bold">{p.fullName} <span className="text-xs font-normal text-muted-foreground" dir="ltr">{p.code}</span></p>
              <p className="text-[11px] text-muted-foreground" dir="ltr">{p.mobile}</p>
            </div>
            <Badge variant="outline">{KIND_LABEL[p.kind] ?? p.kind}</Badge>
            <span className="text-[11px] text-muted-foreground">خرید معرفی‌شده‌ها: {moneyL(p.referredSpend)} ت ({p.referredInvoices} فاکتور)</span>
            <span className="text-[11px] font-bold">کیف پول: {moneyL(p.balance)} ت</span>
            <Badge className={p.active ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400' : 'bg-red-500/15 text-red-700 dark:text-red-400'}>{p.active ? 'فعال' : 'غیرفعال'}</Badge>
          </button>
        ))}
      </div>

      {sel && (
        <Card className="border-primary/50">
          <CardContent className="space-y-4 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-extrabold">{sel.fullName} <span className="text-xs text-muted-foreground" dir="ltr">{sel.code}</span></h4>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={async () => { await patch('/api/admin/partners', { id: sel.id, active: !sel.active }); sel.active = !sel.active; setSel({ ...sel }); load(); }}>
                  {sel.active ? 'غیرفعال‌سازی' : 'فعال‌سازی'}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setSel(null)}>بستن</Button>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">خرید قطعی معرفی‌شده‌ها: خدمات {moneyL(sel.spend.services)} + کالا {moneyL(sel.spend.goods)} تومان ({sel.spend.invoices} فاکتور) | درآمد کل: {moneyL(sel.totalEarned)} تومان</p>

            <div className="space-y-2">
              <h5 className="text-xs font-extrabold">پیام‌ها</h5>
              <div className="max-h-56 space-y-2 overflow-y-auto rounded-xl bg-secondary/40 p-2">
                {sel.messages.length === 0 && <p className="text-xs text-muted-foreground">پیامی نیست.</p>}
                {sel.messages.map((m) => (
                  <div key={m.id} className={`rounded-lg p-2 text-xs leading-6 ${m.fromSide === 'ADMIN' ? 'bg-primary/10' : 'bg-background border'}`}>
                    <p className="font-bold">{m.fromSide === 'ADMIN' ? '← پاسخ ادمین' : '← همکار'}: {m.subject}</p>
                    <p className="whitespace-pre-wrap text-muted-foreground">{m.body}</p>
                    <p className="mt-1 text-[10px] text-muted-foreground/70">{formatJalaliTime(new Date(m.createdAt))}</p>
                  </div>
                ))}
              </div>
              <div className="space-y-1.5">
                <Input placeholder="موضوع پاسخ" value={reply.subject} onChange={(e) => setReply((r) => ({ ...r, subject: e.target.value }))} />
                <Textarea rows={2} placeholder="متن پاسخ…" value={reply.body} onChange={(e) => setReply((r) => ({ ...r, body: e.target.value }))} />
                <Button size="sm" className="gap-1.5" disabled={busy || reply.subject.trim().length < 2 || reply.body.trim().length < 2}
                  onClick={async () => { setBusy(true); try { await post('/api/admin/partners', { action: 'message', partnerId: sel.id, subject: reply.subject, body: reply.body }); toast.success('پاسخ ثبت شد'); setReply({ subject: '', body: '' }); open(sel.code); } catch (e) { toast.error(e instanceof Error ? e.message : 'خطا'); } finally { setBusy(false); } }}>
                  <Send className="h-3.5 w-3.5" /> ارسال پاسخ
                </Button>
              </div>
            </div>

            {ownerRole && (
              <div className="space-y-2 rounded-xl border border-dashed p-3">
                <h5 className="flex items-center gap-1.5 text-xs font-extrabold"><ShieldAlert className="h-3.5 w-3.5" /> عملیات مالک</h5>
                <OwnerActions partner={sel} onDone={() => { open(sel.code); load(); }} />
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function OwnerActions({ partner, onDone }: { partner: PartnerDetail; onDone: () => void }) {
  const [pass, setPass] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <div className="space-y-1.5">
        <Label className="text-xs">تغییر رمز پنل همکار</Label>
        <div className="flex gap-1.5">
          <Input type="password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="رمز جدید (حداقل ۶)" />
          <Button size="sm" className="gap-1" disabled={pass.length < 6} onClick={async () => { try { await patch('/api/admin/partners', { id: partner.id, newPassword: pass }); toast.success('رمز عوض شد'); setPass(''); } catch (e) { toast.error(e instanceof Error ? e.message : 'خطا'); } }}>
            <KeyRound className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs">تعدیل کیف پول (+ واریز / − کسر، تومان)</Label>
        <div className="flex gap-1.5">
          <Input className="ltr-num text-start" dir="ltr" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d-]/g, ''))} placeholder="مثلاً 500000 یا -500000" />
          <Button size="sm" disabled={!amount || Number(amount) === 0} onClick={async () => { try { await patch('/api/admin/partners', { id: partner.id, adjustAmount: Number(amount), adjustNote: note || undefined }); toast.success('کیف پول تعدیل شد'); setAmount(''); onDone(); } catch (e) { toast.error(e instanceof Error ? e.message : 'خطا'); } }}>
            اعمال
          </Button>
        </div>
        <Input className="text-xs" value={note} onChange={(e) => setNote(e.target.value)} placeholder="یادداشت (اختیاری)" />
      </div>
    </div>
  );
}

// ─── تب ۳: موقعیت زنده (فقط مالک) — ضدکلاهبرداری ──────────────────────────
interface GeoUser {
  key: string; city: string | null; region: string | null; country: string | null; lat: number | null; lon: number | null;
  path: string | null; lastAt: string; pings: number; hasOrder: boolean; kind: string;
}
interface GeoRow {
  id: string; createdAt: string; sid: string | null; ipHash: string | null; city: string | null; region: string | null;
  country: string | null; lat: number | null; lon: number | null; path: string | null; kind: string; orderCode: string | null;
}

export function GeoTab() {
  const [data, setData] = useState<{ liveCount: number; liveUsers: GeoUser[]; recent: GeoRow[]; note: string } | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const load = useCallback(() => {
    api<typeof data>('/api/admin/geo').then(setData).catch((e) => toast.error(e.message));
  }, []);
  useEffect(() => {
    load();
    timer.current = setInterval(load, 30000); // زنده — هر ۳۰ ثانیه
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [load]);

  if (!data) return <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-extrabold"><MapPin className="h-4 w-4 text-primary" /> موقعیت زندهٔ کاربران — ضدکلاهبرداری</h3>
        <div className="flex gap-1.5">
          <Button size="sm" variant="outline" onClick={load}><RefreshCw className="h-3.5 w-3.5" /> اکنون</Button>
          <Button size="sm" variant="outline" onClick={async () => { try { const r = await api<{ deleted: number }>('/api/admin/geo', { method: 'DELETE' }); toast.success(`${r.deleted} رخداد قدیمی پاک شد`); load(); } catch (e) { toast.error(e instanceof Error ? e.message : 'خطا'); } }}>
            <Trash2 className="h-3.5 w-3.5" /> پاکسازی ۷+ روز
          </Button>
        </div>
      </div>
      <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-[11px] leading-6 text-amber-800 dark:text-amber-300">
        {data.note} موقعیت به‌صورت غیرفعال از لایهٔ شبکه ثبت می‌شود (بدون GPS و بدون هیچ پاپ‌آپی برای کاربر) و فقط در همین پنلِ مدیر نمایش داده می‌شود.
      </p>

      <h4 className="text-xs font-extrabold">کاربران زنده (۵ دقیقهٔ اخیر): {data.liveCount} نفر</h4>
      <div className="grid gap-2 sm:grid-cols-2">
        {data.liveUsers.length === 0 && <p className="text-xs text-muted-foreground">فعالیتی در ۵ دقیقهٔ اخیر ثبت نشده است.</p>}
        {data.liveUsers.map((u) => (
          <Card key={u.key} className={u.hasOrder ? 'border-primary/60' : ''}>
            <CardContent className="space-y-1 p-3 text-xs">
              <p className="flex items-center gap-1.5 font-bold">
                <MapPin className="h-3.5 w-3.5 text-primary" />
                {[u.city, u.region, u.country].filter(Boolean).join(' / ') || 'نامشخص'}
                {u.hasOrder && <Badge className="mr-auto bg-primary/15 text-primary">سفارش/پرداخت</Badge>}
              </p>
              <p className="text-muted-foreground">صفحه: {u.path || '—'} | نبض‌ها: {u.pings}</p>
              <p className="text-muted-foreground">آخرین فعالیت: {formatJalaliTime(new Date(u.lastAt))}</p>
              <p className="text-[10px] text-muted-foreground/70" dir="ltr">{u.lat != null && u.lon != null ? `${u.lat.toFixed(3)}, ${u.lon.toFixed(3)}` : ''} · {u.key.slice(0, 12)}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <h4 className="text-xs font-extrabold">آخرین ۳۰۰ رخداد</h4>
      <div className="max-h-72 overflow-y-auto rounded-xl border">
        <table className="w-full text-[11px]">
          <thead className="sticky top-0 bg-secondary/80">
            <tr><th className="p-2 text-start">زمان</th><th className="p-2 text-start">شهر</th><th className="p-2 text-start">صفحه</th><th className="p-2 text-start">نوع</th><th className="p-2 text-start">سفارش</th><th className="p-2 text-start">نشست</th></tr>
          </thead>
          <tbody>
            {data.recent.map((g) => (
              <tr key={g.id} className="border-t">
                <td className="p-2 whitespace-nowrap">{formatJalaliTime(new Date(g.createdAt))}</td>
                <td className="p-2">{[g.city, g.country].filter(Boolean).join(' / ') || '—'}</td>
                <td className="p-2" dir="ltr">{g.path || '—'}</td>
                <td className="p-2">{g.kind === 'ORDER' ? 'سفارش' : g.kind === 'PAY' ? 'پرداخت' : 'نبض'}</td>
                <td className="p-2" dir="ltr">{g.orderCode || '—'}</td>
                <td className="p-2 text-muted-foreground" dir="ltr">{(g.sid || g.ipHash || '—').slice(0, 10)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
