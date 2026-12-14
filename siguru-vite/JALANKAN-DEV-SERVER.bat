@echo off
title SI-GURU AI - Dev Server Vite
cd /d "%~dp0"

echo Menjalankan Vite Dev Server pada http://localhost:5173 ...
call npm run dev
if errorlevel 1 goto :ERR_DEV
goto :SELESAI

:ERR_DEV
echo [GAGAL] Pastikan sudah menjalankan SIAPKAN-PROYEK-VITE.bat terlebih dahulu.
:SELESAI
echo.
pause
