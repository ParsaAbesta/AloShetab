#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
# build_apk_chizini_v101.sh — APK چیزی‌نی v1.0.1 (مشتری + همکار + ادمین + تست درگاه)
#  استفاده: ANDROID_HOME=/path/to/android-sdk bash scripts/build_apk_chizini_v101.sh <IR|WORLD|ADMIN|HAMKAR|GATEWAYTEST>
#  پیش‌نیاز: build-tools;34.0.0 و platforms;android-34 (و java 17+؛ ecj.jar در app-build/)
#  خروجی‌ها:
#    download/ChiziNi-v1.0.1.apk            → نسخهٔ مشتری ایران (fa/IRAN)
#    download/ChiziNi-World-v1.0.1.apk      → نسخهٔ مشتری جهانی (en/WORLD)
#    download/ChiziNi-Admin-v1.0.1.apk      → پنل مدیریت (/admin)
#    download/ChiziNi-Hamkar-v1.0.1.apk     → پنل همکار و معرف (/hamkar — ChiziNiHamkar)
#    download/ChiziNi-GatewayTest-v1.0.1.apk→ تست درگاه پرداخت ۱۰۰۰ تومانی (/pay-test)
# ─────────────────────────────────────────────────────────────
set -euo pipefail
EDITION="${1:-IR}"
REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SDK="${ANDROID_HOME:?متغیر ANDROID_HOME تنظیم نشده است}"
BT="$SDK/build-tools/34.0.0"
PLAT="$SDK/platforms/android-34/android.jar"
ECJ="$REPO_ROOT/app-build/ecj.jar"
KS_PASS=aloshetab1405
W=/tmp/apkbuild-chizini-v101-$EDITION

mkdir -p "$W/classes" "$W/dexout" "$REPO_ROOT/download"

case "$EDITION" in
  IR)
    SRC="$REPO_ROOT/app-build/android-src"
    KS="$SRC/aloshetab.keystore"
    OUT="$REPO_ROOT/download/ChiziNi-v1.0.1.apk"
    APP_URL="https://www.chizini.ir/?lang=fa&edition=IRAN"
    PKG="ir.chizini.app"
    NAME="چیزی‌نی"
    ;;
  WORLD)
    SRC="$REPO_ROOT/app-build/android-src"
    KS="$SRC/aloshetab.keystore"
    OUT="$REPO_ROOT/download/ChiziNi-World-v1.0.1.apk"
    APP_URL="https://www.chizini.ir/?lang=en&edition=WORLD"
    PKG="ir.chizini.app"
    NAME="چیزی‌نی"
    ;;
  ADMIN)
    SRC="$REPO_ROOT/app-build/admin-src"
    KS="$SRC/aloshetab.keystore"
    OUT="$REPO_ROOT/download/ChiziNi-Admin-v1.0.1.apk"
    APP_URL="https://www.chizini.ir/admin"
    PKG="ir.chizini.admin"
    NAME="چیزی‌نی — پنل مدیریت"
    ;;
  HAMKAR)
    SRC="$REPO_ROOT/app-build/hamkar-android-src"
    KS="$REPO_ROOT/app-build/android-src/aloshetab.keystore"
    OUT="$REPO_ROOT/download/ChiziNi-Hamkar-v1.0.1.apk"
    APP_URL="https://www.chizini.ir/hamkar"
    PKG="ir.chizini.hamkar"
    NAME="چیزی‌نی — پنل همکار"
    ;;
  GATEWAYTEST)
    SRC0="$REPO_ROOT/app-build/android-src"
    SRC="$W/gwsrc"
    mkdir -p "$SRC"
    cp -r "$SRC0"/. "$SRC"/
    sed -i 's/package="ir.chizini.app"/package="ir.chizini.paytest"/' "$SRC/AndroidManifest.xml"
    sed -i 's/package ir.chizini.app/package ir.chizini.paytest/' "$SRC/java/ir/chizini/app/MainActivity.java"
    sed -i 's/>چیزی‌نی</>چیزی‌نی — تست درگاه</' "$SRC/res/values/styles.xml"
    KS="$SRC/aloshetab.keystore"
    OUT="$REPO_ROOT/download/ChiziNi-GatewayTest-v1.0.1.apk"
    APP_URL="https://www.chizini.ir/pay-test"
    PKG="ir.chizini.paytest"
    NAME="چیزی‌نی — تست درگاه"
    ;;
  *) echo "ورودی نامعتبر — IR | WORLD | ADMIN | HAMKAR | GATEWAYTEST"; exit 1;;
esac

cd "$SRC"

# config.json مخصوص نسخه — ChiziNi v1.0.1
mkdir -p "$W/assets"
cat > "$W/assets/config.json" <<EOF
{
  "url": "$APP_URL",
  "name": "$NAME",
  "version": "1.0.1",
  "note": "ChiziNi v1.0.1 — شعار: هرچی واسه شما مسئله‌است...، واس ما چیزی‌نی.. فقط https مجاز است."
}
EOF

echo "── ۱) aapt2 compile ($EDITION)"
"$BT/aapt2" compile --dir res -o "$W/res.zip"

echo "── ۲) aapt2 link + assets/config.json"
"$BT/aapt2" link -o "$W/base.apk" -I "$PLAT" \
  --manifest AndroidManifest.xml -A "$W/assets" \
  --min-sdk-version 24 --target-sdk-version 34 \
  --version-code 11 --version-name 1.0.1 \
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
"$BT/apksigner" verify "$OUT" && echo "OK — APK چیزی‌نی v1.0.1 ($EDITION) ساخته و امضا شد: $OUT"
"$BT/aapt2" dump badging "$OUT" | head -3
