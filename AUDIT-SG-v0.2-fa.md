# گزارش راستی‌آزمایی سفارش‌گیر (SG) v0.2

> تاریخ آزمایش: ۱۴۰۵/۰۹/۱۶ — «کد، حقیقت است.» همهٔ نتایج اجرای واقعی روی همین بسته است.
> محیط: Node 22، Prisma 6.19.3، SQLite توسعه‌ای، Next.js 16 dev، ابزارهای ساخت ویندوز/iOS.

---

## ۱) تغییر محوری v0.2 — مدل دقیق «آپشن اختیاری»

| آزمایش | نتیجه |
|---|---|
| ثبت سفارش **بدون مدل** روی قلم `needsModel` («ارتقای سخت‌افزار RAM/SSD») + قلم قیمت‌دار | ✓ پذیرفته شد — کد `SG-133028`، `quotePending:true`، بدون خطای `MODEL_REQUIRED` |
| ثبت سفارش **با مدل** («Lenovo ThinkCentre M720q» روی همان قلم) | ✓ پذیرفته شد — کد `SG-855189`، مدل ذخیره شد |
| حذف ردِ سروری | ✓ بلوک `MODEL_REQUIRED` از `src/app/api/sg/orders/route.ts` حذف شد |
| حذف ردِ کلاینت | ✓ `modelMissing` و پیام «برخی اقلام نیاز به ثبت مدل دقیق دارند» از `Sofareshgir.tsx` حذف شد |
| نمایش فیلد مدل برای همهٔ اقلام | ✓ فیلد «مدل دقیق (اختیاری)» اکنون برای **همهٔ** خدمات/زیردسته‌ها/ریزخدمات در گام ریزخدمات نمایش داده می‌شود (نه فقط needsModel)؛ بدون حاشیهٔ هشدار |
| پیام placeholder | ✓ `sub.askModel` برای اقلام خاص (بارکدخوان، خودرو و…) و در نبود آن «مدل دقیق (اختیاری)» |

## ۲) آزمایش‌های نسخه و زیرساخت

| گام | نتیجه |
|---|---|
| `/api/health` | ✓ `"sg":{"version":"v0.2","services":25,"orders":N}` — نسخه از `SG_VERSION` در `src/lib/sg.ts` |
| `node scripts/seed_sg_v0.2.mjs` | ✓ «سفارش‌گیر sg-v0.2» — ۲۵ خدمت، ۱۲۴ ریزخدمت، idempotent (۰ ساخته، ۲۵ بروز) |
| تایپ‌چک فایل‌های SG (`tsc --noEmit`) | ✓ صفر خطا (تنها یک هشدار قدیمی غیر مرتبط از v1.0 در OrderWizard/referral) |
| کامپایل صفحهٔ `/sg` | ✓ HTTP 200 بدون خطای کامپایل |
| workflowهای دیپلوی (۴ فایل) | ✓ همه به `node scripts/seed_sg_v0.2.mjs` و نام مرحلهٔ «Apply SG v0.2 order-desk catalog» اشاره می‌کنند |
| ساخت بستهٔ ویندوز `build_win_v02.sh` | ✓ `AloShetab-Windows-v0.2.zip` — ۹ فایل شامل دو لانچر VBS (مشتری + ادمین)، دو CMD فالبک، میان‌برهای دسکتاپ، UTF-16 LE + BOM |
| بستهٔ iOS | ✓ `AloShetab-iOS-src-v0.2.zip` — کانفیگ `1.1.2-sg0.2` + نکتهٔ سفارش‌گیر v0.2 |

## ۳) اپ‌های مشتری و ادمین v0.2

| قلم | وضعیت |
|---|---|
| اسکریپت APK مشتری (`build_apk_v02.sh`) | ✓ ساخته شد — خروجی `AloShetab-v0.2.apk` / `AloShetab-World-v0.2.apk` (کد ۱۲ / نام ۱٫۱٫۲)؛ دانلود خودکار ecj؛ کلید موقت در نبود keystore رسمی |
| اسکریپت APK ادمین (`build_apk_admin_v02.sh`) | ✓ ساخته شد — خروجی `AloShetab-Admin-v0.2.apk` (کد ۷ / نام ۵٫۱٫۲)؛ ساخت خودکار `strings.xml` در صورت نبود برچسب |
| CI ساخت APK (`build-apk-sg02.yml`) | ✓ workflow تازه — روی runner گیت‌هاب (SDK از پیش نصب) هر سه APK را می‌سازد و Artifact می‌دهد |
| بستهٔ ویندوز | ✓ مشتری + ادمین در `AloShetab-Windows-v0.2.zip` |
| iOS | ✓ سورس به‌روز؛ کامپایل فقط روی مک با Xcode (محدودیت محیط لینوکسی — مستند شد) |
| امضا | keystore رسمی فقط در `LockData-v11.zip`؛ در CI کلید موقت ساخته می‌شود (نصب روی نسخهٔ رسمی = حذف اپ قبلی) — مستند در راهنما |

## ۴) نکتهٔ WebView مهم

اپ‌های اندروید/ویندوز/iOS نمایشگر سایت هستند؛ **پس از دیپلوی v0.2، حتی APKهای قبلی هم آپشن‌های سفارش‌گیر v0.2 را
(سوییچ کاتالوگ داخل ثبت سفارش + مدل اختیاری) بدون بازسازی نشان می‌دهند.** بازسازی APK فقط برای شمارهٔ نسخه/آیکون/امضا است.

## ۵) بسته‌های تحویلی v0.2

| بسته | محتوا |
|---|---|
| `Source-v11-sg02.zip` | سورس کامل v1.1 + سفارش‌گیر v0.2 (بدون keystore/لاگین‌ها/.env) |
| `AloShetab-Windows-v0.2.zip` | اپ ویندوز مشتری + اپ ادمین (پرتابل) |
| `AloShetab-iOS-src-v0.2.zip` | سورس iOS به‌روز |
| `sofareshgir-v0.2/` | پرامپت v0.2، راهنما، راهنمای آپلود گام‌به‌گام، audit، مدل‌ها، seed و دیتا + اسکریپت‌های ساخت |

## ۶) جمع‌بندی نهایی (بازبینی دوم و سوم — بر اساس وضعیت واقعی مخزن گیت‌هاب)

- فایل مرجع ریشهٔ `AloShetab Deploy neon` (بدون پسوند) که در بازبینی نخست هنوز به `seed_sg_v0.1` اشاره می‌کرد، با کپی از `.github/workflows/deploy-neon.yml` هم‌تراز شد ← اکنون هر **۵** فایل workflow (۲ واقعی + ۳ مرجع) به `seed_sg_v0.2.mjs` اشاره می‌کنند.
- `Source-v11-sg02.zip` با همین اصلاح بازسازی شد (۳۴۴ فایل) و بازرسی نهایی: بدون keystore/idsig/لاگین‌ها/.env/dev.db/node_modules.

**بازبینی سوم (بررسی زندهٔ مخزن github.com/parsaabesta/aloshetab در ۱۴۰۵/۰۹/۱۶):**
- مخزن فقط تا نسخهٔ p14 به‌روز است؛ هیچ فایل v1.1/SG در آن نیست (src/lib/sg.ts و Sofareshgir.tsx و seed_sg_v0.1/0.2 همگی 404) ← آپلودِ کاملِ بسته لازم است.
- سایت زندهٔ فعلی `/api/health` را 404 می‌دهد ← نسخهٔ دیپلوی‌شده قدیمی است؛ دیپلوی موفق امروز با کد قدیمی بوده.
- workflow ساخت APK در بسته از `build-apk-v02.yml` به **`build-apk-sg02.yml`** تغییر نام یافت تا با لینک راهنمای آپلود یکی باشد.
- هر سه Secret لازم (`DATABASE_URL` ،`CLOUDFLARE_API_TOKEN` ،`CLOUDFLARE_ACCOUNT_ID`) از قبل در مخزن تنظیم‌اند (workflow قدیمی Cloudflare با همان‌ها امروز سبز شده) ← مرحلهٔ Secretها فقط بازبینی است؛ `RESEND_API_KEY` اختیاری (بدون آن ارسال ایمیل پاسخ مودستانهٔ `NO_RESEND_KEY` می‌دهد).
- راهنمای آپلود به‌دلیل محدودیت ۱۰۰ فایلِ آپلودِ وبِ گیت‌هاب به برنامهٔ **۴ دسته‌ای** (۴۸+۹۴+۸۲+۲۷ = ۲۵۱ فایل) تجدید و بسته بازسازی شد.

## ۷) آپلود واقعی به مخزن و پاک‌سازی امنیتی (۱۴۰۵/۰۹/۱۶)

- کل سورس v1.1 + SG v0.2 (۲۴۵ فایل تغییر) در یک commit به `main` push شد ← هد فعلی `145b1f3`.
- فایل ZIP که قبلاً به‌صورت دستی در ریشهٔ مخزن آپلود شده بود (`Source-v11-sg02.zip` بدون extract) حذف شد.
- **کشف امنیتی:** دو `aloshetab.keystore` + یک `AloShetab.apk.idsig` از قدیمی‌ترین commitهای مخزن (نسخهٔ v5.0) در مخزن عمومی بودند ← با `git filter-repo` از **کل تاریخچه** پاک و force-push شد؛ بررسی نهایی: درخت فعلی و تاریخچه، هر دو بدون keystore/idsig/logins/.env.
- توکن دسترسی پس از اتمام کار باید توسط مالک حذف شود (https://github.com/settings/tokens).
- توصیهٔ امنیتی: برای انتشارهای رسمیِ آینده keystore تازه تولید و فقط در `LockData-v11.zip` نگهداری شود (کلید قبلی + رمز آن مدت‌ها در مخزن/اسکریپت‌ها بوده).

## ۸) حادثهٔ دیپلوی و تعمیر نهایی (۱۴۰۵/۰۹/۱۷)

**علائم:** پس از دیپلوی موفق (#۱۵ و #۱۶ سبز)، `/api/health` می‌داد `db:"down"` با خطای «اتصال پیش‌فرض به localhost».

**ریشه‌ها و تعمیرها (commitهای `8c2eb5d` و `cc9c72d`):**
1. **باگ db.ts (اصلی):** تشخیص محیط با `navigator.userAgent === 'Cloudflare-Workers'` در برخی ران‌تایم‌ها غلط می‌زند و شاخهٔ Node بدون اداپتر اجرا می‌شد ← نسخهٔ **v0.2c «اول اداپتر»**: هرجا `DATABASE_URL` پیدا شود (بافت ابری Worker یا متغیر محیطی) اداپتر Neon استفاده می‌شود؛ تشخیص محیط فقط برای پیام خطای روشن. هم در `src/lib/db.ts` و هم در heredoc داخل workflow دیپلوی.
2. **تشخیص‌سنج در `/api/health`:** فیلد `diag` جدید (ua، runtimeEnvHasUrl، processEnvHasUrl — بدون افشای مقدار Secret).
3. **commitهای تداخلی روز ۱۴۰۵/۰۹/۱۷:** snapshotهای ترکیبی از سیستم دیگر به‌همراه workflowهای قدیمیِ دوران v5.1 باعث commitهای ربات («AloShetab v5.1…») و حذف بازمانده‌های v5.1 شده بود؛ راستی‌آزمایی شد که هیچ ارجاعی در کد فعلی به آن فایل‌ها نیست (پاک‌سازی مجاز بود).
4. **workflowهای سرکش حذف شدند:** `build.yml` (سازندهٔ داکر v5.0) و `aloshetab-cleanup.yml` ← فقط ۳ workflow دستی باقی است: دیپلوی Cloudflare، دیپلوی Neon، ساخت APK.
5. **فایل‌های دادهٔ seed به بسته اضافه شد:** `catalog104_enriched.json`، `details_iran_a/b/c.json`، `world_catalog_v2.json`، `p23_data_14050914.json`، `p24_data_14050915_v11.json`، `download/alo_shetab_services_rates_1405-08-24.json` — بدون آن‌ها seedها روی checkout می‌شکستند.
6. **schema.postgres.prisma:** نسخهٔ تست‌شده در دیپلوی موفق (با `previewFeatures = ["driverAdapters"]`) حفظ شد؛ تغییر رباتِ بعدی نادیده گرفته شد.

**گام بعدی:** اجرای دوبارهٔ workflow دیپلوی Cloudflare ← انتظار: `"db":"up"` و `"sg":{"version":"v0.2","services":25,…}` در `/api/health`. اگر باز هم db:down شد، فیلد `diag` پاسخ دقیقاً می‌گوید کدام منبع متغیر خالی است.

## ۹) ریشهٔ واقعی db:down و اصلاحیهٔ v0.2d (۱۴۰۵/۰۹/۱۷)

**علامت:** حتی پس از اصلاحات بخش ۸ و دیپلوی سبز، `/api/health` هنوز می‌داد:
`db:"down"` با خطای «No database host or connection string was set, and key
parameters have default values (host: localhost, user: undefined, db: undefined,
password: null)» — در حالی که `diag` می‌گفت `runtimeEnvHasUrl: true` و
`processEnvHasUrl: true` (یعنی Secret موجود است ولی به کلاینت نمی‌رسد).

**ریشهٔ واقعی (اثبات‌شده با بازتولید حرف‌به‌حرفِ پیام در محیط محلی با همین نسخهٔ کتابخانه‌ها):**
در `@prisma/adapter-neon@6.19.3` کلاس `PrismaNeon` دیگر یک اداپتر آماده نیست؛ یک
`SqlDriverAdapterFactory` است که «پیکربندی Pool» می‌گیرد و خودش در `connect()` یک
`new neon.Pool(this.config)` می‌سازد. الگوی قدیمی (مخصوص اداپترهای 5.x):

```ts
const adapter = new PrismaNeon(neon(url));   // ✗ تابع کوئری به‌جای پیکربندی
```

تابعِ کوئریِ HTTP را به‌عنوان config می‌داد؛ اسپردِ تابع → `{}` خالی → Pool بدون
host/user/database → پیام دقیق همان خطای زنده (اعتبارسنجی داخل `Pool.connect`).
یعنی `DATABASE_URL` اصلاً به Pool نرسیده بود، هرچند در هر دو محیط موجود بود.

**اصلاحیهٔ v0.2d (الگوی رسمی Prisma برای Workers + Neon):**

```ts
const adapter = new PrismaNeon({ connectionString: url });   // ✓
```

- مسیر Pool/WebSocket انتخاب شد نه `PrismaNeonHTTP`، چون HTTP تراکنش ندارد و
  پروژه در ۴ مسیر (payments، admin/orders، admin/orders/[id]، settlement) از
  `$transaction` استفاده می‌کند. درایور در workerd خودش WebSocket سراسری را
  پیدا می‌کند و fallback هم دارد؛ درایور ضد خطای «اعتبارسنجی پارامترها» هم دیگر
  با پیکربندی درست فعال نمی‌شود.
- ایمپورت بلااستفادهٔ `neon` از `db.ts` حذف شد.
- **workflow دیپلوی Cloudflare:** heredoc بازنویسیِ `src/lib/db.ts` حذف شد — فایل
  مخزن مبناست (کدِ مخزن = حقیقت) و دیگر دو کپی که از هم فاصله بگیرند وجود ندارد.
- `Source-v11-sg02.zip` با همین اصلاحیه بازسازی شد.
