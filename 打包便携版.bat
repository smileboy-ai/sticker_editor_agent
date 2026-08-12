@echo off
rem ==========================================================
rem  Build the self-contained Windows portable build.
rem  Output (git-ignored, do NOT commit - attach to a Release):
rem    release\Lark-Editor-<version>-portable.exe   single file
rem    release\win-unpacked\                        folder + 启动Lark.bat
rem  Needs Node.js LTS installed. Takes a few minutes.
rem ==========================================================
cd /d "%~dp0"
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
  echo [1/2] Installing dependencies, this can take a few minutes...
  call npm install || goto :failed
)

echo [2/2] Packaging portable build...
call npm run dist || goto :failed

rem Ship the double-click launcher next to the unpacked exe.
if exist "release\win-unpacked\Lark Editor.exe" (
  if exist "dist-launcher\启动Lark.bat" copy /y "dist-launcher\启动Lark.bat" "release\win-unpacked\" >nul
  if exist "dist-launcher\使用说明.txt" copy /y "dist-launcher\使用说明.txt" "release\win-unpacked\" >nul
)

echo.
echo   Done. Output is in the release\ folder:
dir /b "release\*.exe" 2>nul
echo.
echo   Send either the single portable .exe, or zip release\win-unpacked\
echo   (which contains 启动Lark.bat) and share that.
echo.
pause
exit /b 0

:failed
echo.
echo   [ERROR] Build failed. Scroll up for the first error.
echo.
pause
exit /b 1
