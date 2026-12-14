@echo off
chcp 65001 >nul
rem ChiziNi Order v1.0 - direct launcher (fallback if VBS blocked)
cscript //nologo "%~dp0Start-ChiziNiOrder.vbs"
