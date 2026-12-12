# Panduan Aplikasi Android & iOS — SI-GURU AI

Seluruh proyek aplikasi Android & iOS (Capacitor, bundle `www/`, proyek `android/`, dan hasil `.apk`) sekarang terpusat rapi di dalam folder **`android-app/`** agar folder utama aplikasi tidak tercecer.

Aplikasi **SI-GURU AI** mendukung 3 cara penggunaan di HP dengan **1 database sekolah yang saling tersinkron**:
1. **PWA Pro (Android & iOS — Gratis, 1 Link HTTPS)**: Langsung dipasang ke layar utama HP Android (Chrome) dan iPhone/iPad (Safari) tanpa lewat Play Store/App Store.
2. **Aplikasi Android Native (`.apk`)**: Dibungkus menggunakan **Capacitor** di folder `android-app/` sehingga menjadi file `android-app\SI-GURU-AI-Android.apk` yang bisa dibagikan ke grup WA guru dan berjalan 100% offline di lapangan.
3. **Kerangka Proyek iOS (`android-app\ios\`)**: Proyek Xcode siap pakai bila suatu saat ingin dibuild di komputer macOS / layanan cloud macOS.

---

## Langkah 0 — Bersihkan File Proyek Lama di Folder Utama (Opsional, 1x Klik)
Klik ganda **`android-app\RAPIKAN-FILE-LAMA.bat`** untuk menghapus salinan file proyek Android lama di folder utama yang kini sudah dipindahkan ke dalam `android-app\`.

---

## Langkah 1 — Aktifkan Cloud Sync di Google Apps Script (1x Setup)
Agar data **PC Admin ↔ HP Android ↔ iPhone** selalu sinkron ke Google Drive sekolah:
1. Jalankan **`SYNC-APPS-SCRIPT.bat`** di folder utama (atau salin isi `apps-script/Code.gs` dan `apps-script/index.html` ke editor Google Apps Script).
2. Di Google Apps Script, klik **Terapkan (Deploy) → Kelola deployment → Edit (ikon pensil) → Versi: Versi baru → Terapkan**.
3. Pastikan akses disetel **Siapa saja (`Anyone`)** dan salin **URL Web App** (berakhiran `/exec`).
4. Login sebagai **Admin Sekolah** di SI-GURU AI → buka menu **Pengaturan Sistem → Aplikasi Mobile & Sinkronisasi Cloud**:
   - Tempel **URL Web App** tadi.
   - *(Opsional)* Jika ingin keamanan ekstra, tambahkan Script Property `CLOUD_API_TOKEN` di Google Apps Script dan isi token yang sama di kolom token aplikasi.
   - Klik **Simpan & Uji Koneksi**.
   - Klik **Salin Link Pairing Guru** untuk dibagikan ke guru-guru (guru tinggal membuka link tersebut sekali, HP mereka langsung tersambung ke Cloud sekolah!).

---

## Langkah 2 — Cara Pasang di iPhone / iPad (iOS)
Apple iOS mendukung instalasi aplikasi layar penuh gratis melalui **Safari**:
1. Jalankan **`android-app\SIAPKAN-MOBILE-APP.bat`** lalu upload isi folder `android-app\www\` (atau folder utama) ke hosting HTTPS gratis (misalnya **Cloudflare Pages**, **Netlify**, atau **GitHub Pages**).
2. Buka link aplikasi tersebut (atau **Link Pairing Guru** dari Admin) menggunakan **Safari** di iPhone/iPad.
3. Ketuk ikon **Bagikan (kotak dengan panah ke atas)** di bilah bawah Safari.
4. Pilih **Tambah ke Layar Utama (Add to Home Screen)** → ketuk **Tambah**.
5. Ikon **SI-GURU AI** muncul di layar utama iPhone dan terbuka layar penuh seperti aplikasi asli.

---

## Langkah 3 — Cara Pasang di HP Android (Pilih Salah Satu)

### Cara A: Pasang Langsung dari Chrome (Cepat)
1. Buka link HTTPS aplikasi di **Google Chrome** Android.
2. Ketuk tombol **Pasang App** di pojok kanan atas header (atau menu titik tiga Chrome → **Tambahkan ke layar utama / Install app**).

### Cara B: Buat File Installer `.apk` (Bisa Offline Total & Kirim via WA)
1. *(Opsional)* Jika ingin URL Cloud sekolah sudah tertanam otomatis di dalam APK, salin `android-app\env.config.example.js` menjadi `android-app\env.config.js` dan isi `CLOUD_API_URL`.
2. **Lewat Laptop Windows** (jika sudah terpasang Node.js + Java JDK + Android Studio/SDK):
   - Buka folder `android-app\` lalu klik ganda **`BUILD-ANDROID-APK.bat`**.
   - Hasil file **`android-app\SI-GURU-AI-Android.apk`** akan muncul di dalam folder `android-app\`.
3. **Lewat Cloud Gratis (Tanpa Install Android Studio di Laptop)**:
   - Upload proyek ini ke **GitHub** (repository privat juga boleh).
   - Buka tab **Actions** → pilih workflow **Build SI-GURU AI Android APK** → klik **Run workflow**.
   - Setelah selesai (~3 menit), unduh file APK pada bagian **Artifacts** (`SI-GURU-AI-Android-APK`).

---

## Catatan Penting Alur Dapodik & Kamera QR
- **Tarik Data Dapodik (`localhost:5774`)**: Tetap dilakukan oleh Admin dari PC sekolah menggunakan **`BUKA-SI-GURU.bat`**. Begitu Admin menyinkronkan ke Cloud, semua HP Android & iPhone guru otomatis menerima pembaruan siswa, kelas, dan jadwal rapat.
- **Kamera Scan QR**: Pada mode PWA HTTPS maupun APK Android Capacitor (`androidScheme: https`), izin kamera berjalan langsung di sistem HP tanpa terhalang iframe Google Apps Script.
