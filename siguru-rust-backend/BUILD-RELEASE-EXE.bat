@echo off
title SI-GURU AI - Build EXE Backend Rust
cd /d "%~dp0"

echo.
echo ========================================================================
echo   MEMBANGUN FILE .EXE PRODUKSI BACKEND RUST (CARGO BUILD --RELEASE)
echo ========================================================================
echo.

where cargo >nul 2>nul
if errorlevel 1 goto :ERR_NO_RUST

call cargo build --release
if errorlevel 1 goto :ERR_BUILD

echo.
echo [SUKSES] File siap pakai dibuat di:
echo   %CD%\target\release\siguru-rust-backend.exe
echo.
echo Mulai sekarang klik BUKA-SI-GURU-RUST.vbs (atau ikon Desktop) untuk buka tanpa jendela hitam.
goto :SELESAI

:ERR_NO_RUST
echo [BELUM TERPASANG] Rust (cargo) belum ditemukan. Pasang lewat https://rustup.rs terlebih dahulu.
goto :SELESAI

:ERR_BUILD
echo [GAGAL] Kompilasi release gagal. Periksa pesan error di atas.

:SELESAI
echo.
pause
