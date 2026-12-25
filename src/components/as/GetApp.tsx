'use client';

import { useEffect, useState, useSyncExternalStore, useCallback } from 'react';
import { Copy, Check, Share2, Smartphone, QrCode, Download, Loader2, Apple, Monitor, MonitorDown, Sparkles, Users } from 'lucide-react';
import { useAs } from './store';
import { t } from './i18n';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

const noopSubscribe = () => () => {};
const getAppUrl = () => window.location.origin + '/';
const emptyUrl = () => '';

/** آدرس سامانه — فقط سمت کلاینت (بدون mismatch و بدون setState در effect) */
function useAppUrl(): string {
  return useSyncExternalStore(noopSubscribe, getAppUrl, emptyUrl);
}

// ─── پیام ۲۲: نصب اپلیکیشن (Android / iOS / Windows) ──────────
// بسته‌ها در GitHub Releases منتشر می‌شوند؛ لینکِ releases/latest همیشه
// آخرین نسخه را می‌دهد. نصب اصلی روی هر سه پلتفرم همان PWA رسمی است.
const RELEASES = 'https://github.com/parsaabesta/ChiziNi/releases';
const VER = 'v1.4.5'; // v1.4.5 — شماره‌گذاری جدید پنل‌ها: P1 مشتری ایران | P2 مشتری جهانی | P4 همکار | P5 تست درگاه (P3 مدیریت فقط در بستهٔ تحویلی مالک)
const APK_IR = `${RELEASES}/latest/download/ChiziNi-P1-Customer-IR-${VER}.apk`;
const APK_WORLD = `${RELEASES}/latest/download/ChiziNi-P2-Customer-World-${VER}.apk`;
const WIN_PKG = `${RELEASES}/latest/download/ChiziNi-P1-Customer-Windows-x64-${VER}.zip`;
// پنل همکار و معرف (ChiziNiHamkar) — پنل ۴ — v1.4.5
// (پیام ۳۰ — ۱۴۰۵/۰۹/۲۹: به درخواست جدید مالک، APK تست درگاه دوباره به بخش دانلود اضافه شد؛
//  APK پنل ادمین همچنان حذف است — ورود ادمین فقط از مسیر مستقیم /admin)
const APK_HAMKAR = `${RELEASES}/latest/download/ChiziNi-P4-Hamkar-${VER}.apk`;
const WIN_HAMKAR = `${RELEASES}/latest/download/ChiziNi-P4-Hamkar-Windows-x64-${VER}.zip`;
// پیام ۳۰ (۱۴۰۵/۰۹/۲۹): APK تست درگاه — فاکتور آزمایشی ۱٬۰۰۰ تومانی (به درخواست مالک)
const APK_GW = `${RELEASES}/latest/download/ChiziNi-P5-GatewayTest-${VER}.apk`;

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

function useInstallPrompt() {
  const [deferred, setDeferred] = useState<BIPEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const onBip = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BIPEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
    };
    window.addEventListener('beforeinstallprompt', onBip);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBip);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!deferred) return;
    try {
      await deferred.prompt();
      await deferred.userChoice;
    } catch { /* dismissed */ }
    setDeferred(null);
  }, [deferred]);

  return { canInstall: !!deferred, promptInstall, installed };
}

function usePlatform(): 'android' | 'ios' | 'windows' | 'other' {
  return useSyncExternalStore(
    noopSubscribe,
    () => {
      const ua = navigator.userAgent;
      if (/iPad|iPhone|iPod/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
      if (/Android/.test(ua)) return 'android';
      if (/Windows/.test(ua)) return 'windows';
      return 'other';
    },
    () => 'other' as const
  );
}

/** محتوای مشترک دیالوگ/بخش «دریافت برنامه»: QR + لینک + کپی + اشتراک‌گذاری + نصب سه‌پلتفرمی */
export function GetAppContent({ compact = false }: { compact?: boolean }) {
  const { lang, edition } = useAs();
  const url = useAppUrl();
  const [copied, setCopied] = useState(false);
  const [imgOk, setImgOk] = useState(true);
  const [siteQrOk, setSiteQrOk] = useState(true); // تصویر QR ثابت سایت /brand/qr-site.png
  const { canInstall, promptInstall, installed } = useInstallPrompt();
  const platform = usePlatform();
  const fa = lang === 'fa';

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable */
    }
  }

  async function shareLink() {
    try {
      if (navigator.share) {
        await navigator.share({ title: 'ChiziNi — چیزی‌نی', text: fa ? 'سامانهٔ چیزی‌نی' : 'ChiziNi app', url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    } catch {
      /* share cancelled */
    }
  }

  const installBtn = canInstall ? (
    <Button size="sm" onClick={promptInstall} className="gap-1.5 font-bold">
      <Download className="h-4 w-4" />
      {installed ? t('appInstalled', lang) : t('appInstallBtn', lang)}
    </Button>
  ) : null;

  return (
    <div className={compact ? 'flex flex-col items-center gap-4 sm:flex-row sm:items-center' : 'flex flex-col items-center gap-5'}>
      {/* بنر شعار برند — «چیزی‌نی را نصب و کسب‌درآمد کنید» (v1.0) */}
      <div className="w-full rounded-2xl brand-tricolor-bg p-3.5 text-center text-primary-foreground shadow-sm">
        <p className="flex items-center justify-center gap-2 text-sm font-extrabold sm:text-base">
          <Sparkles className="h-4 w-4 text-[#FDBA74]" />
          {t('installEarn', lang)}
        </p>
        {!compact && <p className="mt-1 text-[11px] leading-5 text-white/80 sm:text-xs">{t('installEarnSub', lang)}</p>}
      </div>
      {/* QR */}
      <div className="flex flex-col items-center gap-2 shrink-0">
        <div className="rounded-2xl border-2 border-primary/20 bg-white p-2.5 shadow-sm">
          {url ? (
            imgOk ? (
              <img
                src={`/api/qr?text=${encodeURIComponent(url)}`}
                alt={t('getAppScan', lang)}
                width={168}
                height={168}
                className="h-42 w-42 rounded-lg"
                onError={() => setImgOk(false)}
              />
            ) : (
              <div className="flex h-42 w-42 items-center justify-center rounded-lg bg-secondary">
                <QrCode className="h-16 w-16 text-muted-foreground" />
              </div>
            )
          ) : (
            <div className="flex h-42 w-42 items-center justify-center rounded-lg bg-secondary">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          )}
        </div>
        <p className="text-[11px] text-muted-foreground">{t('getAppScan', lang)}</p>
        {/* QR ثابت سایت — /brand/qr-site.png (تسک ۸) — fallback نرم اگر فایل هنوز نبود */}
        <div className="mt-1.5 rounded-2xl border-2 border-primary/20 bg-white p-2.5 shadow-sm">
          {siteQrOk ? (
            <img
              src="/brand/qr-site.png"
              alt={fa ? 'کد QR سایت چیزی‌نی' : 'ChiziNi website QR code'}
              width={112}
              height={112}
              loading="lazy"
              className="h-28 w-28 rounded-lg"
              onError={() => setSiteQrOk(false)}
            />
          ) : (
            <div className="flex h-28 w-28 items-center justify-center rounded-lg bg-secondary">
              <QrCode className="h-10 w-10 text-muted-foreground" />
            </div>
          )}
        </div>
        <p className="text-[11px] font-semibold text-muted-foreground">{fa ? 'اسکن کنید — سایت چیزی‌نی' : 'Scan — ChiziNi website'}</p>
      </div>

      {/* لینک + اکشن‌ها */}
      <div className="flex w-full flex-col gap-3 sm:max-w-sm">
        <div>
          <p className="mb-1.5 text-xs font-bold text-muted-foreground">{t('getAppLink', lang)}:</p>
          <div className="flex items-center gap-2 rounded-xl border bg-secondary/40 p-2" dir="ltr">
            <Smartphone className="ms-1 h-4 w-4 shrink-0 text-primary" />
            <span className="min-w-0 flex-1 truncate text-sm font-semibold">{url || '…'}</span>
            <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={copyLink} aria-label={t('copy', lang)}>
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={shareLink} className="gap-1.5">
            <Share2 className="h-4 w-4" />
            {t('getAppShare', lang)}
          </Button>
          <a href={url || '#'} target="_blank" rel="noreferrer">
            <Button size="sm" variant="secondary" className="gap-1.5">
              <Download className="h-4 w-4" />
              {t('navGetApp', lang)}
            </Button>
          </a>
          {installBtn}
        </div>
        <p className="rounded-lg bg-secondary/50 p-2.5 text-xs leading-5 text-muted-foreground">{t('getAppInstall', lang)}</p>

        {/* نصب اپلیکیشن — سه پلتفرم (پیام ۲۲) + پنل همکار (v1.0.1) */}
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {/* اندروید — پنل مشتری: برنامهٔ اصلی سایت و ثبت سفارش */}
          <div className="rounded-xl border p-3 flex flex-col gap-2">
            <p className="flex items-center gap-1.5 text-xs font-extrabold">
              <Smartphone className="h-4 w-4 text-primary" />
              {fa ? 'پنل مشتری — اندروید' : 'Customer panel — Android'}
            </p>
            <p className="text-[10px] leading-4 text-muted-foreground">{t('appInstallHint', lang)}</p>
            <div className="mt-auto flex flex-col gap-1.5">
              <a href={APK_IR} download className="block">
                <Button size="sm" variant="outline" className="w-full gap-1 text-[11px]">
                  <Download className="h-3.5 w-3.5" />
                  {fa ? 'دانلود APK' : 'Download APK'}
                </Button>
              </a>
              {edition === 'WORLD' && (
              <a href={APK_WORLD} download className="block">
                <Button size="sm" variant="ghost" className="w-full gap-1 text-[11px]">
                  <Download className="h-3.5 w-3.5" />
                  APK {fa ? 'جهانی' : 'World'}
                </Button>
              </a>
              )}
            </div>
          </div>
          {/* iOS — نصب PWA (سه پنل روی همان نصب) */}
          <div className="rounded-xl border p-3 flex flex-col gap-2">
            <p className="flex items-center gap-1.5 text-xs font-extrabold">
              <Apple className="h-4 w-4 text-primary" />
              {t('appIOS', lang)}
            </p>
            <p className="text-[10px] leading-4 text-muted-foreground">{t('appIosSteps', lang)}</p>
            <p className="mt-auto text-[10px] font-semibold text-primary">{t('appPwaNote', lang)}</p>
          </div>
          {/* ویندوز — پنل مشتری */}
          <div className="rounded-xl border p-3 flex flex-col gap-2">
            <p className="flex items-center gap-1.5 text-xs font-extrabold">
              <Monitor className="h-4 w-4 text-primary" />
              {t('appWindows', lang)}
            </p>
            <p className="text-[10px] leading-4 text-muted-foreground">{t('appWinSteps', lang)}</p>
            <div className="mt-auto flex flex-col gap-1.5">
              <a href={WIN_PKG} download className="block">
                <Button size="sm" variant="outline" className="w-full gap-1 text-[11px]">
                  <MonitorDown className="h-3.5 w-3.5" />
                  {t('appWinPkg', lang)}
                </Button>
              </a>
              <a href={RELEASES} target="_blank" rel="noreferrer" className="text-center text-[10px] font-semibold text-primary hover:underline">
                {t('appDownloadsPage', lang)}
              </a>
            </div>
          </div>
          {/* پنل همکار و معرف (ChiziNiHamkar) — v1.0.1 — کیف پول، جایگاه و امتیاز معرفی، پیگیری خرید و سفارشات */}
          <div className="rounded-xl border border-primary/40 bg-primary/5 p-3 flex flex-col gap-2">
            <p className="flex items-center gap-1.5 text-xs font-extrabold">
              <Users className="h-4 w-4 text-primary" />
              {fa ? 'پنل ۴ — پنل همکار و معرف' : 'Panel 4 — Partner & referrer'}
            </p>
            <p className="text-[10px] leading-4 text-muted-foreground">
              {fa
                ? 'اپ مجزای همکار و معرف: کیف پول، نشان‌دهندهٔ جایگاه و امتیاز نسبت به تعداد معرفی‌ها، پیگیری وضعیت خرید و سفارشات ثبت‌شدهٔ مشتری‌های معرفی‌شده. ورود با کد معرف و رمز.'
                : 'Dedicated partner/referrer app: wallet, rank & score vs referral count, purchase & referred-order tracking.'}
            </p>
            <div className="mt-auto flex flex-col gap-1.5">
              <a href={APK_HAMKAR} download className="block">
                <Button size="sm" variant="outline" className="w-full gap-1 text-[11px]">
                  <Download className="h-3.5 w-3.5" />
                  APK {fa ? 'پنل همکار و معرف' : 'Partner APK'}
                </Button>
              </a>
              <a href={WIN_HAMKAR} download className="block">
                <Button size="sm" variant="ghost" className="w-full gap-1 text-[11px]">
                  <MonitorDown className="h-3.5 w-3.5" />
                  {fa ? 'ویندوز پنل همکار و معرف' : 'Partner Windows'}
                </Button>
              </a>
            </div>
          </div>
        </div>
        {/* پیام ۳۰: APK تست درگاه پرداخت — فاکتور آزمایشی ۱٬۰۰۰ تومانی (دستور مالک) */}
        <div className="rounded-xl border border-dashed border-primary/40 bg-primary/[0.04] p-3 flex flex-col gap-2 sm:col-span-2 lg:col-span-4">
          <p className="flex items-center gap-1.5 text-xs font-extrabold">
            <Smartphone className="h-4 w-4 text-primary" />
            {fa ? 'APK تست درگاه پرداخت — فاکتور آزمایشی ۱٬۰۰۰ تومانی' : 'Payment gateway test APK — 1,000 Toman test invoice'}
          </p>
          <p className="text-[10px] leading-4 text-muted-foreground">
            {fa
              ? 'شبیه‌ساز کامل چرخهٔ پرداخت شاپرک/شتاب (init ← پرداخت ← رسید RRN) با فاکتور ثابت ۱٬۰۰۰ تومانی — بدون هیچ تراکنش واقعی و بدون نوشتن در دیتابیس. نسخهٔ وب همان تست در آدرس /pay-test در دسترس است.'
              : 'Full Shaparak/Shetab payment-cycle simulation with a fixed 1,000-Toman invoice — no real transaction, nothing written to the database. Web version available at /pay-test.'}
          </p>
          <div className="flex flex-wrap gap-1.5">
            <a href={APK_GW} download className="block">
              <Button size="sm" variant="outline" className="gap-1 text-[11px]">
                <Download className="h-3.5 w-3.5" />
                {fa ? 'دانلود APK تست درگاه' : 'Download gateway test APK'}
              </Button>
            </a>
            <a href="/pay-test" target="_blank" rel="noreferrer" className="block">
              <Button size="sm" variant="ghost" className="gap-1 text-[11px]">
                <QrCode className="h-3.5 w-3.5" />
                {fa ? 'صفحهٔ تست درگاه (فاکتور ۱٬۰۰۰ تومانی)' : 'Gateway test page (1,000 T)'}
              </Button>
            </a>
          </div>
        </div>
        {platform !== 'other' && (
          <p className="text-[10px] text-muted-foreground">
            {fa
              ? platform === 'android'
                ? '💡 روی همین گوشی اندرویدی: دکمهٔ «نصب برنامه» بالا مستقیم نصب می‌کند.'
                : platform === 'ios'
                  ? '💡 روی همین دستگاه: مراحل iOS بالا را در Safari دنبال کنید.'
                  : '💡 روی همین ویندوز: در Chrome/Edge آیکن نصبِ نوار آدرس را بزنید یا بستهٔ Portable را دانلود کنید.'
              : platform === 'android'
                ? '💡 On this Android device: the "Install app" button above installs directly.'
                : platform === 'ios'
                  ? '💡 On this device: follow the iOS steps above in Safari.'
                  : '💡 On this Windows PC: use the address-bar install icon in Chrome/Edge, or grab the portable package.'}
          </p>
        )}
      </div>
    </div>
  );
}

/** دکمهٔ هدر + دیالوگ «دریافت برنامه» — برچسب/استایل سفارشی برای CTA شعار برند */
export default function GetAppButton({ label, className }: { label?: string; className?: string }) {
  const { lang } = useAs();
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          size="sm"
          variant="outline"
          className={className ?? 'gap-1.5 rounded-full border-primary/40 text-primary hover:bg-primary hover:text-primary-foreground'}
        >
          <QrCode className="h-4 w-4" />
          <span className="hidden sm:inline">{label ?? t('navGetApp', lang)}</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-primary" />
            {t('getAppTitle', lang)}
          </DialogTitle>
          <DialogDescription className="text-start leading-6 pt-1">{t('getAppSub', lang)}</DialogDescription>
        </DialogHeader>
        <div className="py-2">
          <GetAppContent compact />
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** بخش صفحهٔ اصلی «دریافت برنامه» */
export function GetAppSection() {
  const { lang } = useAs();
  return (
    <section className="mt-12">
      <Card className="overflow-hidden border-primary/20 bg-gradient-to-br from-primary/5 via-background to-secondary/40">
        <CardContent className="p-5 sm:p-7">
          <div className="mb-5 flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <QrCode className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold">{t('getAppTitle', lang)}</h2>
              <p className="mt-0.5 text-xs text-muted-foreground sm:hidden">{t('getAppSub', lang)}</p>
            </div>
          </div>
          <p className="mb-6 hidden text-sm leading-6 text-muted-foreground sm:block">{t('getAppSub', lang)}</p>
          <GetAppContent compact />
        </CardContent>
      </Card>
    </section>
  );
}
