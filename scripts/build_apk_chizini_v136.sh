#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
# build_apk_chizini_v136.sh — APK چیزی‌نی v1.4.3 با شماره‌گذاری جدید پنل‌ها (پیام ۳۸ — ۱۴۰۵/۱۰/۰۴)
#  استفاده: ANDROID_HOME=/path/to/sdk bash scripts/build_apk_chizini_v136.sh <IR|WORLD|ADMIN|HAMKAR|GATEWAYTEST>
#  پیش‌نیاز: build-tools/34.0.0 و platforms/android-34 (و java 17+؛ ecj.jar در app-build/)
#  خروجی‌ها — شماره‌گذاری جدید:
#    download/ChiziNi-P1-Customer-IR-v1.4.3.apk     → پنل ۱ — مشتری ایران (fa/IRAN)
#    download/ChiziNi-P2-Customer-World-v1.4.3.apk  → پنل ۲ — مشتری جهانی (en/WORLD)
#    download/ChiziNi-P3-Admin-v1.4.3.apk           → پنل ۳ — پنل مدیریت (/admin)
#    download/ChiziNi-P4-Hamkar-v1.4.3.apk          → پنل ۴ — پنل همکار و معرف (/hamkar)
#    download/ChiziNi-P5-GatewayTest-v1.4.3.apk     → پنل ۵ — تست درگاه پرداخت (/pay-test)
#  امضا: keystore رسمی مالک (aloshetab.keystore — alias: chizini) — در مخزن commit نمی‌شود.
# ─────────────────────────────────────────────────────────────
set -euo pipefail
EDITION="${1:-IR}"
REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SDK="${ANDROID_HOME:?ANDROID_HOME not set}"
BT="$SDK/build-tools/34.0.0"
PLAT="$SDK/platforms/android-34/android.jar"
ECJ="$REPO_ROOT/app-build/ecj.jar"
KS_PASS=aloshetab1405
VER="1.4.3"
VCODE=143
W=/tmp/apkbuild-chizini-v136-$EDITION

mkdir -p "$W/classes" "$W/dexout" "$REPO_ROOT/download"

case "$EDITION" in
  IR)
    SRC="$REPO_ROOT/app-build/android-src"
    KS="$SRC/aloshetab.keystore"
    OUT="$REPO_ROOT/download/ChiziNi-P1-Customer-IR-v$VER.apk"
    APP_URL="https://www.chizini.ir/?lang=fa&edition=IRAN"
    PKG="ir.chizini.app"
    NAME="چیزی‌نی"
    ;;
  WORLD)
    SRC="$REPO_ROOT/app-build/android-src"
    KS="$SRC/aloshetab.keystore"
    OUT="$REPO_ROOT/download/ChiziNi-P2-Customer-World-v$VER.apk"
    APP_URL="https://www.chizini.ir/?lang=en&edition=WORLD"
    PKG="ir.chizini.app"
    NAME="چیزی‌نی"
    ;;
  ADMIN)
    SRC="$REPO_ROOT/app-build/admin-src"
    KS="$REPO_ROOT/app-build/android-src/aloshetab.keystore"
    OUT="$REPO_ROOT/download/ChiziNi-P3-Admin-v$VER.apk"
    APP_URL="https://www.chizini.ir/admin"
    PKG="ir.chizini.admin"
    NAME="چیزی‌نی — پنل مدیریت"
    ;;
  HAMKAR)
    SRC="$REPO_ROOT/app-build/hamkar-android-src"
    KS="$REPO_ROOT/app-build/android-src/aloshetab.keystore"
    OUT="$REPO_ROOT/download/ChiziNi-P4-Hamkar-v$VER.apk"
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
    OUT="$REPO_ROOT/download/ChiziNi-P5-GatewayTest-v$VER.apk"
    APP_URL="https://www.chizini.ir/pay-test"
    PKG="ir.chizini.paytest"
    NAME="چیزی‌نی — تست درگاه"
    ;;
  *) echo "invalid edition — IR | WORLD | ADMIN | HAMKAR | GATEWAYTEST"; exit 1;;
esac

cd "$SRC"

# config.json مخصوص نسخه — ChiziNi v1.4.3 (شماره‌گذاری جدید پنل‌ها)
mkdir -p "$W/assets"
cat > "$W/assets/config.json" <<EOF
{
  "url": "$APP_URL",
  "name": "$NAME",
  "version": "$VER",
  "edition": "$EDITION",
  "note": "ChiziNi v$VER — شعار: هرچی واسه شما مسئله‌است...، واس ما چیزی‌نی.. فقط https مجاز است."
}
EOF

echo "-- 1) aapt2 compile ($EDITION)"
"$BT/aapt2" compile --dir res -o "$W/res.zip"

echo "-- 2) aapt2 link + assets/config.json"
"$BT/aapt2" link -o "$W/base.apk" -I "$PLAT" \
  --manifest AndroidManifest.xml -A "$W/assets" \
  --min-sdk-version 24 --target-sdk-version 34 \
  --version-code $VCODE --version-name $VER \
  --auto-add-overlay "$W/res.zip"

echo "-- 3) ecj compile (UTF-8) + d8"
java -jar "$ECJ" -encoding UTF-8 -source 8 -target 8 -proc:none -nowarn \
  -cp "$PLAT" -d "$W/classes" $(find java -name '*.java')
"$BT/d8" --release --min-api 24 --lib "$PLAT" --output "$W/dexout" \
  $(find "$W/classes" -name '*.class')

echo "-- 4) add classes.dex"
(cd "$W/dexout" && zip -q "$W/base.apk" classes.dex)

echo "-- 5) zipalign"
"$BT/zipalign" -f -p 4 "$W/base.apk" "$W/aligned.apk"

echo "-- 6) sign (v1+v2+v3)"
"$BT/apksigner" sign --ks "$KS" --ks-pass pass:"$KS_PASS" --key-pass pass:"$KS_PASS" \
  --out "$OUT" "$W/aligned.apk"

echo "-- 7) verify"
"$BT/apksigner" verify "$OUT" && echo "OK — ChiziNi v$VER ($EDITION) built & signed: $OUT"
"$BT/aapt2" dump badging "$OUT" | head -3
