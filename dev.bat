@echo off
rem ==========================================================
rem  Lark Editor - DEV mode (live reload, seconds).
rem
rem    src\**              -> renderer hot-reloads, no restart
rem    electron\main.ts    -> rebuilt, Electron restarts itself
rem    electron\preload.ts -> rebuilt, Electron restarts itself
rem
rem  Keep this console window open while you work; it is the dev
rem  server. Press Ctrl+C (twice) to stop.
rem
rem  For "just run the app" use lark.bat instead.
rem ==========================================================
setlocal
cd /d "%~dp0"
title Lark dev server - keep open, Ctrl+C to stop

rem VS Code / Cursor terminals export this; Electron would degrade to a plain
rem Node process and never open a window.
set "ELECTRON_RUN_AS_NODE="

where npm >nul 2>&1
if errorlevel 1 (
  echo.
  echo   [ERROR] npm not found on PATH.
  echo   Install Node.js LTS from https://nodejs.org/ then retry.
  echo.
  pause
  exit /b 1
)

if not exist "node_modules\" (
  echo [setup] First run - installing dependencies, a few minutes...
  call npm install || goto :failed
)

echo.
echo   Starting dev server. The app window opens on its own.
echo   Edit files under src\ and the window updates in about a second.
echo.
call npm run dev
if errorlevel 1 goto :failed

endlocal
exit /b 0

:failed
echo.
echo   [ERROR] Dev server exited with an error. Scroll up for the cause.
echo.
pause
exit /b 1
