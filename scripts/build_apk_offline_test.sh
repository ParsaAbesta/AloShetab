#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# build_apk_offline_test.sh — دو برنامهٔ آفلاین APK تست v2.1 (بدون اینترنت/سرور، مستقل، حامل پرامپت)
#   استفاده: ANDROID_HOME=/path/to/android-sdk bash scripts/build_apk_offline_test.sh <ALOSHETAB|CHIZINI>
#   خروجی‌ها:
#     download/AloShetab-Offline-Test-v2.1.apk  → دموی آفلاین الوشتاب (ir.aloshetab.test)
#     download/ChiziNi-Offline-Test-v2.1.apk    → دموی آفلاین چیزی‌نی (ir.chizini.test)
#   نکتهٔ امنیتی: keystore رسمی هرگز استفاده نمی‌شود؛ keystore تست در /tmp ساخته می‌شود.
#   نویسندهٔ سورس: ChiziNi team
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail
EDITION="${1:-CHIZINI}"
REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SDK="${ANDROID_HOME:?ANDROID_HOME is not set}"
BT="$SDK/build-tools/34.0.0"
PLAT="$SDK/platforms/android-34/android.jar"
ECJ="$REPO_ROOT/app-build/ecj.jar"
W=/tmp/apkbuild-test-$EDITION
KS_DIR=/tmp/test-keystore
KS="$KS_DIR/test-offline.keystore"
KS_PASS=aloshetab1405

case "$EDITION" in
  ALOSHESTAB|ALOSHETAB)
    SRC="$REPO_ROOT/app-build/test-aloshetab"
    PKG="ir.aloshetab.test"
    OUT="$REPO_ROOT/download/AloShetab-Offline-Test-v2.1.apk"
    APPNAME="الوشتاب — تست آفلاین"
    ;;
  CHIZINI)
    SRC="$REPO_ROOT/app-build/test-chizini"
    PKG="ir.chizini.test"
    OUT="$REPO_ROOT/download/ChiziNi-Offline-Test-v2.1.apk"
    APPNAME="چیزی‌نی — تست آفلاین"
    ;;
  *) echo "ورودی نامعتبر — ALOSHESTAB | CHIZINI"; exit 1;;
esac

mkdir -p "$W/classes" "$W/dexout" "$W/assets" "$KS_DIR" "$REPO_ROOT/download"

# ── keystore تست جداگانه (هرگز به مخزن نمی‌رود) ──────────────────────────────
if [ ! -f "$KS" ]; then
  keytool -genkeypair -v -keystore "$KS" -alias chizinitest \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$KS_PASS" -keypass "$KS_PASS" \
    -dname "CN=ChiziNi Team, OU=ChiziNi, O=ChiziNi team, L=Tehran, C=IR" >/dev/null 2>&1
  echo "── keystore تست ساخته شد: $KS"
fi

cd "$SRC"

echo "── ۱) aapt2 compile ($EDITION)"
"$BT/aapt2" compile --dir res -o "$W/res.zip"

echo "── ۲) aapt2 link + assets"
"$BT/aapt2" link -o "$W/base.apk" -I "$PLAT" \
  --manifest AndroidManifest.xml -A assets \
  --min-sdk-version 24 --target-sdk-version 34 \
  --version-code 210 --version-name 2.1-test \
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
"$BT/apksigner" verify "$OUT" && echo "OK — APK آفلاین تست ($EDITION) ساخته و امضا شد: $OUT"
"$BT/aapt2" dump badging "$OUT" | head -3
