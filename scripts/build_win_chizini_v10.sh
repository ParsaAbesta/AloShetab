#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
# build_win_chizini_v10.sh — بستهٔ پرتابل ویندوز چیزی‌نی v1.0 (مشتری + ادمین)
#  سبک و بی‌نصب: موتور WebView2 خود ویندوز (Edge در حالت App) را اجرا می‌کند.
#  خروجی‌ها:
#    download/ChiziNi-Windows-x64.zip         → نسخهٔ مشتری
#    download/ChiziNi-Admin-Windows-x64.zip   → پنل مدیریت
# ─────────────────────────────────────────────────────────────
set -euo pipefail
REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WIN_SRC="$REPO_ROOT/app-build/win-src"
CUST_URL="https://www.aloshetab.ir/?lang=fa&edition=IRAN"
ADMIN_URL="https://www.aloshetab.ir/admin"

build_one() {
  local KIND="$1" APP_URL="$2" APP_NAME="$3" OUT="$4" W="$5"
  rm -rf "$W"; mkdir -p "$W/chizini"

  # config.json — همان الگوی APK (فقط https مجاز است)
  cat > "$W/chizini/config.json" <<EOF_CFG
{
  "url": "$APP_URL",
  "name": "$APP_NAME",
  "version": "1.0.0",
  "edition": "$KIND",
  "engine": "WebView2 (Edge App Mode)",
  "note": "ChiziNi v1.0 — شعار: هرچی واسه شما مسئله‌است...، واس ما چیزی‌نی.. پس از انتقال DNS دامنه، مقدار url را به آدرس chizini.ir تغییر دهید. فقط https مجاز است."
}
EOF_CFG

  # لانچر بی‌صدا (VBS) — اول Edge App Mode، بعد Chrome App Mode، در نهایت مرورگر پیش‌فرض
  cat > "$W/chizini/Start-ChiziNi.vbs" <<'EOF_VBS'
' ─── چیزی‌نی v1.0 — لانچر پرتابل (بی‌صدا) ───
Option Explicit
Dim fso, shell, cfgFile, url, exe, candidates, i
Const ForReading = 1
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")

' خواندن آدرس از config.json (جستجوی سادهٔ "url")
url = "https://www.aloshetab.ir/?lang=fa&edition=IRAN"
Set cfgFile = fso.OpenTextFile(fso.GetParentFolderName(WScript.ScriptFullName) & "\config.json", ForReading)
Dim txt: txt = cfgFile.ReadAll
cfgFile.Close
Dim re: Set re = New RegExp
re.Pattern = """url""\s*:\s*""([^""]+)"""
If re.Test(txt) Then url = re.Execute(txt)(0).SubMatches(0)

' یافتن مرورگر WebView2-capable
candidates = Array( _
  shell.ExpandEnvironmentStrings("%ProgramFiles(x86)%") & "\Microsoft\Edge\Application\msedge.exe", _
  shell.ExpandEnvironmentStrings("%ProgramFiles%") & "\Microsoft\Edge\Application\msedge.exe", _
  shell.ExpandEnvironmentStrings("%ProgramFiles(x86)%") & "\Google\Chrome\Application\chrome.exe", _
  shell.ExpandEnvironmentStrings("%ProgramFiles%") & "\Google\Chrome\Application\chrome.exe")

For i = 0 To UBound(candidates)
  If fso.FileExists(candidates(i)) Then
    exe = candidates(i)
    shell.Run """" & exe & """ --app=""" & url & """", 1, False
    WScript.Quit
  End If
Next
' فالبک: مرورگر پیش‌فرض
shell.Run """" & url & """", 1, False
EOF_VBS

  # ساخت میان‌بر دسکتاپ با آیکون برند
  cat > "$W/chizini/create-desktop-shortcut.vbs" <<'EOF_SC'
' ─── ساخت میان‌بر «چیزی‌نی» روی دسکتاپ ───
Option Explicit
Dim shell, lnk, desk, here, appName
Set shell = CreateObject("WScript.Shell")
desk = shell.SpecialFolders("Desktop")
here = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
Set fso = CreateObject("Scripting.FileSystemObject")
Set cfgFile = fso.OpenTextFile(here & "\config.json", 1)
Dim txt: txt = cfgFile.ReadAll
cfgFile.Close
Dim re: Set re = New RegExp
re.Pattern = """name""\s*:\s*""([^""]+)"""
If re.Test(txt) Then appName = re.Execute(txt)(0).SubMatches(0) Else appName = "چیزی‌نی"
Set lnk = shell.CreateShortcut(desk & "\" & appName & ".lnk")
lnk.TargetPath = here & "\Start-ChiziNi.vbs"
lnk.IconLocation = here & "\ChiziNi.ico,0"
lnk.WorkingDirectory = here
lnk.Description = "چیزی‌نی — هرچی واسه شما مسئله‌است...، واس ما چیزی‌نی. (v1.0)"
lnk.Save
MsgBox "میان‌بر «" & appName & "» روی دسکتاپ ساخته شد.", vbInformation, "چیزی‌نی v1.0"
EOF_SC

  # لانچر کنسولی فالبک
  cat > "$W/chizini/ChiziNi.cmd" <<'EOF_CMD'
@echo off
chcp 65001 >nul
rem چیزی‌نی v1.0 — اجرای مستقیم (فالبک اگر VBS کار نکرد)
cscript //nologo "%~dp0Start-ChiziNi.vbs"
EOF_CMD

  # آیکون برند سه‌رنگ
  cp "$WIN_SRC/ChiziNi.ico" "$W/chizini/ChiziNi.ico"

  # VBS باید UTF-16 LE با BOM باشد تا رشته‌های فارسی درست خوانده شوند (WScript ANSI نمی‌فهمد)
  python3 - "$W" <<'EOF_UTF16'
import os, sys
w = sys.argv[1]
for name in ('Start-ChiziNi.vbs', 'create-desktop-shortcut.vbs'):
    p = os.path.join(w, 'chizini', name)
    data = open(p, 'rb').read()
    if not data.startswith(b'\xff\xfe'):
        open(p, 'wb').write(b'\xff\xfe' + data.decode('utf-8').encode('utf-16-le'))
        print('UTF-16 LE OK:', name)
EOF_UTF16

  # راهنمای فارسی (UTF-8 با BOM برای نمایش درست در Notepad)
  cat > "$W/chizini/README-fa.txt" <<EOF_DOC
چیزی‌نی — نسخهٔ ویندوز v1.0 ($KIND) — پرتابل، بدون نصب
========================================================
اجرا: روی Start-ChiziNi.vbs دوبار کلیک کنید.
میان‌بر: یک بار create-desktop-shortcut.vbs را اجرا کنید — آیکون «$APP_NAME» روی دسکتاپ می‌آید.

پیش‌نیاز: ویندوز ۱۰ یا جدیدتر با Edge یا Chrome (روی هر ویندوز ۱۰ به‌روز، Edge از پیش نصب است).
آدرس برنامه داخل config.json تنظیم می‌شود — فقط https مجاز است.
این بسته نمایشگر وب‌اپ رسمی سایت چیزی‌نی است؛ هیچ داده‌ای روی دستگاه ذخیره نمی‌شود.

ChiziNi v1.0 — شعار: هرچی واسه شما مسئله‌است...، واس ما چیزی‌نی.
• پالت رسمی سه‌رنگ برند: سبز + بنفش + نارنجی
• پس از انتقال DNS به chizini.ir فقط مقدار url در config.json را عوض کنید و برنامه را دوباره باز کنید.
EOF_DOC
  python3 - "$W" <<'EOF_BOM'
import os, sys
p = os.path.join(sys.argv[1], 'chizini', 'README-fa.txt')
data = open(p, 'rb').read()
if not data.startswith(b'\xef\xbb\xbf'):
    open(p, 'wb').write(b'\xef\xbb\xbf' + data)
print('BOM OK')
EOF_BOM

  mkdir -p "$REPO_ROOT/download"
  rm -f "$OUT"
  (cd "$W" && zip -q -r -9 "$OUT" chizini)
  echo "OK — $OUT"
  unzip -l "$OUT" | tail -10
}

build_one "IRAN"  "$CUST_URL"  "چیزی‌نی"              "$REPO_ROOT/download/ChiziNi-Windows-x64.zip"       /tmp/win-chizini-cust
build_one "ADMIN" "$ADMIN_URL" "چیزی‌نی — پنل مدیریت"  "$REPO_ROOT/download/ChiziNi-Admin-Windows-x64.zip" /tmp/win-chizini-admin
