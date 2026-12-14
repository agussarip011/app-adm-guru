@echo off
title SI-GURU AI - Siapkan Proyek Vite Multi-File
cd /d "%~dp0"

echo.
echo ========================================================================
echo   SI-GURU AI - MIGRASI OTOMATIS KE PROYEK VITE MODULAR DAN ANTI-LAG
echo ========================================================================
echo [INFO] File asli ..\index.html TIDAK akan diubah atau dihapus.
echo.

where node >nul 2>nul
if errorlevel 1 goto :ERR_NO_NODE

where npm >nul 2>nul
if errorlevel 1 goto :ERR_NO_NODE

echo [LANGKAH 1/3] Mengekstrak CSS, HTML, JS, dan aset dari ..\index.html ...
call node scripts/extract-from-monolith.mjs
if errorlevel 1 goto :ERR_EXTRACT

echo.
echo [LANGKAH 2/3] Menginstal dependensi Vite dan library lokal (npm install)...
call npm install
if errorlevel 1 goto :ERR_NPM_INSTALL

echo.
echo [LANGKAH 3/3] Membangun paket produksi terkompresi (npm run build)...
call npm run build
if errorlevel 1 goto :ERR_BUILD

echo.
echo ========================================================================
echo   SUKSES! Proyek Vite siap di: %CD%\dist
echo   - Untuk mode pengembangan: klik JALANKAN-DEV-SERVER.bat
echo   - Untuk upload ke Vercel / Netlify / Cloudflare Pages: folder dist\
echo ========================================================================
goto :SELESAI

:ERR_NO_NODE
echo [GAGAL] Node.js / npm belum terpasang di Windows.
echo Unduh Node.js LTS di https://nodejs.org lalu jalankan ulang skrip ini.
goto :SELESAI

:ERR_EXTRACT
echo [GAGAL] Ekstraksi file dari ..\index.html gagal. Periksa pesan di atas.
goto :SELESAI

:ERR_NPM_INSTALL
echo [GAGAL] npm install gagal. Pastikan koneksi internet aktif saat unduh paket.
goto :SELESAI

:ERR_BUILD
echo [GAGAL] npm run build gagal. Periksa pesan error di atas.
goto :SELESAI

:SELESAI
echo.
pause
