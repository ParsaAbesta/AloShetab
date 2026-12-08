# راهنمای گام‌به‌گام آپلود و Actions — الوشتاب v1.1 (پیام ۲۷)

> مخزن مرجع: `github.com/parsaabesta/aloshetab` (اگر نام مخزن شما فرق دارد، فقط نام را در لینک‌ها عوض کنید).
> زمان کل: حدود ۱۵ دقیقه. هیچ دستور پیچیده‌ای لازم نیست — همه‌چیز با آپلود وب + یک کلیک روی Actions.

## مسیرها و لینک‌های مستقیم
| مقصد | لینک مستقیم |
|---|---|
| صفحهٔ اصلی مخزن | https://github.com/parsaabesta/aloshetab |
| آپلود فایل (Add file → Upload files) | https://github.com/parsaabesta/aloshetab/upload/main |
| صفحهٔ Actions | https://github.com/parsaabesta/aloshetab/actions |
| اجرای workflow دیپلوی کلاودفلر | https://github.com/parsaabesta/aloshetab/actions/workflows/aloshetab-deploy-cloudflare.yml |
| Secretها | https://github.com/parsaabesta/aloshetab/settings/secrets/actions |
| Variableها | https://github.com/parsaabesta/aloshetab/settings/variables/actions |
| ساخت Release | https://github.com/parsaabesta/aloshetab/releases/new |
| پنل Neon (دیتابیس) | https://console.neon.tech |
| پنل Cloudflare | https://dash.cloudflare.com |
| کنسول اینماد | https://enamad.ir |

## مرحلهٔ ۱ — آپلود فایل‌ها (۵ دقیقه)
1. به لینک «آپلود فایل» بالا بروید (شاخهٔ `main`).
2. محتوای ZIP **Source-v11.zip** را باز کنید؛ همهٔ فایل/پوشه‌ها را drag&drop کنید. نکتهٔ مهم: **مسیرها حفظ شوند** — مثلاً `src/components/as/artwork.tsx` باید دقیقاً در همان پوشه بنشیند؛ اگر GitHub پرسید Replace، روی **Commit changes** بزنید (فایل‌های قدیمی جایگزین می‌شوند).
3. فایل‌های زیر را آپلود **نکنید** (داخل ZIP هم نیستند): هر `*.keystore`، `aloshetab-logins.md`، `.env` — این‌ها فقط در بستهٔ خصوصی **LockData-v11.zip** هستند.
4. اگر پوشه‌ای در مخزن دارید که در ZIP نیست (مثل `seed104.mjs` قدیمی)، دست نزنید.

## مرحلهٔ ۲ — اجرای Actions (۲ دقیقه)
1. به لینک «اجرای workflow دیپلوی کلاودفلر» بروید.
2. سمت راست، دکمهٔ **Run workflow** ← شاخهٔ `main` ← **Run workflow**.
3. صف اجرا را از لینک «صفحهٔ Actions» دنبال کنید. کارهای سبز به‌ترتیب:
   - ساخت اسکیمای Postgres + `prisma generate` + ساخت جداول Neon
   - `Apply prices & categories update (msg-23)` — ۱۲ دسته + کالاها
   - **`Apply v11 catalog & pricing (msg-27)`** — ۱۰۴ خدمت + ۸۳۴ زیرشاخهٔ قیمت ۱۴۰۵/۰۹/۱۵ ← این باید سبز شود
   - `Apply v1.1 version` — VERSION=v1.1
   - بیلد OpenNext + `Deploy to Cloudflare Workers`
4. اگر مرحله‌ای قرمز شد: لاگ همان مرحله را باز کنید؛ رایج‌ترین علت، Secret خالی است (گام بعدی).

## مرحلهٔ ۳ — Secretها (فقط بار اول)
در «Secretها» این سه باید موجود باشند:
- `DATABASE_URL` = رشتهٔ Neon با `postgresql://…` (از https://console.neon.tech ← Dashboard ← Connection string)
- `CLOUDFLARE_API_TOKEN` = توکن با مجوز «Edit Cloudflare Workers» (از https://dash.cloudflare.com ← My Profile ← API Tokens)
- `CLOUDFLARE_ACCOUNT_ID` = شناسهٔ اکانت در صفحهٔ اول Cloudflare
پس از ست کردن، مرحلهٔ ۲ را دوباره Run کنید.

## مرحلهٔ ۴ — سلامت‌سنجی (۲ دقیقه)
1. `https://www.aloshetab.ir/api/health` ← باید `"db":"up"` و `"version":"v1.1"` بدهد.
2. سایت ← منو: خدمات | ترمینال بازار | **میز کالا** | سرمایه‌گذاری | صندوق — «میز محصولات» از منو نیست (مسیر مستقیم صفحهٔ «به‌زودی» می‌دهد).
3. یک سفارش آزمایشی از میز خدمات ثبت کنید ← در گام‌ها باید **آیکون و واترمارک** خدمت انتخابی دیده شود ← پیش‌فاکتور با ریزجزئیات قیمت (۱۵ آذر).
4. میز کالا ← قیمت‌های تازه (مانیتور ۲۸M، یخچال تکسان ۸۰٫۲M …) و تاریخ قیمت ۱۴۰۵/۰۹/۱۵.
5. پنل: `https://www.aloshetab.ir/admin` — ورود مالک.

## مرحلهٔ ۵ — انتشار APK/Windows (۳ دقیقه)
1. APK را بسازید (روی سیستم خودتان با SDK):
   `ANDROID_HOME=/path/to/android-sdk bash scripts/build_apk_v11.sh IR` ← خروجی `download/AloShetab-v1.1.apk` (کد ۱۱ / نام ۱٫۱ با keystore رسمی).
2. به «ساخت Release» بروید: تگ `v1.1` ← عنوان «الوشتاب v1.1» ← ضمیمهٔ `AloShetab-v1.1.apk` و `AloShetab-Windows-v11.zip` ← **Publish**.
   لینک دانلود داخل بخش «دریافت برنامه» اپ خودکار از release می‌خواند.
3. iOS: بستهٔ `app-build/ios-src/` را روی مک باز کنید و طبق `README-fa.md` همان پوشه، ۷ گام Xcode را انجام دهید (برای انتشار رسمی اکانت Apple Developer لازم است؛ مسیر فوری: PWA/Add to Home Screen).

## مرحلهٔ ۶ — کرن شبانه (یادآوری)
`30 21 * * * curl -s "https://www.aloshetab.ir/api/tick?key=<TICK_SECRET>"` — موتور قیمت و ترمینال بازار را زنده نگه می‌دارد.

## ⚠️ امنیت
- کلید امضای APK و رمزها فقط در بستهٔ خصوصی **LockData-v11.zip** است؛ هرگز به مخزن/Release عمومی آپلود نشود.
- فایل `aloshetab-logins.md` همیشه بیرون از مخزن می‌ماند.
