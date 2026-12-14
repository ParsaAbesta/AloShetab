#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
# package_chizini_v10.sh — ساخت دو زیپ نهایی ChiziNi v1.0
#   ۱) ChiziNi-v1.0-source.zip — کل سورس پروژه (بدون هیچ فایل امنیتی)
#   ۲) ChiziNi-v1.0-Locks.zip  — همهٔ کلیدها و فایل‌های امنیتی (رمزدار)
#  قاعدهٔ طلایی: کلیدها هرگز وارد زیپ سورس نمی‌شوند.
#  پسورد زیپ Locks: متغیر LOCKS_PASS یا پیش‌فرض «ChiziNi-Locks-1405»
#  استفاده: LOCKS_PASS='...' bash scripts/package_chizini_v10.sh
# ─────────────────────────────────────────────────────────────
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${CHIZINI_OUT:-$ROOT/download}"
LOCKS_PASS="${LOCKS_PASS:-ChiziNi-Locks-1405}"
TS="$(date +%Y%m%d)"

# ── ۱) زیپ سورس — کل مخزن به‌جز داده‌های امنیتی و باینری‌های تولیدی ──
SRC_ZIP="$OUT/ChiziNi-v1.0-source.zip"
rm -f "$SRC_ZIP"
(cd "$ROOT" && zip -q -r -9 "$SRC_ZIP" . \
  -x "node_modules/*" \
  -x ".next/*" \
  -x ".git/*" \
  -x "*.keystore" \
  -x "*.jks" \
  -x "*.idsig" \
  -x "*logins*" \
  -x ".env" \
  -x ".env.*" \
  -x "prisma/dev.db" \
  -x "prisma/dev.db-journal" \
  -x "download/*" \
  -x "release-assets/*" \
  -x "app-build/android-src/AloShetab.apk" \
  -x "app-build/ios-src/.DS_Store" \
  -x "*/.DS_Store" \
  -x "*.log")
echo "── زیپ سورس ساخته شد ──"
unzip -l "$SRC_ZIP" | rg -i "keystore|logins|\.env$|\.idsig|\.jks|dev\.db" && { echo "خطا: فایل امنیتی داخل زیپ سورس است!"; exit 1; } || echo "✓ بررسی امنیتی: هیچ فایل کلید/لاگین داخل زیپ سورس نیست."
unzip -l "$SRC_ZIP" | tail -3

# ── ۲) زیپ Locks — رمزدار ──
W=/tmp/chizini-locks
rm -rf "$W"; mkdir -p "$W/keystore" "$W/logins" "$W/env" "$W/notes"

cp "$ROOT/app-build/android-src/aloshetab.keystore" "$W/keystore/aloshetab.keystore"
md5sum "$ROOT/app-build/android-src/aloshetab.keystore" "$ROOT/app-build/admin-src/aloshetab.keystore" > "$W/keystore/CHECKSUMS.txt"

cat > "$W/README-fa.txt" <<'EOF_DOC'
چیزی‌نی v1.0 — بستهٔ کلیدها و فایل‌های امنیتی (Locks)
=====================================================
⚠ این بسته محرمانه است — هرگز آپلود عمومی نشود و در مخزن کد قرار نگیرد.

محتوا
-----
keystore/aloshetab.keystore
  کلید امضای APK — یکی است و هم برای برنامهٔ مشتری (ir.chizini.app) و هم
  پنل مدیریت (ir.chizini.admin) استفاده می‌شود.
  • Alias: aloshetab | پسورد keystore و کلید: aloshetab1405
    (این پسورد در اسکریپت‌های بیلد داخل مخزن هست؛ اگر می‌خواهید محرمانه بماند،
     بعداً در scripts/build_apk_chizini_v10.sh به متغیر محیطی منتقل کنید.)
  • CHECKSUMS.txt برای اطمینان از یکسان بودن هر دو کپی (md5).

logins/aloshetab-logins-template.md
  الگوی بازسازی سند ورودها. سند اصلی قدیمی داخل LockData-v11.zip (رمزدار،
  پسورد فقط نزد مالک) قرار دارد — پس از بازیابی آن، محتوایش را در همین مسیر
  بریزید و این الگو را جایگزین نکنید.

env/.env.example
  الگوی متغیرهای محیطی (DATABASE_URL / RESEND_API_KEY / RESEND_FROM).

notes/security-notes-fa.md
  یادداشت‌های امنیتی نسخهٔ v1.0 (ادمین، تیک شبانه، کوکی HMAC).

قواعد طلایی
-----------
۱) این فایل‌ها هرگز به مخزن GitHub وارد نمی‌شوند (gitignore همیشه فعال بماند).
۲) زیپ سورس ChiziNi-v1.0-source.zip عمداً هیچ‌کدام از این فایل‌ها را ندارد.
۳) اگر keystore گم شود، آپدیت‌های APK با همان امضا ممکن نیست — نسخهٔ پشتیبان جدا نگه دارید.
EOF_DOC

cat > "$W/logins/aloshetab-logins-template.md" <<'EOF_LOG'
# سند ورودهای چیزی‌نی (ChiziNi) — الگو (v1.0)
> ⚠ محرمانه — فقط توزیع خصوصی نزد مالک. هرگز وارد مخزن/زیپ سورس نشود.
> سند اصلی قبلی داخل LockData-v11.zip نگهداری می‌شود؛ این فایل فقط الگوی ساختار است.

## حساب‌ها
| سرویس | آدرس | نام کاربری | یادداشت |
|---|---|---|---|
| GitHub (مخزن aloshetab) | github.com/parsaabesta/aloshetab | — | توکن push در اختیار مالک (repo+workflow) |
| Cloudflare (Workers/Pages) | dash.cloudflare.com | — | دیپلوی ایران + دامنه chizini.ir |
| Neon (Postgres) | console.neon.tech | — | DATABASE_URL = Secret وردر |
| Resend (ایمیل) | resend.com | — | RESEND_API_KEY + دامنه info@chizini.ir |

## رمزهای پنل
| مورد | مقدار | وضعیت |
|---|---|---|
| ادمین/مالک پنل /admin | owner / (رمز فعلی دست‌نخورده — از پنل تغییر دهید) | v1.0 |

## کلیدهای امضا
| مورد | مقدار |
|---|---|
| keystore APK | keystore/aloshetab.keystore — پسورد در اسکریپت بیلد مخزن |
EOF_LOG

cat > "$W/env/.env.example" <<'EOF_ENV'
# چیزی‌نی v1.0 — الگوی متغیرهای محیطی (مقادیر واقعی هرگز وارد مخزن نشود)
# توسعهٔ محلی (SQLite) و دیپلوی (Cloudflare Secret) — هر دو از همین نام‌ها استفاده می‌کنند
DATABASE_URL="file:./prisma/dev.db"        # محلی؛ در پروداکشن: postgres://…(Neon)
RESEND_API_KEY="re_…"                      # سرویس ایمیل فاکتور/OTP
RESEND_FROM="چیزی‌نی <info@chizini.ir>"
EOF_ENV

cat > "$W/notes/security-notes-fa.md" <<'EOF_SEC'
# یادداشت‌های امنیتی ChiziNi v1.0

1) پنل مدیریت (/admin): ورود با حساب مالک/ادمین و کوکی امضاشده HMAC.
   رمز پیش‌فرض دست‌نخورده مانده است — مالک باید از پنل (تب تنظیمات) آن را تغییر دهد.
2) کرن شبانهٔ /api/tick: کلید TICK_SECRET در src/lib/constants.ts — در دیپلوی می‌توان
   با Setting همрошان کرد؛ تغییر آن نیازمند هماهنگی workflow است.
3) APKها با keystore مشترک امضا شده‌اند؛ فایل idsig بعد از هر امضا کنار APK است
   و مثل keystore خصوصی تلقی می‌شود.
4) پسورد این زیپ Locks را جدا از خود فایل‌ها ذخیره کنید (مدیریت رمز شخصی مالک).
5) سند قدیمی ورودها: LockData-v11.zip (رمزدار — پسورد نزد مالک).
EOF_SEC

LOCKS_ZIP="$OUT/ChiziNi-v1.0-Locks.zip"
rm -f "$LOCKS_ZIP"
(cd "$W" && zip -q -r -9 -P "$LOCKS_PASS" "$LOCKS_ZIP" .)
echo "── زیپ Locks ساخته شد (رمزدار) ──"
unzip -l "$LOCKS_ZIP" | tail -10

echo "DONE — Source: $SRC_ZIP | Locks: $LOCKS_ZIP"
