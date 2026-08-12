@echo off
rem ==========================================================
rem  Lark Editor launcher - just double-click this file.
rem  Self-contained build: Node.js / npm are NOT required.
rem  Keep this .bat inside the same folder as "Lark Editor.exe".
rem ==========================================================
cd /d "%~dp0"

rem Some editors/terminals (VS Code, Cursor) export this; it makes the app
rem silently degrade to a plain Node process and never open a window.
set "ELECTRON_RUN_AS_NODE="

if not exist "Lark Editor.exe" (
  echo.
  echo   [ERROR] "Lark Editor.exe" was not found next to this file.
  echo.
  echo   Move this .bat back into the Lark-Editor folder and retry.
  echo.
  pause
  exit /b 1
)

start "" "Lark Editor.exe"
exit
