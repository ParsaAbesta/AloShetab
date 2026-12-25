'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, KeyRound, Loader2, Lock, Trash2, Wallet } from 'lucide-react';

// ─── ابزار «ساخت لینک پرداخت مستقیم» — مالک/ادمین ──────────────────────────
// ورود با حساب پنل مدیریت؛ سپس کد سفارش AS-XXXXXX + موبایل مشتری + درگاه + اعتبار →
// لینک قابل کلیک /pay/<token> که مستقیماً مشتری را به صفحهٔ پرداخت می‌برد.
// قواعد همان API مالک است (lib/paytoken.ts) — بدون نیاز به کلید کرن.

interface TokenRow {
  token: string;
  payUrl: string;
  gateway: string;
  gatewayFa: string;
  expiresAt: string;
  createdAt?: string;
}

const GATEWAYS = [
  { key: 'shaparak', fa: 'شاپرک/شتاب' },
  { key: 'zarinpal', fa: 'زرین‌پال' },
  { key: 'idpay', fa: 'آیدی‌پی' },
];

const TTLS = [30, 60, 120, 240, 1440];

function fmtToman(v: number): string {
  return v.toLocaleString('fa-IR');
}

export default function PayTokenTool() {
  const [logged, setLogged] = useState<boolean | null>(null);
  const [username, setUsername] = useState('owner');
  const [password, setPassword] = useState('');
  const [loginMsg, setLoginMsg] = useState('');

  const [code, setCode] = useState('');
  const [mobile, setMobile] = useState('');
  const [gateway, setGateway] = useState('zarinpal');
  const [ttl, setTtl] = useState(30);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [created, setCreated] = useState<TokenRow | null>(null);
  const [tokens, setTokens] = useState<TokenRow[]>([]);
  const [orderStatus, setOrderStatus] = useState('');
  const [copied, setCopied] = useState('');

  // نشست — GET /api/admin/login
  useEffect(() => {
    fetch('/api/admin/login')
      .then((r) => r.json())
      .then((d) => setLogged(!!d.logged))
      .catch(() => setLogged(false));
  }, []);

  async function doLogin() {
    setLoginMsg('');
    try {
      const r = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const d = await r.json();
      if (r.ok && d.ok) {
        setLogged(true);
        setPassword('');
      } else {
        setLoginMsg(d.message || 'ورود ناموفق بود');
      }
    } catch {
      setLoginMsg('خطای شبکه — دوباره تلاش کنید');
    }
  }

  const loadList = useCallback(async (c: string, m: string) => {
    if (!/^(CN|AS)-\d{6}$/.test(c.trim().toUpperCase()) || !/^09\d{9}$/.test(m.trim())) {
      setTokens([]);
      return;
    }
    try {
      const r = await fetch(`/api/admin/paytoken?code=${encodeURIComponent(c.trim().toUpperCase())}&mobile=${encodeURIComponent(m.trim())}`);
      const d = await r.json();
      if (r.ok && d.ok) {
        setTokens(d.tokens ?? []);
        setOrderStatus(String(d.status ?? ''));
      } else {
        setTokens([]);
        setOrderStatus('');
        if (d.message) setMsg({ kind: 'err', text: d.message });
      }
    } catch {
      setTokens([]);
    }
  }, []);

  useEffect(() => {
    if (logged) loadList(code, mobile);
  }, [logged, code, mobile, loadList]);

  async function create() {
    setMsg(null);
    setCreated(null);
    setBusy(true);
    try {
      const r = await fetch('/api/admin/paytoken', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create', code: code.trim().toUpperCase(), mobile: mobile.trim(), gateway, ttl }),
      });
      const d = await r.json();
      if (r.ok && d.ok) {
        setCreated({
          token: d.token,
          payUrl: d.payUrl,
          gateway: d.gateway,
          gatewayFa: d.gatewayFa,
          expiresAt: d.expiresAt,
        });
        setMsg({
          kind: 'ok',
          text: `لینک پرداخت سفارش ${d.code} ساخته شد — مبلغ ${fmtToman(d.amount)} تومان | درگاه ${d.gatewayFa}${d.note ? ` — ${d.note}` : ''}`,
        });
        loadList(d.code, mobile);
      } else {
        setMsg({ kind: 'err', text: d.message || 'ساخت لینک ناموفق بود' });
      }
    } catch {
      setMsg({ kind: 'err', text: 'خطای شبکه — دوباره تلاش کنید' });
    } finally {
      setBusy(false);
    }
  }

  async function revoke(token: string) {
    try {
      const r = await fetch('/api/admin/paytoken', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', token }),
      });
      const d = await r.json();
      if (r.ok && d.ok) {
        setCreated((c) => (c && c.token === token ? null : c));
        loadList(code, mobile);
      } else {
        setMsg({ kind: 'err', text: d.message || 'ابطال ناموفق بود' });
      }
    } catch {
      setMsg({ kind: 'err', text: 'خطای شبکه' });
    }
  }

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(url);
      setTimeout(() => setCopied(''), 1600);
    } catch {
      /* clipboard unavailable */
    }
  }

  if (logged === null) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!logged) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
        <div className="w-full max-w-sm rounded-3xl border border-primary/20 bg-card p-6 shadow-lg">
          <div className="mb-5 flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Lock className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-base font-extrabold">ورود به ابزار توکن پرداخت</h1>
              <p className="text-[11px] text-muted-foreground">فقط مالک و ادمین چیزی‌نی</p>
            </div>
          </div>
          <label className="mb-1 block text-xs font-bold">نام کاربری</label>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="mb-3 w-full rounded-xl border bg-background px-3 py-2.5 text-sm outline-none ring-primary/30 focus:ring-2"
            dir="ltr"
            autoComplete="username"
          />
          <label className="mb-1 block text-xs font-bold">رمز عبور</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && doLogin()}
            className="w-full rounded-xl border bg-background px-3 py-2.5 text-sm outline-none ring-primary/30 focus:ring-2"
            dir="ltr"
            autoComplete="current-password"
          />
          {loginMsg && <p className="mt-3 rounded-lg bg-destructive/10 p-2 text-xs text-destructive">{loginMsg}</p>}
          <button
            onClick={doLogin}
            className="mt-4 w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-extrabold text-primary-foreground transition hover:opacity-90"
          >
            ورود
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background px-3 py-6 text-foreground sm:px-6">
      <div className="mx-auto max-w-2xl">
        {/* هدر */}
        <div className="mb-5 flex items-center justify-between rounded-3xl brand-tricolor-bg px-5 py-4 text-primary-foreground shadow-lg">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
              <Wallet className="h-6 w-6" />
            </span>
            <div>
              <h1 className="text-base font-extrabold sm:text-lg">ابزار ساخت لینک پرداخت مستقیم</h1>
              <p className="text-[11px] opacity-90">ساخت توکن پرداخت سفارش و ارسال لینک قابل کلیک به مشتری</p>
            </div>
          </div>
          <span className="hidden rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold backdrop-blur sm:inline-block">چیزی‌نی v1.3</span>
        </div>

        {/* فرم ساخت */}
        <div className="rounded-3xl border border-primary/20 bg-card p-5 shadow-sm">
          <p className="mb-4 flex items-center gap-2 text-sm font-extrabold">
            <KeyRound className="h-4 w-4 text-primary" />
            مشخصات سفارش
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold">کد سفارش (CN-XXXXXX یا AS- قدیمی)</label>
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="CN-123456"
                dir="ltr"
                className="w-full rounded-xl border bg-background px-3 py-2.5 text-sm outline-none ring-primary/30 focus:ring-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">موبایل مشتری</label>
              <input
                value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/[^\d]/g, '').slice(0, 11))}
                placeholder="09xxxxxxxxx"
                dir="ltr"
                className="w-full rounded-xl border bg-background px-3 py-2.5 text-sm outline-none ring-primary/30 focus:ring-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">درگاه پرداخت</label>
              <select
                value={gateway}
                onChange={(e) => setGateway(e.target.value)}
                className="w-full rounded-xl border bg-background px-3 py-2.5 text-sm outline-none ring-primary/30 focus:ring-2"
              >
                {GATEWAYS.map((g) => (
                  <option key={g.key} value={g.key}>{g.fa}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">اعتبار لینک</label>
              <select
                value={ttl}
                onChange={(e) => setTtl(Number(e.target.value))}
                className="w-full rounded-xl border bg-background px-3 py-2.5 text-sm outline-none ring-primary/30 focus:ring-2"
              >
                {TTLS.map((m) => (
                  <option key={m} value={m}>{m === 1440 ? '۲۴ ساعت' : `${m.toLocaleString('fa-IR')} دقیقه`}</option>
                ))}
              </select>
            </div>
          </div>
          <button
            onClick={create}
            disabled={busy || !/^(CN|AS)-\d{6}$/.test(code) || !/^09\d{9}$/.test(mobile)}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-extrabold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ExternalLink className="h-4 w-4" />}
            ساخت لینک پرداخت و انتقال به صفحهٔ پرداخت
          </button>
          <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
            گاردها: سفارش باید با همین موبایل ثبت شده باشد و در وضعیت «در انتظار پرداخت» باشد؛ حداکثر ۸ لینک فعال برای هر سفارش (قدیمی‌ترین باطل می‌شود).
          </p>
        </div>

        {/* پیام */}
        {msg && (
          <p className={`mt-4 rounded-2xl border p-3 text-sm leading-6 ${msg.kind === 'ok' ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : 'border-destructive/40 bg-destructive/10 text-destructive'}`}>
            {msg.text}
          </p>
        )}

        {/* لینک ساخته‌شده — قابل کلیک */}
        {created && (
          <div className="mt-4 rounded-3xl border-2 border-primary/40 bg-primary/5 p-5 shadow-sm">
            <p className="text-sm font-extrabold">لینک پرداخت مشتری — قابل کلیک:</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <a
                href={created.payUrl}
                target="_blank"
                rel="noreferrer"
                className="flex-1 min-w-0 rounded-xl bg-primary px-4 py-3 text-center text-sm font-extrabold text-primary-foreground hover:opacity-90"
              >
                انتقال به صفحهٔ پرداخت ({created.gatewayFa})
              </a>
              <button
                onClick={() => copy(created.payUrl)}
                className="rounded-xl border px-3 py-3 text-xs font-bold hover:bg-secondary"
                aria-label="کپی لینک"
              >
                {copied === created.payUrl ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              </button>
              <button
                onClick={() => revoke(created.token)}
                className="rounded-xl border border-destructive/40 px-3 py-3 text-xs font-bold text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 break-all rounded-lg bg-secondary/60 p-2 text-[11px] text-muted-foreground" dir="ltr">{created.payUrl}</p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              اعتبار تا: {new Date(created.expiresAt).toLocaleString('fa-IR')}
            </p>
          </div>
        )}

        {/* فهرست توکن‌های فعال */}
        <div className="mt-5 rounded-3xl border bg-card p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-extrabold">لینک‌های فعال این سفارش</p>
            {orderStatus && <span className="rounded-full bg-secondary px-2.5 py-1 text-[10px] font-bold">{orderStatus}</span>}
          </div>
          {tokens.length === 0 ? (
            <p className="text-xs text-muted-foreground">لینک فعالی وجود ندارد — با فرم بالا بسازید.</p>
          ) : (
            <div className="space-y-2">
              {tokens.map((t) => (
                <div key={t.token} className="flex flex-wrap items-center gap-2 rounded-xl border p-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold">{t.gatewayFa} <span className="font-normal text-muted-foreground">— اعتبار تا {new Date(t.expiresAt).toLocaleString('fa-IR')}</span></p>
                    <p className="truncate text-[11px] text-muted-foreground" dir="ltr">{t.payUrl}</p>
                  </div>
                  <a href={t.payUrl} target="_blank" rel="noreferrer" className="rounded-lg bg-primary px-3 py-2 text-[11px] font-extrabold text-primary-foreground hover:opacity-90">
                    پرداخت
                  </a>
                  <button onClick={() => copy(t.payUrl)} className="rounded-lg border px-2.5 py-2 hover:bg-secondary" aria-label="کپی">
                    {copied === t.payUrl ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                  <button onClick={() => revoke(t.token)} className="rounded-lg border border-destructive/40 px-2.5 py-2 text-destructive hover:bg-destructive/10" aria-label="ابطال">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <p className="mt-5 text-center text-[11px] leading-5 text-muted-foreground">
          لینک مستقیم همین ابزار: <span dir="ltr" className="font-bold">https://www.chizini.ir/admin/paytoken</span>
          <br />
          API مالک (بدون پنل): <span dir="ltr" className="break-all">/api/payments/token?key=&lt;کلید کرن&gt;&amp;action=create&amp;code=CN-XXXXXX&amp;mobile=09xxxxxxxxx&amp;gateway=zarinpal</span>
        </p>
      </div>
    </div>
  );
}
