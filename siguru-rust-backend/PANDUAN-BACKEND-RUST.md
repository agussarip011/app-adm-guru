# Backend API Rust (Axum + SQLite WAL) — SI-GURU AI

Folder `siguru-rust-backend/` adalah server backend mandiri berbasis **Rust (`Axum 0.7` + `Tokio` + `rusqlite` SQLite WAL)** pengganti Google Apps Script.  
Server ini bisa berjalan **100% lokal di laptop Windows (termasuk mode senyap tanpa jendela hitam)**, di **jaringan Wi-Fi sekolah (LAN)**, maupun di-deploy ke **VPS + domain publik**.

---

## Cara Pakai Tanpa Jendela Hitam (Paling Praktis)

### Langkah Awal (Cukup 1 Kali Saja)
1. Jika Rust & MinGW belum terpasang di laptop, jalankan di PowerShell:
   ```powershell
   rustup default stable-x86_64-pc-windows-gnu
   winget install -e --id BrechtSanders.WinLibs.POSIX.MSVCRT
   ```
   Lalu **tutup dan buka ulang** jendela PowerShell.
2. Pastikan frontend sudah ter-build dengan klik 2× **[siguru-vite/BUILD-UNTUK-DEPLOY.bat](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/siguru-vite/BUILD-UNTUK-DEPLOY.bat)**.
3. Klik 2× **[BUILD-RELEASE-EXE.bat](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/siguru-rust-backend/BUILD-RELEASE-EXE.bat)** untuk menghasilkan `target/release/siguru-rust-backend.exe`.
4. Klik 2× **[PASANG-SHORTCUT-DESKTOP.vbs](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/siguru-rust-backend/PASANG-SHORTCUT-DESKTOP.vbs)** untuk memasang ikon **`SI-GURU AI (Lokal Rust)`** di Desktop.

### Pemakaian Sehari-hari (0 Jendela Hitam)
- Klik 2× ikon **`SI-GURU AI (Lokal Rust)`** di Desktop (atau klik **[BUKA-SI-GURU-RUST.vbs](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/siguru-rust-backend/BUKA-SI-GURU-RUST.vbs)**).
- Server Rust langsung menyala **secara tersembunyi di latar belakang** dan Chrome/Edge otomatis membuka **`http://127.0.0.1:8787/`**.
- Jika suatu saat ingin mematikan server latar belakang, klik 2× **[HENTIKAN-BACKEND-RUST.vbs](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/siguru-rust-backend/HENTIKAN-BACKEND-RUST.vbs)**.

---

## Menyambungkan Database SQLite Rust di Aplikasi

1. Buka `http://127.0.0.1:8787/`.
2. Login sebagai **Admin (`admin`)** → buka **Pengaturan & Sistem → Sinkronisasi Cloud**.
3. Pada kolom **URL Cloud / Web App**, isi:
   ```text
   http://127.0.0.1:8787/api/cloud
   ```
4. Klik **Simpan & Uji Koneksi Cloud** → akan muncul status terhubung (`v36-rust-local`).

---

## Fitur Utama & Struktur Berkas

- **SQLite WAL Tertanam (`data/siguru.db`)**: transaksi atomik multi-pengguna, anti-timpa (`SEED_BLOCKED`, `SCHOOL_MISMATCH`, `NEWER_ON_SERVER`), serta **20 versi Rolling Backup otomatis** di tabel `state_backups`.
- **[Cargo.toml](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/siguru-rust-backend/Cargo.toml)** — dependensi crate Rust.
- **[src/main.rs](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/siguru-rust-backend/src/main.rs)** — server Axum, CORS, gzip, dan penyaji statis `../siguru-vite/dist`.
- **[src/db.rs](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/siguru-rust-backend/src/db.rs)** — mesin SQLite WAL + proteksi 6 lapis + rolling backup.
- **[src/handlers.rs](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/siguru-rust-backend/src/handlers.rs)**, **[src/models.rs](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/siguru-rust-backend/src/models.rs)**, **[src/config.rs](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/siguru-rust-backend/src/config.rs)** — handler `/api/health`, `/api/cloud`, `/exec`, dan `geminiProxy`.
- **[.env.example](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/siguru-rust-backend/.env.example)** — contoh pengaturan port, token keamanan, & API key Gemini.
