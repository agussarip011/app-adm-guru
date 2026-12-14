@echo off
title SI-GURU AI - Rapikan Workspace ke Arsip Aman
cd /d "%~dp0"

echo.
echo ========================================================================
echo   SI-GURU AI - MERAPIKAN FILE LAMA KE FOLDER _arsip_lama (TANPA HAPUS)
echo ========================================================================
echo [INFO] Skrip ini TIDAK menghapus file apa pun. File lama hanya dipindahkan
echo        ke folder _arsip_lama\ supaya folder utama bersih dan tidak membingungkan.
echo.

if not exist "siguru-vite\src\main.js" goto :ERR_NO_VITE
if not exist "siguru-vite\dist\index.html" goto :ERR_NO_DIST

if not exist "_arsip_lama" mkdir "_arsip_lama"
if not exist "_arsip_lama\scripts" mkdir "_arsip_lama\scripts"

if exist "index.html" (
    move /Y "index.html" "_arsip_lama\index.monolith.backup.html" >nul
    echo [ARSIP] index.html --^> _arsip_lama\index.monolith.backup.html
)
if exist "vercel.json" (
    move /Y "vercel.json" "_arsip_lama\vercel.json" >nul
    echo [ARSIP] vercel.json --^> _arsip_lama\vercel.json
)
if exist "mcp-kanal.mjs" (
    move /Y "mcp-kanal.mjs" "_arsip_lama\mcp-kanal.mjs" >nul
    echo [ARSIP] mcp-kanal.mjs --^> _arsip_lama\mcp-kanal.mjs
)
if exist "opencode.json" (
    move /Y "opencode.json" "_arsip_lama\opencode.json" >nul
    echo [ARSIP] opencode.json --^> _arsip_lama\opencode.json
)
if exist "scripts\modularize.mjs" (
    move /Y "scripts\modularize.mjs" "_arsip_lama\scripts\modularize.mjs" >nul
    echo [ARSIP] scripts\modularize.mjs --^> _arsip_lama\scripts\modularize.mjs
)
if exist "scripts\sync-apps-script.mjs" (
    move /Y "scripts\sync-apps-script.mjs" "_arsip_lama\scripts\sync-apps-script.mjs" >nul
    echo [ARSIP] scripts\sync-apps-script.mjs --^> _arsip_lama\scripts\sync-apps-script.mjs
)

echo.
echo ========================================================================
echo   SELESAI! Folder utama sekarang bersih (1 Pintu di siguru-vite\):
echo   - siguru-vite\        = Sumber kode utama + hasil build dist\
echo   - android-app\        = Pembungkus APK Android + Generator Lisensi
echo   - apps-script\        = Backend Google Drive (Code.gs)
echo   - siguru-rust-backend\= Backend Rust lokal / VPS (Opsi 2 aman)
echo   - _arsip_lama\        = Cadangan aman file monolit lama
echo ========================================================================
goto :SELESAI

:ERR_NO_VITE
echo [DIBATALKAN] siguru-vite\src\main.js belum ditemukan. Tidak ada file yang dipindahkan.
goto :SELESAI

:ERR_NO_DIST
echo [DIBATALKAN] siguru-vite\dist\index.html belum di-build.
echo Jalankan siguru-vite\BUILD-UNTUK-DEPLOY.bat dulu, lalu jalankan skrip ini lagi.

:SELESAI
echo.
pause
