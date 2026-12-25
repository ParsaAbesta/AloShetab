#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
# build_win_chizini_v136.sh — بستهٔ پرتابل ویندوز چیزی‌نی v1.4.5 — شماره‌گذاری جدید پنل‌ها (پیام ۳۸)
#  سبک و بی‌نصب: موتور WebView2 خود ویندوز (Edge/Chrome در حالت App) را اجرا می‌کند.
#  خروجی‌ها — شماره‌گذاری جدید:
#    download/ChiziNi-P1-Customer-Windows-x64-v1.4.5.zip     → پنل ۱ — مشتری ایران
#    download/ChiziNi-P2-World-Windows-x64-v1.4.5.zip        → پنل ۲ — مشتری جهانی
#    download/ChiziNi-P3-Admin-Windows-x64-v1.4.5.zip        → پنل ۳ — پنل مدیریت
#    download/ChiziNi-P4-Hamkar-Windows-x64-v1.4.5.zip       → پنل ۴ — پنل همکار و معرف
#    download/ChiziNi-P5-GatewayTest-Windows-x64-v1.4.5.zip  → پنل ۵ — تست درگاه پرداخت
# ─────────────────────────────────────────────────────────────
set -euo pipefail
REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ICON_SRC="$REPO_ROOT/app-build/win-src/ChiziNi.ico"
VER="1.4.5"

build_one() {
  local KIND="$1" APP_URL="$2" APP_NAME="$3" LAUNCH_BASE="$4" OUT="$5" NOTE="$6"
  local W="/tmp/winbuild-chizini-$KIND"
  rm -rf "$W"; mkdir -p "$W/chizini"

  cat > "$W/chizini/config.json" <<EOF_CFG
{
  "url": "$APP_URL",
  "name": "$APP_NAME",
  "version": "$VER",
  "edition": "$KIND",
  "engine": "WebView2 (Edge App Mode)",
  "note": "$NOTE"
}
EOF_CFG

  cat > "$W/chizini/Start-$LAUNCH_BASE.vbs" <<'EOF_VBS'
' --- ChiziNi portable launcher (silent) ---
Option Explicit
Dim fso, shell, cfgFile, url, exe, candidates, i
Const ForReading = 1
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")

' read url from config.json (simple "url" search)
url = "https://www.chizini.ir/"
Set cfgFile = fso.OpenTextFile(fso.GetParentFolderName(WScript.ScriptFullName) & "\config.json", ForReading)
Dim txt: txt = cfgFile.ReadAll
cfgFile.Close
Dim re: Set re = New RegExp
re.Pattern = """url""\s*:\s*""([^""]+)"""
If re.Test(txt) Then url = re.Execute(txt)(0).SubMatches(0)

' find WebView2-capable browser
candidates = Array( _
  "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe", _
  "C:\Program Files\Microsoft\Edge\Application\msedge.exe", _
  "C:\Program Files\Google\Chrome\Application\chrome.exe", _
  "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe")
exe = ""
For i = 0 To UBound(candidates)
  If fso.FileExists(candidates(i)) Then exe = candidates(i) : Exit For
Next

If exe <> "" Then
  shell.Run """" & exe & """ --app=" & url, 1, False
Else
  shell.Run """" & url & """", 1, False
End If
EOF_VBS

  cat > "$W/chizini/$LAUNCH_BASE.cmd" <<EOF_CMD
@echo off
rem --- ChiziNi v$VER quick run ---
cscript //nologo "%~dp0Start-$LAUNCH_BASE.vbs"
EOF_CMD

  cat > "$W/chizini/README-fa.txt" <<EOF_README
چیزی‌نی — ChiziNi v$VER ($APP_NAME)
====================================================
هرچی واسه شما مسئله‌است...، واس ما چیزی‌نی.

اجرای برنامه:
  ۱) فایل Start-$LAUNCH_BASE.vbs را دوبار کلیک کنید (بی‌صدا).
  ۲) یا فایل $LAUNCH_BASE.cmd را اجرا کنید.
موتور نمایش: WebView2 ویندوز (Edge/Chrome در حالت App) — بدون نصب.

آدرس برنامه: $APP_URL
$NOTE

نکته: در صورت نیاز به تغییر آدرس، فقط config.json را ویرایش کنید.
ChiziNi team — https://www.chizini.ir
EOF_README

  cp "$ICON_SRC" "$W/chizini/ChiziNi.ico"
  (cd "$W" && zip -q -r "$OUT" chizini)
  echo "OK — $OUT"
}

build_one IRAN "https://www.chizini.ir/?lang=fa&edition=IRAN" "چیزی‌نی — مشتری (پنل ۱)" "ChiziNi" \
  "$REPO_ROOT/download/ChiziNi-P1-Customer-Windows-x64-v$VER.zip" \
  "پنل ۱ — اپ مشتری: سفارش خدمات و کالا، پیگیری، پنل همکار از منو."
build_one WORLD "https://www.chizini.ir/?lang=en&edition=WORLD" "چیزی‌نی — مشتری جهانی (پنل ۲)" "ChiziNiWorld" \
  "$REPO_ROOT/download/ChiziNi-P2-World-Windows-x64-v$VER.zip" \
  "پنل ۲ — اپ مشتری جهانی (انگلیسی): همان امکانات نسخهٔ ایران."
build_one ADMIN "https://www.chizini.ir/admin" "چیزی‌نی — پنل مدیریت (پنل ۳)" "ChiziNiAdmin" \
  "$REPO_ROOT/download/ChiziNi-P3-Admin-Windows-x64-v$VER.zip" \
  "پنل ۳ — پنل مدیریت: سفارش‌ها، کیف پول و تأیید نهایی، همکاران، موقعیت زنده، گزارش‌ها."
build_one HAMKAR "https://www.chizini.ir/hamkar" "چیزی‌نی — پنل همکار (پنل ۴)" "ChiziNiHamkar" \
  "$REPO_ROOT/download/ChiziNi-P4-Hamkar-Windows-x64-v$VER.zip" \
  "پنل ۴ — پنل همکار و معرف: کد معرف و QR، درآمد و کیف پول، سفارش‌های فنی، پیام‌ها."
build_one GATEWAYTEST "https://www.chizini.ir/pay-test" "چیزی‌نی — تست درگاه (پنل ۵)" "ChiziNiGatewayTest" \
  "$REPO_ROOT/download/ChiziNi-P5-GatewayTest-Windows-x64-v$VER.zip" \
  "پنل ۵ — تست درگاه پرداخت ۱٬۰۰۰ تومانی (صفحهٔ داخلی فنی)."
echo "DONE Windows v$VER"
