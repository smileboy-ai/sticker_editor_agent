@echo off
:: Double-click: start Lark via VBS (no console window)
cd /d "%~dp0"
wscript //nologo "%~dp0lark.vbs"
