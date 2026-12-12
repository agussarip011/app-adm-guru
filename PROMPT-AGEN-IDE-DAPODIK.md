# Prompt siap-tempel — agen IDE kedua (Dapodik SI-GURU AI)

Tempel seluruh teks di bawah ini ke agen IDE kedua Anda (Antigravity) saat membuka folder
`D:\AGUS\daftar nilai pjok well\aplikasi adm guru`. Lihat juga **Aturan 6** di `.gemini/rules.md`.

---

Kamu membantu di proyek **SI-GURU AI** di folder ini (`index.html` + `apps-script/Code.gs`, menu **Ambil Data Dapodik**, khusus Admin).
Tugas: tarik data **Dapodik** dengan andal.

**Fakta Dapodik**
- Web Service **LOKAL** di PC sekolah, default `http://localhost:5774`, header `Authorization: Bearer <Web Token>`, query `?npsn=...`, NPSN sekolah, token di Pengaturan Web Service Dapodik.
- Endpoint GET JSON: `/WebService/getSekolah`, `/WebService/getGtk`, `/WebService/getRombonganBelajar`, `/WebService/getPesertaDidik`. Respons `{results,start,limit,rows}`; `rows` objek tunggal atau array. Keluaran app `SIGURU_DAPODIK_V1` → `DATA-DAPODIK-SIGURU.json`.

**ATURAN WAJIB**
1. **Sekuensial, JANGAN paralel.** Jangan `Promise.all` / permintaan simultan ke Dapodik; servernya kerap membalas halaman HTML `Whoops, looks like something went wrong.` alih-alih JSON → `JSON.parse` gagal. Tarik **satu per satu**.
2. **Aman gagal.** `try/catch`, cek status (`r.ok` / `getResponseCode()`), `muteHttpExceptions`, **jangan `JSON.parse` buta**; tampilkan potongan respons saat error.
3. **Google Apps Script berjalan di server GOOGLE.** `UrlFetchApp` **tidak bisa** menjangkau `localhost`/`127.0.0.1`/IP LAN (`192.168.*`,`10.*`,`172.16-31.*`). `fetchDapodikFromServer` di `Code.gs` menolak alamat privat.
4. **Dapodik lokal + app cloud** → jalur andal: di PC Dapodik `TARIK-DAPODIK.bat` (`node scripts/fetch-dapodik.mjs`) → impor `DATA-DAPODIK-SIGURU.json` (Admin → Ambil Data Dapodik → impor file) → tersinkron Drive `SI_GURU_AI_DATABASE.json`. (Catatan app: validasi tetap minta **URL + token + NPSN** non-kosong walau impor file; isi token apa saja kalau hanya impor file, tidak dipakai.)
5. **Jalur server GAS** `google.script.run.fetchDapodikFromServer(baseUrl,npsn,token,mode)` HANYA untuk Dapodik **HTTPS publik**. `mode`: `test|school|teachers|students_merge|students_replace|all`. `google.script.run` async → `withSuccessHandler`/`withFailureHandler`. Hasil `{ok,raw}` → `normalizeRawDapodikApiToPayload(raw,npsn)`.
6. `students_merge`=aman (pertahankan, perbarui, tambah); `students_replace`=ganti semua + konfirmasi + **nilai/absensi reset**.
7. **Keamanan.** Token Web Service Dapodik & `GEMINI_API_KEY` lokal / **Script Properties**, jangan commit; `dapodik.local.json`, `DATA-DAPODIK-SIGURU.json`, `env.config.js` diabaikan Git.
8. **Deploy ulang** setelah ubah `apps-script/Code.gs` (`UPDATE-APPS-SCRIPT.bat` clasp push + New version, atau Apps Script Editor → Deploy → Manage deployments → New version; `clasp login` + Apps Script API aktif).
9. Fungsi sudah ada: `scripts/fetch-dapodik.mjs`, `fetchDapodikFromServer`, `normalizeRawDapodikApiToPayload`, `applyAdminDapodikByMode`, `saveAppDatabaseToDrive`. **Perbaiki, jangan duplikasi.** `index.html` root & `apps-script/index.html` harus sinkron.
10. **Verifikasi:** `node --check`, jalankan nyata, tampilkan output; **jangan klaim berhasil tanpa dijalankan**; bedakan yang dibaca vs disimpulkan.

Kerjakan, verifikasi, dan tampilkan hasil uji nyata.
