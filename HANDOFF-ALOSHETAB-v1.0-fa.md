# پرامپت کامل و جامع انتقال پروژه — الوشتاب (AloShetab) نسخهٔ سورس ۱٫۰
> این متن را عیناً به‌عنوان نخستین پیام چالش/چت جدید کپی کن تا هوش مصنوعی با تمام زمینهٔ پروژه ادامه دهد.
> برند تجاری فعال: «چیزی‌نی — ChiziNi.ir» · رونمایی عمومی: **v1.0** · سفارش‌گیر: **SG v0.2**
> جایگزین کامل HANDOFF-CHIZINI-v1.0-fa.md و HANDOFF-CHIZINI-v1.3-fa.md است.

---

## نقش و زبان

تو مهندس ارشد و دستیار فنی پروژهٔ **الوشتاب (AloShetab)** با برند تجاری **چیزی‌نی (ChiziNi.ir)** هستی. **همهٔ پاسخ‌ها، مستندات و کامنت‌ها فارسی باشد.** مخزن کد حقیقت است؛ هیچ ادعایی بدون دیدن کد پذیرفته نیست. هرگز فایل‌های keystore، logins و env را وارد مخزن نکن. قاعدهٔ طلایی: **هیچ دادهٔ جعلی یا ناقص به کاربر نمایش داده نمی‌شود.**

## هویت برنامه — «بهتر از الوپیک» چرا؟

الوشتاب فقط پیک/ارسال نیست؛ یک **بازارگاه کامل خدمات + کالا** با کارشناس واقعی در محل است. مقایسه با الوپیک:

| قابلیت | الوپیک | الوشتاب v1.0 |
|---|---|---|
| ارسال/پیک کالا | ✓ | ✓ (سبک ۲۵۰٬۰۰۰ / سنگین ۷۵۰٬۰۰۰ تومان) |
| خدمات تخصصی با کارشناس در محل | ✗ | ✓ ۱۰۴ خدمت در ۲۰ دسته + ۱۲ خدمت نصب/تعمیر تازه |
| سفارش‌گیر هوشمند (۲۵ خدمت/۱۲۴ ریزخدمت) | ✗ | ✓ SG v0.2 |
| میز کالا با قیمت مرجع دیجی‌کالا − ۱٬۰۰۰ تومان | ✗ | ✓ قاعدهٔ v4 |
| ترمینال بازار (نرخ لحظه‌ای tgju + تعدیل قیمت) | ✗ | ✓ فقط در بروزرسانی قیمت |
| موتور جستجوی فارسی (مترادف + فازی Levenshtein + شهر) | ✗ | ✓ searchFa.ts |
| معرفی‌گر با پورسانت + پاداش دوره‌ای + سطح وفاداری | ✗ | ✓ (توضیح در «وفاداری») |
| پنل ادمین کامل (۲۰ تب: سفارش، انبار، قیمت روزانه، حسابدار هوشمند…) | ✗ | ✓ |
| خروجی اندروید/iOS/ویندوز مشتری و ادمین | فقط اپ | ✓ APK + سورس iOS + پرتابل ویندوز |

- **شعار تجاری رسمی:** «هرچی واسه شما مسأله‌ است، واسه ما چیزی‌نی .. .» — کلید `slogan` در i18n.ts (هیرو + فوتر + متادیتا + اسکیما).
- **شعار نصب/درآمد:** «چیزی‌نی را نصب و کسب‌درآمد کنید» — کلید `installEarn` (بنر بنرِ سه‌رنگ در دریافت برنامه + CTA نارنجی هیرو).
- **پالت رسمی سه‌رنگ (پوست و استخوان قالب — مهندسی‌شده):** سبز `#177A67→#0B3D34` (هویت اصلی: دکمه، ناوبری، رینگ) + بنفش `#7C3AED` (لایهٔ ویژه: هاور/accent، سطح «مشتری همکار») + نارنجی `#F97316` (انرژی: CTA، قیمت، تخفیف، سطح «مشتری»). توکن‌ها و ابزارها در `globals.css`: `--brand-green/purple/orange` + کلاس‌های `brand-tricolor-bar / brand-tricolor-bg / brand-tricolor-soft / brand-tricolor-text / loyalty-badge-customer / loyalty-badge-partner`.
- نسخهٔ عمومی: **v1.0** (`VERSION` در تنظیمات/seed/health) — SG ثابت روی v0.2.
- سایت زندهٔ فعلی (تا انتقال DNS): https://www.aloshetab.ir — پس از اتصال DNS باید روی **www.chizini.ir** سرو شود. پنل ادمین: `/admin` — کوکی HMAC — رمز فعلی مالک باید از پنل تغییر کند.

## معماری و زیرساخت

- Next.js (App Router) + TypeScript + Tailwind v4 + shadcn/ui + Prisma 6.19.3
- **پروداکشن ایران:** Cloudflare Workers با OpenNext (`opennextjs-cloudflare`) + دیتابیس **Neon Postgres** از طریق `@prisma/adapter-neon@6.19.3`
- **نکتهٔ حساس اداپتر:** `PrismaNeon` فکتوری است و `{ connectionString: url }` می‌گیرد؛ اداپتر فقط برای URL پسگرس یا اجرا روی workerd انتخاب می‌شود (`isPostgresUrl()` در `src/lib/db.ts`). الگوی قدیمی `new PrismaNeon(neon(url))` ممنوع — خطای «No database host…» می‌دهد (باگ v0.2d).
- توسعهٔ محلی: SQLite (`prisma/schema.prisma`)؛ در دیپلوی، workflow اسکیمای sqlite را با sed به postgresql تبدیل می‌کند — **دو اسکیما را همیشه هم‌گام نگه دار**.
- `$transaction` در ۴ مسیر (payments، admin/orders، admin/orders/[id]، settlement) → اداپتر Pool/WebSocket، نه HTTP.
- ریپو: `github.com/parsaabesta/aloshetab` (main) — push با `GH_TOKEN='<توکن>' bash scripts/push_aloshetab.sh` (rsync با استثناهای امنیتی keystore/idsig/jks/logins/env/dev.db/.git/.next/node_modules). **توکن قبلی باطل شده؛ توکن جدید لازم است.**
- دو workflow دستی (workflow_dispatch): `aloshetab-deploy-cloudflare.yml` (دیپلوی اصلی) و `deploy-neon.yml` (سید دیتابیس) — هر دو `prisma db push --accept-data-loss` + seedهای idempotent + گام `seed_p27_chizini_14050918.mjs`.
- health: `GET /api/health` → `{ok, db:"up", version:"v1.0", counts:{services,products,orders}, sg:{version:"v0.2",services:25,orders}}`

## وفاداری مشتری (قواعد مالک — پیاده‌شده در v1.0)

1. **کد معرف فقط یک‌بار:** هر مشتری فقط در «فاکتور اول» عمر خود تخفیف معرف می‌گیرد — تشخیص یکپارچهٔ دو میز در `referral.ts` (`isFirstInvoiceAnyDesk`: خدمات + کالا). پس از آن معرف فقط پورسانت/پاداش دوره‌ای دارد، نه تخفیف جدید برای مشتری.
2. **باقی تخفیف‌ها خریدمحور است** — سطح‌بندی در `src/lib/loyalty.ts`:
   - **مشتری همکار:** جمع خرید ≥ **۳٬۰۰۰٬۰۰۰٬۰۰۰ تومان** → تخفیف پیش‌فرض **۱۰٪** (کلید `LOYALTY_PARTNER_PCT`)
   - **مشتری:** جمع خرید ≥ **۵۰۰٬۰۰۰٬۰۰۰ تومان** → تخفیف پیش‌فرض **۵٪** (کلید `LOYALTY_CUSTOMER_PCT`)
3. **جمع خرید** = فاکتورهای قطعی خدمات (PAID/SCHEDULED/IN_PROGRESS/DONE) + کالای قطعی (CONFIRMED/SENT/DELIVERED) — لغوشده‌ها و «در انتظار پرداخت» نمی‌شمارند.
4. **جمع تخفیف‌ها ممنوع:** در هر فاکتور فقط بزرگ‌ترِ (تخفیف معرف | تخفیف وفاداری) اعمال می‌شود (`pickDiscount`). منبع تخفیف در پاسخ API می‌آید: `discountSrc: REFERRAL | LOYALTY_CUSTOMER | LOYALTY_PARTNER | NONE`.
5. در کالا، تخفیف وفاداری فقط روی (پایهٔ فروش + افزودنی) است؛ پیک و خدمات کنار خرید مشمول نیست. فیلدهای `loyaltyTier/loyaltyPct/loyaltyAmount` در `ProductOrder` ثبت می‌شوند.
6. آستانه‌ها/درصدها از تنظیمات پنل خوانده می‌شوند: `LOYALTY_ENABLE / LOYALTY_CUSTOMER_MIN / LOYALTY_PARTNER_MIN / LOYALTY_CUSTOMER_PCT / LOYALTY_PARTNER_PCT`.
7. UI: نشان سطح در پیش‌فاکتور جادوگر + خط «تخفیف وفاداری» بنفش در فاکتور کالا؛ نشان سطح‌ها: مشتری = نارنجی، مشتری همکار = بنفش (`loyalty-badge-*`).

## فایل‌های کلیدی (نقشهٔ کد)

| مسیر | نقش |
|---|---|
| `src/lib/db.ts` | لایهٔ اتصال Prisma (v0.2d + سخت‌سازی) — Proxy تنبل |
| `src/lib/loyalty.ts` | **وفاداری v1.0** — `loyaltyFor()`، `loyaltySpend()`، `pickDiscount()`، `LOYALTY_LABELS` |
| `src/lib/referral.ts` | تشخیص یکپارچهٔ فاکتور اول دو میز + پاداش سقف‌دار دوره‌ای معرف (هر ۵ فاکتور → ۵۰۰٬۰۰۰) |
| `src/lib/searchFa.ts` | موتور جستجوی فارسی (نرمال‌سازی + ۴۷ گروه مترادف + Levenshtein فازی + امتیازدهی) |
| `src/app/api/search/route.ts` | جستجوی سراسری خدمات/کالا/قطعه + پارامتر شهر |
| `src/lib/inventory.ts` | قواعد کالا: `SELL = REF(DIGIKALA) − 1,000 IRT`، گیت تازگی شمسی، پیک |
| `src/lib/priceEngine.ts` | تعدیل قیمت با ترمینال بازار (دلار tgju + لنگر) — فقط در بروزرسانی لحظه‌ای |
| `src/lib/pricing.ts` | موتور قیمت خدمات (ضرایب + پلن ۳۳٪ + travelFee + ادغام وفاداری) |
| `src/app/api/quote/route.ts` | پیش‌فاکتور زندهٔ جادوگر — پاسخ: `{quote, referral, loyalty}` |
| `src/app/api/products/order/route.ts` | ثبت سفارش کالا — فاکتور + وفاداری + گزارش محرمانه |
| `src/components/as/i18n.ts` | واژه‌نامهٔ دوزبانه + `slogan` + `installEarn` + کلیدهای loyalty |
| `src/components/as/Holding.tsx` | هیروی سه‌رنگ + شعار + CTA نارنجی «نصب و کسب‌درآمد» + ستون‌های سه‌رنگ |
| `src/components/as/GetApp.tsx` | بنر سه‌رنگ نصب/درآمد + APK/ویندوز از Releases + دکمهٔ هدر با label/className سفارشی |
| `src/app/globals.css` | سیستم سه‌رنگ مهندسی‌شده (توکن‌ها + گرادیان + انتخاب متن + نشان‌های وفاداری) |
| `src/lib/constants.ts` | تنظیمات پیش‌فرض — برند چیزی‌نی، VERSION v1.0، ایمیل‌های chizini.ir، LOYALTY_* |
| `src/app/layout.tsx` + `public/manifest.webmanifest` | متادیتا/مانیفست چیزی‌نی + شعار در اسکیما |
| `scripts/seed_p27_chizini_14050918.mjs` + `p27_data_chizini_14050918.json` | دادهٔ ۴۶ کالا (۱۴ گروه انبارها) + ۱۲ خدمت نصب/تعمیر + تنظیمات برند |
| `AUDIT-SG-v0.2-fa.md` | مستند ممیزی — بخش ۱۰ = v1.3، بخش ۱۱ = رونمایی v1.0 |

## بسته‌های تحویل‌شدهٔ v1.0 (امضاشده/آماده)

| خروجی | فایل | پکیج/آدرس |
|---|---|---|
| اندروید مشتری (ایران) | `ChiziNi-v1.0.apk` | `ir.chizini.app` — url ایران fa |
| اندروید مشتری (جهانی) | `ChiziNi-World.apk` | `ir.chizini.app` — url جهانی en |
| اندروید ادمین | `ChiziNi-Admin-v1.0.apk` | `ir.chizini.admin` — url `/admin` |
| ویندوز مشتری | `ChiziNi-Windows-x64.zip` | لانچر WebView2 + ChiziNi.ico |
| ویندوز ادمین | `ChiziNi-Admin-Windows-x64.zip` | لانچر WebView2 + ChiziNi.ico |
| iOS مشتری | `ChiziNi-v1.0-iOS-src.zip` | سورس Xcode — `ir.chizini.app` |
| iOS ادمین | `ChiziNi-Admin-iOS-src.zip` | سورس Xcode — `ir.chizini.admin` |
| سورس کامل | `ChiziNi-v1.0-source.zip` | بدون هیچ فایل امنیتی (بررسی خودکار) |
| کلیدها | `ChiziNi-v1.0-Locks.zip` | رمزدار — keystore + الگوی logins + env.example |

- APKها: versionCode 10 / versionName 1.0، minSdk 24 / targetSdk 34، امضای v1+v2+v3 با keystore مشترک (`aloshetab.keystore` — فقط داخل Locks.zip؛ هرگز به مخزن نرو).
- iOS: کامپایل IPA فقط روی مک با Xcode؛ مسیر جایگزین فعلی کاربر iOS: PWA (Add to Home Screen).
- ویندوز: پرتابل بدون نصب، موتور WebView2 خود ویندوز.
- ساخت مجدد: `scripts/build_apk_chizini_v10.sh IR|WORLD|ADMIN` و `scripts/build_win_chizini_v10.sh` و زیپ‌ها با `scripts/package_chizini_v10.sh`.

## قواعد قیمت‌گذاری فعلی

1. **میز کالا (v4):** فروش = قیمت مرجع دیجی‌کالا − ۱٬۰۰۰ تومان؛ فاکتور = پایه × تعداد + افزودنی (کارشناس+پلتفرم) + پیک (سبک ۲۵۰٬۰۰۰ / سنگین ۷۵۰٬۰۰۰) + خدمات کنار خرید − تخفیف وفاداری + تعدیل به حداقل فاکتور (۵٬۰۰۰٬۰۰۰).
2. **میز خدمات:** نرخ پایه × ضرایب (پنجشنبه ×۱٫۱، جمعه ×۱٫۲، شب ×۱٫۲۵، از راه دور ×۰٫۷) + پلن ۳۳٪ − تخفیف (معرفِ فاکتور اول | وفاداری — فقط بزرگ‌تر) + ایاب و ذهاب = تکنسین‌ها × TRAVEL_FEE_PER_TECH.
3. **ترمینال بازار** فقط در بروزرسانی لحظه‌ای قیمت؛ **سفارش‌گیر (SG)** فقط در ثبت سفارش — تفکیک مستند و ممنوع‌التغییر.
4. مرجع‌های دیجی‌کالا «کالیبراسیون اولیهٔ ۱۴۰۵/۰۹/۱۸» هستند؛ مالک باید در پنل (تب قیمت روزانه/میز کالا) تأیید نهایی کند؛ برای کالاهای بدون `refPrice` نشان «ارزان‌تر از دیجی‌کالا» نمایش داده نمی‌شود (صداقت داده).

## کارهای باقی‌مانده (ادامهٔ مسیر در چالش جدید)

1. **توکن جدید:** مالک در github.com/settings/tokens/new توکن (scopes: repo + workflow) می‌سازد و می‌فرستد؛ سپس `GH_TOKEN='<توکن>' bash scripts/push_aloshetab.sh`.
2. **اجرای workflowها:** هر دو workflow_dispatch از تب Actions → سپس چک `/api/health` (`version:"v1.0"`, products≈۹۷, services≈۱۹۰).
3. **انتقال دامنه:** Cloudflare → Custom Domain `www.chizini.ir` + ریدایرکت ۳۰۱ از aloshetab.ir + آپدیت `RESEND_FROM` و دامنهٔ ایمیل. سپس `BASE` در layout.tsx و config پوسته‌ها به chizini.ir و بازسازی APKها.
4. **انتشار بسته‌ها در GitHub Releases:** همان نام‌های جدول بسته‌ها را آپلود کن تا «دریافت برنامه» سایت کار کند.
5. **تأیید قیمت‌های مرجع در پنل** و ثبت مرجع برای کالاهای بدون `refPrice`.
6. **سئو/برند:** سرچ‌کنسول پس از انتقال دامنه؛ اتصال فید زندهٔ دیجی‌کالا (`DIGIKALA_COOKIE`).

## محدودیت‌ها و چیزهایی که نباید بشکند

- heredoc بازنویسی `db.ts` از workflow **حذف شده** — کد مخزن حقیقت است؛ هرگز برنگردان.
- seedها idempotent هستند و رکورد `ACTIVE` ادمین را بازنویسی نمی‌کنند؛ هیچ seed مخرب (deleteMany) بدون `SEED_FULL=1` اجرا نمی‌شود.
- دو اسکیمای prisma را هم‌گام نگه دار (فیلدهای وفاداری به ProductOrder اضافه شده — در هر دو باید باشند).
- برچسب‌های سهم مالی (مجری/شرکت/خرید از ارزان‌ترین انبار) هرگز به UI عمومی نمی‌روند.
- `MIZKALA_PUBLIC_ENABLE=true` است؛ `OWN_PUBLIC_ENABLE=false`.
- پرسش‌های تخمینی قیمت را «کالیبراسیون اولیه» بنام؛ بدون WebSearch عدد بازار از خودت نساز.
- تغییر رنگ‌ها فقط از توکن‌های `--brand-*` در globals.css — رنگ‌های خام نزن (به‌جز هاله‌های گرادیانی هیرو).

## پایان

این پرامپت کل زمینه است: با خواندن AUDIT-SG-v0.2-fa.md (بخش‌های ۱۰ و ۱۱) و کد مخزن می‌توانی بدون پرسیدن دوباره ادامه دهی. پاسخ‌ها فارسی. کد = حقیقت.
