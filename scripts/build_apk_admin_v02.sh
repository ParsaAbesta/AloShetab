#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
# build_apk_admin_v02.sh — APK اپ ادمین الو شتاب + سفارش‌گیر v0.2
#  استفاده: ANDROID_HOME=/path/to/android-sdk bash scripts/build_apk_admin_v02.sh
#  پیش‌نیاز: build-tools;34.0.0 و platforms;android-34 (و java 17+؛ ecj.jar خودکار دانلود می‌شود)
#  خروجی: download/AloShetab-Admin-v0.2.apk → https://www.aloshetab.ir/admin
#  نکته: رمز keystore در بستهٔ خصوصی LockData-v11.zip (فایل aloshetab-logins.md) است؛
#        در نبود keystore رسمی، کلید موقت ساخته می‌شود.
# ─────────────────────────────────────────────────────────────
set -euo pipefail
REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$REPO_ROOT/app-build/admin-src"
SDK="${ANDROID_HOME:?متغیر ANDROID_HOME تنظیم نشده است}"
BT="$SDK/build-tools/34.0.0"
PLAT="$SDK/platforms/android-34/android.jar"
ECJ="$SRC/ecj.jar"; [ -f "$ECJ" ] || ECJ="$REPO_ROOT/app-build/ecj.jar"
KS="$SRC/aloshetab.keystore"
KS_PASS="${KS_PASS:-aloshetab1405}"
W=/tmp/apkbuild-v02-admin
OUT="$REPO_ROOT/download/AloShetab-Admin-v0.2.apk"

mkdir -p "$W/classes" "$W/dexout" "$REPO_ROOT/download"
cd "$SRC"

# ecj.jar — اگر نبود، از Maven Central دانلود می‌شود
if [ ! -f "$ECJ" ]; then
  echo "── ecj.jar دانلود می‌شود…"
  curl -fL -o "$REPO_ROOT/app-build/ecj.jar" \
    "https://repo1.maven.org/maven2/org/eclipse/jdt/ecj/3.33.0/ecj-3.33.0.jar"
  ECJ="$REPO_ROOT/app-build/ecj.jar"
fi

# keystore — اگر رسمی موجود نبود، کلید موقت ساخته می‌شود
if [ ! -f "$KS" ]; then
  echo "── keystore رسمی یافت نشد؛ کلید موقت ساخته می‌شود (برای به‌روزرسانی روی نسخهٔ رسمی، اول اپ قبلی را حذف کنید)"
  keytool -genkeypair -v -keystore "$KS" -storepass "$KS_PASS" -keypass "$KS_PASS" \
    -alias aloshetab-admin -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=AloShetab Admin SG v0.2, OU=AloShetab, O=AloShetab, L=Tehran, C=IR" > /dev/null 2>&1
fi

# strings.xml — در صورت نبودِ برچسب اپ، ساخته می‌شود (برای @string/app_name در مانیفست)
if [ ! -f res/values/strings.xml ]; then
  mkdir -p res/values
  cat > res/values/strings.xml <<'EOF_STR'
<?xml version="1.0" encoding="utf-8"?>
<resources>
  <string name="app_name">الوشتاب — پنل ادمین</string>
</resources>
EOF_STR
  echo "── res/values/strings.xml ساخته شد (برچسب اپ ادمین)"
fi

# config.json نسخهٔ فعلی — سفارش‌گیر v0.2
mkdir -p "$W/assets"
cat > "$W/assets/config.json" <<EOF
{
  "url": "https://www.aloshetab.ir/admin",
  "name": "الوشتاب — پنل ادمین",
  "edition": "ADMIN",
  "version": "5.1.2-sg0.2",
  "note": "پنل مدیریت + سفارش‌گیر v0.2 — تب «سفارش‌گیر»: قیمت‌گذاری اقلام کارشناسی، وضعیت، پرداخت، شمارهٔ فاکتور، چاپ و ارسال ایمیل. مدل دقیق در سفارش‌ها اختیاری است. فقط https مجاز است."
}
EOF

echo "── ۱) aapt2 compile (ADMIN)"
"$BT/aapt2" compile --dir res -o "$W/res.zip"

echo "── ۲) aapt2 link + assets/config.json"
"$BT/aapt2" link -o "$W/base.apk" -I "$PLAT" \
  --manifest AndroidManifest.xml -A "$W/assets" \
  --min-sdk-version 24 --target-sdk-version 34 \
  --version-code 7 --version-name "5.1.2" \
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
"$BT/apksigner" verify "$OUT" && echo "OK — APK ادمین سفارش‌گیر v0.2 ساخته و امضا شد: $OUT"
"$BT/aapt2" dump badging "$OUT" | head -3
