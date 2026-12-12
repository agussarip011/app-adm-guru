# Rules File Proyek: SI-GURU AI (Aplikasi Administrasi Guru & Sekolah)

Dokumen ini adalah **Lapis 1 (Rules File)** yang wajib dibaca dan dipatuhi oleh AI maupun pengembang sebelum menambah atau mengubah kode pada `index.html`.

## 1. Aturan Desain & Antarmuka (UI/UX Dashboard V35)
- **Skema Warna Utama**:
  - Background kanvas utama (`#mainCanvasWrapper`): `#F3F6FB` (abu-abu kebiruan lembut).
  - Kartu standar: Putih bersih (`#FFFFFF`), `rounded-2xl`, border tipis `border-slate-200/60`, bayangan halus, dan efek `.v35-hover-lift` (`translateY(-5px)`).
  - Aksen Biru Akademik (`#2563eb → #1d4ed8 → #1e3a8a`) pada Sidebar Kiri (`#sidebar`), aksen gelap `#0B1437` pada tombol utama aktif, serta kartu kanan **Monitor Jadwal Mengajar** bernuansa **Biru Muda** (`#e0f2fe → #dbeafe → #bae6fd`) dengan animasi cahaya grafik.
- **Tipografi**:
  - Font utama: `DM Sans` (untuk navigasi, UI, dan angka tabel `tabular-nums`).
  - Judul halaman/kartu, nama sekolah di sidebar, dan kata kunci sapaan memakai serif elegan `Lora` (`.font-serif-italic` untuk *"Selamat Datang, Pak Agus"*).
- **Perilaku Sidebar & Bar Navigasi Hijau**:
  - Sidebar kiri otomatis menutup saat kursor menjauh (kecuali dikunci lewat tombol strip 3 `☰`), dan otomatis membuka saat kursor mendekat ke tepi kiri.
  - Bar navigasi cepat di Header (`#v35HeaderDualNav`: **Dashboard | Perangkat Ajar | Data Kelas**) otomatis **muncul saat sidebar kiri menutup** dan disembunyikan saat sidebar kiri terbuka agar header tetap satu baris rapi.
- **Header Tahun Ajaran & Semester**:
  - Kotak Pilih Kelas di header dihilangkan dari tampilan (`#headerClassFilterBox` tetap ada secara `.hidden` untuk kompatibilitas DOM).
  - Posisinya digantikan oleh menu **Tahun Ajaran & Semester** (`#headerAcademicSemesterWrap` dengan `z-[100]`) yang menampilkan pilihan **Semester 1 (Ganjil)** dan **Semester 2 (Genap)** tanpa terhalang kartu di bawahnya.

## 2. Aturan Kop Surat Resmi & Ekspor Word Ukuran A4
- Setiap dokumen yang diekspor ke Microsoft Word (`.doc`) wajib menggunakan ukuran kertas **A4 Portrait (`21.0cm × 29.7cm`)** melalui `buildWordA4DocumentHtml()`.
- Logo Kiri & Logo Kanan pada Kop Surat wajib di-*resize* secara fisik ke piksel proporsional (`74 × 82 px`) menggunakan `prepareBodyHtmlForWordA4()` dan tabel Kop Surat tidak boleh memiliki garis kotak vertikal/luar (hanya garis bawah hitam tebal `2.25pt solid #000000`).

## 3. Aturan Buku Klaper (A–Z) & Menu Alumni
- Cakupan **Semua Kelas Aktif (Kelas 1–6)** (`ALL`) pada Buku Klaper **TIDAK BOLEH** mencampur data Alumni Kelas 6.
- Data lulusan Kelas 6 (`graduatedStudents`) **HANYA** muncul di **Menu Alumni (`LULUS`)** yang dilengkapi tombol filter **Tahun Kelulusan** (`2026/2027`, `2025/2026`, `2024/2025`, dst.).

## 4. Aturan Performa (Anti-Lag), Database (Anti-Corrupt), & Keamanan API Key
- **Smart Active-Tab Rendering**: Jangan me-*render* ulang tab yang sedang `.hidden` pada setiap ketikan. Gunakan `renderAll()` yang memprioritaskan tab aktif dan menandai tab tersembunyi untuk di-*render* saat dibuka (`switchTab`).
- **Dual-Layer Storage (IndexedDB + Atomic Backup)**: Seluruh perubahan data wajib disimpan ke `IndexedDB` (`siguru_db_v1`) serta memiliki *fallback* cadangan sehat (`_backup_good`) di `localStorage`.
- **Proteksi API Key**: `geminiApiKey` wajib disimpan di brankas terisolasi (`siguru_isolated_apikey_v1` atau `env.config.js`) dan **dilarang keras** disertakan ke dalam file ekspor `exportTeacherBackupJson()`.

## 5. Aturan Arsitektur Modular (Pemecahan CSS, HTML Views & 7 Modul JS)
- Gunakan struktur modular agar setiap pembaruan/debugging cukup menyentuh file terkait tanpa memuat seluruh monolith:
  - `css/styles.css` (`apps-script/css_styles.html`): seluruh styling V35, tema biru, tipografi, animasi sheet, & responsif mobile.
  - `index.html`: cangkang HTML + `<link>` CSS + `<script defer>` untuk library CDN & 7 modul JS (di Apps Script dipecah ke `view_shell_guru.html`, `view_guru_lanjutan.html`, `view_admin_modals.html`).
  - `js/01-core.js` → State inti, IndexedDB, Auth/Login, Hak Akses, Navigasi & Animasi Sheet.
  - `js/02-dashboard-siswa.js` → Render Engine Anti-Lag, ExcelJS, Dashboard V35, & Data Siswa.
  - `js/03-absensi-nilai.js` → Absensi Manual, Scanner QR Kamera HP, & Daftar Nilai Harian/Rapor.
  - `js/04-administrasi.js` → Jurnal, Konseling, Jadwal Pelajaran, Notulen Rapat, & Kalender Pendidikan.
  - `js/05-kurikulum-ai.js` → Modul Ajar 8-3-3-4, Analisis CP→TP→ATP, Ekspor Word A4, & Chat Gemini.
  - `js/06-admin-profil.js` → Panel Admin Sekolah & Modul Profil Guru 5 Bagian.
  - `js/07-klaper-system.js` → Buku Klaper A–Z, Menu Alumni, Cetak PDF Multi-Halaman, Self-Test 6 Lapis, Cloud Sync, & `window.onload`.
- Jalankan `MODULARISASI-SI-GURU.bat` untuk memecah monolith, dan `UPDATE-APPS-SCRIPT.bat` untuk validasi syntax (`node --check`), sinkronisasi sheet `apps-script/*.html`, & deploy via `clasp`.

## 6. Aturan Tarik Data Dapodik (Sumber Data Sekolah) — WAJIB
Konteks app ini: **SI-GURU AI** (`index.html` + `apps-script/Code.gs`), fitur **Ambil Data Dapodik** (Admin).
- **Dapodik = Web Service LOKAL** di komputer sekolah, default `http://localhost:5774`, header `Authorization: Bearer <Web Token>`, query `?npsn=...`. Konfigurasi lokal di `dapodik.local.json` (diabaikan Git). Aktifkan & atur **Nama Aplikasi + Web Token** di Pengaturan Web Service Dapodik.
- **Endpoint resmi (GET, JSON)**: `/WebService/getSekolah`, `/WebService/getGtk`, `/WebService/getRombonganBelajar`, `/WebService/getPesertaDidik`. Respons `{results,start,limit,rows}`; `rows` bisa objek tunggal atau array. Bentuk keluaran app = `SIGURU_DAPODIK_V1`.
- **JANGAN menarik beberapa endpoint secara PARALEL.** Web Service Dapodik tidak stabil; `Promise.all` / permintaan simultan kerap mengembalikan halaman error HTML `Whoops, looks like something went wrong.` alih-alih JSON sehingga `JSON.parse` gagal. Tarik **satu per satu (sekuensial)**. Selalu `try/catch`, cek `r.ok`, jangan `JSON.parse` buta. (Apps Script `fetchDapodikFromServer` memang sekuensial.)
- **Google Apps Script BERJALAN DI SERVER GOOGLE**, bukan di PC sekolah. `UrlFetchApp` **tidak bisa** menjangkau `localhost`/`127.0.0.1`/IP LAN (`192.168.*`,`10.*`,`172.16-31.*`). `fetchDapodikFromServer()` di `Code.gs` menolak alamat privat (`isPrivateHost`). Jangan mencoba `fetch('http://localhost:5774...')` dari browser maupun Apps Script untuk Dapodik lokal.
- **Alur BENAR untuk Dapodik lokal + aplikasi cloud Google Apps Script**:
  1. Di PC Dapodik klik `TARIK-DAPODIK.bat` (atau `node scripts/fetch-dapodik.mjs`) → hasil `DATA-DAPODIK-SIGURU.json`.
  2. Aplikasi (Admin) → **Ambil Data Dapodik** → impor file `DATA-DAPODIK-SIGURU.json`. Data tersinkron ke Google Drive (`SI_GURU_AI_DATABASE.json`) via `saveAppDatabaseToDrive`.
- **Jalur server GAS** `google.script.run.fetchDapodikFromServer(baseUrl,npsn,token,mode)` HANYA untuk Dapodik **HTTPS PUBLIK** (domain sekolah + TLS + firewall izin + token), bukan localhost. `mode`: `test|school|teachers|students_merge|students_replace|all`. Mengembalikan `{ok,raw}` → frontend `normalizeRawDapodikApiToPayload(raw,npsn)`.
- **`students_merge`** = pertahankan siswa lama, perbarui yang cocok (NISN/NIS/nama), tambah baru. **`students_replace`** = kosongkan kelas & ganti semua dari Dapodik + **konfirmasi**, nilai/absensi siswa lama reset. `school`=profil sekolah, `teachers`=guru, `all`=semua, `test`=uji koneksi.
- Setelah mengubah `apps-script/Code.gs`, **deploy ulang** (`UPDATE-APPS-SCRIPT.bat` clasp push + New version, atau Apps Script Editor → Deploy → Manage deployments → New version). Perlu `clasp login` + Apps Script API aktif.
- **Keamanan**: Web Token Dapodik & `GEMINI_API_KEY` disimpan lokal / **Script Properties**, dilarang di-commit; `dapodik.local.json`, `DATA-DAPODIK-SIGURU.json`, `env.config.js` diabaikan Git.

### Revisi anti "salah rombel" + data terbaru (WAJIB)
- **Kelas siswa = keanggotaan rombel NYATA**, bukan sekadar `tingkat_pendidikan_id`. Urutan kelas: **rombel terdaftar** (`rombongan_belajar_id`→rombel, hanya rombel **reguler/kelas tingkat 1–6**) → `nama_rombel` → `tingkat_pendidikan_id` siswa. Jangan biarkan `tingkat` menimpa kelas rombel.
- **Rombel non-kelas DIABAIKAN** (mis. Ekstrakurikuler `pramuka`, `tingkat=0`, `jenis_rombel=51`), agar kelas tidak salah/berbeda dari tingkatnya.
- **Deteksi mismatch**: catat siswa yang `tingkat` (`level`) ≠ kelas rombel (`assignedClass`) pada `summary.rombelMismatches`/`mismatchCount` + flag `rombelMismatch`, tapi tetap tempatkan mengikuti rombel nyata + sarankan dicek di Dapodik; **jangan diam-diam salah menempatkan**. `skippedStudents` untuk yang tak punya kelas 1–6.
- **Data TERBARU**: tarik ulang dari Dapodik **sebelum impor**; pakai **semester/tahun ajaran aktif** (`semester_id`, mis. `20261`; `tahun_ajaran_id`; `admDapoSemester`); `fetchedAt`. 
- **`students_replace`** (Ganti Semua dengan Dapodik) atau `all` untuk data bersih; **JANGAN `students_merge`** kalau ada data app lama/sampah karena merge **mempertahankan** siswa lama → salah rombel; `students_replace` **mengosongkan kelas** + **konfirmasi** + reset nilai. Kosongkan/bersihkan data lama dulu. 
- **Catatan app**: `handleAdmDapodikFileSelect` **auto-menerapkan** `applyAdminDapodikByMode` bila mode bukan `test`; validasi tetap butuh URL+token+NPSN non-kosong; `normalizeRawDapodikApiToPayload` **melewatkan** payload `SIGURU_DAPODIK_V1` (memakai kelas yang sudah dihitung).
