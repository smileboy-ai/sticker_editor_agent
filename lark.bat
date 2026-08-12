@echo off
rem ==========================================================
rem  Lark Editor - double-click to start.
rem  First run installs deps and builds, so it takes a while;
rem  later runs open straight away. Needs Node.js LTS installed.
rem ==========================================================
cd /d "%~dp0"

rem Editors/terminals (VS Code, Cursor) export this. Electron then degrades to a
rem plain Node process and no window ever appears. Child processes inherit our
rem environment, so clearing it here also covers electron.exe.
set "ELECTRON_RUN_AS_NODE="

wscript //nologo "%~dp0lark.vbs"
