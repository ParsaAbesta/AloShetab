'use client';

// ─── سفارش‌گیر (SG) v0.2 — تب «سفارش‌گیر» پنل ادمین ──────────────────────────
// فهرست سفارش‌ها + جزئیات: قیمت‌گذاری اقلام کارشناسی، تغییر وضعیت، ثبت پرداخت،
// شمارهٔ فاکتور، تخفیف، ارسال مجدد ایمیل و چاپ فاکتور. احراز هویت با نشست پنل.
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Loader2, Mail, Printer, RefreshCw, Search } from 'lucide-react';
import { money } from './util';
import { SgInvoiceView, type SgOrderView } from './SgInvoice';
import { useAs } from './store';
import { SG_STATUS_FA, SG_PAY_METHOD_FA } from '@/lib/sg';
import { formatJalaliTime } from '@/lib/jalali';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

interface SgAdminOrder {
  code: string;
  fullName: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  source: string;
  notes: string;
  status: string;
  quotePending: boolean;
  subtotal: number;
  discount: number;
  total: number;
  invoiceNo: string;
  emailedAt: string | null;
  createdAt: string;
  updatedAt: string;
  items: { id: string; subKey: string; titleFa: string; serviceName: string; model: string; unit: string; qty: number; unitPrice: number; lineTotal: number; details: string }[];
  payments: { id: string; amount: number; method: string; status: string; ref: string; note: string; createdAt: string }[];
}

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((d as { message?: string }).message ?? 'خطا');
  return d as T;
}

const STATUS_OPTS = ['NEW', 'CONFIRMED', 'SCHEDULED', 'IN_PROGRESS', 'DONE', 'CANCELLED'] as const;

export function SgTab() {
  const { lang } = useAs();
  const [orders, setOrders] = useState<SgAdminOrder[]>([]);
  const [counts, setCounts] = useState<{ all: number; new: number; quotePending: number; unpaid: number } | null>(null);
  const [status, setStatus] = useState<string>('all');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState('');
  const [invoice, setInvoice] = useState<SgOrderView | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (status !== 'all') p.set('status', status);
      if (q.trim()) p.set('q', q.trim());
      const d = await api<{ orders: SgAdminOrder[]; counts: { all: number; new: number; quotePending: number; unpaid: number } }>(`/api/sg/admin?${p.toString()}`);
      setOrders(d.orders);
      setCounts(d.counts);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'خطا در دریافت سفارش‌ها');
    } finally {
      setLoading(false);
    }
  }, [status, q]);

  useEffect(() => { void load(); }, [load]);

  const patch = async (code: string, body: Record<string, unknown>, okMsg: string) => {
    setBusy(code + body.action);
    try {
      const d = await api<{ ok: boolean; order?: SgAdminOrder; emailSent?: boolean; reason?: string }>('/api/sg/admin', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, ...body }),
      });
      if (body.action === 'resendEmail') {
        toast[d.emailSent ? 'success' : 'warning'](d.emailSent ? 'ایمیل فاکتور ارسال شد' : `ایمیل ارسال نشد: ${d.reason ?? ''}`);
      } else toast.success(okMsg);
      await load();
      return d.order;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'خطا');
      return undefined;
    } finally {
      setBusy('');
    }
  };

  const toView = (o: SgAdminOrder): SgOrderView => ({
    code: o.code, fullName: o.fullName, phone: o.phone, email: o.email, city: o.city, address: o.address,
    source: o.source, notes: o.notes, status: o.status, quotePending: o.quotePending,
    subtotal: o.subtotal, discount: o.discount, total: o.total, invoiceNo: o.invoiceNo,
    createdAt: o.createdAt, items: o.items, payments: o.payments,
  });

  return (
    <div className="space-y-3">
      {/* شمارش‌ها */}
      <div className="flex flex-wrap gap-2 text-xs">
        {[
          ['all', `همه: ${money(counts?.all ?? 0, lang)}`],
          ['newv', `جدید: ${money(counts?.new ?? 0, lang)}`],
          ['qp', `کارشناسی‌دار: ${money(counts?.quotePending ?? 0, lang)}`],
          ['unpaid', `بدون پرداخت تأییدشده: ${money(counts?.unpaid ?? 0, lang)}`],
        ].map(([k, lbl]) => (
          <Badge key={k} variant="secondary">{lbl}</Badge>
        ))}
        <span className="ms-auto" />
        <Button size="sm" variant="ghost" onClick={() => void load()} className="gap-1 px-2" aria-label="بازخوانی">
          <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
        </Button>
      </div>

      {/* فیلترها */}
      <div className="flex flex-wrap items-center gap-2">
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">همهٔ وضعیت‌ها</SelectItem>
            {STATUS_OPTS.map((s) => (
              <SelectItem key={s} value={s}>{SG_STATUS_FA[s]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" style={{ insetInlineStart: 10 }} />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجو: کد، نام یا موبایل…" className="pe-3 ps-9" />
        </div>
      </div>

      {/* فهرست */}
      {loading ? (
        <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : orders.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">سفارشی با این فیلترها یافت نشد.</p>
      ) : (
        <div className="space-y-2">
          {orders.map((o) => {
            const paid = o.payments.filter((p) => p.status === 'CONFIRMED').reduce((a, p) => a + p.amount, 0);
            const isOpen = open === o.code;
            return (
              <div key={o.code} className="rounded-xl border">
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : o.code)}
                  className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 p-3 text-start text-sm hover:bg-secondary/40"
                >
                  <span className="ltr-num font-extrabold text-emerald-700" dir="ltr">{o.code}</span>
                  <span className="font-bold">{o.fullName}</span>
                  <span className="ltr-num text-muted-foreground" dir="ltr">{o.phone}</span>
                  <Badge variant={o.status === 'NEW' ? 'default' : o.status === 'DONE' ? 'outline' : 'secondary'} className="text-[10px]">
                    {SG_STATUS_FA[o.status] ?? o.status}
                  </Badge>
                  {o.quotePending ? <Badge className="bg-[#F5B841]/20 text-amber-800 dark:text-amber-300 text-[10px]">نیاز به قیمت‌گذاری</Badge> : null}
                  {o.invoiceNo ? <span className="ltr-num text-xs text-muted-foreground" dir="ltr">{o.invoiceNo}</span> : null}
                  <span className="ms-auto font-bold">{o.total > 0 ? `${money(o.total, lang)} تومان` : '—'}</span>
                  {paid > 0 ? <span className="text-xs text-emerald-700">پرداخت‌شده: {money(paid, lang)}</span> : <span className="text-xs text-muted-foreground">بدون پرداخت</span>}
                  {o.emailedAt ? <Mail className="h-4 w-4 text-emerald-600" aria-label="ایمیل ارسال شده" /> : <Mail className="h-4 w-4 text-muted-foreground/40" aria-label="ایمیل ارسال نشده" />}
                </button>

                {isOpen ? (
                  <div className="border-t p-3 text-sm">
                    {/* مشخصات */}
                    <div className="mb-3 grid gap-1 text-xs text-muted-foreground sm:grid-cols-2">
                      <p>ثبت: {formatJalaliTime(new Date(o.createdAt))} · منبع: {o.source === 'PHONE' ? 'تلفنی' : o.source === 'APP' ? 'برنامه' : 'وب‌سایت'}</p>
                      <p>آخرین تغییر: {formatJalaliTime(new Date(o.updatedAt))}</p>
                      {o.city || o.address ? <p className="sm:col-span-2">آدرس: {[o.city, o.address].filter(Boolean).join('، ')}</p> : null}
                      {o.notes ? <p className="sm:col-span-2">توضیحات مشتری: {o.notes}</p> : null}
                    </div>

                    {/* اقلام + قیمت‌گذاری */}
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-xs">
                        <thead>
                          <tr className="bg-secondary/60">
                            <th className="border px-2 py-1">خدمت</th>
                            <th className="border px-2 py-1">ریزخدمت</th>
                            <th className="border px-2 py-1">مدل</th>
                            <th className="border px-2 py-1">تعداد</th>
                            <th className="border px-2 py-1">قیمت واحد</th>
                            <th className="border px-2 py-1">جمع</th>
                            <th className="border px-2 py-1">قیمت‌گذاری</th>
                          </tr>
                        </thead>
                        <tbody>
                          {o.items.map((it) => (
                            <tr key={it.id}>
                              <td className="border px-2 py-1">{it.serviceName}</td>
                              <td className="border px-2 py-1">{it.titleFa}{it.details ? <span className="block text-muted-foreground">{it.details}</span> : null}</td>
                              <td className="border px-2 py-1" dir="ltr">{it.model || '—'}</td>
                              <td className="border px-2 py-1 text-center">{money(it.qty, lang)} {it.unit}</td>
                              <td className="border px-2 py-1 text-center">{it.unitPrice > 0 ? money(it.unitPrice, lang) : 'پس از کارشناسی'}</td>
                              <td className="border px-2 py-1 text-center font-bold">{it.unitPrice > 0 ? money(it.lineTotal, lang) : '—'}</td>
                              <td className="border px-2 py-1">
                                <SgPriceCell
                                  orderId={o.code}
                                  itemId={it.id}
                                  busy={busy === o.code + 'setPrice'}
                                  onSave={(unitPrice) => patch(o.code, { action: 'setPrice', itemId: it.id, unitPrice }, 'قیمت قلم ثبت شد')}
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* کنترل‌ها */}
                    <div className="mt-3 grid gap-3 lg:grid-cols-2">
                      <div className="rounded-xl border p-3">
                        <p className="mb-2 text-xs font-bold">وضعیت و تخفیف</p>
                        <div className="flex flex-wrap items-center gap-2">
                          <Select value={o.status} onValueChange={(v) => void patch(o.code, { action: 'setStatus', status: v }, 'وضعیت به‌روزرسانی شد')}>
                            <SelectTrigger className="h-9 w-44"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {STATUS_OPTS.map((s) => (
                                <SelectItem key={s} value={s}>{SG_STATUS_FA[s]}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <SgDiscountCell
                            current={o.discount}
                            busy={busy === o.code + 'setDiscount'}
                            onSave={(discount) => patch(o.code, { action: 'setDiscount', discount }, 'تخفیف ثبت شد')}
                          />
                        </div>
                      </div>
                      <div className="rounded-xl border p-3">
                        <p className="mb-2 text-xs font-bold">ثبت پرداخت</p>
                        <SgPayCell
                          busy={busy === o.code + 'addPayment'}
                          onSave={(amount, method, ref, note) => patch(o.code, { action: 'addPayment', amount, method, ref, note }, 'پرداخت ثبت شد')}
                        />
                      </div>
                      <div className="rounded-xl border p-3">
                        <p className="mb-2 text-xs font-bold">فاکتور و ایمیل</p>
                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setInvoice(toView(o))}>
                            <Printer className="h-4 w-4" /> چاپ فاکتور
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="gap-1.5"
                            disabled={busy === o.code + 'resendEmail'}
                            onClick={() => void patch(o.code, { action: 'resendEmail' }, 'ایمیل ارسال شد')}
                          >
                            {busy === o.code + 'resendEmail' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                            ارسال مجدد ایمیل
                          </Button>
                          <SgInvoiceNoCell
                            current={o.invoiceNo}
                            busy={busy === o.code + 'setInvoiceNo'}
                            onSave={(invoiceNo) => patch(o.code, { action: 'setInvoiceNo', invoiceNo }, 'شمارهٔ فاکتور ثبت شد')}
                          />
                        </div>
                      </div>
                      <div className="rounded-xl border p-3">
                        <p className="mb-2 text-xs font-bold">پرداخت‌های ثبت‌شده</p>
                        {o.payments.length === 0 ? (
                          <p className="text-xs text-muted-foreground">پرداختی ثبت نشده است.</p>
                        ) : (
                          <ul className="space-y-1 text-xs">
                            {o.payments.map((p) => (
                              <li key={p.id} className="flex flex-wrap gap-x-2">
                                <Badge variant={p.status === 'CONFIRMED' ? 'default' : 'secondary'} className="text-[10px]">
                                  {p.status === 'CONFIRMED' ? 'تأییدشده' : 'در انتظار'}
                                </Badge>
                                <span>{SG_PAY_METHOD_FA[p.method] ?? p.method}</span>
                                <span className="font-bold">{money(p.amount, lang)}</span>
                                {p.ref ? <span dir="ltr" className="text-muted-foreground">{p.ref}</span> : null}
                                <span className="text-muted-foreground">{formatJalaliTime(new Date(p.createdAt))}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      {invoice ? <SgInvoiceView order={invoice} onClose={() => setInvoice(null)} /> : null}
    </div>
  );
}

// ── سلول قیمت‌گذاری قلم ──────────────────────────────────────────────────────
function SgPriceCell({ orderId, itemId, busy, onSave }: { orderId: string; itemId: string; busy: boolean; onSave: (unitPrice: number) => Promise<unknown> }) {
  const [v, setV] = useState('');
  return (
    <div className="flex items-center gap-1">
      <Input
        dir="ltr"
        className="h-8 w-24 text-center"
        placeholder="تومان"
        value={v}
        onChange={(e) => setV(e.target.value.replace(/[^\d]/g, ''))}
        aria-label={`قیمت واحد قلم در سفارش ${orderId}`}
      />
      <Button
        size="sm"
        className="h-8 px-2 text-xs"
        disabled={busy || !v}
        onClick={async () => { await onSave(parseInt(v, 10)); setV(''); }}
      >
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'ثبت'}
      </Button>
    </div>
  );
}

// ── سلول تخفیف ──────────────────────────────────────────────────────────────
function SgDiscountCell({ current, busy, onSave }: { current: number; busy: boolean; onSave: (discount: number) => Promise<unknown> }) {
  const [v, setV] = useState('');
  return (
    <div className="flex items-center gap-1">
      <Input dir="ltr" className="h-9 w-28 text-center" placeholder={current > 0 ? `تخفیف فعلی: ${current}` : 'تخفیف (تومان)'} value={v} onChange={(e) => setV(e.target.value.replace(/[^\d]/g, ''))} aria-label="مبلغ تخفیف" />
      <Button size="sm" variant="outline" className="h-9 px-2 text-xs" disabled={busy || !v} onClick={async () => { await onSave(parseInt(v, 10)); setV(''); }}>
        ثبت تخفیف
      </Button>
    </div>
  );
}

// ── سلول پرداخت ─────────────────────────────────────────────────────────────
function SgPayCell({ busy, onSave }: { busy: boolean; onSave: (amount: number, method: string, ref: string, note: string) => Promise<unknown> }) {
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('CARD_TRANSFER');
  const [ref, setRef] = useState('');
  const [note, setNote] = useState('');
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <Input dir="ltr" className="h-9 text-center" placeholder="مبلغ (تومان)" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ''))} aria-label="مبلغ پرداخت" />
      <Select value={method} onValueChange={setMethod}>
        <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
        <SelectContent>
          {Object.entries(SG_PAY_METHOD_FA).map(([k, lbl]) => (
            <SelectItem key={k} value={k}>{lbl}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Input dir="ltr" className="h-9" placeholder="شمارهٔ پیگیری/رسید" value={ref} onChange={(e) => setRef(e.target.value)} />
      <Input className="h-9" placeholder="یادداشت (اختیاری)" value={note} onChange={(e) => setNote(e.target.value)} />
      <Button
        size="sm"
        className="sm:col-span-2"
        disabled={busy || !amount || parseInt(amount, 10) < 1000}
        onClick={async () => { await onSave(parseInt(amount, 10), method, ref, note); setAmount(''); setRef(''); setNote(''); }}
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'ثبت پرداخت'}
      </Button>
    </div>
  );
}

// ── سلول شمارهٔ فاکتور ──────────────────────────────────────────────────────
function SgInvoiceNoCell({ current, busy, onSave }: { current: string; busy: boolean; onSave: (invoiceNo: string) => Promise<unknown> }) {
  const [v, setV] = useState('');
  return (
    <div className="flex items-center gap-1">
      <Input dir="ltr" className="h-8 w-40 text-center" placeholder={current || 'شمارهٔ فاکتور'} value={v} onChange={(e) => setV(e.target.value)} aria-label="شمارهٔ فاکتور" />
      <Button size="sm" variant="outline" className="h-8 px-2 text-xs" disabled={busy} onClick={() => onSave(v.trim() || '')}>
        {v.trim() ? 'ثبت' : 'تولید خودکار'}
      </Button>
    </div>
  );
}
