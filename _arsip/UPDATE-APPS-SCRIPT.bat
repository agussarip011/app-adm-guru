@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo ============================================================================
echo   SI-GURU AI - AUTO UPDATE KE GOOGLE APPS SCRIPT (MODULAR + 1-KLIK)
echo ============================================================================
echo.

REM [0/4] Cek Node.js tersedia
where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js tidak ditemukan di komputer ini!
    echo Silakan instal Node.js LTS terlebih dahulu dari: https://nodejs.org
    echo Setelah terinstal, tutup dan jalankan ulang file ini.
    pause
    exit /b 1
)

REM [1/4] Sinkronkan kode ke folder apps-script (Modular jika tersedia, atau Monolith fallback)
if exist "%~dp0js\01-core.js" (
    echo [1/4] Mode Modular terdeteksi! Mengecek syntax JS ^& menyinkronkan sheet ke apps-script\ ...
    node "%~dp0scripts\sync-apps-script.mjs"
    if errorlevel 1 (
        echo [ERROR] Sinkronisasi atau pengecekan syntax JS gagal! Perbaiki error di atas terlebih dahulu.
        pause
        exit /b 1
    )
) else (
    echo [1/4] Menyalin index.html ke apps-script\index.html ...
    copy /Y "%~dp0index.html" "%~dp0apps-script\index.html" >nul
    if errorlevel 1 (
        echo [ERROR] Gagal menyalin file index.html ke apps-script\index.html!
        echo Pastikan folder "apps-script" dan file "index.html" ada.
        pause
        exit /b 1
    )
    echo       OK! index.html berhasil disalin ke apps-script\index.html.
)
echo.

REM [2/4] Masuk ke folder apps-script dan cek clasp
pushd "%~dp0apps-script"
if errorlevel 1 (
    echo [ERROR] Folder "%~dp0apps-script" tidak ditemukan!
    pause
    exit /b 1
)

where clasp >nul 2>&1
if %errorlevel%==0 (
    set "CLASP_CMD=clasp"
) else (
    echo [INFO] Perintah "clasp" global tidak ditemukan, menggunakan "npx @google/clasp"...
    set "CLASP_CMD=npx -y @google/clasp"
)

REM [3/4] Push file terbaru ke Google Apps Script
echo [2/4] Mengirim semua file ^& sheet terbaru ke Google Apps Script (clasp push --force)...
call %CLASP_CMD% push --force
if errorlevel 1 (
    echo.
    echo [ERROR] Gagal melakukan clasp push!
    echo Kemungkinan penyebab:
    echo   1. Anda belum login clasp. Jalankan perintah di CMD: clasp login
    echo   2. Google Apps Script API belum aktif. Aktifkan di:
    echo      https://script.google.com/home/usersettings
    echo   3. Koneksi internet bermasalah atau akun Google berbeda dengan pemilik script.
    popd
    pause
    exit /b 1
)
echo       Push kode berhasil!
echo.

REM [4/4] Cari seluruh Deployment Web App aktif dan perbarui tanpa mengubah URL
echo [3/4] Membaca daftar Deployment Web App dari Google Apps Script...
set "DEPS_FILE=%TEMP%\siguru_clasp_deps.txt"
call %CLASP_CMD% deployments > "%DEPS_FILE%" 2>&1
type "%DEPS_FILE%"
echo.

set "DEP_COUNT=0"
for /f "usebackq tokens=1,2,3" %%A in (`findstr /C:"AKfycb" "%DEPS_FILE%" ^| findstr /V /I "@HEAD"`) do (
    set "THIS_ID="
    set "T1=%%A"
    set "T2=%%B"
    if "!T1:~0,6!"=="AKfycb" set "THIS_ID=!T1!"
    if not defined THIS_ID if "!T2:~0,6!"=="AKfycb" set "THIS_ID=!T2!"
    if defined THIS_ID (
        set /a DEP_COUNT+=1
        echo.
        echo [4/4] Memperbarui Web App Deployment #!DEP_COUNT! ^(!THIS_ID!^)...
        call %CLASP_CMD% deploy -i !THIS_ID! -d "Auto update"
        if errorlevel 1 (
            echo [WARNING] Gagal memperbarui deployment !THIS_ID!
        ) else (
            echo       OK! Link Web App aktif:
            echo       https://script.google.com/macros/s/!THIS_ID!/exec
        )
    )
)

del /q "%DEPS_FILE%" 2>nul

echo.
if !DEP_COUNT!==0 (
    echo [INFO] Belum ditemukan Web App Deployment aktif selain @HEAD.
    echo Kode sudah berhasil di-push! Untuk deploy atau update manual, buka Apps Script Editor:
    echo https://script.google.com/home/projects/1zjH1x3zZe2BH93N3xBm44YT4GOsWma4-ThaxnqCGyNQ3ylug8rZKyeg9/edit
    echo Lalu klik: Deploy ^> Manage deployments ^> Edit ^(ikon pensil^) ^> Version: New version ^> Deploy.
) else (
    echo ============================================================================
    echo   SELESAI! Total !DEP_COUNT! Web App Deployment berhasil diperbarui.
    echo   Pastikan link di browser Bapak sama dengan link /exec di atas,
    echo   lalu tekan Ctrl + Shift + R ^(Hard Refresh^) di browser.
    echo ============================================================================
)

popd
echo.
pause
