@echo off
title SI-GURU AI - Build APK Android Capacitor
cd /d "%~dp0"
echo.
echo ========================================================================
echo   SI-GURU AI - MEMBUAT FILE APLIKASI ANDROID APK
echo   Folder Proyek: %CD%
echo ========================================================================
echo.

where node >nul 2>nul
if errorlevel 1 goto :NO_NODE

if exist "node_modules" goto :DEPS_OK
echo [1/5] Menginstall dependensi Capacitor di folder android-app...
call npm install
if errorlevel 1 goto :ERR_NPM
goto :STEP_2

:DEPS_OK
echo [1/5] Dependensi Capacitor sudah tersedia.

:STEP_2
echo [2/5] Menyiapkan ikon PNG dan bundle offline android-app\www ...
node scripts\prepare-mobile-www.mjs
if errorlevel 1 goto :ERR_WWW

if exist "android" goto :ANDROID_EXISTS
echo [3/5] Membuat proyek Android Capacitor di android-app\android ...
call npx cap add android
if errorlevel 1 goto :ERR_CAP_ADD
goto :STEP_4

:ANDROID_EXISTS
echo [3/5] Folder proyek android-app\android sudah ada.

:STEP_4
echo [4/5] Memasang izin kamera QR dan sinkronisasi aset ke Android...
node scripts\patch-mobile-permissions.mjs
call npx cap sync android
if errorlevel 1 goto :ERR_CAP_SYNC

echo [5/5] Memeriksa Java JDK dan Android SDK untuk kompilasi APK...
where java >nul 2>nul
if errorlevel 1 goto :NO_JAVA

if defined ANDROID_HOME goto :SDK_FOUND
if defined ANDROID_SDK_ROOT goto :SDK_FOUND
if not exist "%LOCALAPPDATA%\Android\Sdk" goto :NO_SDK
set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
set "ANDROID_SDK_ROOT=%LOCALAPPDATA%\Android\Sdk"

:SDK_FOUND
echo Membangun file APK Android via Gradle...
pushd android
call gradlew.bat assembleDebug
set "GRADLE_ERR=%errorlevel%"
popd
if not "%GRADLE_ERR%"=="0" goto :ERR_GRADLE

if not exist "android\app\build\outputs\apk\debug\app-debug.apk" goto :APK_DONE_NO_COPY
copy /Y "android\app\build\outputs\apk\debug\app-debug.apk" "SI-GURU-AI-Android.apk" >nul
echo.
echo [SUKSES BESAR] File APK siap dibagikan ke HP guru:
echo   %CD%\SI-GURU-AI-Android.apk
echo.
goto :SELESAI

:APK_DONE_NO_COPY
echo.
echo [INFO] Build selesai. Cek output APK di folder android-app\android\app\build\outputs\apk.
echo.
goto :SELESAI

:NO_NODE
echo [ERROR] Node.js belum terpasang di komputer ini.
echo Silakan pasang Node.js versi 18 atau 20 dari https://nodejs.org/ terlebih dahulu.
echo.
goto :SELESAI

:ERR_NPM
echo.
echo [GAGAL] npm install gagal. Periksa koneksi internet Anda lalu coba lagi.
echo.
goto :SELESAI

:ERR_WWW
echo.
echo [GAGAL] Gagal menyiapkan folder android-app\www.
echo.
goto :SELESAI

:ERR_CAP_ADD
echo.
echo [GAGAL] Gagal menjalankan npx cap add android.
echo.
goto :SELESAI

:ERR_CAP_SYNC
echo.
echo [GAGAL] Gagal sinkronisasi Capacitor Android.
echo.
goto :SELESAI

:NO_JAVA
echo.
echo [INFO] Java JDK / Android Studio belum terpasang di laptop Windows ini.
echo Proyek android-app\android sudah 100 persen siap. Ada 2 cara membuat file APK:
echo   1. Upload proyek ini ke GitHub, buka tab Actions, lalu jalankan
echo      workflow "Build SI-GURU AI Android APK" secara otomatis dan gratis.
echo   2. Atau install Android Studio lalu buka folder android-app\android untuk Build APK.
echo.
goto :SELESAI

:NO_SDK
echo.
echo [INFO] Android SDK belum ditemukan di %LOCALAPPDATA%\Android\Sdk.
echo Proyek android-app\android sudah siap. Buka folder android-app\android di Android Studio,
echo atau jalankan build gratis lewat GitHub Actions pada file .github\workflows\build-android-apk.yml.
echo.
goto :SELESAI

:ERR_GRADLE
echo.
echo [GAGAL] Build Gradle mengalami error. Buka folder android-app\android di Android Studio untuk melihat detailnya.
echo.
goto :SELESAI

:SELESAI
pause
