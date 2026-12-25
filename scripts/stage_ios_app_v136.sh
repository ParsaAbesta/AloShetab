#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
# stage_ios_app_v136.sh — آماده‌سازی سورس Xcode هر پنل — ChiziNi v1.4.5 (پیام ۳۸)
#  استفاده: bash scripts/stage_ios_app_v136.sh <IR|WORLD|ADMIN|HAMKAR|GATEWAYTEST> <TARGET_DIR>
#  خروجی: سورس آمادهٔ xcodegen (Swift + config.json + Assets.xcassets + project.yml + README)
# ─────────────────────────────────────────────────────────────
set -euo pipefail
KIND="${1:?kind required}"
TGT="${2:?target dir required}"
REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VER="1.4.5"
VCODE=145

case "$KIND" in
  IR)
    SRC="$REPO_ROOT/app-build/ios-src"
    URL="https://www.chizini.ir/?lang=fa&edition=IRAN"
    BUNDLE="ir.chizini.app"
    NAME="چیزی‌نی"
    CNAME="چیزی‌نی"
    ;;
  WORLD)
    SRC="$REPO_ROOT/app-build/ios-src"
    URL="https://www.chizini.ir/?lang=en&edition=WORLD"
    BUNDLE="ir.chizini.app"
    NAME="ChiziNi World"
    CNAME="ChiziNi"
    ;;
  ADMIN)
    SRC="$REPO_ROOT/app-build/ios-src-admin"
    URL="https://www.chizini.ir/admin"
    BUNDLE="ir.chizini.admin"
    NAME="چیزی‌نی — پنل مدیریت"
    CNAME="چیزی‌نی — پنل مدیریت"
    ;;
  HAMKAR)
    SRC="$REPO_ROOT/app-build/ios-src-hamkar"
    URL="https://www.chizini.ir/hamkar"
    BUNDLE="ir.chizini.hamkar"
    NAME="چیزی‌نی — پنل همکار"
    CNAME="چیزی‌نی — پنل همکار"
    ;;
  GATEWAYTEST)
    SRC="$REPO_ROOT/app-build/ios-src"
    URL="https://www.chizini.ir/pay-test"
    BUNDLE="ir.chizini.paytest"
    NAME="چیزی‌نی — تست درگاه"
    CNAME="چیزی‌نی — تست درگاه"
    ;;
  *) echo "invalid kind — IR | WORLD | ADMIN | HAMKAR | GATEWAYTEST"; exit 1;;
esac

rm -rf "$TGT"; mkdir -p "$TGT"

# ۱) سورس‌های Swift همان پوسته (فایل‌های ChiziNi*)
cp "$SRC"/ChiziNi*.swift "$TGT/"

# ۱-ب) پاکسازی برند در سورس — فقط دامنهٔ chizini.ir (قاعدهٔ پیام ۳۷؛ AloShetab سایت مجزا است)
python3 - "$TGT" <<'PYEOF'
import sys, glob, io, os
tgt = sys.argv[1]
for f in glob.glob(os.path.join(tgt, "ChiziNi*.swift")):
    s = io.open(f, encoding="utf-8").read()
    s = s.replace("aloshetab.ir", "chizini.ir")
    s = s.replace('host.hasSuffix("chizini.ir") || host.hasSuffix("chizini.ir")',
                  'host.hasSuffix("chizini.ir")')
    s = s.replace("// chizini.ir (تا انتقال DNS) و chizini.ir (دامنهٔ جدید)",
                  "// chizini.ir — دامنهٔ رسمی")
    io.open(f, "w", encoding="utf-8", newline="").write(s)
PYEOF

# ۲) config.json مخصوص پنل — فقط https
cat > "$TGT/config.json" <<EOF
{
  "url": "$URL",
  "name": "$CNAME",
  "edition": "$KIND",
  "version": "$VER",
  "note": "ChiziNi v$VER — شماره‌گذاری جدید پنل‌ها. فقط https مجاز است."
}
EOF

# ۳) آیکون — Assets.xcassets (تک‌سایز ۱۰۲۴)
mkdir -p "$TGT/Assets.xcassets/AppIcon.appiconset"
cat > "$TGT/Assets.xcassets/Contents.json" <<'EOF'
{
  "info" : { "author" : "xcode", "version" : 1 }
}
EOF
ICON_SRC="$SRC/AppIcon-1024.png"
[ -f "$ICON_SRC" ] || ICON_SRC="$REPO_ROOT/app-build/ios-src-hamkar/AppIcon-1024.png"
cp "$ICON_SRC" "$TGT/Assets.xcassets/AppIcon.appiconset/AppIcon-1024.png"
cat > "$TGT/Assets.xcassets/AppIcon.appiconset/Contents.json" <<'EOF'
{
  "images" : [
    {
      "filename" : "AppIcon-1024.png",
      "idiom" : "universal",
      "platform" : "ios",
      "size" : "1024x1024"
    }
  ],
  "info" : { "author" : "xcode", "version" : 1 }
}
EOF

# ۴) project.yml — برای xcodegen (همهٔ پنل‌ها یک الگو)
cat > "$TGT/project.yml" <<EOF
name: ChiziNi$(echo "$KIND" | tr -d '-')
options:
  bundleIdPrefix: ir.chizini
  createIntermediateGroups: true
targets:
  App:
    type: application
    platform: iOS
    deploymentTarget: "15.0"
    sources:
      - path: .
        excludes:
          - "*.md"
          - "*.yml"
    settings:
      base:
        PRODUCT_BUNDLE_IDENTIFIER: $BUNDLE
        MARKETING_VERSION: "$VER"
        CURRENT_PROJECT_VERSION: $VCODE
        GENERATE_INFOPLIST_FILE: "YES"
        INFOPLIST_KEY_UILaunchScreen_Generation: "YES"
        INFOPLIST_KEY_CFBundleDisplayName: "$NAME"
        ASSETCATALOG_COMPILER_APPICON_NAME: AppIcon
        TARGETED_DEVICE_FAMILY: "1,2"
        SWIFT_VERSION: "5.9"
EOF

# ۵) README فارسی
cat > "$TGT/README-fa.md" <<EOF
# چیزی‌نی — ChiziNi v$VER ($NAME)

پوستهٔ iOS نمایشگر وب‌اپ چیزی‌نی — آدرس از \`config.json\` خوانده می‌شود (فقط https).
شماره‌گذاری جدید پنل‌ها (۱۴۰۵/۱۰/۰۴): پنل ۱ مشتری ایران | پنل ۲ مشتری جهانی | پنل ۳ مدیریت | پنل ۴ همکار | پنل ۵ تست درگاه

ساخت روی مک (با Xcode 15+):
  ۱) \`brew install xcodegen\`
  ۲) \`xcodegen generate\`
  ۳) \`open ChiziNi*.xcodeproj\` و بیلد روی دستگاه/شبیه‌ساز؛ برای انتشار، امضای حساب Apple Developer لازم است.
  یا بدون مک: این پوشه را در Sideloadly/AltStore با Apple ID شخصی امضا و نصب کنید (فایل IPA آماده هم در بستهٔ تحویلی هست).

آدرس برنامه: $URL
ChiziNi team — https://www.chizini.ir
EOF

echo "STAGED — $KIND -> $TGT"
