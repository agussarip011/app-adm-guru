@echo off
title SI-GURU AI - Rapikan File Proyek Android Lama dari Folder Utama
cd /d "%~dp0"
echo.
echo ========================================================================
echo   MEMBERSIHKAN FILE PROYEK ANDROID LAMA DI FOLDER UTAMA - AMAN
echo ========================================================================
echo Skrip ini HANYA menghapus file proyek Android dan Capacitor versi lama
echo di folder utama karena semuanya sudah dipindahkan ke folder android-app.
echo File utama seperti index.html, manifest.json, sw.js, icons, Dapodik,
echo dan apps-script TIDAK akan disentuh.
echo.

for %%F in (
    "..\package.json"
    "..\capacitor.config.json"
    "..\env.config.example.js"
    "..\BUILD-ANDROID-APK.bat"
    "..\SIAPKAN-MOBILE-APP.bat"
    "..\PANDUAN-APLIKASI-ANDROID-IOS.md"
    "..\scripts\generate-mobile-icons.mjs"
    "..\scripts\prepare-mobile-www.mjs"
    "..\scripts\patch-mobile-permissions.mjs"
    "..\GENERATOR-LISENSI-SEKOLAH.html"
) do (
    if exist %%F (
        del /F /Q %%F >nul 2>nul
        echo [DIHAPUS] %%~F
    )
)

echo.
echo [SELESAI] Folder utama sekarang bersih. Semua file proyek Android
echo sekarang terpusat rapi di: %CD%
echo.
pause
