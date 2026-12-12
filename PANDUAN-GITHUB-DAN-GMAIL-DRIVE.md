# Panduan Push GitHub, Download APK Langsung & Memilih Akun Gmail Apps Script

---

## Bagian 1 — Upload Proyek ke GitHub (Otomatis Build APK + Web PWA)

1. Buka `https://github.com/new` dan login ke akun GitHub Bapak.
2. Buat repository baru:
   - **Repository name**: misalnya `si-guru-ai`
   - **Visibility**: pilih **Public** *(agar guru bisa langsung unduh `.apk` dan membuka link GitHub Pages gratis tanpa harus punya akun GitHub)*
   - **Jangan** mencentang *Add a README file* atau *.gitignore* (biarkan kosong).
   - Klik **Create repository**, lalu salin URL HTTPS-nya (contoh: `https://github.com/username/si-guru-ai.git`).
3. *(Opsional pembersihan)* Jika belum dijalankan, klik ganda `android-app\RAPIKAN-FILE-LAMA.bat` dulu agar file lama tidak tercecer.
4. Klik ganda **[PUSH-KE-GITHUB.bat](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/PUSH-KE-GITHUB.bat)** → tempel URL repository GitHub tadi → login GitHub bila diminta.
   > **Tenang soal keamanan data:** File `DATA-DAPODIK-SIGURU.json`, file Excel siswa (`*.xlsx`), token lokal, dan `apps-script/.clasp.json` sudah diblokir di `.gitignore`, sehingga **tidak ikut naik** ke GitHub.

---

## Bagian 2 — Aktifkan Link Aplikasi & Tombol Unduh APK Otomatis

1. Setelah push berhasil, buka repository GitHub Bapak → masuk ke **Settings → Pages**:
   - Di bagian **Build and deployment → Source**, ubah menjadi **GitHub Actions**.
2. Buka tab **Actions** di GitHub:
   - Akan berjalan otomatis 2 proses (~3 menit):
     1. **Build SI-GURU AI Android APK** → selesai membangun **`SI-GURU-AI-Android.apk`** dan menerbitkannya otomatis ke menu **Releases (`latest`)**.
     2. **Deploy SI-GURU AI PWA (GitHub Pages)** → menerbitkan alamat website aplikasi Bapak, biasanya di:  
        `https://<USERNAME>.github.io/<NAMA-REPO>/`
3. **Download APK langsung dari dalam aplikasi:**
   - Saat guru membuka alamat GitHub Pages di atas, aplikasi **otomatis mendeteksi** link rilis APK GitHub dan memunculkan tombol **"Unduh Aplikasi Android (.apk)"** langsung di halaman Login & menu Admin!
   - Jika dibuka dari Web App Apps Script (bukan domain `.github.io`), Admin cukup mengisi link berikut satu kali di **Admin → Pengaturan Sistem → Link Unduh APK Android**:  
     `https://github.com/<USERNAME>/<NAMA-REPO>/releases/latest/download/SI-GURU-AI-Android.apk`

---

## Bagian 3 — Apps Script Pakai Gmail Asli atau Bisa Pindah ke Gmail/Drive Lain?

Jawabannya: **Bisa memakai Gmail asli Bapak, maupun dipindahkan ke Gmail sekolah / Gmail lain kapan saja.**

Aturannya sederhana: **File database JSON (`SI_GURU_AI_DATABASE.json` & `SI_GURU_AI_ACCOUNTS.json`) selalu disimpan di Google Drive milik akun Gmail yang men-deploy `Code.gs`.**

### Pilihan A: Tetap Memakai Google Drive & Gmail Asli Bapak
1. Tidak perlu buat proyek Apps Script baru.
2. Jalankan **[SYNC-APPS-SCRIPT.bat](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/SYNC-APPS-SCRIPT.bat)** di komputer ini.
3. Di editor Google Apps Script akun asli Bapak → klik **Terapkan (Deploy) → Kelola deployment → Edit (ikon pensil) → Versi baru → Terapkan** (pastikan akses **Siapa saja / Anyone**).
4. Salin URL `/exec` lalu tempel di **Admin → Pengaturan Sistem → URL Web App Google Apps Script**. Data tetap tersimpan di Google Drive asli Bapak.

### Pilihan B: Memakai Akun Gmail & Google Drive Lain (Misalnya Gmail Resmi Sekolah)
1. Login ke `https://script.google.com` menggunakan **akun Gmail lain** tersebut → klik **+ Proyek baru**.
2. Salin seluruh isi [apps-script/Code.gs](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/apps-script/Code.gs) ke file `Code.gs` di editor baru.
3. Tambahkan file HTML baru bernama `index` (`+` → HTML → `index`), lalu salin isi `index.html` terbaru ke dalamnya dan simpan.
4. *(Opsional)* Untuk keamanan API Key AI: buka **Project Settings → Script Properties → Add** → `GEMINI_API_KEY`.
5. Klik **Deploy → New deployment → Web app**:
   - **Execute as**: `Me` (akun Gmail baru ini)
   - **Who has access**: `Anyone` (Siapa saja)
   - Klik **Deploy** → izinkan akses Drive → salin URL `/exec` yang muncul.
6. Di aplikasi SI-GURU AI (baik versi Web, GitHub Pages, APK Android, maupun iPhone), Admin cukup mengganti **URL Web App Google Apps Script** di **Admin → Pengaturan Sistem** dengan URL `/exec` baru tersebut, lalu bagikan ulang **Link Pairing Guru** ke guru-guru. **Tidak perlu build ulang APK!**
