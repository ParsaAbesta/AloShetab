#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
# build_ios_source_chizini_v136.sh — بستهٔ سورس Xcode هر ۵ پنل چیزینی v1.3.6 — پیام ۳۸
#  اجرا: bash scripts/build_ios_source_chizini_v136.sh  (هر سیستم با bash — بدون نیاز به مک)
#  خروجی: download/ChiziNi-iOS-Xcode-Source-v1.3.6.zip  (۵ پوشه + README کلی)
# ─────────────────────────────────────────────────────────────
set -euo pipefail
REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VER="1.3.6"
W=/tmp/ios-src-pack-chizini-v136
rm -rf "$W"; mkdir -p "$W/ChiziNi-iOS-Xcode-Source-v$VER"
BASE="$W/ChiziNi-iOS-Xcode-Source-v$VER"

cat > "$BASE/README-fa.md" <<EOF
# چیزی‌نی — ChiziNi v$VER — بستهٔ سورس iOS (شماره‌گذاری جدید پنل‌ها — ۱۴۰۵/۱۰/۰۴)

هر پوشه یک پنل مستقل است (پوستهٔ نمایشگر WKWebView — آدرس از config.json، فقط https):

| پوشه | پنل | آدرس |
| --- | --- | --- |
| P1-Customer-IR      | پنل ۱ — مشتری ایران      | https://www.chizini.ir/?lang=fa&edition=IRAN |
| P2-Customer-World   | پنل ۲ — مشتری جهانی      | https://www.chizini.ir/?lang=en&edition=WORLD |
| P3-Admin            | پنل ۳ — پنل مدیریت       | https://www.chizini.ir/admin |
| P4-Hamkar           | پنل ۴ — پنل همکار و معرف | https://www.chizini.ir/hamkar |
| P5-GatewayTest      | پنل ۵ — تست درگاه پرداخت | https://www.chizini.ir/pay-test |

ساخت (روی مک با Xcode 15+): در هر پوشه → \`xcodegen generate\` → بیلد/آرشیو؛ برای انتشار به امضای Apple Developer نیاز است.
بدون مک: فایل‌های IPA آماده (اگر در بستهٔ تحویلی موجود است) را با Sideloadly/AltStore و Apple ID شخصی امضا و نصب کنید.

ChiziNi team — https://www.chizini.ir
EOF

for K in IR WORLD ADMIN HAMKAR GATEWAYTEST; do
  case "$K" in
    IR)    D="P1-Customer-IR";;
    WORLD) D="P2-Customer-World";;
    ADMIN) D="P3-Admin";;
    HAMKAR) D="P4-Hamkar";;
    GATEWAYTEST) D="P5-GatewayTest";;
  esac
  bash "$REPO_ROOT/scripts/stage_ios_app_v136.sh" "$K" "$BASE/$D"
done

mkdir -p "$REPO_ROOT/download"
OUT="$REPO_ROOT/download/ChiziNi-iOS-Xcode-Source-v$VER.zip"
rm -f "$OUT"
(cd "$W" && zip -q -r "$OUT" "ChiziNi-iOS-Xcode-Source-v$VER")
echo "OK — $OUT"
