# Panduan Proyek: Aplikasi Pembantu Keuangan BOS & SPJ ARKAS Terpadu

Dokumen ini menjadi aturan tetap pengembangan dan pemeliharaan **Aplikasi Pembantu Keuangan BOS & SPJ ARKAS Terpadu** di workspace ini.

## 1. Berkas Utama & Stack Teknologi
- **Folder Aplikasi Resmi**: `D:\AGUS\daftar nilai pjok well\SPJ_BOS_Terpadu\` (seluruh pengeditan/revisi aplikasi diarahkan ke folder ini).
  - **Peta Arsitektur Cepat (WAJIB BACA PERTAMA)**: `D:\AGUS\daftar nilai pjok well\SPJ_BOS_Terpadu\ARCHITECTURE_MAP.md` (<120 baris). Saat mengedit/menambah fitur, baca peta ini terlebih dahulu lalu buka **hanya berkas target** di `css/`, `views/`, atau `js/` agar hemat token dan minim risiko regresi.
  - **Berkas Entry Shell SPA**: `D:\AGUS\daftar nilai pjok well\SPJ_BOS_Terpadu\aplikasi_pembantu_keuangan_bos_spj_arkas_terpadu.html` (~193 baris; memuat `css/app.css`, paralel `views/*.html` lewat `js/core/view-loader.js`, dan 29 modul Vanilla JS klasik terurut di `js/{data,core,modules,print}/` + `js/boot.js`, dengan arsip cadangan pra-modular di `backup_arsip/aplikasi_monolit_backup.html`).
  - **Peluncur Localhost Desktop (Port `5784` / `http://localhost:5784/`, terpisah dari Dapodik `5774`)**: `server_spj_bos.ps1`, `Buka_SPJ_BOS.bat`, dan `Buat_Shortcut_Desktop.bat`.
- **Library Frontend & Dokumen**:
  - Tailwind CSS (CDN), Font Awesome 6.5.1 & Google Font `Inter`.
  - Vanilla JavaScript (ES6+ modular klasik tanpa bundler/build step; dilengkapi JSDoc pada `js/core/state.js`).
  - `PDF.js`: parsing BKU ARKAS (`js/modules/bku-parser.js`) & RKAS Tahunan 12 Komponen (`js/modules/rkas12.js`).
  - `SheetJS (XLSX)`: impor Excel/CSV BKU ARKAS dan ekspor Excel Transpor/SPPD (`js/modules/transpor.js`) & SPJ (`js/modules/spj-modals-vendor.js`).
  - `ExcelJS`: ekspor workbook Excel berformat cetak lengkap (kop, logo, border, rumus) di modul Konsumsi, Honor, dan 12 Komponen BOSP.

## 2. Arsitektur UI & Navigasi Wajib
- **Sidebar Biru Kiri (`#app-sidebar`)**: Latar gradien biru `#0d5da6` → `#0b4f90`, responsif (sticky penuh & dapat dilipat di desktop lewat `body.sidebar-collapsed`; drawer geser + `#sidebar-backdrop` di layar kecil `< 1024px`).
- **Tombol Menu Titik Tiga (`#nav-hamburger-btn`)**: Terletak di kiri atas header putih dan memanggil `toggleMainNavMenu(event)`.
- **Header Putih & Pencarian Cepat**: Menampilkan judul modul aktif (`#nav-cur-mod-label`, `#nav-cur-mod-subtitle`), kotak pencarian cepat `#global-top-search` (`handleGlobalTopSearch`), badge tahun anggaran `#dash-fiscal-year`, tombol AI Operator, dan avatar sekolah `#top-avatar-initials`.
- **Dashboard 5 Blok (`#mod-dashboard`)**:
  1. Hero Banner biru royal + 4 kartu mini transparan.
  2. 4 kartu KPI putih lengkap dengan progress bar realisasi.
  3. Analitik Realisasi BKU (`Per Bulan` / `Per Kategori` via `setDashboardChartMode`) + panel Aktivitas Terbaru (`renderDashboardLiveActivity`).
  4. Aksi Cepat 2×2 empat warna + Top 3 Kategori Pengeluaran Terbesar (`renderDashboardTopRanking`).
  5. Tindak Lanjut & Kelengkapan SPJ (3 kartu pastel).
- **6 Modul Utama (`switchMainModule`)**: `dashboard`, `spj`, `konsumsi`, `honor` (terpisah antara Honor Guru/Tendik dan Data Master Upah Tukang), `transpor` (Bukti Transpor, Kwitansi, SPT, SPPD Depan, SPPD Visum), dan `profil`.

## 3. Aturan Integritas Data & Multi-Bulan
- **Penyimpanan `localStorage` & Kompatibilitas Backup**:
  - Seluruh state disimpan di `localStorage` (`STORAGE_KEY`) dan selalu melalui `sanitizeState()`. Setiap penambahan properti atau array baru pada `getDefaultState()` wajib diberi nilai fallback yang aman di `sanitizeState()` agar file Restore JSON versi sebelumnya tetap terbaca tanpa error.
- **Manajemen Multi-Bulan Non-Destruktif**:
  - Mengimpor BKU bulan baru melalui `mergeImportedDraftsByMonth()` tidak boleh menghapus data bulan sebelumnya; setiap item wajib membawa `bulanKey` (`YYYY-MM`).
  - Filter bulan di semua modul memakai komponen dropdown kompak (`renderAllMonthBars`, `setActiveMonth`, `deleteMonthData`), bukan chip memanjang.
- **Pembaruan Lintas Modul**:
  - Setiap perubahan pada profil sekolah (`saveSchoolProfile`), bendahara (`selectBendaharaFromEmployee`), logo kop (`handleLogoUpload`, `clearLogo`, `updateLogoOffset`), atau ukuran kertas (`updatePaperSize`) wajib menyegarkan seluruh tampilan terkait termasuk `refreshDashboardStats()` serta pratinjau cetak (`renderSpjActivePrintSheets`, `renderKonsumsiActivePrintSheets`, `renderHonorActivePrintSheets`, `renderTransporActivePrintSheets`).
- **Pemeliharaan Komentar & Dokumen**: Jangan menghapus komentar, docstring, atau fungsi lain yang tidak terkait dengan perubahan tugas.
