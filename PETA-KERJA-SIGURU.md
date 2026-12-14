# Peta Kerja 1 Pintu — SI-GURU AI

Agar tidak bingung lagi ke depannya, seluruh pengembangan **SI-GURU AI** sekarang dipusatkan ke **1 sumber kode utama (`siguru-vite/`)**, sambil tetap menjaga **Backend Rust (`siguru-rust-backend/`)** tetap aman tersedia.

---

## 1. Peran 4 Folder Utama (+ 1 Arsip)

| Folder | Untuk Apa? | Kapan Dibuka? |
|---|---|---|
| **[siguru-vite/](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/siguru-vite/)** | **1-SATUNYA kode sumber aplikasi** (`src/modules/`, `src/pages/`, `src/styles/`, `src/services/`) | Saat mau edit tampilan, tambah fitur, atau uji dev lokal (`JALANKAN-DEV-SERVER.bat`) |
| **[android-app/](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/android-app/)** | Pembungkus **APK Android** + **[GENERATOR-LISENSI-SEKOLAH.html](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/android-app/GENERATOR-LISENSI-SEKOLAH.html)** | Saat mau buat kode lisensi sekolah pembeli |
| **[apps-script/](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/apps-script/)** | Backend gratis Google Drive (**[Code.gs](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/apps-script/Code.gs)**) | Dipakai sekolah yang simpan database di Google Drive mereka |
| **[siguru-rust-backend/](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/siguru-rust-backend/)** | Backend **Rust + SQLite WAL** (lokal tanpa jendela hitam atau VPS publik) | Saat mau pakai server lokal super cepat (`BUKA-SI-GURU-RUST.vbs`) atau deploy VPS |
| `_arsip_lama/` | Simpanan aman file lama (`index.html` monolit & skrip usang) | Tidak perlu disentuh (hanya cadangan keamanan) |

---

## 2. Daftar Cepat "Mau Melakukan Apa → Klik Mana?"

| Kebutuhan Bapak | Yang Harus Dibuka / Dijalankan |
|---|---|
| **Edit fitur / perbaiki bug** | Edit file di `siguru-vite/src/` |
| **Tes perubahan di laptop** | Klik 2× **[siguru-vite/JALANKAN-DEV-SERVER.bat](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/siguru-vite/JALANKAN-DEV-SERVER.bat)** (`http://localhost:5173`) |
| **Update ke Web Online & HP Guru (APK)** | Klik 2× **[PUSH-KE-GITHUB.bat](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/PUSH-KE-GITHUB.bat)** *(GitHub Actions otomatis mem-build `siguru-vite` ke Web Pages & APK!)* |
| **Pakai Backend Rust Lokal (tanpa jendela hitam)** | Klik 2× **[siguru-rust-backend/BUKA-SI-GURU-RUST.vbs](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/siguru-rust-backend/BUKA-SI-GURU-RUST.vbs)** (`http://127.0.0.1:8787/`) |
| **Tarik Data Dapodik Lokal** | Klik 2× **[BUKA-SI-GURU.bat](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/BUKA-SI-GURU.bat)** (`http://127.0.0.1:5785/`) |
| **Buat Kode Lisensi Sekolah Baru** | Klik 2× **[android-app/GENERATOR-LISENSI-SEKOLAH.html](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/android-app/GENERATOR-LISENSI-SEKOLAH.html)** |
