---
name: spj-print-document-builder
description: >-
  Use this skill when creating, styling, or updating printable official school SPJ, SPPD, honorarium, konsumsi, or receipt templates
  in aplikasi_pembantu_keuangan_bos_spj_arkas_terpadu.html.
---

# Standar Mesin Cetak & Builder Dokumen Resmi SPJ BOS

Skill ini mendokumentasikan arsitektur cetak dan konvensi tata letak seluruh dokumen resmi dalam folder modular `D:\AGUS\daftar nilai pjok well\SPJ_BOS_Terpadu\` (lapisan cetak utama berada di `js/print/` dan utilitas penandatangan bersama di `js/core/helpers.js`).

## 1. Mesin Pratinjau & Cetak Bersih (`js/print/print-engine.js`)

- **Kertas Didukung (`PAPER_DIMENSIONS` di `js/core/constants.js`)**: `F4` (Folio 215×330 mm), `A4` (210×297 mm), `Legal` (216×356 mm), `Letter` (216×279 mm).
- **Mode Orientasi (`executePrintDirect(htmlContent, mode, title)`)**:
  - `'portrait'`: seluruh halaman menggunakan `@page` portrait.
  - `'landscape'`: seluruh halaman menggunakan `@page` landscape.
  - `'mixed'`: mendukung gabungan halaman `.doc-page.is-landscape` (`page: landscape-page`) dan `.doc-page.is-portrait` (`page: portrait-page`) dalam satu pekerjaan cetak (digunakan pada paket lengkap SPJ, Konsumsi, Honor, dan Paket Transpor + SPPD).
- **Pratinjau Modal & Layar**:
  - Halaman langsung di tab sheet menggunakan class `'paper-sheet'` sebagai `extraClass`.
  - Modal pratinjau universal dipanggil lewat `showUniversalPreview(innerHtml, orientation, label)`.
  - CSS bersama pratinjau + cetak tersimpan pada `PRINT_PURE_CSS` dan disuntikkan ke halaman lewat `ensureScreenDocCss()`.

## 2. Daftar Builder Dokumen per Modul

1. **SPJ Barang/Jasa (`js/print/spj-docs.js`)**:
   - `KUITANSI_BOSP`, `NOTA_REKANAN`, `BAST`, `SHP`, `LAMPIRAN_GAMBAR` (`buildLampiranGambarDoc` menggunakan penandatangan tunggal Kepala Sekolah), `SURAT_PESANAN`, dan `MODEL_A2`.
2. **Konsumsi & Rapat Sekolah (`js/print/konsumsi-docs.js`)**:
   - `DAFTAR_HADIR` (Daftar Penerimaan Konsumsi Makan/Snack, kolom TTD zig-zag), `KONSUMSI` (Daftar Hadir Kegiatan), dan `RESUME` (Notulen / Berita Acara Rapat).
3. **Honorarium, Upah Tukang, Ekskul & Kuota (`js/print/honor-docs.js`)**:
   - Mode `guru`, `tukang`, `ekskul`, dan `kuota` menghasilkan `DAFTAR`, `KWITANSI`, `REKAP`, serta `JADWAL` & `FOTO` ekskul.
4. **Transpor & SPPD Otomatis (`js/print/transpor-docs.js`)**:
   - `buildTransporBuktiDoc`, `buildTransporKwitansiDoc`, `buildTransporSptDoc`, `buildTransporSppdDoc`, dan `buildTransporVisumDoc`.
5. **12 Komponen Juknis BOSP (`buildRkas12DocHtml` di `js/modules/rkas12.js`)**:
   - Portrait lembar Daya Serap 12 Komponen (header kuning `#ffff00`, total hijau `#00b050`, kotak NPSN/Sekolah/Kecamatan/Kabupaten, penandatangan Kepala Sekolah, Bendahara & Verifikasi Pengawas Bina).

## 3. Aturan Penting Tata Letak & Keamanan

- **Anti-Bocor Border pada Nested Table**: `.doc-page table.tbl td` memberi `border: 1px solid #000` ke seluruh `<td>` keturunannya. Setiap tabel key-value di dalam sel `table.tbl` (seperti di Visum SPPD) **wajib** menuliskan `border:none;` secara eksplisit pada elemen `<td>` di dalamnya.
- **Kop & Penandatangan Dinamis**: Gunakan `buildKopHtml()` (`js/print/print-engine.js`) serta `getKepalaSekolahForPrint()`, `getBendaharaForPrint()`, dan `getNotulisForPrint()` (`js/core/helpers.js`) agar logo kiri/kanan, slider jarak logo (`logoOffset`), nama sekolah, dan NIP penandatangan selalu seragam.
- **Sanitasi Wajib**: Bungkus seluruh teks dari `appState` atau input pengguna dengan `esc(...)` sebelum disisipkan ke template literal HTML cetak.
