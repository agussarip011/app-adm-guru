---
name: spj-bos-arkas-dev
description: >-
  Use this skill when adding, modifying, or debugging features in aplikasi_pembantu_keuangan_bos_spj_arkas_terpadu.html,
  including BKU ARKAS parsing, category classification, multi-month state management, dashboard analytics, or module CRUD.
---

# Pengembangan Modul & Logika Aplikasi SPJ BOS Terpadu

Skill ini memandu pengeditan fitur di folder resmi `D:\AGUS\daftar nilai pjok well\SPJ_BOS_Terpadu\` agar struktur modul, klasifikasi BKU ARKAS, dan penyimpanan multi-bulan tetap sinkron. Baca `ARCHITECTURE_MAP.md` terlebih dahulu sebelum membuka berkas modul.

## 1. Peta Klasifikasi & Distribusi Otomatis BKU ARKAS

Parser PDF/Excel/Paste berada di `js/modules/bku-parser.js`, sedangkan registry & distribusi otomatis berada di `js/modules/bku-distributors.js`. Setiap baris pengeluaran diklasifikasikan oleh `classifyBkuItem(rekening, uraian)` menjadi salah satu kategori berikut:

| Kategori | Kode Rekening / Kata Kunci Utama | Fungsi Tujuan Distribusi (`js/modules/bku-distributors.js`) |
| :--- | :--- | :--- |
| `konsumsi` | `5.1.02.01.01.0052`–`0058` atau kata `konsumsi`, `makan`, `snack`, `kudapan`, `mamin`, `nasi box`, `catering` | `autoSendDraftsToKonsumsi()` |
| `tukang` | `5.1.02.02.01.0016` atau kata `tukang`, `upah`, `hok`, `laden`, `pekerja bangunan/pemeliharaan` | `autoSendDraftsToTukang()` |
| `honor` | `5.1.02.02.01.0013` atau kata `honor` / `honorarium` | `autoSendDraftsToHonor()` |
| `transpor` | `5.1.02.04.*` atau kata `transpor`, `transport`, `transportasi`, `perjalanan dinas`, `sppd` | `autoSendDraftsToTranspor()` *(implementasi utama di `js/modules/transpor.js`)* |
| `spj` | Seluruh belanja barang/jasa/pemeliharaan/modal selain di atas | `autoGroupDraftsToSpj()` (dikelompokkan per `noBukti` BNU) |

Saat mengimpor BKU baru, `mergeImportedDraftsByMonth(extracted)` mengelompokkan item berdasarkan `bulanKey` (`YYYY-MM`), mengganti draf hanya untuk bulan yang diimpor agar bulan lain tetap aman, lalu mengeksekusi distributor aktif.

## 2. Checklist Menambah Fitur, Field, atau Modul Baru

Setiap kali menambah field baru pada transaksi/rapat/honor/transpor atau menambah modul baru, periksa seluruh titik siklus data berikut:

1. **Default & Sanitasi State (`js/core/state.js`)**:
   - Tambahkan nilai awal di `getDefaultState()` dan perbarui `@typedef` JSDoc terkait.
   - Tambahkan normalisasi + fallback aman di `sanitizeState(parsed)` agar backup JSON lama tidak rusak (`undefined` crash).
2. **Pemetaan Bulan (`YYYY-MM`) (`js/core/helpers.js` & `js/modules/dashboard.js`)**:
   - Daftarkan sumber tanggal/bulan ke `getAvailableMonths()`, `renderAllMonthBars()`, `setActiveMonth()`, dan `deleteMonthData()`.
3. **Navigasi Sidebar & Judul Header (`aplikasi_...html`, `views/`, `js/core/navigation.js`, `js/core/view-loader.js`)**:
   - Daftarkan metadata modul di `MAIN_NAV_META` (`label`, `icon`, `subtitle`), tombol sidebar (`#main-nav-<id>`) di file entry HTML, file view di `views/` + `APP_VIEW_MODULES`, serta cabang render pada `switchMainModule(mod)`.
4. **Inisialisasi & Statistik Dashboard (`js/boot.js` & `js/modules/dashboard.js`)**:
   - Panggil fungsi render awal di `initAllViews()` (`js/boot.js`).
   - Perbarui kalkulasi ringkasan, badge sidebar, kartu KPI, grafik analitik, aktivitas terbaru, dan daftar tindak lanjut di `refreshDashboardStats()`.
   - Pastikan fungsi ubah data memanggil `saveState()` dan menyegarkan `refreshDashboardStats()` bila memengaruhi total/identitas.

## 3. Checklist Verifikasi Pasca-Edit

Sebelum menyatakan perubahan selesai:

1. **Pencocokan ID DOM vs JS**: Pastikan setiap `document.getElementById('...')` di berkas `js/` memang ada di `views/*.html` atau berkas entry HTML.
2. **Null-Safety & Urutan Muat**: Gunakan optional chaining (`?.`) atau pemeriksaan `if (el)`, dan pastikan berkas `<script src="...">` baru didaftarkan pada urutan yang benar di `aplikasi_pembantu_keuangan_bos_spj_arkas_terpadu.html`.
3. **Keseimbangan Tag & Syntax**: Verifikasi `node --check <file.js>` (bila Node tersedia) atau baca kembali rentang file yang disunting via `read_file` untuk memastikan kurung & penulisan aman HTML (`esc(...)`).
