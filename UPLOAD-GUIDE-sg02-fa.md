# راهنمای گام‌به‌گام آپلود و اجرا — الو شتاب + سفارش‌گیر v0.2

> همهٔ لینک‌ها «مستقیم به صفحهٔ مربوطه» هستند و کلیک روی آن‌ها شما را به همان صفحهٔ کاری می‌برد.
> کل فرایند اولین بار حدود ۱۵ دقیقه؛ دفعات بعد فقط مرحلهٔ ۱ و ۳ (حدود ۵ دقیقه).

---

## مرحلهٔ ۰ — پیش‌نیازها (لینک‌های پایه)

| چیست | لینک مستقیم |
|---|---|
| مخزن رسمی پروژه | https://github.com/parsaabesta/aloshetab |
| دیتابیس Neon | https://console.neon.tech |
| پنل Cloudflare | https://dash.cloudflare.com |
| ساخت توکن Cloudflare | https://dash.cloudflare.com/profile/api-tokens |

---

## مرحلهٔ ۱ — آپلود سورس v0.2 به مخزن (۱۰ دقیقه — ۴ دسته)

> ⚠️ وضعیت واقعی مخزن (بررسی ۱۴۰۵/۰۹/۱۶): مخزن نسخهٔ قدیمی است (تا seed_p14) و **هیچ فایلی از v1.1 و سفارش‌گیر ندارد**؛ پس بستهٔ کامل باید آپلود شود.
> گیت‌هاب در هر بار آپلود وب حداکثر **۱۰۰ فایل** می‌پذیرد؛ بستهٔ سورس ۲۵۱ فایل دارد ← در **۴ دستهٔ** زیر آپلود کنید (هر دسته = یک Commit).

اول ZIP محلی `Source-v11-sg02.zip` را روی سیستم Extract کنید، سپس باز کنید: **https://github.com/parsaabesta/aloshetab/upload/main**

| دسته | این‌ها را drag&drop کنید | تعداد |
|---|---|---|
| ۱ | همهٔ فایل‌های ریشه (package.json، next.config.ts و ۲۷ فایل دیگر) + پوشه‌های `prisma` ،`.github` ،`public` ،`release-assets` ،`AloShetab` | ۴۸ |
| ۲ | دو پوشهٔ `src/app` و `src/components` | ۹۴ |
| ۳ | پوشه‌های باقی‌ماندهٔ `src` یعنی `src/lib` و `src/hooks` + فایل `src/middleware.ts` + پوشهٔ `scripts` | ۸۲ |
| ۴ | دو پوشهٔ `app-build` و `download` | ۲۷ |

- بعد از هر دسته: پایین صفحه **Commit changes** ← Commit (پیام پیشنهادی: «sg v0.2 — batch N»).
- اگر پوشه‌ای از قبل در مخزن هست، آپلود فقط محتوایش را به‌روز می‌کند؛ فایل قدیمی اضافی حذف نمی‌شود و مشکلی هم ایجاد نمی‌کند.
- آپلود نکنید: هر `*.keystore`، `aloshetab-logins.md`، `.env` — این‌ها فقط در بستهٔ رمزدار `LockData-v11.zip` هستند.
- راستی‌آزمایی بعد از آپلود (هر لینک باید باز شود):
  - https://github.com/parsaabesta/aloshetab/blob/main/src/lib/sg.ts
  - https://github.com/parsaabesta/aloshetab/blob/main/src/components/as/Sofareshgir.tsx
  - https://github.com/parsaabesta/aloshetab/blob/main/src/app/api/sg/orders/route.ts
  - https://github.com/parsaabesta/aloshetab/blob/main/scripts/seed_sg_v0.2.mjs
  - https://github.com/parsaabesta/aloshetab/blob/main/.github/workflows/build-apk-sg02.yml

## مرحلهٔ ۲ — Secretها (فقط بار اول)

1. باز کنید: **https://github.com/parsaabesta/aloshetab/settings/secrets/actions**
2. این سه باید موجود باشند (New repository secret):
   - `DATABASE_URL` = رشتهٔ Neon با `postgresql://…` — از https://console.neon.tech ← پروژه ← Connection String
   - `CLOUDFLARE_API_TOKEN` = توکن با مجوز «Edit Cloudflare Workers» — از https://dash.cloudflare.com/profile/api-tokens
   - `CLOUDFLARE_ACCOUNT_ID` = شناسهٔ اکانت از صفحهٔ اول https://dash.cloudflare.com

## مرحلهٔ ۳ — اجرای دیپلوی سایت (۵ دقیقه)

1. باز کنید: **https://github.com/parsaabesta/aloshetab/actions/workflows/aloshetab-deploy-cloudflare.yml**
2. سمت راست **Run workflow** ← شاخهٔ `main` ← **Run workflow**.
3. مراحل سبز مورد انتظار شامل این‌هاست:
   - `Apply v11 catalog & pricing (msg-27)` — ۱۰۴ خدمت + ۸۳۴ زیرشاخهٔ قیمت
   - **`Apply SG v0.2 order-desk catalog`** — ۲۵ خدمت + ۱۲۴ ریزخدمت سفارش‌گیر ← این باید سبز شود
   - `Apply v1.1 version` — VERSION=v1.1
   - `Build OpenNext bundle` و `Deploy to Cloudflare Workers`
4. اگر مرحله‌ای قرمز شد: لاگ همان مرحله را باز کنید؛ رایج‌ترین علت Secret خالی است (مرحلهٔ ۲).

## مرحلهٔ ۴ — سلامت‌سنجی سایت (۳ دقیقه)

1. باز کنید: **https://www.aloshetab.ir/api/health** ← باید `"db":"up"`, `"version":"v1.1"` و `"sg":{"version":"v0.2","services":25,…}` بدهد.
2. سایت: **https://www.aloshetab.ir** ← بخش «ثبت سفارش» ← سوییچ **«کاتالوگ کامل سفارش‌گیر»** ← یک سفارش آزمایشی ثبت کنید:
   - قلمی که فیلد «مدل دقیق (اختیاری)» دارد را **بدون مدل** ثبت کنید ← باید ثبت شود (کد `SG-XXXXXX`) — این رفتار تازهٔ v0.2 است.
3. پیگیری همان سفارش با کد + شمارهٔ تماس در همان صفحه.
4. پنل ادمین: **https://www.aloshetab.ir/admin** ← ورود مالک ← تب «سفارش‌گیر» ← قیمت‌گذاری/پرداخت/فاکتور/ایمیل.

## مرحلهٔ ۵ — ساخت و انتشار اپ‌های مشتری و ادمین v0.2

| پلتفرم | راه ساختن | لینک/دستور |
|---|---|---|
| سه APK (مشتری ایران، مشتری جهانی، ادمین) — **بدون SDK محلی** | تب Actions گیت‌هاب | **https://github.com/parsaabesta/aloshetab/actions/workflows/build-apk-sg02.yml** ← Run workflow ← دانلود Artifact «AloShetab-APKs-sg-v0.2» |
| APK روی سیستم خودتان (با keystore رسمی LockData) | `ANDROID_HOME=/path/to/android-sdk bash scripts/build_apk_v02.sh IR` / `WORLD` / `bash scripts/build_apk_admin_v02.sh` | خروجی: `download/AloShetab-v0.2.apk`, `AloShetab-World-v0.2.apk`, `AloShetab-Admin-v0.2.apk` |
| ویندوز (اپ مشتری + اپ ادمین در یک بسته) | `bash scripts/build_win_v02.sh` — یا از قبل آمادهٔ `AloShetab-Windows-v0.2.zip` | اجرا: `Start-AloShetab.vbs` و `Start-AloShetab-Admin.vbs` |
| iOS | بستهٔ `AloShetab-iOS-src-v0.2.zip` یا پوشهٔ `app-build/ios-src/` روی مک | ۷ گام Xcode طبق `README-fa.md` داخل همان پوشه (نیازمند اکانت https://developer.apple.com) |

انتشار عمومی (اختیاری):
1. باز کنید: **https://github.com/parsaabesta/aloshetab/releases/new**
2. تگ `v0.2-sg` ← عنوان «الوشتاب + سفارش‌گیر v0.2» ← ضمیمهٔ APKها و `AloShetab-Windows-v0.2.zip` ← **Publish**.
   - لینک دانلود داخل بخش «دریافت برنامه» اپ خودکار از Release می‌خواند.
   - APK ساخته‌شده در CI با کلید موقت امضا شده است: برای به‌روزرسانی روی نسخهٔ رسمی، اول اپ قبلی را حذف کنید؛ یا روی سیستم خودتان با keystore رسمی (LockData-v11.zip) بسازید.

## مرحلهٔ ۶ — کرن شبانه (یادآوری)

`30 21 * * * curl -s "https://www.aloshetab.ir/api/tick?key=<TICK_SECRET>"` — موتور قیمت و ترمینال بازار را زنده نگه می‌دارد.

## ⚠️ امنیت

- keystoreها، `aloshetab-logins.md` و `.env` هرگز به مخزن/Release عمومی نمی‌روند — فقط در `LockData-v11.zip` رمزدار.
- رمزها: keystore = `aloshetab1405` (فقط داخل LockData، هرگز در چت/مخزن/Release نوشته نشود).
