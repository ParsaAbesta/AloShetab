#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
# build_win_v02.sh — بستهٔ پرتابل ویندوز الو شتاب + سفارش‌گیر v0.2
#  سبک و بی‌نصب: موتور WebView2 خود ویندوز (Edge در حالت App) را اجرا می‌کند؛
#  نیازی به نصب چیزی ندارد — کافی است Start-AloShetab.vbs را اجرا کنید.
#  این بسته دو لانچر دارد: اپ مشتری (الوشتاب) + اپ ادمین (پنل مدیریت).
#  خروجی: download/AloShetab-Windows-v0.2.zip
# ─────────────────────────────────────────────────────────────
set -euo pipefail
REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$REPO_ROOT/app-build/win-src"
OUT="$REPO_ROOT/download/AloShetab-Windows-v0.2.zip"
W=/tmp/win-v02
APP_URL="https://www.aloshetab.ir/?lang=fa&edition=IRAN"
ADMIN_URL="https://www.aloshetab.ir/admin"

rm -rf "$W"; mkdir -p "$W/win-portable"

# config.json — همان الگوی APK (فقط https مجاز است)
cat > "$W/win-portable/config.json" <<EOF_CFG
{
  "url": "$APP_URL",
  "name": "الوشتاب",
  "edition": "IRAN",
  "version": "1.1.2-sg0.2",
  "engine": "WebView2 (Edge App Mode)",
  "note": "v1.1 + سفارش‌گیر v0.2 — آپشن کامل سفارش‌گیر داخل بخش ثبت سفارش؛ ثبت مدل دقیق برای همهٔ خدمات/ریزخدمات اختیاری است. فقط https مجاز است."
}
EOF_CFG

# لانچر بی‌صدا اپ مشتری (VBS) — اول Edge App Mode، بعد Chrome App Mode، در نهایت مرورگر پیش‌فرض
cat > "$W/win-portable/Start-AloShetab.vbs" <<'EOF_VBS'
' ─── الوشتاب + سفارش‌گیر v0.2 — لانچر پرتابل (بی‌صدا) ───
Option Explicit
Dim fso, shell, cfgFile, url, exe, base, candidates, i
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

# لانچر بی‌صدا اپ ادمین (VBS) — آدرس مستقیم پنل مدیریت
cat > "$W/win-portable/Start-AloShetab-Admin.vbs" <<'EOF_ADM'
' ─── الوشتاب — پنل ادمین (سفارش‌گیر v0.2) — لانچر پرتابل ───
Option Explicit
Dim fso, shell, exe, candidates, i
Const ADMIN_URL = "https://www.aloshetab.ir/admin"
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")

candidates = Array( _
  shell.ExpandEnvironmentStrings("%ProgramFiles(x86)%") & "\Microsoft\Edge\Application\msedge.exe", _
  shell.ExpandEnvironmentStrings("%ProgramFiles%") & "\Microsoft\Edge\Application\msedge.exe", _
  shell.ExpandEnvironmentStrings("%ProgramFiles(x86)%") & "\Google\Chrome\Application\chrome.exe", _
  shell.ExpandEnvironmentStrings("%ProgramFiles%") & "\Google\Chrome\Application\chrome.exe")

For i = 0 To UBound(candidates)
  If fso.FileExists(candidates(i)) Then
    exe = candidates(i)
    shell.Run """" & exe & """ --app=""" & ADMIN_URL & """", 1, False
    WScript.Quit
  End If
Next
shell.Run """" & ADMIN_URL & """", 1, False
EOF_ADM

# ساخت میان‌بر دسکتاپ با آیکون برند (اپ مشتری + اپ ادمین)
cat > "$W/win-portable/create-desktop-shortcut.vbs" <<'EOF_SC'
' ─── ساخت میان‌برهای «الوشتاب» و «الوشتاب ادمین» روی دسکتاپ ───
Option Explicit
Dim shell, lnk, desk, here
Set shell = CreateObject("WScript.Shell")
desk = shell.SpecialFolders("Desktop")
here = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
Set lnk = shell.CreateShortcut(desk & "\الوشتاب.lnk")
lnk.TargetPath = here & "\Start-AloShetab.vbs"
lnk.IconLocation = here & "\AloShetab.ico,0"
lnk.WorkingDirectory = here
lnk.Description = "الوشتاب + سفارش‌گیر v0.2"
lnk.Save
Set lnk = shell.CreateShortcut(desk & "\الوشتاب ادمین.lnk")
lnk.TargetPath = here & "\Start-AloShetab-Admin.vbs"
lnk.IconLocation = here & "\AloShetab.ico,0"
lnk.WorkingDirectory = here
lnk.Description = "الوشتاب — پنل ادمین (سفارش‌گیر v0.2)"
lnk.Save
MsgBox "میان‌برهای «الوشتاب» و «الوشتاب ادمین» روی دسکتاپ ساخته شدند.", vbInformation, "الوشتاب v0.2"
EOF_SC

# لانچر کنسولی فالبک
cat > "$W/win-portable/AloShetab.cmd" <<'EOF_CMD'
@echo off
chcp 65001 >nul
rem الوشتاب + سفارش‌گیر v0.2 — اجرای مستقیم (فالبک اگر VBS کار نکرد)
cscript //nologo "%~dp0Start-AloShetab.vbs"
EOF_CMD
cat > "$W/win-portable/AloShetab-Admin.cmd" <<'EOF_CMD2'
@echo off
chcp 65001 >nul
rem الوشتاب — پنل ادمین (سفارش‌گیر v0.2) — اجرای مستقیم
cscript //nologo "%~dp0Start-AloShetab-Admin.vbs"
EOF_CMD2

# آیکون برند
cp "$SRC/AloShetab.ico" "$W/win-portable/AloShetab.ico"
# VBS باید UTF-16 LE با BOM باشد تا رشته‌های فارسی درست خوانده شوند (WScript ANSI نمی‌فهمد)
python3 - <<'EOF_UTF16'
import os
for name in ('Start-AloShetab.vbs', 'Start-AloShetab-Admin.vbs', 'create-desktop-shortcut.vbs'):
    p = '/tmp/win-v02/win-portable/' + name
    data = open(p, 'rb').read()
    if not data.startswith(b'\xff\xfe'):
        open(p, 'wb').write(b'\xff\xfe' + data.decode('utf-8').encode('utf-16-le'))
        print('UTF-16 LE OK:', name)
EOF_UTF16


# راهنمای فارسی (UTF-8 با BOM برای نمایش درست در Notepad)
cat > "$W/win-portable/README-fa.txt" <<'EOF_DOC'
الوشتاب — نسخهٔ ویندوز v0.2 (پرتابل، بدون نصب) + سفارش‌گیر v0.2
================================================
اجرا: روی Start-AloShetab.vbs دوبار کلیک کنید (اپ مشتری).
پنل ادمین: روی Start-AloShetab-Admin.vbs دوبار کلیک کنید.
میان‌بر: یک بار create-desktop-shortcut.vbs را اجرا کنید — دو آیکون «الوشتاب» و «الوشتاب ادمین» روی دسکتاپ می‌آید.

پیش‌نیاز: ویندوز ۱۰ یا جدیدتر با Edge یا Chrome (روی هر ویندوز ۱۰ به‌روز، Edge از پیش نصب است).
آدرس برنامه داخل config.json تنظیم می‌شود — فقط https مجاز است.
این بسته نمایشگر وب‌اپ رسمی www.aloshetab.ir است؛ هیچ داده‌ای روی دستگاه ذخیره نمی‌شود.

تغییرات سفارش‌گیر v0.2 (۱۴۰۵/۰۹/۱۶):
• آپشن کامل سفارش‌گیر داخل بخش «ثبت سفارش» سایت — سوییچ «کاتالوگ کامل سفارش‌گیر / خدمات پایهٔ الو شتاب»
• ثبت مدل دقیق دستگاه/خودرو برای همهٔ خدمات و ریزخدمات «آپشن اختیاری» است — هیچ سفارشی بدون مدل رد نمی‌شود
• کاتالوگ ۲۵ خدمت + ۱۲۴ ریزخدمت (فنی، خانه، کسب‌وکار، پروژه، خودرو، جهانی، میز کالا)
• فاکتور مشتری با کد SG-XXXXXX + ارسال به ایمیل و پنل ادمین + پیگیری دو‌عامله
EOF_DOC
python3 - <<'EOF_BOM'
p = '/tmp/win-v02/win-portable/README-fa.txt'
data = open(p, 'rb').read()
if not data.startswith(b'\xef\xbb\xbf'):
    open(p, 'wb').write(b'\xef\xbb\xbf' + data)
print('BOM OK')
EOF_BOM

mkdir -p "$REPO_ROOT/download"
rm -f "$OUT"
(cd "$W" && zip -q -r -9 "$OUT" win-portable)
echo "OK — $OUT"
unzip -l "$OUT" | tail -14
