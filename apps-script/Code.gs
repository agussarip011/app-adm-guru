/**
 * ============================================================================
 * SI-GURU AI — GOOGLE APPS SCRIPT BACKEND (Code.gs)
 * ============================================================================
 * Arsitektur 6 Lapis versi Cloud Google Apps Script:
 * - Lapis 3 (Database Cloud): Menyimpan database sekolah, siswa, nilai, klaper,
 *   alumni & foto ke Google Drive (SI_GURU_AI_DATABASE.json) tanpa batas 5MB.
 * - Lapis 4 (Keamanan API Key): Menyimpan Gemini API Key di Script Properties
 *   server Google (aman, tidak pernah bocor ke kode browser).
 * - Lapis 5 (Deploy 1 Link): Menyajikan index.html sebagai Web App responsif.
 * ============================================================================
 */

const DB_DRIVE_FILENAME = 'SI_GURU_AI_DATABASE.json';
const DB_DRIVE_BACKUP_FILENAME = 'SI_GURU_AI_DATABASE_BACKUP.json';
const ACCOUNTS_DRIVE_FILENAME = 'SI_GURU_AI_ACCOUNTS.json';

/**
 * Helper: Buat respons JSON standar untuk API Mobile/PWA
 */
function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj || {}))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Helper: Validasi token API opsional (jika Script Property CLOUD_API_TOKEN diisi)
 */
function verifyCloudApiToken_(incomingToken) {
  const expected = String(PropertiesService.getScriptProperties().getProperty('CLOUD_API_TOKEN') || '').trim();
  if (!expected) return true;
  return String(incomingToken || '').trim() === expected;
}

/**
 * Entry point Web App Google Apps Script (mendukung mode HTML Web App & HTTP JSON API Mobile/PWA)
 */
function doGet(e) {
  if (e && e.parameter && e.parameter.api) {
    try {
      const apiName = String(e.parameter.api || '').trim();
      if (!verifyCloudApiToken_(e.parameter.token)) {
        return jsonResponse_({ ok: false, error: 'Token sinkronisasi Cloud tidak valid.' });
      }
      if (apiName === 'ping') {
        return jsonResponse_({ ok: true, service: 'SI-GURU-AI-CLOUD', version: 'v36-mobile', timestamp: Date.now() });
      }
      if (apiName === 'loadDatabase') {
        return jsonResponse_(loadAppDatabaseFromDrive());
      }
      if (apiName === 'loadAccounts') {
        return jsonResponse_(loadTeacherAccountsFromDrive());
      }
      return jsonResponse_({ ok: false, error: 'Endpoint API GET tidak dikenal: ' + apiName });
    } catch (err) {
      return jsonResponse_({ ok: false, error: err && err.message ? err.message : String(err) });
    }
  }

  const rawIndex = HtmlService.createHtmlOutputFromFile('index').getContent();
  const htmlOut = rawIndex.indexOf('<?!= include(') !== -1
    ? HtmlService.createTemplateFromFile('index').evaluate()
    : HtmlService.createHtmlOutputFromFile('index');
  return htmlOut
    .setTitle('SI-GURU AI — Dashboard Administrasi Guru & Sekolah')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0, viewport-fit=cover');
}

/**
 * Entry point HTTP POST JSON API untuk aplikasi Android/iOS (Capacitor & PWA Standalone)
 * Catatan: Klien disarankan mengirim Content-Type: text/plain;charset=utf-8 agar bebas preflight CORS.
 */
function doPost(e) {
  try {
    const rawBody = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const body = JSON.parse(rawBody);
    const action = String((body && body.action) || '').trim();

    if (!verifyCloudApiToken_(body && body.token)) {
      return jsonResponse_({ ok: false, error: 'Token sinkronisasi Cloud tidak valid.' });
    }

    if (action === 'ping') {
      return jsonResponse_({ ok: true, service: 'SI-GURU-AI-CLOUD', version: 'v36-mobile', timestamp: Date.now() });
    }
    if (action === 'loadDatabase') {
      return jsonResponse_(loadAppDatabaseFromDrive());
    }
    if (action === 'saveDatabase') {
      return jsonResponse_(saveAppDatabaseToDrive(body.data, Boolean(body.forceOverwrite)));
    }
    if (action === 'restoreBackup') {
      return jsonResponse_(restoreAppDatabaseBackupFromDrive());
    }
    if (action === 'loadAccounts') {
      return jsonResponse_(loadTeacherAccountsFromDrive());
    }
    if (action === 'saveAccounts') {
      return jsonResponse_(saveTeacherAccountsToDrive(body.data));
    }
    if (action === 'geminiProxy') {
      return jsonResponse_(callGeminiServerProxy(body.reqBody));
    }
    if (action === 'fetchDapodik') {
      return jsonResponse_(fetchDapodikFromServer(body.baseUrl, body.npsn, body.dapodikToken, body.mode));
    }
    return jsonResponse_({ ok: false, error: 'Aksi API POST tidak dikenal: ' + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err && err.message ? err.message : String(err) });
  }
}

/**
 * Helper untuk menyisipkan file/sheet HTML, CSS, & JS modular ke index.html
 */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

/**
 * Helper: Cari atau buat file JSON di Google Drive Root milik akun penyebar Web App
 */
function getOrCreateDriveJsonFile_(filename, defaultContent) {
  const files = DriveApp.getFilesByName(filename);
  if (files.hasNext()) {
    return files.next();
  }
  return DriveApp.createFile(filename, defaultContent || '{}', MimeType.PLAIN_TEXT);
}

/**
 * Simpan seluruh state aplikasi ke Google Drive (Anti-Timpa, LockService, Revision Guard & Auto-Backup)
 */
function saveAppDatabaseToDrive(jsonString, forceOverwrite) {
  const lock = LockService.getScriptLock();
  let lockAcquired = false;
  try {
    lockAcquired = lock.tryLock(10000);
    if (!jsonString || typeof jsonString !== 'string') {
      return { ok: false, error: 'Payload kosong' };
    }
    const parsed = JSON.parse(jsonString);
    if (!parsed || !parsed.studentsByClass) {
      return { ok: false, error: 'Struktur data tidak valid' };
    }

    const file = getOrCreateDriveJsonFile_(DB_DRIVE_FILENAME, '{}');
    const existingContent = String(file.getBlob().getDataAsString('UTF-8') || '').trim();
    let existingRev = 0;

    if (existingContent && existingContent !== '{}') {
      try {
        const existing = JSON.parse(existingContent);
        if (existing && existing.studentsByClass) {
          existingRev = Number(existing._revision || 0);
          const incomingBaseRev = Number(parsed._baseRevision || 0);
          const existingIsSeed = Boolean(existing._isDefaultSeedData);
          const incomingIsSeed = Boolean(parsed._isDefaultSeedData);
          const existingTenant = String(existing._schoolTenantId || '').trim();
          const incomingTenant = String(parsed._schoolTenantId || '').trim();

          if (!forceOverwrite && !existingIsSeed && incomingIsSeed) {
            return {
              ok: false,
              conflict: true,
              reason: 'SEED_BLOCKED',
              serverRevision: existingRev,
              serverData: existingContent,
              error: 'Data bawaan contoh diblokir agar tidak menimpa data sekolah asli di Google Drive.'
            };
          }

          if (!forceOverwrite && !existingIsSeed && !incomingIsSeed && existingTenant && incomingTenant && existingTenant !== incomingTenant) {
            return {
              ok: false,
              conflict: true,
              reason: 'SCHOOL_MISMATCH',
              serverRevision: existingRev,
              error: 'Sinkronisasi ditolak: Google Drive ini milik sekolah lain (' + existingTenant + ').'
            };
          }

          if (!forceOverwrite && existingRev > 0 && incomingBaseRev < existingRev) {
            return {
              ok: false,
              conflict: true,
              reason: 'NEWER_ON_SERVER',
              serverRevision: existingRev,
              serverData: existingContent,
              error: 'Terdapat data lebih baru di Google Drive (revisi ' + existingRev + '). Menggabungkan otomatis...'
            };
          }

          if (!existingIsSeed) {
            const backupFile = getOrCreateDriveJsonFile_(DB_DRIVE_BACKUP_FILENAME, '{}');
            backupFile.setContent(existingContent);
          }
        }
      } catch (parseExistingErr) {
        // Jika file lama rusak, tetap izinkan pemulihan dengan payload baru yang valid
      }
    }

    const nextRevision = existingRev + 1;
    parsed._revision = nextRevision;
    parsed._savedAt = Date.now();
    const finalJson = JSON.stringify(parsed);
    file.setContent(finalJson);
    return {
      ok: true,
      revision: nextRevision,
      updatedAt: new Date().toISOString(),
      fileId: file.getId()
    };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : String(err) };
  } finally {
    if (lockAcquired) {
      try { lock.releaseLock(); } catch (eRel) {}
    }
  }
}

/**
 * Pulihkan cadangan otomatis terakhir dari Google Drive (SI_GURU_AI_DATABASE_BACKUP.json)
 */
function restoreAppDatabaseBackupFromDrive() {
  try {
    const files = DriveApp.getFilesByName(DB_DRIVE_BACKUP_FILENAME);
    if (!files.hasNext()) {
      return { ok: true, found: false, data: null };
    }
    const file = files.next();
    const content = file.getBlob().getDataAsString('UTF-8');
    if (!content || content.trim() === '' || content.trim() === '{}') {
      return { ok: true, found: false, data: null };
    }
    return { ok: true, found: true, data: content };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : String(err) };
  }
}

/**
 * Muat seluruh state aplikasi dari Google Drive
 */
function loadAppDatabaseFromDrive() {
  try {
    const files = DriveApp.getFilesByName(DB_DRIVE_FILENAME);
    if (!files.hasNext()) {
      return { ok: true, found: false, data: null };
    }
    const file = files.next();
    const content = file.getBlob().getDataAsString('UTF-8');
    if (!content || content.trim() === '' || content.trim() === '{}') {
      return { ok: true, found: false, data: null };
    }
    return { ok: true, found: true, data: content };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

/**
 * Simpan daftar akun guru/admin ke Google Drive (aman terhadap penulisan bersamaan via LockService)
 */
function saveTeacherAccountsToDrive(jsonString) {
  const lock = LockService.getScriptLock();
  let lockAcquired = false;
  try {
    lockAcquired = lock.tryLock(10000);
    if (!jsonString || typeof jsonString !== 'string') {
      return { ok: false, error: 'Payload akun kosong' };
    }
    const parsed = JSON.parse(jsonString);
    if (!Array.isArray(parsed) || parsed.length === 0 || !parsed.some(function(a) { return a && a.username === 'admin'; })) {
      return { ok: false, error: 'Struktur daftar akun guru tidak valid (wajib array dengan akun admin)' };
    }
    const file = getOrCreateDriveJsonFile_(ACCOUNTS_DRIVE_FILENAME, '[]');
    file.setContent(jsonString);
    return { ok: true, updatedAt: Date.now() };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : String(err) };
  } finally {
    if (lockAcquired) {
      try { lock.releaseLock(); } catch (eRel) {}
    }
  }
}

/**
 * Muat daftar akun guru/admin dari Google Drive
 */
function loadTeacherAccountsFromDrive() {
  try {
    const files = DriveApp.getFilesByName(ACCOUNTS_DRIVE_FILENAME);
    if (!files.hasNext()) {
      return { ok: true, found: false, data: null, updatedAt: 0 };
    }
    const file = files.next();
    const content = file.getBlob().getDataAsString('UTF-8');
    const updatedAt = file.getLastUpdated ? file.getLastUpdated().getTime() : 0;
    return {
      ok: true,
      found: Boolean(content && content.trim() !== '[]' && content.trim() !== ''),
      data: content,
      updatedAt: updatedAt
    };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

/**
 * Lapis 4: Proxy Gemini API di sisi Server Apps Script (API Key tersimpan di Script Properties)
 * Cara isi API Key di server:
 * Apps Script Editor -> Project Settings (ikon Roda Gigi) -> Script Properties -> Add:
 * Property: GEMINI_API_KEY | Value: AIzaSy...
 */
function callGeminiServerProxy(reqBodyJson) {
  try {
    const props = PropertiesService.getScriptProperties();
    const serverKey = (props.getProperty('GEMINI_API_KEY') || '').trim();
    const bodyObj = typeof reqBodyJson === 'string' ? JSON.parse(reqBodyJson) : reqBodyJson;
    const apiKey = serverKey || (bodyObj && bodyObj._fallbackKey ? String(bodyObj._fallbackKey).trim() : '');

    if (!apiKey) {
      return { ok: false, error: 'GEMINI_API_KEY belum diatur di Script Properties atau Pengaturan.' };
    }

    const cleanBody = Object.assign({}, bodyObj);
    delete cleanBody._fallbackKey;

    const url = 'https://generativelanguage.googleapis.com/v1/interactions';
    const response = UrlFetchApp.fetch(url, {
      method: 'post',
      contentType: 'application/json',
      headers: {
        'x-goog-api-key': apiKey
      },
      payload: JSON.stringify(cleanBody),
      muteHttpExceptions: true
    });

    const status = response.getResponseCode();
    const text = response.getContentText();
    if (status < 200 || status >= 300) {
      return { ok: false, status: status, error: text };
    }
    return { ok: true, status: status, data: JSON.parse(text) };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

/**
 * Tarik Data Web Service Dapodik langsung dari Server Google Apps Script (khusus URL HTTPS/Publik)
 * Mendukung mode: 'test', 'school', 'teachers', 'students_merge', 'students_replace', 'all'
 */
function fetchDapodikFromServer(baseUrl, npsn, token, mode) {
  try {
    const cleanBase = String(baseUrl || '').trim().replace(/\/+$/, '');
    const cleanNpsn = String(npsn || '').trim();
    const cleanToken = String(token || '').trim();
    const cleanMode = String(mode || 'all').trim();

    if (!cleanBase || !cleanNpsn || !cleanToken) {
      return { ok: false, error: 'Alamat Server Dapodik, NPSN, dan Web Token wajib diisi.' };
    }

    const lowerHost = cleanBase.toLowerCase();
    const isPrivateHost = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|192\.168\.|10\.|172\.(1[6-9]|2\d|3[0-1])\.)/i.test(lowerHost);
    if (isPrivateHost) {
      return {
        ok: false,
        isLocalAddress: true,
        error: 'URL Dapodik (' + cleanBase + ') bersifat lokal/LAN sehingga tidak dapat dijangkau langsung dari server Google. Jalankan TARIK-DAPODIK.bat di komputer Dapodik lalu impor file DATA-DAPODIK-SIGURU.json.'
      };
    }

    const q = encodeURIComponent(cleanNpsn);
    const headers = {
      'Authorization': 'Bearer ' + cleanToken,
      'Accept': 'application/json'
    };
    const allEndpoints = {
      sekolah: cleanBase + '/WebService/getSekolah?npsn=' + q,
      gtk: cleanBase + '/WebService/getGtk?npsn=' + q,
      rombel: cleanBase + '/WebService/getRombonganBelajar?npsn=' + q,
      pd: cleanBase + '/WebService/getPesertaDidik?npsn=' + q
    };

    let selectedKeys = ['sekolah', 'gtk', 'rombel', 'pd'];
    if (cleanMode === 'test') {
      selectedKeys = ['sekolah'];
    } else if (cleanMode === 'school') {
      selectedKeys = ['sekolah', 'gtk'];
    } else if (cleanMode === 'teachers') {
      selectedKeys = ['gtk', 'rombel'];
    } else if (cleanMode === 'students_merge' || cleanMode === 'students_replace') {
      selectedKeys = ['rombel', 'pd'];
    }

    const raw = {};
    for (let i = 0; i < selectedKeys.length; i++) {
      const k = selectedKeys[i];
      const resp = UrlFetchApp.fetch(allEndpoints[k], {
        method: 'get',
        headers: headers,
        muteHttpExceptions: true
      });
      const status = resp.getResponseCode();
      const text = resp.getContentText();
      if (status < 200 || status >= 300) {
        return {
          ok: false,
          status: status,
          error: 'Dapodik (' + k + ') merespons HTTP ' + status + ': ' + String(text || '').slice(0, 200)
        };
      }
      raw[k] = JSON.parse(text);
    }

    return { ok: true, mode: cleanMode, raw: raw };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}
