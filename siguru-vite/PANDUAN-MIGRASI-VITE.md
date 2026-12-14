# Panduan Proyek Vite Modular & Anti-Lag — SI-GURU AI

Proyek di folder `siguru-vite/` ini adalah versi **multi-file modular berbasis Vite + Vanilla ES Modules + Compiled Tailwind CSS** dari aplikasi **[index.html](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/index.html)** asli.

> **Keamanan File Lama:** File asli `index.html` di folder utama **sama sekali tidak diubah atau dihapus**, hanya dibaca sebagai sumber ekstraksi.

---

## Cara Menjalankan (1 Klik di Windows)

1. Klik 2× **[SIAPKAN-PROYEK-VITE.bat](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/siguru-vite/SIAPKAN-PROYEK-VITE.bat)**  
   Skrip otomatis menjalankan 3 langkah:
   - Mengekstrak 8 file CSS, 14 partial HTML, 18 modul JS, dan aset `public/` dari `../index.html` (100% lossless dengan cek jumlah DOM ID, jumlah fungsi, & validasi `node --check`).
   - Menjalankan `npm install` (Vite, Tailwind CSS, Lucide, QRCode, html5-qrcode, XLSX, ExcelJS, JSZip).
   - Menjalankan `npm run build` menghasilkan folder siap tayang **`dist/`**.
2. Untuk menguji di browser lokal saat mengedit kode, klik 2× **[JALANKAN-DEV-SERVER.bat](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/siguru-vite/JALANKAN-DEV-SERVER.bat)** lalu buka `http://localhost:5173`.
3. Untuk deploy ulang setelah mengubah modul di `src/`, klik 2× **[BUILD-UNTUK-DEPLOY.bat](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/siguru-vite/BUILD-UNTUK-DEPLOY.bat)**.

---

## Struktur Folder `siguru-vite/`

- `index.html` — Entry HTML ringkas (~30 baris), memuat Google Fonts, manifest PWA, & `src/main.js`.
- `vite.config.js` — Plugin perakitan modular (`transformIndexHtml` + `virtual:siguru-engine` dengan HMR & pemecahan bundle `manualChunks`).
- `public/` — `icons/`, `manifest.json`, `sw.js`, `env.config.example.js`.
- `src/main.js` — Titik masuk ES Module + jembatan kompatibilitas Lucide & QRCode lokal.
- `src/styles/` — `tailwind.css` + 8 CSS modular (`base.css`, `layout-sidebar.css`, `dashboard-v35.css`, `login-theme.css`, `modals-sheets.css`, `kaldik.css`, `print.css`, `buku-induk.css`).
- `src/components/` — `login-screen.html`, `app-shell-start.html`, `app-shell-end.html`, `modals-core.html`, `modals-advanced.html`.
- `src/pages/teacher/` — 8 partial tab guru (23 section total bersama admin).
- `src/pages/admin/` — `admin-tabs.html` (10 tab Admin Sekolah & Dapodik).
- `src/services/` — `storage-state.js`, `router.js`, `render-engine.js`, `print-health-cloud-boot.js`, `perf-runtime.js`, `media-blob-store.js`.
- `src/modules/` — 14 folder fitur terpisah (`auth`, `dashboard`, `siswa`, `dapodik`, `absensi-qr`, `nilai`, `jurnal-konseling`, `jadwal-rapat-kaldik`, `kurikulum-ai`, `settings`, `admin`, `profil-guru`, `klaper`, `buku-induk`).
- `src/utils/` — `debounce.js`, `lazy-vendors.js`.

---

## Optimasi Anti-Lag yang Sudah Terpasang

1. **Tailwind CSS Ter-compile** saat build (menghapus Play CDN runtime yang lambat).
2. **Code Splitting & Lazy Loading**: `ExcelJS`, `XLSX`, `JSZip`, dan `html5-qrcode` dipisah ke chunk `vendor-*` dan baru diunduh saat fitur terkait dibuka/diklik (~2,5 MB hemat di muat awal).
3. **Batching Ikon Lucide & Cache Canvas QR**: `lucide.createIcons()` digabung per-microtask, dan `QRCode` menyimpan cache canvas agar scan QR tidak membuat ulang puluhan QR setiap scan.
4. **Debounce Pencarian & Memoize Skor**: `handleKlaperSearchInput` & `handleV35HeaderSearch` di-debounce 180ms; `calcStudentFinalScore` di-cache sampai ada perubahan data.
5. **Siap Deploy Publik**: Sudah tersedia `vercel.json` dan `netlify.toml` dengan header cache aset `immutable` 1 tahun untuk `/assets/*` dan `no-cache` untuk `/sw.js`.
