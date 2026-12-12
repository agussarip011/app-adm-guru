@echo off
chcp 65001 >nul
setlocal

echo ============================================================================
echo   SI-GURU AI - BUKA APLIKASI & KONEKSI LANGSUNG DAPODIK
echo ============================================================================
echo.

where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js tidak ditemukan di komputer ini!
    echo Silakan instal Node.js LTS terlebih dahulu dari: https://nodejs.org
    echo Setelah terinstal, tutup dan jalankan ulang file ini.
    pause
    exit /b 1
)

node "%~dp0scripts\siguru-server.mjs" --open
echo.
pause
