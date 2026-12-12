@echo off
title SI-GURU AI - Siapkan Paket Aplikasi Mobile android-app\www
cd /d "%~dp0"
echo.
echo ========================================================================
echo   SI-GURU AI - MENYIAPKAN IKON PNG DAN BUNDLE OFFLINE android-app\www
echo ========================================================================
echo.

where node >nul 2>nul
if errorlevel 1 goto :NO_NODE

echo Menjalankan scripts\prepare-mobile-www.mjs ...
node scripts\prepare-mobile-www.mjs
if errorlevel 1 goto :ERR_WWW

echo.
echo [SUKSES] Ikon PNG dan folder android-app\www sudah siap.
echo - Untuk file APK Android: jalankan BUILD-ANDROID-APK.bat di folder ini.
echo - Untuk PWA Android dan iOS: upload isi android-app\www atau folder utama ke hosting HTTPS.
echo.
goto :SELESAI

:NO_NODE
echo [ERROR] Node.js belum terpasang di komputer ini.
echo Silakan pasang Node.js versi 18 atau 20 dari https://nodejs.org/ terlebih dahulu.
echo.
goto :SELESAI

:ERR_WWW
echo.
echo [GAGAL] Terjadi kesalahan saat menyiapkan bundle www.
echo.
goto :SELESAI

:SELESAI
pause
