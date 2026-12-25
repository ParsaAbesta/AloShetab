#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
# build_ipa_chizini_v136.sh — ساخت ۵ IPA چیزینی v1.4.5 (فقط روی macOS با Xcode) — پیام ۳۸
#  اجرا: bash scripts/build_ipa_chizini_v136.sh   (نیازمند xcodegen + Xcode 15+)
#  خروجی‌ها — شماره‌گذاری جدید (IPA بدون امضا — نصب با Sideloadly/AltStore یا امضای Apple Developer):
#    download/ChiziNi-P1-Customer-IR-v1.4.5.ipa
#    download/ChiziNi-P2-Customer-World-v1.4.5.ipa
#    download/ChiziNi-P3-Admin-v1.4.5.ipa
#    download/ChiziNi-P4-Hamkar-v1.4.5.ipa
#    download/ChiziNi-P5-GatewayTest-v1.4.5.ipa
# ─────────────────────────────────────────────────────────────
set -euo pipefail
REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VER="1.4.5"
mkdir -p "$REPO_ROOT/download"

command -v xcodegen >/dev/null 2>&1 || { echo "xcodegen not found — run: brew install xcodegen"; exit 1; }

for KIND in IR WORLD ADMIN HAMKAR GATEWAYTEST; do
  TGT="/tmp/iosbuild-chizini-v136-$KIND"
  bash "$REPO_ROOT/scripts/stage_ios_app_v136.sh" "$KIND" "$TGT"
  cd "$TGT"
  xcodegen generate
  PROJ=$(ls -d ChiziNi*.xcodeproj | head -1)
  echo "-- xcodebuild ($KIND)"
  xcodebuild -project "$PROJ" -scheme App -sdk iphoneos -configuration Release build \
    CODE_SIGNING_ALLOWED=NO CODE_SIGN_IDENTITY="" CODE_SIGNING_REQUIRED=NO \
    -derivedDataPath dd -quiet || xcodebuild -project "$PROJ" -scheme App -sdk iphoneos -configuration Release build \
    CODE_SIGNING_ALLOWED=NO CODE_SIGN_IDENTITY="" CODE_SIGNING_REQUIRED=NO -derivedDataPath dd | tail -20
  APP=$(ls -d dd/Build/Products/Release-iphoneos/*.app | head -1)
  rm -rf Payload; mkdir -p Payload
  cp -R "$APP" Payload/
  case "$KIND" in
    IR)          OUT="$REPO_ROOT/download/ChiziNi-P1-Customer-IR-v$VER.ipa";;
    WORLD)       OUT="$REPO_ROOT/download/ChiziNi-P2-Customer-World-v$VER.ipa";;
    ADMIN)       OUT="$REPO_ROOT/download/ChiziNi-P3-Admin-v$VER.ipa";;
    HAMKAR)      OUT="$REPO_ROOT/download/ChiziNi-P4-Hamkar-v$VER.ipa";;
    GATEWAYTEST) OUT="$REPO_ROOT/download/ChiziNi-P5-GatewayTest-v$VER.ipa";;
  esac
  rm -f "$OUT"
  zip -q -r "$OUT" Payload
  echo "OK — $OUT"
done
echo "DONE IPA v$VER"
