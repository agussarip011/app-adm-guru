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
const ACCOUNTS_DRIVE_FILENAME = 'SI_GURU_AI_ACCOUNTS.json';

/**
 * Entry point Web App Google Apps Script (mendukung mode Monolith & Modular Template include())
 */
function doGet(e) {
  const rawIndex = HtmlService.createHtmlOutputFromFile('index').getContent();
  const forceFull = e && e.parameter && e.parameter.mode === 'full';
  let htmlOut;
  if (rawIndex.indexOf('<?!= include(') !== -1) {
    htmlOut = HtmlService.createTemplateFromFile('index').evaluate();
  } else {
    const split = forceFull ? null : splitMainAppScript_(rawIndex);
    // Halaman >1 MB membuat iframe Apps Script tampil PUTIH KOSONG.
    // Solusi: kirim kerangka HTML+CSS saja (ringan), lalu JS utama dimuat via google.script.run.
    htmlOut = split
      ? HtmlService.createHtmlOutput(split.shell)
      : HtmlService.createHtmlOutputFromFile('index');
  }
  return htmlOut
    .setTitle('SI-GURU AI — Dashboard Administrasi Guru & Sekolah')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0, viewport-fit=cover');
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
 * Simpan seluruh state aplikasi ke Google Drive (Anti-Corrupt & Kapasitas Besar)
 */
function saveAppDatabaseToDrive(jsonString) {
  try {
    if (!jsonString || typeof jsonString !== 'string') {
      return { ok: false, error: 'Payload kosong' };
    }
    const parsed = JSON.parse(jsonString);
    if (!parsed || !parsed.studentsByClass) {
      return { ok: false, error: 'Struktur data tidak valid' };
    }
    const file = getOrCreateDriveJsonFile_(DB_DRIVE_FILENAME, '{}');
    file.setContent(jsonString);
    return { ok: true, updatedAt: new Date().toISOString(), fileId: file.getId() };
  } catch (err) {
    return { ok: false, error: err.message };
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
 * Simpan daftar akun guru/admin ke Google Drive
 */
function saveTeacherAccountsToDrive(jsonString) {
  try {
    if (!jsonString || typeof jsonString !== 'string') {
      return { ok: false, error: 'Payload akun kosong' };
    }
    const file = getOrCreateDriveJsonFile_(ACCOUNTS_DRIVE_FILENAME, '[]');
    file.setContent(jsonString);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

/**
 * Muat daftar akun guru/admin dari Google Drive
 */
function loadTeacherAccountsFromDrive() {
  try {
    const files = DriveApp.getFilesByName(ACCOUNTS_DRIVE_FILENAME);
    if (!files.hasNext()) {
      return { ok: true, found: false, data: null };
    }
    const content = files.next().getBlob().getDataAsString('UTF-8');
    return { ok: true, found: Boolean(content && content.trim() !== '[]'), data: content };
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
