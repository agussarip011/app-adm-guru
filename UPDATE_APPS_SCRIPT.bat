@echo off
cd /d "D:\AGUS\daftar nilai pjok well\aplikasi adm guru\apps-script"
echo [1/3] Menyalin index.html terbaru...
copy /Y ..\index.html index.html
echo.
echo [2/3] Mengirim file ke Google Apps Script (clasp push)...
call clasp push -f
echo.
echo [3/3] Membuat versi Web App terbaru (clasp deploy)...
call clasp deploy -d "Update dari Antigravity"
echo.
echo ========================================================
echo SELESAI! Salin kode AKfycb... di atas ke link berikut:
echo https://script.google.com/macros/s/KODE_AKfycb_DI_ATAS/exec
echo ========================================================
pause
