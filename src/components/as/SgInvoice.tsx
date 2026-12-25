'use client';

// ─── سفارش‌گیر (SG) v0.2 — فاکتور مشتری (نمای چاپ‌شونده) ─────────────────────
// هم در جادوگر سفارش‌گیر و هم در پنل ادمین استفاده می‌شود؛ چاپ با window.print
// و CSS مخصوص چاپ که فقط خود فاکتور را چاپ می‌کند.
import { useMemo } from 'react';
import { Printer, X } from 'lucide-react';
import { useAs } from './store';
import { SG_STATUS_FA, SG_STATUS_EN, SG_STATUS_SHORT_FA, SG_STATUS_SHORT_EN, SG_STATUS_FLOW, SG_PAY_METHOD_FA } from '@/lib/sg';
import { formatJalali, formatJalaliTime } from '@/lib/jalali';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export interface SgOrderView {
  code: string;
  fullName: string;
  phone: string;
  email?: string;
  city?: string;
  address?: string;
  source?: string;
  notes?: string;
  status: string;
  quotePending?: boolean;
  subtotal: number;
  discount?: number;
  total: number;
  invoiceNo?: string;
  createdAt: string | Date;
  items: { titleFa: string; serviceName: string; model?: string; unit: string; qty: number; unitPrice: number; lineTotal: number; details?: string }[];
  payments?: { amount: number; method: string; status: string; ref?: string; createdAt: string | Date }[];
}

const fa = (n: number) => n.toLocaleString('fa-IR');
const dt = (v: string | Date) => (typeof v === 'string' ? new Date(v) : v);

export function SgInvoiceView({ order, onClose }: { order: SgOrderView; onClose?: () => void }) {
  const { lang } = useAs();
  const en = lang === 'en';
  const created = dt(order.createdAt);
  const paid = useMemo(() => (order.payments ?? []).reduce((a, p) => a + p.amount, 0), [order.payments]);
  const remaining = Math.max(0, order.total - paid);

  return (
    <div className="fixed inset-0 z-[70] overflow-y-auto bg-black/60 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label="فاکتور مشتری">
      <style>{`@media print{body *{visibility:hidden!important}#sg-invoice,#sg-invoice *{visibility:visible!important}#sg-invoice{position:absolute!important;inset-inline-start:0;top:0;width:100%;margin:0!important;box-shadow:none!important}#sg-invoice .no-print{display:none!important}}`}</style>
      <div className="mx-auto max-w-3xl">
        <div id="sg-invoice" className="rounded-2xl bg-background shadow-2xl">
          {/* سربرگ برند */}
          <div className="rounded-t-2xl bg-gradient-to-l from-emerald-700 to-emerald-950 px-5 py-4 text-white">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-lg font-extrabold tracking-tight">چیزی‌نی — سفارش‌گیر</p>
                <p className="text-[11px] text-white/75">ChiziNi Holding — Order Desk · www.ChiziNi.ir</p>
              </div>
              <div className="text-left text-xs leading-5">
                <p>{en ? 'Order code' : 'کد سفارش'}: <span className="font-extrabold ltr-num" dir="ltr">{order.code}</span></p>
                <p>{en ? 'Invoice no.' : 'شمارهٔ فاکتور'}: <span className="font-bold ltr-num" dir="ltr">{order.invoiceNo || '—'}</span></p>
              </div>
            </div>
          </div>

          <div className="px-5 py-4">
            {/* مشخصات */}
            <div className="grid gap-1.5 text-sm sm:grid-cols-2">
              <p>
                {en ? 'Customer' : 'مشتری'}: <b>{order.fullName}</b>
                <span className="ltr-num text-muted-foreground" dir="ltr"> · {order.phone}</span>
                {order.email ? <span className="ltr-num text-muted-foreground" dir="ltr"> · {order.email}</span> : null}
              </p>
              <p className="sm:text-left">
                {formatJalali(created)} — {formatJalaliTime(created)}
                {order.source ? (
                  <span className="text-muted-foreground"> · {order.source === 'PHONE' ? (en ? 'Phone order' : 'ثبت تلفنی') : order.source === 'APP' ? (en ? 'App' : 'برنامه') : (en ? 'Website' : 'وب‌سایت')}</span>
                ) : null}
              </p>
              {order.city || order.address ? (
                <p className="sm:col-span-2 text-muted-foreground">
                  {en ? 'Address' : 'آدرس'}: {order.city ? `${order.city}، ` : ''}{order.address || '—'}
                </p>
              ) : null}
            </div>

            {/* نوار وضعیت سفارش — الگوبرداری از «پیگیری سفارش‌ها» مرجع بازار (v0.4) */}
            <div className="mt-3 rounded-xl border bg-secondary/30 p-3">
              {order.status === 'CANCELLED' ? (
                <p className="text-xs font-bold text-destructive">
                  {en ? 'This order has been cancelled.' : 'این سفارش لغو شده است.'}
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-5 gap-1">
                    {SG_STATUS_FLOW.map((st, i) => {
                      const cur = Math.max(0, SG_STATUS_FLOW.indexOf(order.status as (typeof SG_STATUS_FLOW)[number]));
                      const reached = i <= cur;
                      return (
                        <div key={st} className="flex flex-col items-center gap-1 text-center">
                          <span
                            className={cn(
                              'h-3 w-3 rounded-full',
                              reached ? 'bg-emerald-600' : 'border border-border bg-background'
                            )}
                          />
                          <span
                            className={cn(
                              'text-[9px] leading-4',
                              reached ? 'font-bold text-emerald-700 dark:text-emerald-400' : 'text-muted-foreground'
                            )}
                          >
                            {en ? SG_STATUS_SHORT_EN[st] ?? st : SG_STATUS_SHORT_FA[st] ?? st}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <p className="mt-2 border-t border-dashed pt-1.5 text-[11px] text-muted-foreground">
                    {en ? 'Current status' : 'وضعیت فعلی'}:{' '}
                    <b className="text-foreground">{en ? SG_STATUS_EN[order.status] ?? order.status : SG_STATUS_FA[order.status] ?? order.status}</b>
                  </p>
                </>
              )}
            </div>

            {/* اقلام */}
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-secondary/70 text-xs">
                    <th className="border px-2 py-1.5">#</th>
                    <th className="border px-2 py-1.5 text-start">{en ? 'Service' : 'خدمت'}</th>
                    <th className="border px-2 py-1.5 text-start">{en ? 'Sub-service' : 'ریزخدمت / مدل'}</th>
                    <th className="border px-2 py-1.5">{en ? 'Qty' : 'تعداد'}</th>
                    <th className="border px-2 py-1.5">{en ? 'Unit price' : 'قیمت واحد'}</th>
                    <th className="border px-2 py-1.5">{en ? 'Line total' : 'جمع سطر'}</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((it, i) => {
                    const expert = order.quotePending && it.unitPrice === 0;
                    return (
                      <tr key={i} className="align-top">
                        <td className="border px-2 py-1.5 text-center">{(i + 1).toLocaleString('fa-IR')}</td>
                        <td className="border px-2 py-1.5">{it.serviceName}</td>
                        <td className="border px-2 py-1.5">
                          {it.titleFa}
                          {it.model ? <span className="block text-xs text-muted-foreground" dir="ltr">{it.model}</span> : null}
                          {it.details ? <span className="block text-xs text-muted-foreground">{it.details}</span> : null}
                        </td>
                        <td className="border px-2 py-1.5 text-center">{fa(it.qty)} {it.unit}</td>
                        <td className="border px-2 py-1.5 text-center">{expert ? (en ? 'After review' : 'پس از کارشناسی') : fa(it.unitPrice)}</td>
                        <td className="border px-2 py-1.5 text-center font-bold">{expert ? '—' : fa(it.lineTotal)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* جمع‌ها */}
            <div className="mt-4 flex flex-col items-end gap-1 text-sm">
              <p>{en ? 'Items subtotal' : 'جمع اقلام'}: <span className="ltr-num font-bold" dir="ltr">{fa(order.subtotal)}</span> {en ? 'Toman' : 'تومان'}</p>
              {order.discount ? (
                <p>{en ? 'Discount' : 'تخفیف'}: <span className="ltr-num font-bold text-emerald-700" dir="ltr">−{fa(order.discount)}</span> {en ? 'Toman' : 'تومان'}</p>
              ) : null}
              <p className="text-base">
                {en ? 'Final amount' : 'مبلغ نهایی'}:{' '}
                <span className="ltr-num font-extrabold text-emerald-700" dir="ltr">
                  {order.quotePending ? (en ? 'After expert pricing' : 'پس از قیمت‌گذاری کارشناسی') : `${fa(order.total)}`}
                </span>
                {!order.quotePending ? ` ${en ? 'Toman' : 'تومان'}` : ''}
              </p>
            </div>

            {/* پرداخت‌ها */}
            {order.payments && order.payments.length > 0 ? (
              <div className="mt-4 rounded-xl border bg-secondary/40 p-3 text-sm">
                <p className="mb-1.5 font-bold">{en ? 'Payments' : 'پرداخت‌های ثبت‌شده'}</p>
                <ul className="space-y-1">
                  {order.payments.map((p, i) => (
                    <li key={i} className="flex flex-wrap items-center gap-x-2">
                      <Badge variant={p.status === 'CONFIRMED' ? 'default' : 'secondary'} className="text-[10px]">
                        {p.status === 'CONFIRMED' ? (en ? 'Confirmed' : 'تأییدشده') : (en ? 'Pending' : 'در انتظار')}
                      </Badge>
                      <span>{SG_PAY_METHOD_FA[p.method] ?? p.method}</span>
                      <span className="ltr-num font-bold" dir="ltr">{fa(p.amount)}</span>
                      <span className="text-xs text-muted-foreground">{en ? 'Toman' : 'تومان'}</span>
                      {p.ref ? <span className="ltr-num text-xs text-muted-foreground" dir="ltr">{p.ref}</span> : null}
                      <span className="text-xs text-muted-foreground">{formatJalali(dt(p.createdAt))}</span>
                    </li>
                  ))}
                </ul>
                {order.total > paid ? (
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {en ? 'Remaining' : 'باقیمانده'}: <span className="ltr-num" dir="ltr">{fa(remaining)}</span> {en ? 'Toman' : 'تومان'}
                  </p>
                ) : (
                  <p className="mt-1.5 text-xs text-emerald-700">{en ? 'Fully paid' : 'تسویهٔ کامل انجام شده است'}</p>
                )}
              </div>
            ) : (
              <p className="mt-4 text-xs text-muted-foreground">
                {en ? 'No payments registered yet.' : 'هنوز پرداختی برای این سفارش ثبت نشده است.'}
              </p>
            )}

            {order.notes ? (
              <p className="mt-3 rounded-xl bg-secondary/40 p-2.5 text-xs text-muted-foreground">{en ? 'Customer notes' : 'توضیحات مشتری'}: {order.notes}</p>
            ) : null}

            <p className="mt-4 border-t border-dashed pt-2 text-[11px] leading-5 text-muted-foreground">
              {en
                ? 'This invoice is registered and organized on the ChiziNi server and sent to the company email and admin panel. Support: info@chizini.ir'
                : 'این فاکتور روی سرور چیزینی ثبت و سازماندهی شده و به ایمیل شرکت و پنل ادمین ارسال می‌شود. پشتیبانی: info@chizini.ir'}
            </p>
          </div>
        </div>

        {/* دکمه‌ها — در چاپ پنهان می‌شوند */}
        <div className="no-print mt-3 flex justify-center gap-2 pb-2">
          <Button onClick={() => window.print()} className="gap-2">
            <Printer className="h-4 w-4" />
            {en ? 'Print / Save PDF' : 'چاپ / ذخیرهٔ PDF'}
          </Button>
          {onClose ? (
            <Button variant="outline" onClick={onClose} className="gap-2">
              <X className="h-4 w-4" />
              {en ? 'Close' : 'بستن'}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** برچسب وضعیت سفارش سفارش‌گیر — مشترک بین اجزای v0.2 */
export function SgStatusLabel({ status, lang }: { status: string; lang: 'fa' | 'en' }) {
  return <>{lang === 'fa' ? SG_STATUS_FA[status] ?? status : status}</>;
}
