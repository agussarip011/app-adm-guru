@echo off
title SI-GURU AI - Sinkronkan dan Push ke Google Apps Script
cd /d "%~dp0"
echo.
echo ========================================================================
echo   SI-GURU AI - SINKRONISASI INDEX.HTML DAN CODE.GS KE APPS SCRIPT
echo ========================================================================
echo.

copy /Y "index.html" "apps-script\index.html" >nul
if errorlevel 1 goto :ERR_COPY
echo [1/2] Berhasil menyalin index.html terbaru ke apps-script\index.html.

where clasp >nul 2>nul
if errorlevel 1 goto :NO_CLASP

pushd apps-script
echo [2/2] Mengirim file ke Google Apps Script menggunakan clasp push -f...
call clasp push -f
popd
echo.
echo [PENTING] Jangan lupa di editor Apps Script klik:
echo   Terapkan Deploy - Kelola Deployment - Edit ikon pensil - Versi baru - Terapkan
echo lalu salin URL Web App /exec ke Admin - Sistem - Sinkronisasi Mobile dan Cloud.
echo.
goto :SELESAI

:ERR_COPY
echo [GAGAL] Tidak dapat menyalin index.html ke folder apps-script.
echo.
goto :SELESAI

:NO_CLASP
echo [INFO] clasp CLI belum terpasang global.
echo Silakan salin isi apps-script\Code.gs dan apps-script\index.html secara manual,
echo atau jalankan: npm install -g @google/clasp
echo.
goto :SELESAI

:SELESAI
pause
