@echo off
title SI-GURU AI - Push Aplikasi ke GitHub agussarip011/app-adm-guru
cd /d "%~dp0"
echo.
echo ========================================================================
echo   SI-GURU AI - UPLOAD PROYEK KE GITHUB agussarip011/app-adm-guru
echo ========================================================================
echo Target Repo: https://github.com/agussarip011/app-adm-guru.git
echo File rahasia siswa, token Dapodik, dan ID Apps Script pribadi sudah
echo diblokir otomatis oleh .gitignore sehingga aman untuk repository Public.
echo.

where git >nul 2>nul
if errorlevel 1 goto :NO_GIT

if exist ".git" goto :CHECK_REMOTE
echo [1/5] Menginisialisasi repository Git baru di folder ini...
git init
if errorlevel 1 goto :ERR_GIT
git branch -M main

:CHECK_REMOTE
git remote get-url origin >nul 2>nul
if not errorlevel 1 goto :REMOTE_OK

echo Menautkan remote origin ke https://github.com/agussarip011/app-adm-guru.git ...
git remote add origin https://github.com/agussarip011/app-adm-guru.git
if errorlevel 1 goto :ERR_GIT

:REMOTE_OK
echo [2/5] Memeriksa identitas Git dan menyiapkan file sesuai .gitignore...
git config user.name >nul 2>nul
if errorlevel 1 git config user.name "agussarip011"
git config user.email >nul 2>nul
if errorlevel 1 git config user.email "agussarip011@users.noreply.github.com"

rem Bersihkan file nyasar bernama "nul" di Windows (jika terbuat dari PowerShell)
del /F /Q "\\?\%CD%\nul" >nul 2>nul
del /F /Q "\\?\%CD%\siguru-vite\nul" >nul 2>nul
del /F /Q "\\?\%CD%\siguru-rust-backend\nul" >nul 2>nul
del /F /Q "\\?\%CD%\android-app\nul" >nul 2>nul

git add .
if errorlevel 1 goto :ERR_GIT

echo.
echo Daftar file perubahan yang siap di-upload:
git status --short
echo.

set "COMMIT_MSG="
set /p COMMIT_MSG=Tulis catatan update atau tekan Enter untuk default: 
if "%COMMIT_MSG%"=="" set "COMMIT_MSG=Update SI-GURU AI Mobile dan GitHub"

echo [3/5] Menyimpan commit...
git diff --cached --quiet
if not errorlevel 1 goto :NO_NEW_CHANGES
git commit -m "%COMMIT_MSG%"
if errorlevel 1 goto :ERR_GIT
goto :DO_PUSH

:NO_NEW_CHANGES
echo Tidak ada perubahan baru yang perlu di-commit. Melanjutkan push ke GitHub...

:DO_PUSH
echo [4/5] Memastikan branch utama bernama main...
git branch -M main

echo [5/5] Mengirim kode ke GitHub (git push -u origin main)...
echo Jika muncul jendela Login GitHub di browser, silakan klik Authorize.
git push -u origin main
if errorlevel 1 goto :ERR_PUSH

echo.
echo [SUKSES BESAR] Kode berhasil dikirim ke GitHub!
echo   - Actions Build APK: https://github.com/agussarip011/app-adm-guru/actions
echo   - Download APK     : https://github.com/agussarip011/app-adm-guru/releases/latest/download/SI-GURU-AI-Android.apk
echo   - Link Web dan HP  : https://agussarip011.github.io/app-adm-guru/
echo                        (Aktifkan Settings - Pages - Source: GitHub Actions)
echo.
goto :SELESAI

:NO_GIT
echo [ERROR] Program Git belum terpasang di komputer Windows ini.
echo Unduh dan pasang Git dari: https://git-scm.com/download/win
echo Setelah selesai install Git, jalankan ulang PUSH-KE-GITHUB.bat.
echo.
goto :SELESAI

:ERR_GIT
echo [GAGAL] Terjadi kesalahan pada perintah Git di atas.
echo.
goto :SELESAI

:ERR_PUSH
echo.
echo [GAGAL PUSH] Kemungkinan belum login GitHub atau repo GitHub sudah berisi commit awal.
echo Jika muncul penolakan push, jalankan perintah ini di CMD lalu ulangi PUSH-KE-GITHUB.bat:
echo   git pull origin main --allow-unrelated-histories
echo.
goto :SELESAI

:SELESAI
pause
