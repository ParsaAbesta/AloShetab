# گزارش ممیزی و بازسازی بستهٔ انتشار — پیام ۲۷ (۱۴۰۵/۰۹/۱۵)

> بررسی دقیق `aloshetab-v10-release.zip` (SHA-256: `d0cfe78e…5ac645`، ۱۳۴ فایل) خلاف ادعای README («این بسته همه‌چیز است») نشان داد که بسته یک **روی‌گذاری ناقص** است، نه کل کد. طبق قانون پرامپت جامع («کد ملاک است») همهٔ فایل‌های جاافتاده با خواندن کامل کد موجود (حدود ۸ هزار خط) و اسکیما بازسازی شد — **بدون تغییر حتی یک فایل از بستهٔ اصلی** (diff تاییدشده: صفر تغییر).

## ۱) روش کار — هیچ حدسی در کار نبود

- **نقشهٔ import**: همهٔ importهای `src/` استخراج شد → لیست دقیق ماژول‌های جاافتاده.
- **نقشهٔ API**: همهٔ فراخوانی‌های `fetch` و `post` کد موجود استخراج شد → شکل دقیق بدنه/پاسخ هر endpoint از خود مصرف‌کننده (Gateway، Products، Catalog، Holding، Contact، AdminExtra و…) قرائت شد.
- **قالب db.ts**: عیناً از مرحلهٔ «Apply Cloudflare adaptation» داخل `aloshetab-deploy-cloudflare.yml` برداشته شد تا CI و مخزن یکسان بمانند.
- **نسخه‌ها**: دقیقاً همان پین‌های workflow — next 16.4.5، @prisma/adapter-neon 6.19.3، @neondatabase/serverless ^1.2.1، @opennextjs/cloudflare 1.20.18، wrangler ^4.166.0 (وجودشان در رجیستری تست شد).

## ۲) ۶۴ فایل بازسازی‌شده (همه با کامنت «پیام ۲۷»)

**زیرساخت بیلد (۷):** `package.json` · `tsconfig.json` · `postcss.config.mjs` (Tailwind v4 — کلاس‌های `h-4.5/h-42` کد موجود فقط در v4 کار می‌کنند) · `src/app/globals.css` (توکن‌های برند #177A67/#F5B841 + RTL + ltr-num/as-scroll) · `src/app/page.tsx` (روت «/» — اپ مشتری) · `src/lib/utils.ts` · `public/icon.svg` (لوگوی برداری آذرخش+موج برای `/icon.svg` که layout ارجاع می‌دهد)

**کتابخانه‌ها (۸):** `lib/db.ts` · `lib/jalali.ts` (جلالی کامل) · `lib/settings.ts` · `lib/reports.ts` · `lib/adminAuth.ts` (نشست HMAC + بوت‌استریپ مالک با `AloShetab1404`) · `lib/pricing.ts` (ضرایب پنجشنبه/جمعه، ساعت، REMOTE_FACTOR، پلن ۳۳٪، تخفیف معرف، حداقل فاکتور) · `lib/settlement.ts` (پلن ۱۸: ۶۷٪ مهر / شرکت ملی / پورسانت فقط فاکتور اول + پاداش دوره‌ای + تسویهٔ پورسانت کالا) · `lib/inventory.ts` (گیت تازگی، پیک، گرد هزارتومانی، گزارش روزانه، اعمال گزارش)

**کامپوننت‌های UI (۱۶):** ۱۴ کامپوننت shadcn (`button`، `card`، `dialog`، `sheet`، `select`، `tabs`، …) + `toaster` + `hooks/use-toast`

**اپ مشتری (۶):** `OrderWizard` (۵ گام + کد معرف در گام پیش‌فاکتور + درگاه/کارت‌به‌کارت) · `Track` (پیگیری AS-/ASP- + خط زمانی + رضایت ۵+۵ + پرداخت معلق) · `Invest` · `Fund` · `Admin` (پنل کامل با ۱۷ تب) · `icons` (RemoteCorner سفارشی)

**API عمومی (۱۳):** `orders` · `orders/track` · `orders/rate` (=امتیازدهی؛ پیش‌فاکتور روی `quote` — مطابق فهرست پرامپت جامع) · `quote` · `products/order` · `settings` (فقط کلیدهای عمومی؛ **بدون رمز/کارت/کلید** — تست شده) · `search` · `contact` · `detail-requests` · `payments` (init/gateway-confirm/gateway-fail/card-submit) · `qr` (PNG محلی با کتابخانهٔ qrcode) · `fund` · `parts`

**پنل ادمین (۱۴):** `orders` (فهرست + تأیید/رد رسید + تسویه) · `product-orders` (تحویل → تسویهٔ پورسانت) · `referrals` (بدون مبالغ — محرمانه) · `workers` · `settings` (ownerOnly) · `stats` · `inventory` (۷ اکشن) · `warehouses` · `daily-prices` · `invoice-stages` · `coordination` · `audit` (اجرا + فرمان ادامه با قاعدهٔ ۳ ساعت) · `proposals` · `ai`

**غیره:** `package-lock.json` (نصب قطعی همان نسخه‌های تست‌شده) · `.gitignore` تکمیل شد (dev.db، next-env.d.ts، …)

## ۳) آزمون واقعی — نه فقط کامپایل

- `npx esbuild` روی **همهٔ ۱۳۴+۶۴ فایل: صفر خطا**.
- `npm install` + `prisma generate` + `next build` واقعی: **موفق** — ۴۳ مسیر API + ۳ صفحه.
- سرور با SQLite بالا آمد و این چرخه‌ها واقعاً تست شد:
  1. `/api/health` → `db:"up"`، `version:"v1.0"`، شمار خدمات/کالا ✓
  2. seed پیام ۲۳ → ۱۴ خدمت جدید + ۵۱ کالا/محصول ✓
  3. ثبت سفارش خدمات `AS-217401` → پرداخت درگاه (RRN) → پیگیری → وضعیت `PAID` ✓
  4. مبلغ ۱٬۴۹۰٬۰۰۰ → تعدیل به حداقل فاکتور ۵٬۰۰۰٬۰۰۰ ✓ (قاعدهٔ پیام ۱۲)
  5. ورود مالک با بوت‌استریپ `AloShetab1404` → نقش OWNER ✓ | بدون کوکی → 401 ✓
  6. `/api/settings` → **بدون هیچ رمز/کلید/کارت** ✓
  7. سفارش کالا `ASP-474064` با کد معرف → شبا فعال، lead 3-7 ✓
  8. حسابرسی شبانه → ۲ خطا و توقف عملیات → فرمان ادامه توسط مالک ✓
  9. وضعیت DONE → رضایت ۵+۵ → **تسویهٔ پلن ۱۸** ✓
  10. کرن `/api/tick` → tgju واقعی: ۸ نرخ (دلار/یورو/درهم/سکه‌ها) → ترمینال بازار ✓
  11. تحویل کالا → تسویهٔ پورسانت معرف ✓ | گزارش روزانه → idempotent ✓ | دستیار هوشمند (فالبک قاعده‌محور) ✓

## ۴) هشدارها و فرض‌های صریح (طبق قانون «حدس نزن»)

1. **سه warning بستهٔ SDK اختصاصی محیط میزبانی**: این پکیج فقط در محیط میزبانی خاص هست؛ در کد داخل try/catch است و فالبک قاعده‌محور دارد — رفتار نسخه‌های قبلی سایت نیز همین بود.
2. **seedهای قدیمی `seed_v2.mjs` و `seed_p11.mjs`** در بسته نبودند؛ فقط مرحلهٔ اختیاری `SEED_FULL=1` در workflow به آن‌ها اشاره می‌کند (مسیر معمول دیپلوی به آن‌ها نیاز ندارد؛ msg-23 همه‌بار اجرا می‌شود).
3. **مسیر کاربردی `/api/orders/rate` = امتیازدهی** و **`/api/quote` = پیش‌فاکتور** برداشت شد؛ چون واژه‌نامهٔ i18n (rateTitle/…) برای امتیازدهی نوشته شده و پرامپت جامع `quote` را جدا فهرست کرده است.
4. **Tailwind v4** انتخاب شد چون کد موجود از کلاس‌های داینامیک v4 (`h-4.5`, `h-42`) استفاده می‌کند.
5. جزئیات ظاهری پنل ادمین (چیدمان تب‌ها) از کلیدهای i18n موجود بازسازی شد؛ منطق ۱۰۰٪ از قراردادهای AdminExtra.
6. **محرمانگی رعایت شد**: هیچ سهم/پورسانت/قیمت توافقی به APIهای عمومی نمی‌رود؛ `admin/reports` (کد اصلی) مبالغ سهم را در پنل ماسک می‌کند.

## ۵) تحویل و گام بعدی

- **بستهٔ کامل**: `download/aloshetab-v10-release-full.zip` (۲۸۰ مسیر شامل پوشه‌ها، ~۳MB) — این بسته جایگزین ZIP قبلی برای آپلود است؛ آپلود با همان مسیرها روی مخزن، سپس Actions → سلامت → Release طبق چک‌لیست.
- اگر مخزن فعلی همهٔ فایل‌های v5.1 را دارد، ZIP قبلی هم کار می‌کرد؛ اما این بسته حتی روی مخزن نو هم دیپلوی می‌شود (چون package.json/page.tsx/ui و بقیه الان داخلش هست).
- فایل `aloshetab-logins.md` محرمانه باقی است و به مخزن داده نشد.

## ۶) تکمیل نهایی با بستهٔ مرجع v5.1 — ادامهٔ پیام ۲۷ (۱۴۰۵/۰۹/۱۵)

پس از دریافت بستهٔ مرجع `alo_shetab_release_v5.1.zip`، فایل‌های اندروید/پیکربندی که در هیچ‌یک از دو ZIP وجود نداشتند از آن بسته بازیابی و به پروژه اضافه شد — باز هم **بدون تغییر حتی یک فایل از کد v1.0** (بخش وب دست‌نخورده ماند):

**بازیابی از v5.1 (۱۰ مورد):**
- `app-build/android-src/aloshetab.keystore` — کلید امضای رسمی؛ SHA-256 گواهی با APK منتشرشدهٔ v1.0 مو‌به‌مو برابر است (`99:5E:A9:0A:…:A8:C2`) → قابلیت ساخت/امضای APK دوباره کامل شد.
- `app-build/android-src/java/ir/aloshetab/app/MainActivity.java` — پوستهٔ WebView که مانیفست به `.MainActivity` ارجاع می‌دهد.
- `app-build/android-src/res/drawable/splash.xml` — اسپلش برند؛ `styles.xml` به `@drawable/splash` ارجاع می‌داد.
- `app-build/admin-src/aloshetab.keystore` + منابع مانیفست ادمین (`res/mipmap/ic_launcher.png`, `ic_launcher_big.png`).
- `prisma/schema.postgres.prisma` — ۳۴ مدل، provider PostgreSQL + `driverAdapters`؛ دقیقاً همان خروجی مرحلهٔ workflow (برای `vercel.json` و `npm run db:push:pg`).
- `components.json` (پیکربندی shadcn) · `scripts/seed_v2.mjs` و `scripts/seed_p11.mjs` (دو اسکریپت مسیر اختیاری `SEED_FULL=1`).
- آیکون‌های ادمین با **لوگوی رسمی پیام ۲۵** جایگزین شدند (ic_launcher_big == آیکون ۵۱۲ سایت).

**ساخته‌شده (۲ مورد):**
- `DEPLOYMENT.md` — راهنمای استقرار v1.0 (سه مسیر: Cloudflare workflow / Vercel / Node مستقیم + کرن tick + ساخت APK). کامنت `next.config.ts` به همین فایل ارجاع می‌داد.
- `.gitignore` تکمیل شد: `*.keystore` و `*.idsig` مستثنا شدند (کلید امضا نباید به مخزن عمومی برود؛ در ZIP توزیع خصوصی هست).

**عمداً اضافه نشد (علت):**
- `tailwind.config.ts` نسخهٔ ۳ (بسته v1.0 روی Tailwind v4/CSS-first است) · `bun.lock` قدیمی (قفل npm معتبر موجود است) · `eslint.config.mjs` (eslint در وابستگی‌ها نیست).
- ۳۳ کامپوننت اضافی `ui/*`، `lib/accounts.ts`، `hooks/use-mobile.ts`، `public/logo.svg`، مسیرهای API منسوخ v5.1 (`admin/dayrates|parts|pricing|payments|requests|price-requests|detail-requests`، `misc/estimate`، `price-requests`، `api/route.ts`) — هیچ‌کدام در کد v1.0 ایمپورت/fetch نمی‌شوند و برخی به پکیج‌های نصب‌نشده نیاز دارند.
- اسکریپت‌های منسوخ v5.x (`build_apk_v3/v4/v5/v51`، `build_release_*`، `build_win_*`، `android-src/build.sh`، ابزارهای catalog/docx/e2e/smoke/diag) — جایگزین‌شان (`build_apk_v10.sh`، `seed_p23_*`) موجود است.
- `seed104.mjs`، `seed_p13.mjs`، `seed_p14.mjs`، `seed_p14_contacts.mjs` — در هیچ‌یک از دو بسته نیستند و قابل بازیابی نبودند؛ فقط مسیر اختیاری `SEED_FULL=1` به آن‌ها نیاز دارد (در DEPLOYMENT.md صریحاً هشدار داده شد).

**راستی‌آزمایی نهایی (۱۷/۱۷ سبز):** تمام ارجاع‌های `@string/@color/@style/@drawable/@mipmap` در مانیفست مشتری و ادمین حل می‌شوند · ۳۵ ایمپورت `@/` وب کامل · ۴۳ مسیر API همهٔ فراخوانی‌های fetch را پوشش می‌دهند · اسکیمای postgres دقیقاً برابر خروجی workflow · گواهی keystore با APK منتشرشده برابر.

## ۷) نسخهٔ v1.1 (v11) — پیام ۲۷: تکمیل دیتا، قیمت‌گذاری و سه‌پلتفرمی (۱۴۰۵/۰۹/۱۵)

**دادهٔ جدید:** `scripts/p24_data_14050915_v11.json` + `scripts/seed_p24_v11_14050915.mjs` (idempotent، بدون deleteMany):
- ۱۰۴ خدمت کاتالوگ رسمی با نام فارسی هوشمند + دسته/زیرشاخه آچاره (ساخت اگر نبود؛ بروزرسانی نام/توضیح)
- ۸۳۴ زیرشاخهٔ قیمت (ServiceDetail) با تعدیل ارزی مستند +۱٫۲۷٪ (دلار ۲۹۴٬۰۵۰→۲۹۷٬۸۰۰) و upsert بر اساس نام — بدون حذف رکورد
- کارمزدهای عرفی املاک: اجاره ۲۵٪ یک‌ماه، رهن ۱٪، خرید/فروش ۰٫۵٪ (هر طرف) + بازاریابی درصدی «برآورد هوشمند»
- کالاها: تأیید لپ‌تاپ لنوو و کولر تراست با مرجع امروز؛ اصلاح DU8000 (۱۰۷M)، تکسان (۸۰٫۲M)، مانیتور U411 (۲۸M)؛ تاریخ قیمت همهٔ کالاها = ۱۴۰۵/۰۹/۱۵
- تنظیمات: VERSION=v1.1، SUPPORT_EMAIL=info@aloshetab.ir، MIZKALA_OPENED_AT=۱۴۰۵/۰۹/۱۵

**UI هوشمند:** `src/components/as/artwork.tsx` (۳۴ تابلوی SVG برند) — واترمارک همهٔ گام‌های ثبت سفارش خدمات + سفارش کالا + کارت کالاها + پنجرهٔ خدمت کاتالوگ + آیکون ArtTile. واکنش‌گرا، RTL، بدون تصویر سنگین.

**گیت‌ها و برند:** `OWN_PUBLIC_ENABLE=false` (میز محصولات + نمونه‌کارها → صفحهٔ برند‌شدهٔ «به‌زودی»؛ دادهٔ OWN در DB حفظ شد) · میز کالا فعال · ایمیل دامنه‌دار info@aloshetab.ir (حذف Gmail از Contact و DEFAULT_SETTING_VALUES) · اصلاح «ألو شتاب»→«الوشتاب» در میز محصولات

**نسخه‌گذاری v1.1/code 11:** AndroidManifest + `scripts/build_apk_v11.sh` + workflows (seed پیام ۲۷ + VERSION v1.1) + `constants.ts`

**بسته‌های جدید:** `scripts/build_win_v11.sh` → `download/AloShetab-Windows-v11.zip` (پرتابل WebView2/Edge + آیکون ICO ساخته‌شده از لوگوی ۵۱۲) · `app-build/ios-src/` (SwiftUI/WKWebView + config.json + آیکون ۱۰۲۴ + راهنمای Xcode) · `UPLOAD-GUIDE-v11.md` (آپلود/Actions با لینک مستقیم) · `README-v11-fa.md`

**امنیت:** keystoreها فقط در `LockData-v11.zip` (با رمز) — از ZIP سورس حذف؛ قاعدهٔ gitignore روی keystore برداشته شد تا فایل‌ها در محیط کار حذف نشوند (بازچرخانی محیط فایل‌های gitignore-شده را می‌اندازد — درس این نوبت).
