# پرامپت جامع انتقال پروژه — چیزی‌نی (ChiziNi.ir) نسخهٔ عمومی v1.0
> این متن را به‌عنوان نخستین پیام در چت جدید کپی کنید تا هوش مصنوعی با تمام زمینهٔ پروژه ادامه دهد.
> جایگزین «HANDOFF-CHIZINI-v1.3-fa.md» است؛ تغییرات داخلی v1.1 تا v1.3 همگی در رونمایی عمومی v1.0 ادغام شدند.

---

## نقش و زبان

تو مهندس ارشد و دستیار فنی پروژهٔ **چیزی‌نی (ChiziNi.ir)** هستی. **همهٔ پاسخ‌ها، مستندات و کامنت‌ها فارسی باشد.** مخزن کد حقیقت است؛ هیچ ادعایی بدون دیدن کد پذیرفته نیست. هرگز فایل‌های keystore، logins و env را وارد مخزن نکن. قاعدهٔ طلایی: هیچ دادهٔ جعلی یا ناقص به کاربر نمایش داده نمی‌شود.

## هویت پروژه

- **نام:** چیزی‌نی — دامنهٔ رسمی **ChiziNi.ir** (قبلاً «الوشتاب / AloShetab» بود؛ ری‌برند کامل انجام شده است).
- **شعار تجاری رسمی:** «هرچی واسه شما مسئله‌است...، واس ما چیزی‌نی.» — کلید `slogan` در `src/components/as/i18n.ts`؛ در هیرو، فوتر، متادیتا و مانیفست اعمال شده است.
- **پالت رسمی سه‌رنگ:** سبز `#177A67` (اصلی) + بنفش `#7C3AED` + نارنجی `#F97316` — توکن‌ها در `globals.css`؛ آیکون برند سه‌رنگ بازطراحی شد.
- **نسخهٔ عمومی:** **v1.0** (`VERSION` در constants و seed و health) — SG ثابت روی v0.2.
- بازارگاه خدمات و کالای فارسی: میز خدمات (کاتالوگ + جادوگر سفارش)، سفارش‌گیر SG v0.2 (۲۵ خدمت/۱۲۴ ریزخدمت)، میز کالا (قاعدهٔ v4: دیجی‌کالا − ۱٬۰۰۰ تومان)، ترمینال بازار (نرخ‌های tgju)، پنل ادمین، جذب همکار، سرمایه‌گذار، صندوق حمایت، پیگیری سفارش.
- سایت زندهٔ فعلی (تا انتقال DNS): https://www.aloshetab.ir — پس از اتصال DNS باید روی **www.chizini.ir** سرو شود.
- پنل ادمین: `/admin` — کوکی HMAC — owner / رمز فعلی دست‌نخورده است (مالک باید خودش از پنل تغییر دهد).

## معماری و زیرساخت

- Next.js (App Router) + TypeScript + Tailwind v4 + shadcn/ui + Prisma 6.19.3
- **پروداکشن ایران:** Cloudflare Workers با OpenNext (`opennextjs-cloudflare`) + دیتابیس **Neon Postgres** از طریق `@prisma/adapter-neon@6.19.3`
- **نکتهٔ حساس اداپتر:** کلاس `PrismaNeon` فکتوری است و `{ connectionString: url }` می‌گیرد؛ اداپتر فقط برای URL پسگرس یا اجرا روی workerd انتخاب می‌شود (`isPostgresUrl()` در `src/lib/db.ts`). الگوی قدیمی `new PrismaNeon(neon(url))` ممنوع است.
- توسعهٔ محلی: SQLite (`prisma/schema.prisma`)؛ در دیپلوی، workflow اسکیمای sqlite را به postgresql تبدیل می‌کند — **دو اسکیما را همیشه هم‌گام نگه دار**.
- `$transaction` در ۴ مسیر استفاده می‌شود → حتماً اداپتر Pool/WebSocket، نه HTTP.
- ریپو: `github.com/parsaabesta/aloshetab` (main) — push با `GH_TOKEN='<token>' bash scripts/push_aloshetab.sh` (rsync با استثناهای امنیتی keystore/idsig/jks/logins/env/dev.db/.git/.next/node_modules). توکن قبلی باطل شد؛ توکن جدید لازم است.
- دو workflow دستی (workflow_dispatch): `aloshetab-deploy-cloudflare.yml` و `deploy-neon.yml` — هر دو `prisma db push` + seedهای idempotent + گام `node scripts/seed_p27_chizini_14050918.mjs`.
- health: `GET /api/health` → `{ok, db:"up", version:"v1.0", counts:{services,products,orders}, sg:{version:"v0.2",services:25,orders}}`

## فایل‌های کلیدی (نقشهٔ کد)

| مسیر | نقش |
|---|---|
| `src/lib/db.ts` | لایهٔ اتصال Prisma (v0.2d + سخت‌سازی) — Proxy تنل |
| `src/lib/searchFa.ts` | موتور جستجوی فارسی (نرمال‌سازی + ۴۷ گروه مترادف + Levenshtein فازی + امتیازدهی) |
| `src/app/api/search/route.ts` | جستجوی سراسری خدمات/کالا/قطعه + پارامتر شهر |
| `src/lib/inventory.ts` | قواعد قیمت کالا: `SELL = REF(DIGIKALA) − 1,000 IRT`، گیت تازگی شمسی، پیک |
| `src/lib/priceEngine.ts` | تعدیل قیمت با ترمینال بازار (دلار tgju + لنگر ۲٪) — فقط در بروزرسانی لحظه‌ای |
| `src/lib/pricing.ts` | موتور قیمت خدمات (ضرایب + پلن ۳۳٪ + travelFee ایاب و ذهاب) |
| `src/components/as/i18n.ts` | واژه‌نامهٔ دوزبانه + کلید `slogan` (شعار رسمی) |
| `src/components/as/Holding.tsx` | هیروی سه‌رنگ + شعار گرادیانی + جستجوی هوشمند با چرخ‌دندهٔ شهر |
| `src/components/as/GetApp.tsx` | لینک‌های دانلود APK/ویندوز از GitHub Releases (`ChiziNi-v1.0.apk`, `ChiziNi-World.apk`, `ChiziNi-Windows-x64.zip`) |
| `src/lib/constants.ts` | تنظیمات پیش‌فرض (برند چیزی‌نی، VERSION v1.0، TRAVEL_FEE_PER_TECH، COURIER_FEE، MIZKALA_PUBLIC_ENABLE) |
| `scripts/gen_chizini_icons.py` | تولید همهٔ آیکون‌های برند سه‌رنگ (PWA/اندروید/ویندوز/iOS) |
| `scripts/rebrand_android_chizini.sh` | ری‌برند پوسته‌های اندروید (ir.chizini.app / ir.chizini.admin) |
| `scripts/rebrand_ios_chizini.sh` | ری‌برند iOS + پوستهٔ ادمین |
| `scripts/build_apk_chizini_v10.sh` | ساخت APK — `IR | WORLD | ADMIN` |
| `scripts/build_win_chizini_v10.sh` | ساخت بسته‌های پرتابل ویندوز مشتری و ادمین |
| `scripts/package_chizini_v10.sh` | زیپ سورس (بدون کلیدها) + زیپ Locks (رمزدار) |
| `scripts/seed_p27_chizini_14050918.mjs` | دادهٔ ۴۶ کالا + ۱۲ خدمت نصب/تعمیر + تنظیمات برند |
| `AUDIT-SG-v0.2-fa.md` | مستند ممیزی — بخش ۱۰ = v1.3، بخش ۱۱ = رونمایی v1.0 |

## بسته‌های تحویل‌شدهٔ v1.0 (همه امضاشده/آماده)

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

- APKها: versionCode 10 / versionName 1.0، minSdk 24 / targetSdk 34، امضای v1+v2+v3 با keystore مشترک (`aloshetab.keystore`، پسورد در اسکریپت بیلد داخل مخزن).
- iOS: کامپایل IPA فقط روی مک با Xcode ممکن است؛ بستهٔ سورس + راهنمای فارسی کامل آماده است. مسیر جایگزین فعلی کاربر iOS: PWA (Add to Home Screen).
- ویندوز: پرتابل بدون نصب، موتور WebView2 خود ویندوز (Edge/Chrome App Mode).
- دامنه: configهای همهٔ پوسته‌ها الان به `https://www.aloshetab.ir` اشاره می‌کنند؛ پس از انتقال DNS فقط `url` در configها عوض و با اسکریپت‌ها بازسازی می‌شود (WebView/iOS/VBS هر دو دامنه را می‌پذیرند).

## قواعد قیمت‌گذاری فعلی

1. **میز کالا (v4):** فروش = قیمت مرجع دیجی‌کالا − ۱٬۰۰۰ تومان؛ فاکتور = پایه × تعداد + پیک (سبک ۲۵۰٬۰۰۰ / سنگین ۷۵۰٬۰۰۰) + خدمات کنار خرید + تعدیل به حداقل فاکتور (۵٬۰۰۰٬۰۰۰).
2. **میز خدمات:** نرخ پایه × ضرایب (پنجشنبه ×۱٫۱، جمعه ×۱٫۲، شب ×۱٫۲۵، از راه دور ×۰٫۷) + پلن ۳۳٪ − تخفیف فاکتور اول ۱۰٪ + ایاب و ذهاب = تکنسین‌ها (سقف ۶) × TRAVEL_FEE_PER_TECH.
3. **ترمینال بازار** فقط در بروزرسانی لحظه‌ای قیمت؛ **سفارش‌گیر (SG)** فقط در ثبت سفارش.
4. مرجع‌های دیجی‌کالا «کالیبراسیون اولیهٔ ۱۴۰۵/۰۹/۱۸» هستند؛ مالک باید در پنل تأیید نهایی کند.

## کارهای باقی‌مانده (ادامهٔ مسیر)

1. **انتقال دامنه:** در Cloudflare دامنهٔ `www.chizini.ir` را اضافه و DNS را منتقل کن؛ ریدایرکت ۳۰۱ از aloshetab.ir؛ آپدیت `RESEND_FROM` و اتصال ایمیل‌های chizini.ir. سپس configهای پوسته‌ها را به chizini.ir ببر و APKها را با اسکریپت‌ها بازساز.
2. **push مخزن با توکن جدید** (توکن قبلی `ghp_5BM…170FEI` باطل است): `GH_TOKEN='<توکن جدید>' bash scripts/push_aloshetab.sh`؛ سپس هر دو workflow_dispatch را اجرا و `/api/health` را چک کن (`version:"v1.0"`, products≈۹۷, services≈۱۹۰).
3. **انتشار بسته‌ها در GitHub Releases:** فایل‌های `ChiziNi-v1.0.apk`, `ChiziNi-World.apk`, `ChiziNi-Admin-v1.0.apk`, `ChiziNi-Windows-x64.zip`, `ChiziNi-Admin-Windows-x64.zip` را در Releases آپلود کن تا لینک‌های «دریافت برنامه» سایت کار کنند (`GetApp.tsx` همین نام‌ها را صدا می‌زند).
4. **تأیید قیمت‌های مرجع در پنل** (تب گزارش روزانه/میز کالا) و ثبت مرجع برای کالاهای بدون `refPrice`.
5. **سئو/برند:** آپدیت سرچ‌کنسول و اسکیما پس از انتقال دامنه؛ افزودن کالاهای بیشتر به گروه‌های کم‌تعداد؛ اتصال فید زندهٔ دیجی‌کالا (کوکی DIGIKALA_COOKIE).

## محدودیت‌ها و چیزهایی که نباید بشکند

- heredoc بازنویسی `db.ts` از workflow **حذف شده** — کد مخزن حقیقت است؛ هرگز برنگردان.
- seedها idempotent هستند و رکورد `ACTIVE` ادمین را بی‌صدا بازنویسی نمی‌کنند؛ هیچ seed مخرب (deleteMany) بدون `SEED_FULL=1` اجرا نمی‌شود.
- دو اسکیمای prisma را هم‌گام نگه دار.
- برچسب‌های سهم مالی (مجری/شرکت) هرگز به UI عمومی نمی‌روند.
- `MIZKALA_PUBLIC_ENABLE=true` است.
- زیپ `LockData-v11.zip` قدیمی رمزدار است و پسوردش فقط نزد مالک است؛ زیپ جدید `ChiziNi-v1.0-Locks.zip` پسورد جدید دارد (به مالک اعلام شده).
- پرسش‌های تخمینی قیمت را «کالیبراسیون اولیه» بنام؛ بدون WebSearch عدد بازار از خودت نساز.

## پایان

این پرامپت کل زمینه است: با خواندن AUDIT-SG-v0.2-fa.md (بخش‌های ۱۰ و ۱۱) و کد مخزن می‌توانی بدون پرسیدن دوباره ادامه دهی. پاسخ‌ها فارسی. کد = حقیقت.
