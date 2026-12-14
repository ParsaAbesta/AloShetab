// ─── سفارش‌گیر (SG) v0.2 — ارسال فاکتور با ایمیل (بدون وابستگی خارجی) ────────
// پیاده‌سازی با fetch استاندارد به API سرویس ایمیل (Resend) — سازگار با
// Cloudflare Workers / Vercel / Node. اگر RESEND_API_KEY تنظیم نشده باشد ارسال
// انجام نمی‌شود ولی گزارش در صف گزارش (ReportItem) همیشه ثبت می‌شود و ادمین
// می‌تواند از پنل «ارسال مجدد» بزند. هیچ کلیدی در کد نیست — فقط env.
import { db } from '@/lib/db';
import { getSettings } from '@/lib/settings';
import { SG_PAY_METHOD_FA, sgMoney, sgStamp } from '@/lib/sg';

const RESEND_ENDPOINT = 'https://api.resend.com/emails';

export interface SgMailOrder {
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
  createdAt: Date;
  items: { titleFa: string; serviceName: string; model: string; unit: string; qty: number; unitPrice: number; lineTotal: number; details: string }[];
  payments: { amount: number; method: string; status: string; ref: string; createdAt: Date }[];
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** قالب HTML فارسی RTL فاکتور سفارش‌گیر */
export function sgInvoiceHtml(o: SgMailOrder, adminPanelUrl = 'https://www.aloshetab.ir/admin'): string {
  const st = sgStamp(o.createdAt);
  const rows = o.items
    .map(
      (it, i) => `<tr>
  <td style="padding:8px;border-bottom:1px solid #eee;text-align:center">${i + 1}</td>
  <td style="padding:8px;border-bottom:1px solid #eee">${esc(it.serviceName)}</td>
  <td style="padding:8px;border-bottom:1px solid #eee">${esc(it.titleFa)}${it.model ? ` <span style="color:#666">(مدل: ${esc(it.model)})</span>` : ''}</td>
  <td style="padding:8px;border-bottom:1px solid #eee;text-align:center">${it.qty} ${esc(it.unit)}</td>
  <td style="padding:8px;border-bottom:1px solid #eee;text-align:center">${o.quotePending && it.unitPrice === 0 ? 'پس از کارشناسی' : sgMoney(it.unitPrice)}</td>
  <td style="padding:8px;border-bottom:1px solid #eee;text-align:center;font-weight:bold">${o.quotePending && it.unitPrice === 0 ? '—' : sgMoney(it.lineTotal)}</td>
</tr>`
    )
    .join('');
  const pays = o.payments.length
    ? o.payments
        .map(
          (p) => `<li>${SG_PAY_METHOD_FA[p.method] ?? p.method} — ${sgMoney(p.amount)} تومان — شمارهٔ پیگیری: ${esc(p.ref) || '—'} (${p.status === 'CONFIRMED' ? 'تأییدشده' : 'در انتظار'})</li>`
        )
        .join('')
    : '<li>پرداختی ثبت نشده است</li>';
  return `<!doctype html><html lang="fa" dir="rtl"><body style="font-family:Tahoma,Arial,sans-serif;background:#f6f6f4;margin:0;padding:24px;color:#1c1c1c">
<div style="max-width:640px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e5e5e0">
  <div style="background:linear-gradient(135deg,#177A67,#0E5A4B);padding:20px 24px;color:#fff">
    <div style="font-size:20px;font-weight:bold">ChiziNi Order — فاکتور سفارش‌گیر چیزینی</div>
    <div style="font-size:12px;opacity:.85;margin-top:4px">ChiziNi Holding — ChiziNi Order Desk</div>
  </div>
  <div style="padding:20px 24px">
    <table style="width:100%;font-size:13px;margin-bottom:14px"><tr>
      <td>کد سفارش: <b style="color:#177A67">${esc(o.code)}</b></td>
      <td style="text-align:left">شمارهٔ فاکتور: <b>${esc(o.invoiceNo) || 'پس از تأیید ادمین'}</b></td>
    </tr><tr>
      <td>تاریخ: ${st.dateFa} — ${st.timeFa}</td>
      <td style="text-align:left">منبع ثبت: ${o.source === 'PHONE' ? 'تلفنی (اپراتور)' : o.source === 'APP' ? 'برنامه' : 'وب‌سایت'}</td>
    </tr></table>
    <p style="font-size:13px;margin:0 0 6px">مشتری: <b>${esc(o.fullName)}</b> — ${esc(o.phone)}${o.email ? ` — ${esc(o.email)}` : ''}</p>
    <p style="font-size:13px;margin:0 0 14px">آدرس: ${esc([o.city, o.address].filter(Boolean).join('، ')) || '—'}</p>
    <table style="width:100%;border-collapse:collapse;font-size:12px;border:1px solid #eee">
      <thead><tr style="background:#F5F8F7">
        <th style="padding:8px">#</th><th style="padding:8px">خدمت</th><th style="padding:8px">ریزخدمت</th>
        <th style="padding:8px">تعداد</th><th style="padding:8px">قیمت واحد</th><th style="padding:8px">جمع</th>
      </tr></thead><tbody>${rows}</tbody>
    </table>
    <table style="width:100%;font-size:13px;margin-top:12px">
      <tr><td>جمع اقلام:</td><td style="text-align:left">${sgMoney(o.subtotal)} تومان</td></tr>
      ${o.discount ? `<tr><td>تخفیف:</td><td style="text-align:left">−${sgMoney(o.discount)} تومان</td></tr>` : ''}
      <tr style="font-size:15px"><td><b>مبلغ نهایی:</b></td><td style="text-align:left;color:#177A67"><b>${o.quotePending ? 'پس از قیمت‌گذاری کارشناسی' : `${sgMoney(o.total)} تومان`}</b></td></tr>
    </table>
    <div style="font-size:13px;margin-top:14px"><b>پرداخت‌ها:</b><ul style="margin:4px 0;padding-inline-start:20px">${pays}</ul></div>
    ${o.notes ? `<div style="font-size:12px;color:#555;margin-top:8px">توضیحات مشتری: ${esc(o.notes)}</div>` : ''}
    <div style="font-size:11px;color:#888;margin-top:16px;border-top:1px dashed #ddd;padding-top:10px">
      این فاکتور به‌صورت خودکار روی سرور الو شتاب ثبت و سازماندهی شده است.
      مدیریت: <a href="${adminPanelUrl}" style="color:#177A67">پنل ادمین الو شتاب</a> — info@aloshetab.ir
    </div>
  </div>
</div></body></html>`;
}

export interface SgMailResult {
  sent: boolean;
  to: string[];
  reason?: string;
}

/** ارسال فاکتور به ایمیل شرکت (+ مشتری در صورت درج) — بدون شکستن جریان ثبت سفارش */
export async function sendSgInvoiceEmail(o: SgMailOrder, customerCopy = true): Promise<SgMailResult> {
  const apiKey = process.env.RESEND_API_KEY ?? '';
  const from = process.env.RESEND_FROM ?? 'AloShetab <orders@aloshetab.ir>';
  let to: string[] = [];
  try {
    const s = await getSettings();
    to = [s.EMAIL_1, s.EMAIL_2].filter(Boolean) as string[];
  } catch {
    to = [];
  }
  if (customerCopy && o.email && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(o.email)) to.push(o.email.trim());
  to = [...new Set(to)];
  if (!apiKey || to.length === 0) {
    return { sent: false, to, reason: !apiKey ? 'NO_RESEND_KEY — گزارش در صف گزارش ثبت شد' : 'NO_RECIPIENT' };
  }
  try {
    const res = await fetch(RESEND_ENDPOINT, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to,
        subject: `فاکتور سفارش ${o.code} — الو شتاب`,
        html: sgInvoiceHtml(o),
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      return { sent: false, to, reason: `HTTP ${res.status}: ${body.slice(0, 140)}` };
    }
    await db.sgOrder.updateMany({ where: { code: o.code }, data: { emailedAt: new Date() } });
    return { sent: true, to };
  } catch (e) {
    return { sent: false, to, reason: e instanceof Error ? e.message.slice(0, 160) : 'SEND_ERROR' };
  }
}
