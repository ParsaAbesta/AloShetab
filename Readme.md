# چیزی‌نی (ChiziNi.ir) — v1.0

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
  - APK: `bash scripts/build_apk_chizini_v10.sh IR|WORLD|ADMIN` (نیاز به ANDROID_HOME)
  - ویندوز: `bash scripts/build_win_chizini_v10.sh`
  - آیکون‌ها: `python3 scripts/gen_chizini_icons.py`
  - بسته‌بندی سورس/کلیدها: `bash scripts/package_chizini_v10.sh`
- **امنیت:** هیچ keystore/logins/env وارد مخزن نمی‌شود؛ زیپ `ChiziNi-v1.0-Locks.zip` رمزدار و فقط توزیع خصوصی است.
