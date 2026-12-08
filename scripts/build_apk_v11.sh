#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
# build_apk_v11.sh — APK الوشتاب v1.1 (پیام ۲۷: تکمیل دیتا/قیمت ۱۴۰۵/۰۹/۱۵ + UI هوشمند + iOS/Windows)
#  استفاده: ANDROID_HOME=/path/to/android-sdk bash scripts/build_apk_v11.sh <IR|WORLD>
#  پیش‌نیاز: build-tools;34.0.0 و platforms;android-34 (و java 17+؛ ecj.jar خودکار دانلود می‌شود)
#  خروجی:
#    download/AloShetab-v1.1.apk     → https://www.aloshetab.ir/?lang=fa&edition=IRAN
#    download/AloShetab-World-v1.1.apk → https://www.aloshetab.ir/?lang=en&edition=WORLD
# ─────────────────────────────────────────────────────────────
set -euo pipefail
EDITION="${1:-IR}"
REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$REPO_ROOT/app-build/android-src"
SDK="${ANDROID_HOME:?متغیر ANDROID_HOME تنظیم نشده است}"
BT="$SDK/build-tools/34.0.0"
PLAT="$SDK/platforms/android-34/android.jar"
ECJ="$SRC/ecj.jar"; [ -f "$ECJ" ] || ECJ="$REPO_ROOT/app-build/ecj.jar"
KS="$SRC/aloshetab.keystore"
KS_PASS=aloshetab1405
W=/tmp/apkbuild-v11-$EDITION

if [ "$EDITION" = "WORLD" ]; then
  OUT="$REPO_ROOT/download/AloShetab-World-v1.1.apk"
  APP_URL="https://www.aloshetab.ir/?lang=en&edition=WORLD"
else
  OUT="$REPO_ROOT/download/AloShetab-v1.1.apk"
  APP_URL="https://www.aloshetab.ir/?lang=fa&edition=IRAN"
fi

mkdir -p "$W/classes" "$W/dexout" "$REPO_ROOT/download"
cd "$SRC"

# config.json مخصوص نسخه — v1.1 (پیام ۲۷)
mkdir -p "$W/assets"
cat > "$W/assets/config.json" <<EOF
{
  "url": "$APP_URL",
  "name": "الوشتاب",
  "edition": "$EDITION",
  "version": "1.1.0",
  "note": "v1.1 — تکمیل دیتا و قیمت‌گذاری ۱۴۰۵/۰۹/۱۵ + رابط هوشمند ثبت سفارش با تصویر هر خدمت/کالا. میز کالا فعال؛ میز محصولات و نمونه‌کارها به‌زودی. فقط https مجاز است."
}
EOF

echo "── ۱) aapt2 compile ($EDITION)"
"$BT/aapt2" compile --dir res -o "$W/res.zip"

echo "── ۲) aapt2 link + assets/config.json نسخهٔ فعلی"
"$BT/aapt2" link -o "$W/base.apk" -I "$PLAT" \
  --manifest AndroidManifest.xml -A "$W/assets" \
  --min-sdk-version 24 --target-sdk-version 34 \
  --version-code 11 --version-name 1.1 \
  --auto-add-overlay "$W/res.zip"

echo "── ۳) ecj compile (UTF-8) + d8"
java -jar "$ECJ" -encoding UTF-8 -source 8 -target 8 -proc:none -nowarn \
  -cp "$PLAT" -d "$W/classes" $(find java -name '*.java')
"$BT/d8" --release --min-api 24 --lib "$PLAT" --output "$W/dexout" \
  $(find "$W/classes" -name '*.class')

echo "── ۴) افزودن classes.dex"
(cd "$W/dexout" && zip -q "$W/base.apk" classes.dex)

echo "── ۵) zipalign"
"$BT/zipalign" -f -p 4 "$W/base.apk" "$W/aligned.apk"

echo "── ۶) امضا (v1+v2+v3)"
"$BT/apksigner" sign --ks "$KS" --ks-pass pass:"$KS_PASS" --key-pass pass:"$KS_PASS" \
  --out "$OUT" "$W/aligned.apk"

echo "── ۷) تأیید"
"$BT/apksigner" verify "$OUT" && echo "OK — APK نسخهٔ 1.1 ($EDITION) ساخته و امضا شد: $OUT"
"$BT/aapt2" dump badging "$OUT" | head -3
