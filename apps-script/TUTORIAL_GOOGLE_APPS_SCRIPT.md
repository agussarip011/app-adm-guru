# Tutorial Lengkap Memasukkan Aplikasi SI-GURU AI ke Google Apps Script (1 Link Online + Cloud Google Drive)

Dengan menjalankan aplikasi ini di **Google Apps Script**, Anda akan mendapatkan:
- **1 Link Web App Online** yang bisa dibuka dari HP, Tablet, atau Laptop mana saja.
- **Database Cloud Otomatis di Google Drive** (`SI_GURU_AI_DATABASE.json` & `SI_GURU_AI_ACCOUNTS.json`) sehingga data siswa, nilai, Klaper, alumni, dan foto rapat tidak hilang meskipun ganti perangkat.
- **Keamanan API Key Gemini di Server Google** (*Script Properties*), bukan tertulis di browser.

---

## File yang Perlu Dimasukkan ke Google Apps Script
Cukup **2 file saja** (file lain seperti `sw.js`, `manifest.json`, `vercel.json`, dan `env.config.example.js` hanya dipakai jika hosting di Vercel/Netlify/GitHub Pages — **tidak perlu** dimasukkan ke Apps Script):
1. **`Code.gs`** → ambil seluruh isi dari `apps-script/Code.gs`
2. **`index.html`** → ambil seluruh isi dari `index.html`

---

## Langkah 1: Membuat Proyek Baru di Google Apps Script
1. Buka browser dan masuk ke **[https://script.google.com](https://script.google.com)** menggunakan akun Google (Gmail / Belajar.id) Anda.
2. Klik tombol **"+ Proyek baru" (New project)** di pojok kiri atas.
3. Klik judul **"Proyek tanpa judul"** di atas, lalu ubah menjadi **`SI-GURU AI - Administrasi Guru`**.

---

## Langkah 2: Memasukkan File `Code.gs` (Backend Cloud & Proxy AI)
1. Di panel kiri bawah bagian **File**, Anda akan melihat file bawaan bernama **`Code.gs`**.
2. Klik **`Code.gs`**, hapus seluruh teks contoh `function myFunction() {}` di dalamnya.
3. Buka file **`apps-script/Code.gs`** dari folder aplikasi Anda, salin (*Copy* `Ctrl+A` → `Ctrl+C`) seluruh isinya, lalu tempel (*Paste* `Ctrl+V`) ke **`Code.gs`** di editor Apps Script.
4. Tekan **`Ctrl + S`** untuk menyimpan.

---

## Langkah 3: Memasukkan File `index.html` (Tampilan & Mesin Utama)
1. Di panel kiri bagian **File**, klik ikon **`+` (Tambahkan file)** → pilih **HTML**.
2. Beri nama file persis: **`index`** (tanpa `.html`, nanti Apps Script otomatis menjadikannya `index.html` — huruf kecil semua).
3. Hapus seluruh kode bawaan (`<!DOCTYPE html>...`) yang ada di `index.html` baru tersebut.
4. Buka file **`index.html`** utama dari folder aplikasi Anda, salin seluruh isinya (`Ctrl+A` → `Ctrl+C`), lalu tempel (`Ctrl+V`) ke **`index.html`** di editor Apps Script.
5. Tekan **`Ctrl + S`** untuk menyimpan.

---

## Langkah 4: Menyimpan Gemini API Key Secara Aman di Server (Opsional tapi Disarankan)
Agar Asisten Chat Gemini & Pembuat Modul Ajar/CP memakai API Key tanpa terlihat di kode browser:
1. Di menu paling kiri Apps Script, klik ikon **Roda Gigi (Project Settings / Setelan Proyek)**.
2. Gulir ke bagian paling bawah ke **Script Properties (Properti Skrip)** → klik **Add script property**.
3. Isi:
   - **Property**: `GEMINI_API_KEY`
   - **Value**: *(Tempel API Key Google Gemini Anda, misal `AIzaSy...`)*
4. Klik **Save script properties**.

---

## Langkah 5: Deploy Menjadi Web App (Dapatkan 1 Link Siap Pakai)
1. Klik tombol biru **"Deploy" (Terapkan)** di pojok kanan atas → pilih **"New deployment" (Deployment baru)**.
2. Di sebelah **"Select type" (Pilih jenis)**, klik ikon roda gigi → centang **Web app (Aplikasi web)**.
3. Isi pengaturannya:
   - **Description**: `SI-GURU AI v35`
   - **Execute as (Jalankan sebagai)**: pilih **Me (Saya)** *(agar penyimpanan Google Drive terpusat di akun Anda)*.
   - **Who has access (Yang memiliki akses)**: pilih **Anyone (Siapa saja)** *(agar guru-guru lain / HP Anda bisa langsung membuka link tanpa error izin, karena aplikasi sudah memiliki layar login internal `admin`, `pjok`, `kelas1`–`kelas6`)*.
4. Klik tombol **Deploy**.

---

## Langkah 6: Memberi Izin Akses (Otorisasi Pertama Kali)
1. Saat muncul pop-up **"Authorize access"**, klik **Authorize access** → pilih akun Google Anda.
2. Jika muncul peringatan *"Google hasn't verified this app"*:
   - Klik **Advanced (Lanjutan)** di kiri bawah.
   - Klik **Go to SI-GURU AI (unsafe)** → lalu klik **Allow (Izinkan)**.
   *(Izin ini hanya untuk menyimpan file database `SI_GURU_AI_DATABASE.json` ke Google Drive Anda sendiri dan memanggil Gemini API).*
3. Setelah selesai, akan muncul **Web app URL** (`https://script.google.com/macros/s/.../exec`).
4. Klik **Copy** pada link tersebut — link inilah yang Anda bagikan atau pasang di layar utama HP/Laptop!

---

## Catatan Penting Saat Ada Update Kode di Masa Depan
- Jika Anda mengubah kode di `Code.gs` atau `index.html` pada Apps Script Editor:
  - Jangan lupa klik **Deploy → Manage deployments → ikon Pensil (Edit) → pilih "New version" → Deploy**, agar perubahan langsung aktif di link Web App Anda!
