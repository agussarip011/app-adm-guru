@echo off
title SI-GURU AI - Jalankan Backend Rust Lokal
cd /d "%~dp0"

echo.
echo ========================================================================
echo   SI-GURU AI - BACKEND API RUST (AXUM DAN SQLITE WAL LOKAL)
echo ========================================================================
echo.

if exist "target\release\siguru-rust-backend.exe" goto :RUN_EXE

where cargo >nul 2>nul
if errorlevel 1 goto :ERR_NO_RUST

echo [INFO] Mengompilasi dan menjalankan server Rust mode release...
echo [INFO] Kompilasi pertama butuh sekitar 1-3 menit, selanjutnya sangat cepat.
echo.
call cargo run --release
if errorlevel 1 goto :ERR_CARGO
goto :SELESAI

:RUN_EXE
echo [INFO] Menjalankan binary release: target\release\siguru-rust-backend.exe
echo [INFO] Tekan Ctrl+C di jendela ini kapan saja untuk menghentikan server.
echo [TIPS] Untuk membuka tanpa jendela hitam, klik BUKA-SI-GURU-RUST.vbs
echo.
call target\release\siguru-rust-backend.exe
if errorlevel 1 goto :ERR_CARGO
goto :SELESAI

:ERR_NO_RUST
echo [BELUM TERPASANG] Rust (cargo) belum terdeteksi di Windows ini.
echo.
echo Cara pasang Rust (1 kali saja, sekitar 3 menit):
echo 1. Buka https://rustup.rs lalu unduh dan jalankan rustup-init.exe
echo 2. Saat ditanya compiler Windows, atau pakai WinLibs MinGW:
echo    rustup default stable-x86_64-pc-windows-gnu
echo    winget install -e --id BrechtSanders.WinLibs.POSIX.MSVCRT
echo 3. Tutup lalu buka ulang jendela ini, kemudian jalankan lagi skrip ini.
goto :SELESAI

:ERR_CARGO
echo.
echo [GAGAL] Server Rust berhenti atau gagal dikompilasi. Periksa pesan error di atas.

:SELESAI
echo.
pause
