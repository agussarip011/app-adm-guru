# Backend API Rust (Axum + SQLite WAL) — SI-GURU AI

Folder `siguru-rust-backend/` adalah server backend mandiri berbasis **Rust (`Axum 0.7` + `Tokio` + `rusqlite` SQLite WAL)** pengganti Google Apps Script.  
Server ini bisa berjalan **100% lokal di laptop Windows**, di **jaringan Wi-Fi sekolah (LAN)**, maupun di-deploy ke **VPS + domain publik** dengan performa tinggi tanpa antrean `LockService` Apps Script.

---

## Fitur Utama Backend Rust Ini

1. **Database SQLite WAL Tertanam (`bundled`)** — tidak perlu menginstal MySQL/PostgreSQL terpisah. Mendukung akses bersamaan banyak guru dengan aman melalui transaksi atomik.
2. **Kompatibel 100% dengan Aplikasi SI-GURU AI**:
   - Mendukung semua aksi `ping`, `loadDatabase`, `saveDatabase`, `loadAccounts`, `saveAccounts`, `restoreBackup`, dan `geminiProxy`.
   - Menjaga seluruh proteksi 6 lapis (`SEED_BLOCKED`, `SCHOOL_MISMATCH`, `NEWER_ON_SERVER` Auto-Merge, dan 20 versi Rolling Backup otomatis di tabel `state_backups`).
3. **1 Server Sekaligus Web & API**:
   - Jika folder **[../siguru-vite/dist](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/siguru-vite/dist)** sudah di-build, server Rust ini otomatis menyajikan aplikasi webnya di `http://127.0.0.1:8787/` sekaligus endpoint API database di `http://127.0.0.1:8787/api/cloud`.
4. **Siap Multi-Sekolah (`?tenant=...`)**:
   - Untuk 1 sekolah: cukup gunakan `http://127.0.0.1:8787/api/cloud`.
   - Untuk banyak sekolah di 1 server: tambahkan parameter tenant, mis. `https://domain-bapak.com/api/cloud?tenant=20201234`.

---

## Langkah Pemakaian Pertama di Laptop Windows

### 1. Pastikan Rust Sudah Terpasang (Cukup 1 Kali)
1. Unduh installer resmi Rust di **https://rustup.rs** (`rustup-init.exe`).
2. Jalankan installer (jika diminta memasang **C++ Build Tools / Desktop development with C++**, ikuti petunjuk di layar).
3. Verifikasi di PowerShell dengan perintah:
   ```powershell
   cargo --version
   ```

### 2. Jalankan Server Backend Rust Lokal (1 Klik)
- Klik 2× **[JALANKAN-BACKEND-RUST.bat](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/siguru-rust-backend/JALANKAN-BACKEND-RUST.bat)**.
- Kompilasi pertama membutuhkan waktu ~1–3 menit untuk mengunduh crate dan membangun SQLite. Setelah itu, start server berikutnya hanya butuh kurang dari **0,2 detik**.
- Jika ingin hanya membangun file `.exe` tanpa langsung menjalankan server, klik 2× **[BUILD-RELEASE-EXE.bat](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/siguru-rust-backend/BUILD-RELEASE-EXE.bat)**.

### 3. Sambungkan Aplikasi SI-GURU AI ke Backend Rust Lokal
Setelah server berjalan (`http://127.0.0.1:8787/`):
- **Opsi Paling Praktis (Jika `siguru-vite/dist` sudah dibangun):** Buka langsung `http://127.0.0.1:8787/` di browser.
- **Atau dari Vite Dev (`http://localhost:5173`) / Web:**
  1. Login sebagai **Admin (`admin`)**.
  2. Buka **Pengaturan & Sistem → Sinkronisasi Cloud & Pasang Aplikasi HP**.
  3. Pada kolom **URL Cloud / Web App**, isi:
     ```text
     http://127.0.0.1:8787/api/cloud
     ```
  4. Klik **Simpan & Uji Koneksi Cloud** → akan muncul status hijau terhubung (`v36-rust-local`).

---

## Struktur Berkas

- [Cargo.toml](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/siguru-rust-backend/Cargo.toml) — dependensi Rust (`axum`, `tokio`, `rusqlite`, `tower-http`, `reqwest`, `serde_json`).
- [src/main.rs](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/siguru-rust-backend/src/main.rs) — entrypoint server HTTP, CORS, kompresi Gzip, & penyaji frontend statis.
- [src/config.rs](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/siguru-rust-backend/src/config.rs) — pembaca `.env` (`SIGURU_PORT`, `SIGURU_DB_PATH`, `SIGURU_API_TOKEN`, `SIGURU_GEMINI_API_KEY`).
- [src/models.rs](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/siguru-rust-backend/src/models.rs) — tipe request/response JSON kompatibel SI-GURU AI.
- [src/db.rs](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/siguru-rust-backend/src/db.rs) — skema SQLite WAL + transaksi atomik + proteksi anti-timpa + 20 rolling backup.
- [src/handlers.rs](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/siguru-rust-backend/src/handlers.rs) — endpoint `/api/health`, `/api/cloud`, `/exec`, dan `geminiProxy`.
- [.env.example](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/siguru-rust-backend/.env.example) — contoh pengaturan port, token keamanan, & API key Gemini.
