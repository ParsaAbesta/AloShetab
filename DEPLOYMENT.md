# مسیر استقرار Production — الوشتاب v1.0 (پیام ۲۷ — تکمیل بسته)

> این راهنما جایگزین راهنمای V5.1 است و فقط مسیرهای فعال نسخهٔ ۱٫۰ را توضیح می‌دهد.
> همهٔ دستورها عیناً از `package.json`، `vercel.json` و workflowهای `.github/workflows/` برداشته شده‌اند.

## ۱) مسیر رسمی — Cloudflare Workers (توصیه‌شده)

فایل `.github/workflows/aloshetab-deploy-cloudflare.yml` با اجرای دستی (تب Actions → deploy-cloudflare-ir → Run workflow) انجام می‌شود.

**Secretهای لازم در مخزن:**
| Secret | مقدار |
|---|---|
| `DATABASE_URL` | رشتهٔ اتصال Neon (باید با `postgresql://` شروع شود) |
| `CLOUDFLARE_API_TOKEN` | توکن با مجوز «Edit Cloudflare Workers» |
| `CLOUDFLARE_ACCOUNT_ID` | شناسهٔ اکانت Cloudflare |

**کارهای خودکار workflow (به‌ترتیب):** ساخت `prisma/schema.postgres.prisma` از اسکیمای SQLite (provider + `driverAdapters`) ← `prisma generate` ← ساخت جداول در Neon (`db push`) ← seed پیام ۲۳ (`scripts/seed_p23_14050914b.mjs` — هر بار اجرا می‌شود و idempotent است) ← ثبت `VERSION=v1.0` ← بیلد OpenNext ← دیپلوی با wrangler.

- Worker: `aloshetab-ir` — دامنهٔ `aloshetab.ir` بعداً از پنل Cloudflare (Custom Domain) وصل می‌شود.
- متغیر مخزن `SEED_FULL=1` فقط برای دیتابیس نو است (مسیر معمول به آن نیاز ندارد).
- ⚠️ اگر `SEED_FULL=1` ست شود، workflow به `seed104.mjs`، `seed_p13.mjs`، `seed_p14.mjs` و `seed_p14_contacts.mjs` هم ارجاع دارد که در این بسته نیستند (فقط `seed_v2.mjs` و `seed_p11.mjs` بازیابی شده‌اند). برای دیتابیس نو، ابتدا مخزن قدیمی را بررسی کنید یا دادهٔ اولیه را از پنل ادمین وارد کنید.

## ۲) مسیر Vercel

فایل `vercel.json` آماده است (ریجن `fra1`) و دستور بیلد آن عبارت است از:

```bash
npx prisma generate --schema prisma/schema.postgres.prisma && npx prisma db push --schema prisma/schema.postgres.prisma --accept-data-loss --skip-generate && npx next build
```

فقط `DATABASE_URL` (Neon/Postgres) را در Environment Variables پروژه ست کنید. فایل `prisma/schema.postgres.prisma` اکنون داخل بسته هست و نیازی به ساخت دستی ندارد.

## ۳) اجرای مستقیم با Node (توسعه/سرور ساده — SQLite)

```bash
npm install --legacy-peer-deps
export DATABASE_URL="file:./dev.db"     # SQLite — یا رشتهٔ Postgres
npx prisma generate
npx prisma db push
npm run build
node .next/standalone/server.js          # همین دستور در کامنت next.config.ts مستند شده است
```

## ۴) کرن شبانه (اتصال لحظه‌ای + تسویه + ترمینال بازار)

```
30 21 * * *  curl -s "https://www.aloshetab.ir/api/tick?key=<TICK_SECRET>"
```

- `TICK_SECRET` یک کلید از نوع Setting است؛ مقدار پیش‌فرض `AloShetab-Tick-1405` (در پنل ادمین قابل تغییر).
- این فراخوانی نرخ‌ها را از tgju می‌گیرد، ترمینال بازار و موتور قیمت را تازه می‌کند و تسویه/حسابرسی شبانه را اجرا می‌کند.

## ۵) ساخت APK (روی دستگاه/سیستم خودتان — نه روی GitHub)

پیش‌نیاز: JDK 17+ و Android SDK با `build-tools;34.0.0` و `platforms;android-34`.

```bash
ANDROID_HOME=/path/to/android-sdk bash scripts/build_apk_v10.sh IR      # → download/AloShetab-v1.0.apk (فارسی/ایران)
ANDROID_HOME=/path/to/android-sdk bash scripts/build_apk_v10.sh WORLD   # → download/AloShetab-World.apk (انگلیسی/جهانی)
```

- کلید امضا: `app-build/android-src/aloshetab.keystore` (همان کلید رسمی APK منتشرشدهٔ v1.0 — SHA-256 گواهی با APK رونمایی برابر است).
- ⚠️ **امنیت**: keystore و رمز آن فقط برای توزیع خصوصی است؛ به مخزن عمومی آپلود نشود (در `.gitignore` هم مستثنا شده). اگر مخزن GitHub عمومی است، این فایل را آپلود نکنید.

## ۶) بررسی سلامت و ورود پنل

- سلامت: `https://www.aloshetab.ir/api/health` → `db:"up"` و `version:"v1.0"`.
- پنل مدیریت: فقط از مسیر مستقیم `https://www.aloshetab.ir/admin` (در برنامهٔ مشتری هیچ ورودی پنل نیست — پیام ۲۶). بوت‌استریپ مالک طبق بخش «ورود به پنل» در `README-v10-fa.md`؛ رمز واقعی‌ها فقط در `aloshetab-logins.md` محلی (بیرون از مخزن).
