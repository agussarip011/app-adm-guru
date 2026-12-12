@echo off
chcp 65001 >nul
setlocal

where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js tidak ditemukan di komputer ini!
    echo Silakan instal Node.js LTS terlebih dahulu dari: https://nodejs.org
    echo Setelah terinstal, tutup dan jalankan ulang file ini.
    pause
    exit /b 1
)

if /I "%~1"=="--cli" (
    node "%~dp0scripts\fetch-dapodik.mjs" %*
    echo.
    pause
    exit /b %errorlevel%
)

echo ============================================================================
echo   SI-GURU AI - TARIK DATA DAPODIK TERPADU (LANGSUNG DI DALAM APLIKASI)
echo ============================================================================
echo.
node "%~dp0scripts\siguru-server.mjs" --open --hash #admin-dapodik
echo.
pause
