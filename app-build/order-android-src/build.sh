#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# build.sh — ساخت APK برنامهٔ مستقل ChiziNi Order (سفارش‌گیر چیزینی) v1.0.0
# پیش‌نیاز: JDK 17+ و Android SDK شامل build-tools;34.0.0 و platforms;android-34
# مصرف:  ANDROID_HOME=/path/to/android-sdk KS=/path/to/aloshetab.keystore ./build.sh [خروجی]
# متغیرها: VERSION_CODE (پیش‌فرض 1) ، VERSION_NAME (پیش‌فرض 1.0.0)
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail
cd "$(dirname "$0")"

SDK="${ANDROID_HOME:?ANDROID_HOME is required}"
BT="$SDK/build-tools/34.0.0"
PLAT="$SDK/platforms/android-34/android.jar"
OUT="${1:-ChiziNi-Order-v1.0.apk}"
KS="${KS:-../android-src/aloshetab.keystore}"
KS_PASS="${KS_PASS:-aloshetab1405}"
VC="${VERSION_CODE:-1}"
VN="${VERSION_NAME:-1.0.0}"

echo "── ۱) کامپایل منابع (aapt2 compile)"
"$BT/aapt2" compile --dir res -o /tmp/corder_res.zip

echo "── ۲) پیوند (aapt2 link) + دارایی‌ها + ساخت R.java"
mkdir -p gen
"$BT/aapt2" link -o /tmp/corder_base.apk -I "$PLAT" \
  --manifest AndroidManifest.xml -A assets \
  --java gen \
  --min-sdk-version 24 --target-sdk-version 34 \
  --version-code "$VC" --version-name "$VN" \
  --auto-add-overlay /tmp/corder_res.zip

echo "── ۳) کامپایل جاوا (ecj با encoding=UTF-8) + d8"
rm -rf classes dexout && mkdir -p classes dexout
ECJ="$(ls ../ecj.jar 2>/dev/null || true)"
if [ -z "$ECJ" ]; then
  curl -fsS -o ./ecj.jar https://repo1.maven.org/maven2/org/eclipse/jdt/ecj/3.36.0/ecj-3.36.0.jar
  ECJ=./ecj.jar
fi
java -jar "$ECJ" -encoding UTF-8 -source 8 -target 8 -proc:none -nowarn \
  -cp "$PLAT" -d classes $(find java gen -name '*.java')
"$BT/d8" --release --min-api 24 --lib "$PLAT" --output dexout $(find classes -name '*.class')

echo "── ۴) افزودن classes.dex به بسته"
(cd dexout && zip -q ../corder_base.apk classes.dex)

echo "── ۵) zipalign"
"$BT/zipalign" -f -p 4 /tmp/corder_base.apk /tmp/corder_aligned.apk

echo "── ۶) امضا (apksigner) — کلید: $KS"
"$BT/apksigner" sign --ks "$KS" --ks-pass pass:"$KS_PASS" --key-pass pass:"$KS_PASS" \
  --out "$OUT" /tmp/corder_aligned.apk
"$BT/apksigner" verify "$OUT" && echo "OK — ChiziNi Order $VN ساخته و امضا شد: $OUT"
