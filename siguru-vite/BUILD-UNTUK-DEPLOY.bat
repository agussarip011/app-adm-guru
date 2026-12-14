@echo off
title SI-GURU AI - Build Produksi Vite
cd /d "%~dp0"

echo Membangun folder dist\ untuk deploy ke domain publik...
call npm run build
if errorlevel 1 goto :ERR_BUILD
echo.
echo [SELESAI] Folder dist\ siap di-deploy ke Vercel, Netlify, Cloudflare Pages, atau GitHub Pages.
goto :SELESAI

:ERR_BUILD
echo [GAGAL] Build produksi gagal. Periksa log di atas.
:SELESAI
echo.
pause
