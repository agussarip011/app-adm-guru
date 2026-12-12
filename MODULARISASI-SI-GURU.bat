@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo ============================================================================
echo   SI-GURU AI - MODULARISASI KODE (CSS + HTML VIEWS + 7 MODUL JS)
echo ============================================================================
echo.

where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js tidak ditemukan di komputer ini!
    echo Silakan instal Node.js LTS terlebih dahulu dari: https://nodejs.org
    pause
    exit /b 1
)

node "%~dp0scripts\modularize.mjs"
if errorlevel 1 (
    echo.
    echo [ERROR] Proses modularisasi gagal! Tidak ada file asli yang rusak
    echo         ^(cek folder backup\index.monolith.backup.html bila diperlukan^).
    pause
    exit /b 1
)

echo.
echo Sekarang Bapak bisa mengklik 2x UPDATE-APPS-SCRIPT.bat untuk mengirim
echo semua sheet modular ke Google Apps Script.
echo.
pause
