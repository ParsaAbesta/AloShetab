# چیزی‌نی (ChiziNi.ir) — v1.0.1 — ChiziNi team

**هرچی واسه شما مسئله‌است...، واس ما چیزی‌نی.**

بازارگاه خدمات و کالای فارسی: میز خدمات (کاتالوگ + جادوگر سفارش)، سفارش‌گیر SG v0.2،
میز کالا (۱٬۰۰۰ تومان ارزان‌تر از دیجی‌کالا)، ترمینال بازار، پنل ادمین، جذب همکار،
سرمایه‌گذار، صندوق حمایت و پیگیری سفارش.

- **پالت رسمی سه‌رنگ:** سبز `#177A67` + بنفش `#7C3AED` + نارنجی `#F97316`
- **سورس:** Next.js (App Router) + TypeScript + Tailwind v4 + Prisma + Cloudflare Workers (OpenNext) + Neon Postgres
- **اسناد:**
  - `HANDOFF-CHIZINI-v1.0-fa.md` — پرامپت انتقال کامل پروژه (با این فایل شروع کنید)
  - `AUDIT-SG-v0.2-fa.md` — ممیزی فنی؛ بخش ۱۰ = تغییرات v1.3، بخش ۱۱ = رونمایی v1.0
  - `DEPLOYMENT.md` — دیپلوی محلی/ورکر
- **بیلدها:**
  - APK: `bash scripts/build_apk_chizini_v101.sh IR|WORLD|ADMIN|HAMKAR|GATEWAYTEST` (نیاز به ANDROID_HOME)
  - ویندوز: `bash scripts/build_win_v101.sh` (مشتری + پنل همکار ChiziNiHamkar + مدیریت)
  - آیکون‌ها: `python3 scripts/gen_chizini_icons.py`
  - بسته‌بندی سورس/کلیدها: `bash scripts/package_chizini_v10.sh`
- **امنیت:** هیچ keystore/logins/env وارد مخزن نمی‌شود؛ زیپ `ChiziNiLocks.zip` فقط توزیع خصوصی است.
- **v1.0.1:** پنل همکار/معرف (/hamkar) + کد معرف و QR + پورسانت حجمی (هر ۵ میلیارد → ۱۰ میلیون | هر ۱ میلیارد → ۱ میلیون) + کیف پول نگهداشت تا تائید نهایی + تب موقعیت زندهٔ ضدکلاهبرداری (فقط مدیر) + بخش جذب همکار با OwnerCode (`CHIZINI-OWNER`).
