#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
# build_apk_v02.sh — APK اپ مشتری الو شتاب + سفارش‌گیر v0.2
#  استفاده: ANDROID_HOME=/path/to/android-sdk bash scripts/build_apk_v02.sh <IR|WORLD>
#  پیش‌نیاز: build-tools;34.0.0 و platforms;android-34 (و java 17+؛ ecj.jar خودکار دانلود می‌شود)
#  خروجی:
#    download/AloShetab-v0.2.apk       → https://www.aloshetab.ir/?lang=fa&edition=IRAN
#    download/AloShetab-World-v0.2.apk → https://www.aloshetab.ir/?lang=en&edition=WORLD
#  تغییر v0.2: سفارش‌گیر داخل بخش ثبت سفارش + مدل دقیق «اختیاری» برای همهٔ اقلام.
#  در نبود keystore رسمی (فقط در LockData است)، کلید موقت CI ساخته می‌شود
#  (امضا با کلید رسمی فقط روی سیستم خودتان با LockData-v11.zip).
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
KS_PASS="${KS_PASS:-aloshetab1405}"
W=/tmp/apkbuild-v02-$EDITION

if [ "$EDITION" = "WORLD" ]; then
  OUT="$REPO_ROOT/download/AloShetab-World-v0.2.apk"
  APP_URL="https://www.aloshetab.ir/?lang=en&edition=WORLD"
else
  OUT="$REPO_ROOT/download/AloShetab-v0.2.apk"
  APP_URL="https://www.aloshetab.ir/?lang=fa&edition=IRAN"
fi

mkdir -p "$W/classes" "$W/dexout" "$REPO_ROOT/download"
cd "$SRC"

# ecj.jar — اگر نبود، از Maven Central دانلود می‌شود
if [ ! -f "$ECJ" ]; then
  echo "── ecj.jar دانلود می‌شود…"
  curl -fL -o "$REPO_ROOT/app-build/ecj.jar" \
    "https://repo1.maven.org/maven2/org/eclipse/jdt/ecj/3.33.0/ecj-3.33.0.jar"
  ECJ="$REPO_ROOT/app-build/ecj.jar"
fi

# keystore — اگر رسمی موجود نبود (مخزن عمومی بدون keystore است)، کلید موقت ساخته می‌شود
if [ ! -f "$KS" ]; then
  echo "── keystore رسمی یافت نشد؛ کلید موقت ساخته می‌شود (برای به‌روزرسانی روی نسخهٔ رسمی، اول اپ قبلی را حذف کنید)"
  keytool -genkeypair -v -keystore "$KS" -storepass "$KS_PASS" -keypass "$KS_PASS" \
    -alias aloshetab -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=AloShetab SG v0.2, OU=AloShetab, O=AloShetab, L=Tehran, C=IR" > /dev/null 2>&1
fi

# config.json مخصوص نسخه — سفارش‌گیر v0.2
mkdir -p "$W/assets"
cat > "$W/assets/config.json" <<EOF
{
  "url": "$APP_URL",
  "name": "الوشتاب",
  "edition": "$EDITION",
  "version": "1.1.2-sg0.2",
  "note": "v1.1 + سفارش‌گیر v0.2 — آپشن کامل سفارش‌گیر داخل بخش ثبت سفارش؛ ثبت مدل دقیق برای همهٔ خدمات/ریزخدمات اختیاری است (هیچ سفارشی بدون مدل رد نمی‌شود). فقط https مجاز است."
}
EOF

echo "── ۱) aapt2 compile ($EDITION)"
"$BT/aapt2" compile --dir res -o "$W/res.zip"

echo "── ۲) aapt2 link + assets/config.json نسخهٔ فعلی"
"$BT/aapt2" link -o "$W/base.apk" -I "$PLAT" \
  --manifest AndroidManifest.xml -A "$W/assets" \
  --min-sdk-version 24 --target-sdk-version 34 \
  --version-code 12 --version-name "1.1.2" \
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
"$BT/apksigner" verify "$OUT" && echo "OK — APK سفارش‌گیر v0.2 ($EDITION) ساخته و امضا شد: $OUT"
"$BT/aapt2" dump badging "$OUT" | head -3
