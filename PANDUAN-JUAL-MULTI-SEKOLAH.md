# Panduan Berbagi & Menjual Aplikasi Multi-Sekolah — SI-GURU AI

Aplikasi **SI-GURU AI** sudah dirancang dengan arsitektur **1 Aplikasi Inti untuk Banyak Sekolah**:
- **Kode Tampilan & APK Android:** Tetap 1 pintu dari GitHub Bapak (`https://agussarip011.github.io/app-adm-guru/` dan `SI-GURU-AI-Android.apk` Auto-Update).
- **Database & Google Drive:** Terpisah **100% per sekolah** menggunakan akun Gmail sekolah masing-masing (`SCH-<NPSN>`). Tidak pernah bentrok antar sekolah dan **Rp 0 biaya server** bagi Bapak.

---

## Bagian 1 — Cara Membuat Kode Lisensi untuk Sekolah Pembeli (30 Detik)
1. Buka file **[android-app/GENERATOR-LISENSI-SEKOLAH.html](file:///d:/AGUS/daftar%20nilai%20pjok%20well/aplikasi%20adm%20guru/android-app/GENERATOR-LISENSI-SEKOLAH.html)** langsung di browser laptop Bapak *(file ini diblokir `.gitignore` sehingga tidak pernah naik ke GitHub)*.
2. Masukkan:
   - **Nama Sekolah Pembeli**
   - **NPSN Sekolah** (8 digit angka)
   - **Masa Aktif** (`Permanen` / tahun berlaku)
3. Klik **Generate Kode Lisensi** → klik **Salin Pesan WhatsApp**.
4. Kirim pesan WhatsApp tersebut ke sekolah pembeli (sudah berisi Link Aplikasi, Link Download APK, Kode Lisensi, dan panduan singkat 3 langkah).

> **Catatan Pemilik:** Sekolah Bapak sendiri (**NPSN `20207517`**) otomatis dikenali sebagai **Lisensi Master (Pemilik)** dan data yang sudah tersimpan di Google Drive/browser Bapak tidak ikut terhapus oleh netralisasi data default.

---

## Bagian 2 — Alur Aktivasi di Sekolah Pembeli (3 Menit)
1. Operator/Admin sekolah pembeli membuka link Web atau APK Android SI-GURU AI.
2. Pada halaman Login, klik **"Sekolah Baru? Aktifkan & Hubungkan Google Drive"** (atau masuk sebagai Admin → **Pengaturan Sistem → Wizard Aktivasi Sekolah**).
3. Di dalam Wizard:
   - **Langkah 1:** Isi Nama Sekolah, NPSN, dan Kode Lisensi dari Bapak.
   - **Langkah 2:** Klik **1-Klik Salin Kode Server (`Code.gs`)** → buka `script.google.com` memakai **Gmail Sekolah pembeli** → tempel → **Terapkan (Deploy) → Aplikasi web (*Execute as: Me*, *Anyone*)** → salin URL `/exec`.
   - **Langkah 3:** Tempel URL `/exec` ke Wizard → biarkan centang *Kosongkan 5 siswa contoh* aktif → klik **Aktifkan Sekolah & Uji Koneksi**.
4. Wizard langsung menampilkan **QR Pairing Guru**:
   - Guru-guru di sekolah tersebut cukup **scan QR** atau klik **Link Pairing WA** yang dibagikan Admin sekolah → HP mereka otomatis berpindah bersih ke Google Drive sekolah tersebut tanpa tercampur sekolah lain.

---

## Bagian 3 — Keamanan Saat Bapak Merilis Update Fitur Baru
Setiap kali Bapak melakukan `git push` update fitur baru:
1. Aplikasi Web & APK Android di semua sekolah otomatis memuat tampilan/fitur terbaru.
2. **Data lama dijamin aman & tidak kembali ke default** karena:
   - Identitas penyimpanan tiap sekolah terikat ke Google Drive masing-masing + `_schoolTenantId`.
   - Server `Code.gs` menolak data contoh (`SEED_BLOCKED`) maupun NPSN berbeda (`SCHOOL_MISMATCH`), menjaga backup otomatis (`SI_GURU_AI_DATABASE_BACKUP.json`), dan menggabungkan perubahan bersamaan (`NEWER_ON_SERVER` Auto-Merge).
   - Client otomatis melakukan backup pra-migrasi sebelum menambah kolom baru (`migrateLoadedStateSafely`).
