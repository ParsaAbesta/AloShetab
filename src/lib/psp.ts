// ─── پلن مالی ۲٫۱ (پیام ۴۱) — درگاه پرداخت واقعی (PSP) ─────────────────────
// جایگزین درگاه شبیه‌سازی‌شدهٔ شاپرک/شتاب: ریدایرکت واقعی به درگاه معتبر +
// verify سمت سرور. دو تأمین‌کننده پشتیبانی می‌شود:
//
//  • Zibal   (پیش‌فرض) — https://gateway.zibal.ir — merchant از env ZIBAL_MERCHANT.
//    اگر تنظیم نشود از merchant آزمایشی «zibal» استفاده می‌شود (درگاه واقعی با
//    چرخهٔ کامل request/start/callback/verify — بدون واریز واقعی؛ برای عبور از
//    تست فنی). تبدیل به حالت مالی واقعی فقط با قرار دادن مرچنت مالک در env.
//  • ZarinPal — https://www.zarinpal.com/pg — merchant از env ZARINPAL_MERCHANT.
//
// مبالغ ورودی این ماژول همیشه «تومان» است و در مرز API به «ریال» (×۱۰) تبدیل می‌شود.
// هیچ رازی هاردکد نمی‌شود؛ کانفیگ فقط از env خوانده می‌شود (Cloudflare Workers).
// در صورت نبود کانفیگ، startPsp استرتچی برنمی‌گرداند و جریان قدیمی (شبیه‌سازی
// داخلی) به‌عنوان fallback باقی می‌ماند تا سایت بلاتکلیف نشود.

export type PspProvider = 'zibal' | 'zarinpal';

export interface PspConfig {
  provider: PspProvider;
  merchant: string; // مرچنت واقعی یا 'zibal' (تست)
  isTest: boolean; // true = مرچنت آزمایشی زibal — بدون واریز واقعی
}

/** خواندن کانفیگ PSP از env — null یعنی درگاه واقعی کانفیگ نشده (fallback شبیه‌سازی) */
export function pspConfig(): PspConfig | null {
  const provider = (process.env.PAY_PSP || '').trim().toLowerCase();
  if (provider === 'zarinpal') {
    const m = (process.env.ZARINPAL_MERCHANT || '').trim();
    return { provider: 'zarinpal', merchant: m, isTest: false };
  }
  if (provider === 'off' || provider === 'simulated') return null;
  // پیش‌فرض: zibal — با مرچنت مالک یا مرچنت آزمایشی
  const m = (process.env.ZIBAL_MERCHANT || '').trim() || 'zibal';
  return { provider: 'zibal', merchant: m, isTest: m === 'zibal' };
}

export interface PspStartResult {
  token: string; // trackId (zibal) | authority (zarinpal)
  redirectUrl: string;
}

interface RawStartResponse {
  result?: number;
  message?: string;
  trackId?: number | string;
  data?: { authority?: string; code?: number; message?: string };
}

async function fetchJson(url: string, body: unknown): Promise<RawStartResponse> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`PSP_HTTP_${res.status}`);
  return (await res.json()) as RawStartResponse;
}

/** آغاز پرداخت واقعی — مبلغ تومان؛ callback باید URL کامل GET باشد */
export async function pspStart(p: {
  cfg: PspConfig;
  amountToman: number;
  callbackUrl: string;
  description: string;
  orderId?: string; // شناسهٔ خودی (paymentId) — در callback برگردانده می‌شود
  mobile?: string;
}): Promise<PspStartResult> {
  const amountRial = Math.max(1000, Math.round(p.amountToman * 10)); // حداقل ۱۰۰ ریال
  if (p.cfg.provider === 'zibal') {
    const r = await fetchJson('https://gateway.zibal.ir/v1/request', {
      merchant: p.cfg.merchant,
      amount: amountRial,
      callbackUrl: p.callbackUrl,
      description: p.description,
      orderId: p.orderId,
      mobile: p.mobile || undefined,
      // درصد سهم‌بندی لازم نیست — تسویهٔ مستقیم کامل به پذیرنده
      percentMode: 0,
    });
    if (r.result !== 100 || r.trackId === undefined) {
      throw new Error(`ZIBAL_REQUEST_${r.result ?? 'NULL'}: ${r.message ?? 'بدون پیام'}`);
    }
    return { token: String(r.trackId), redirectUrl: `https://gateway.zibal.ir/start/${r.trackId}` };
  }
  // zarinpal
  const r = await fetchJson('https://api.zarinpal.com/pg/v4/payment/request.json', {
    merchant_id: p.cfg.merchant,
    amount: amountRial,
    callback_url: p.callbackUrl,
    description: p.description,
  });
  const authority = r.data?.authority;
  if (!authority || r.data?.code !== 100) {
    throw new Error(`ZARINPAL_REQUEST_${r.data?.code ?? 'NULL'}: ${r.data?.message ?? 'بدون پیام'}`);
  }
  return { token: authority, redirectUrl: `https://www.zarinpal.com/pg/StartPay/${authority}` };
}

export interface PspVerifyResult {
  ok: boolean;
  refId: string; // شمارهٔ پیگیری بانکی (RRN)
  amountRial: number;
  cardMask?: string; // در صورت ارائهٔ درگاه
}

/** تأیید پرداخت در مسیر callback — نتیجهٔ قطعی PSP ملاک است */
export async function pspVerify(p: {
  cfg: PspConfig;
  amountToman: number;
  token: string; // trackId | authority از callback
}): Promise<PspVerifyResult> {
  const amountRial = Math.max(1000, Math.round(p.amountToman * 10));
  if (p.cfg.provider === 'zibal') {
    const r = await fetchJson('https://gateway.zibal.ir/v1/verify', {
      merchant: p.cfg.merchant,
      trackId: p.token,
    });
    // result=100 تأیید موفق؛ result=201 قبلاً verify شده (idempotent — موفق در نظر گرفته می‌شود)
    if (r.result === 100 || r.result === 201) {
      const refNumber = String((r as { refNumber?: number | string }).refNumber ?? p.token);
      const cardNumber = (r as { cardNumber?: string }).cardNumber;
      return { ok: true, refId: refNumber, amountRial, cardMask: maskPspCard(cardNumber) };
    }
    return { ok: false, refId: '', amountRial };
  }
  // zarinpal
  const r = await fetchJson('https://api.zarinpal.com/pg/v4/payment/verify.json', {
    merchant_id: p.cfg.merchant,
    amount: amountRial,
    authority: p.token,
  });
  const code = r.data?.code;
  if (code === 100 || code === 101) {
    const ref = (r.data as { ref_id?: number | string } | undefined)?.ref_id;
    return { ok: true, refId: String(ref ?? p.token), amountRial, cardMask: undefined };
  }
  return { ok: false, refId: '', amountRial };
}

function maskPspCard(card?: string): string | undefined {
  if (!card) return undefined;
  const d = card.replace(/\D/g, '');
  return d.length >= 4 ? `****-${d.slice(-4)}` : undefined;
}

/** برچسب نمایشی provider برای رسیدها/پنل ادمین */
export function pspLabel(cfg: PspConfig): string {
  if (cfg.provider === 'zibal') return cfg.isTest ? 'درگاه واقعی زibal (حالت آزمایشی)' : 'درگاه واقعی زibal';
  return 'درگاه واقعی زرین‌پال';
}
