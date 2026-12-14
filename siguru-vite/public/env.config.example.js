/**
 * Salin file ini menjadi `env.config.js` di dalam folder `android-app/` (atau di folder utama)
 * jika ingin menanamkan alamat Cloud Sync Google Apps Script & link APK langsung ke dalam build.
 * Catatan: Jangan simpan API Key rahasia di file ini bila kode diunggah ke repo publik.
 */
window.SIGURU_ENV = window.SIGURU_ENV || {
    CLOUD_API_URL: '',
    CLOUD_API_TOKEN: '',
    APK_DOWNLOAD_URL: ''
};
