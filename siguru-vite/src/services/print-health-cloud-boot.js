    // =========================================================================
    // 13. ENGINE CETAK & DOWNLOAD PDF MULTI-HALAMAN (TIDAK TERPOTONG 1 HALAMAN)
    // =========================================================================
    let printTempStyleEl = null;

    function getCurrentVisibleTabId() {
        const visibleSec = document.querySelector('.tab-section:not(.hidden)');
        if (!visibleSec || !visibleSec.id) return 'dashboard';
        return visibleSec.id.replace(/^tab-/, '');
    }

    function prepareMultiPagePrintDom(modeHint = null) {
        const activeTab = modeHint || getCurrentVisibleTabId();
        const landscapeTabs = new Set(['klaper', 'siswa', 'nilai', 'absensi', 'jadwal', 'admin-verifikasi', 'admin-master-guru']);
        const isLandscape = landscapeTabs.has(activeTab);

        // Sinkronkan nilai semua input teks di dalam tabel agar terbawa utuh saat render PDF multi-halaman
        document.querySelectorAll('#mainScrollArea input[type="text"], #mainScrollArea input[type="number"]').forEach(inp => {
            inp.setAttribute('value', inp.value || '');
        });

        // Lepaskan kunci tinggi 1 layar (h-screen & overflow-hidden) pada semua container utama
        const wrapper = document.getElementById('appLayoutWrapper');
        const canvas = document.getElementById('mainCanvasWrapper');
        const scrollArea = document.getElementById('mainScrollArea');

        if (wrapper) {
            wrapper.classList.remove('h-screen', 'app-viewport-shell', 'overflow-hidden', 'flex');
            wrapper.style.height = 'auto';
            wrapper.style.overflow = 'visible';
            wrapper.style.display = 'block';
        }
        if (canvas) {
            canvas.classList.remove('overflow-hidden', 'flex', 'flex-col');
            canvas.style.height = 'auto';
            canvas.style.overflow = 'visible';
            canvas.style.display = 'block';
        }
        if (scrollArea) {
            scrollArea.classList.remove('overflow-y-auto', 'flex-1');
            scrollArea.style.height = 'auto';
            scrollArea.style.maxHeight = 'none';
            scrollArea.style.overflow = 'visible';
            scrollArea.style.display = 'block';
        }

        // Pasang aturan @page dinamis (Landscape untuk tabel lebar seperti Klaper/Nilai, Portrait untuk Modul Ajar)
        if (!printTempStyleEl) {
            printTempStyleEl = document.createElement('style');
            printTempStyleEl.id = 'dynamicMultiPagePrintStyle';
            document.head.appendChild(printTempStyleEl);
        }
        printTempStyleEl.textContent = `
            @media print {
                @page {
                    size: A4 ${isLandscape ? 'landscape' : 'portrait'};
                    margin: ${isLandscape ? '8mm 10mm' : '12mm 14mm'};
                }
                html, body, #appLayoutWrapper, #mainCanvasWrapper, #mainScrollArea, .tab-section:not(.hidden), .dash-card, #activeDocumentPreview, #klaperTablesContainer {
                    display: block !important;
                    position: static !important;
                    width: 100% !important;
                    height: auto !important;
                    max-height: none !important;
                    min-height: 0 !important;
                    overflow: visible !important;
                }
                .grid {
                    display: block !important;
                }
                .grid > * {
                    margin-bottom: 10px !important;
                    page-break-inside: avoid !important;
                    break-inside: avoid !important;
                }
                #klaperTablesContainer > div {
                    margin-bottom: 14px !important;
                    page-break-inside: auto !important;
                    break-inside: auto !important;
                }
            }
        `;
    }

    function restoreAfterMultiPagePrintDom() {
        const wrapper = document.getElementById('appLayoutWrapper');
        const canvas = document.getElementById('mainCanvasWrapper');
        const scrollArea = document.getElementById('mainScrollArea');

        if (wrapper) {
            wrapper.classList.add('h-screen', 'app-viewport-shell', 'overflow-hidden', 'flex');
            wrapper.style.height = '';
            wrapper.style.overflow = '';
            wrapper.style.display = '';
        }
        if (canvas) {
            canvas.classList.add('overflow-hidden', 'flex', 'flex-col');
            canvas.style.height = '';
            canvas.style.overflow = '';
            canvas.style.display = '';
        }
        if (scrollArea) {
            scrollArea.classList.add('overflow-y-auto', 'flex-1');
            scrollArea.style.height = '';
            scrollArea.style.maxHeight = '';
            scrollArea.style.overflow = '';
            scrollArea.style.display = '';
        }
    }

    window.addEventListener('beforeprint', () => prepareMultiPagePrintDom());
    window.addEventListener('afterprint', () => restoreAfterMultiPagePrintDom());

    function downloadMultiPagePdf(modeHint = null) {
        prepareMultiPagePrintDom(modeHint);
        showToast('Menyiapkan dokumen PDF Multi-Halaman... Pilih "Save as PDF / Simpan sebagai PDF" pada jendela cetak.');
        setTimeout(() => {
            window.print();
            setTimeout(() => restoreAfterMultiPagePrintDom(), 600);
        }, 120);
    }

    // =========================================================================
    // 14. LAPIS 2, 5 & 6: SELF-TEST OTOMATIS, ERROR MONITORING, & PWA CACHE
    // =========================================================================
    let runtimeErrorLogs = [];
    let lastSelfTestReport = [];

    function loadRuntimeErrorLogs() {
        try {
            const raw = localStorage.getItem(ERROR_LOG_KEY);
            runtimeErrorLogs = raw ? JSON.parse(raw) : [];
            if (!Array.isArray(runtimeErrorLogs)) runtimeErrorLogs = [];
        } catch (e) {
            runtimeErrorLogs = [];
        }
    }

    function recordRuntimeError(source, detail) {
        const entry = {
            time: new Date().toLocaleString('id-ID'),
            source: String(source || 'Runtime'),
            detail: String(detail || 'Unknown error').slice(0, 320)
        };
        runtimeErrorLogs.unshift(entry);
        if (runtimeErrorLogs.length > 25) runtimeErrorLogs.length = 25;
        try { localStorage.setItem(ERROR_LOG_KEY, JSON.stringify(runtimeErrorLogs)); } catch (e) {}
        updateHeaderHealthBadge();
    }

    function clearRuntimeErrorLogs() {
        runtimeErrorLogs = [];
        try { localStorage.removeItem(ERROR_LOG_KEY); } catch (e) {}
        updateHeaderHealthBadge();
        renderSystemHealthModal();
        showToast('Log error runtime dibersihkan.');
    }

    window.addEventListener('error', (ev) => {
        recordRuntimeError('JS Error', `${ev.message || 'Error'} (baris ${ev.lineno || '?'})`);
    });

    window.addEventListener('unhandledrejection', (ev) => {
        const msg = ev.reason && ev.reason.message ? ev.reason.message : String(ev.reason || 'Promise Rejected');
        recordRuntimeError('Async Rejection', msg);
    });

    function updateHeaderHealthBadge() {
        const btn = document.getElementById('headerBtnSystemHealth');
        const lbl = document.getElementById('headerHealthLabel');
        if (!btn || !lbl) return;
        const failTests = lastSelfTestReport.filter(t => !t.ok).length;
        const errCount = runtimeErrorLogs.length;
        if (failTests > 0 || errCount > 0) {
            btn.className = 'px-2.5 py-1.5 rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-[11px] font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer';
            lbl.textContent = failTests > 0 ? `${failTests} Peringatan` : `${errCount} Log`;
        } else {
            btn.className = 'px-2.5 py-1.5 rounded-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/90 text-emerald-800 text-[11px] font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer';
            lbl.textContent = 'Sistem Aman';
        }
    }

    function runAppAutomatedSelfTests(silentMode = true) {
        const tests = [];
        const check = (name, fn) => {
            try {
                const res = fn();
                tests.push({ name, ok: Boolean(res), info: res ? 'LULUS' : 'GAGAL' });
            } catch (err) {
                tests.push({ name, ok: false, info: err.message });
            }
        };

        // 1. DOM Integrity Tests
        check('DOM Inti Dashboard V35 & Dual Nav', () => {
            return Boolean(
                document.getElementById('tab-dashboard') &&
                document.getElementById('v35SubView-overview') &&
                document.getElementById('headerAcademicSemesterWrap') &&
                document.getElementById('topStudentsContainer')
            );
        });
        check('DOM Buku Klaper (A–Z) & Menu Alumni', () => {
            return Boolean(
                document.getElementById('tab-klaper') &&
                document.getElementById('klaperAlumniYearPanel') &&
                document.getElementById('klaperTablesContainer')
            );
        });

        // 2. Business Logic & Anti-Regression Tests
        check('Klaper Aktif (1–6) Terpisah dari Alumni', () => {
            const activeOnly = collectStudentsForKlaper('ALL', '');
            return activeOnly.every(item => item.clsKey !== 'LULUS');
        });
        check('Kop Surat Resmi 5 Baris & A4 Word Ready', () => {
            const kop = getNormalizedKopFields();
            return Boolean(kop.line1 && kop.line2 && typeof buildWordA4DocumentHtml === 'function');
        });
        check('Keamanan API Key (Terisolasi dari Backup JSON)', () => {
            const safePayload = buildSanitizedPersistPayload(false);
            return !('geminiApiKey' in safePayload.teacherProfile);
        });
        check('Kesehatan Schema Data Kelas 1–6', () => {
            return ['1', '2', '3', '4', '5', '6'].every(k => Array.isArray(studentsByClass[k]));
        });

        lastSelfTestReport = tests;
        updateHeaderHealthBadge();
        renderSystemHealthModal();

        const passed = tests.filter(t => t.ok).length;
        if (!silentMode) {
            showToast(`Self-Test 6 Lapis Selesai: ${passed}/${tests.length} LULUS!`);
        }
        return tests;
    }

    function openSystemHealthModal() {
        runAppAutomatedSelfTests(true);
        renderSystemHealthModal();
        document.getElementById('systemHealthMonitorModal')?.classList.remove('hidden');
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function closeSystemHealthModal() {
        document.getElementById('systemHealthMonitorModal')?.classList.add('hidden');
    }

    function renderSystemHealthModal() {
        const layersGrid = document.getElementById('healthSixLayersGrid');
        const testList = document.getElementById('healthSelfTestList');
        const testSummary = document.getElementById('healthSelfTestSummary');
        const errBox = document.getElementById('healthErrorLogsBox');

        if (layersGrid) {
            const hasKey = Boolean(getIsolatedGeminiApiKey());
            const layers = [
                { no: 'Lapis 1', title: 'Rules File (.gemini/rules.md)', status: 'Aktif', desc: 'Aturan arsitektur & kontrak UI V35', cls: 'bg-blue-50 border-blue-200 text-blue-900' },
                { no: 'Lapis 2', title: 'Automated Self-Test Suite', status: `${lastSelfTestReport.filter(t => t.ok).length}/${lastSelfTestReport.length} Lulus`, desc: 'Cek DOM, Klaper, Nilai & Kop Surat', cls: 'bg-emerald-50 border-emerald-200 text-emerald-900' },
                { no: 'Lapis 3', title: 'Database Anti-Corrupt', status: 'IndexedDB + Atomic', desc: _lastStorageMode, cls: 'bg-indigo-50 border-indigo-200 text-indigo-900' },
                { no: 'Lapis 4', title: 'Proteksi API Key & Env', status: hasKey ? 'Vault Aman' : 'Mode Lokal', desc: 'API Key tidak ikut bocor di Backup JSON', cls: 'bg-purple-50 border-purple-200 text-purple-900' },
                { no: 'Lapis 5', title: 'Siap Deploy & PWA Cache', status: 'Siap 1 Link', desc: 'manifest.json, sw.js & vercel.json', cls: 'bg-sky-50 border-sky-200 text-sky-900' },
                { no: 'Lapis 6', title: 'Monitoring & Anti-Lag', status: `${runtimeErrorLogs.length} Error`, desc: 'Smart Active-Tab Render + Error Log', cls: 'bg-amber-50 border-amber-200 text-amber-900' }
            ];
            layersGrid.innerHTML = layers.map(l => `
                <div class="p-3 rounded-xl border ${l.cls} flex items-center justify-between gap-2">
                    <div>
                        <p class="text-[10px] font-black uppercase opacity-75">${l.no}</p>
                        <p class="font-extrabold text-xs">${l.title}</p>
                        <p class="text-[10px] opacity-80">${l.desc}</p>
                    </div>
                    <span class="px-2 py-0.5 rounded-full bg-white/80 font-extrabold text-[10px] shrink-0">${l.status}</span>
                </div>
            `).join('');
        }

        if (testList && testSummary) {
            const passed = lastSelfTestReport.filter(t => t.ok).length;
            testSummary.textContent = `Status Terakhir: ${passed} dari ${lastSelfTestReport.length} pemeriksaan berhasil (Lulus).`;
            testList.innerHTML = lastSelfTestReport.map(t => `
                <div class="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white border border-slate-200/70">
                    <span class="font-semibold text-slate-800">${t.ok ? '✅' : '❌'} ${escapeHtmlSafe(t.name)}</span>
                    <span class="px-2 py-0.2 rounded-full text-[10px] font-extrabold ${t.ok ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}">${escapeHtmlSafe(t.info)}</span>
                </div>
            `).join('');
        }

        if (errBox) {
            errBox.innerHTML = runtimeErrorLogs.length === 0
                ? '<p class="text-emerald-700 font-bold text-center py-2">✅ Tidak ada error runtime tercatat. Aplikasi berjalan mulus tanpa kendala.</p>'
                : runtimeErrorLogs.map(e => `
                    <div class="p-2 rounded-lg bg-white border border-rose-200 text-rose-900">
                        <p class="font-bold">[${escapeHtmlSafe(e.time)}] ${escapeHtmlSafe(e.source)}</p>
                        <p class="text-[10.5px] font-mono break-all">${escapeHtmlSafe(e.detail)}</p>
                    </div>
                `).join('');
        }
    }

    function restoreFromLastHealthyBackup() {
        try {
            const raw = localStorage.getItem(BACKUP_GOOD_KEY);
            if (!raw) {
                showToast('Belum ada cadangan sehat tersimpan di perangkat ini.');
                return;
            }
            const parsed = JSON.parse(raw);
            if (!isValidParsedState(parsed)) {
                showToast('Format cadangan tidak valid.');
                return;
            }
            applyLoadedParsedState(parsed);
            normalizeLoadedStudentsSchema();
            saveTeacherState(true);
            renderAll(true);
            renderSystemHealthModal();
            showToast('Data berhasil dipulihkan dari titik aman terakhir!');
        } catch (e) {
            showToast('Gagal memulihkan cadangan.');
        }
    }

    function sendHealthReportToAdminWhatsApp() {
        const waNum = (window.SIGURU_ENV && window.SIGURU_ENV.ADMIN_NOTIFY_WHATSAPP) || '6285155252380';
        const passed = lastSelfTestReport.filter(t => t.ok).length;
        const msg = `*LAPORAN MONITORING SI-GURU AI*\nSekolah: ${teacherProfile.schoolName}\nGuru: ${teacherProfile.teacherName}\nSelf-Test: ${passed}/${lastSelfTestReport.length} Lulus\nError Runtime: ${runtimeErrorLogs.length}\n${runtimeErrorLogs[0] ? 'Error Terakhir: ' + runtimeErrorLogs[0].detail : 'Status: Normal & Stabil'}`;
        window.open(`https://wa.me/${waNum}?text=${encodeURIComponent(msg)}`, '_blank');
    }

    async function hydrateFromIndexedDbIfNewer() {
        try {
            const idbAcc = await SiGuruIndexedDB.getItem(ACCOUNTS_KEY);
            if (idbAcc && Array.isArray(idbAcc.accounts) && idbAcc.accounts.find(a => a.username === 'admin')) {
                const localAccAt = getLocalAccountsSavedAt();
                if (!_hadLocalAccountsOnBoot || (Number(idbAcc._savedAt || 0) > localAccAt && !_accountsDirtyInSession)) {
                    teacherAccounts = normalizeTeacherAccountsList(idbAcc.accounts);
                    saveTeacherAccounts({ skipCloud: true, savedAt: Number(idbAcc._savedAt || 0) || Date.now() });
                    if (currentUser) {
                        const refreshedUser = teacherAccounts.find(a => a.username === currentUser.username);
                        if (refreshedUser) currentUser = refreshedUser;
                    }
                    renderAll(true);
                }
            }
        } catch (e) {}
        try {
            const idbData = await SiGuruIndexedDB.getItem(STORAGE_KEY);
            if (isValidParsedState(idbData)) {
                let localSavedAt = 0;
                try {
                    const localRaw = localStorage.getItem(STORAGE_KEY);
                    if (localRaw) localSavedAt = JSON.parse(localRaw)._savedAt || 0;
                } catch (e) {}
                if (!_hadLocalStateOnBoot || (idbData._savedAt || 0) > localSavedAt) {
                    applyLoadedParsedState(idbData);
                    normalizeLoadedStudentsSchema();
                    try {
                        const s = JSON.stringify(idbData);
                        localStorage.setItem(STORAGE_KEY, s);
                        localStorage.setItem(BACKUP_GOOD_KEY, s);
                    } catch (e) {}
                    _hadLocalStateOnBoot = true;
                    renderAll(true);
                }
            }
        } catch (e) {}
    }

    // =========================================================================
    // 11. MOBILE APP (PWA PRO, BOTTOM NAV, CLOUD SYNC HTTP BRIDGE & CAPACITOR)
    // =========================================================================
    const SIGURU_CLOUD_API_CONFIG_KEY = 'siguru_cloud_api_config_v1';
    const SIGURU_CLOUD_PENDING_KEY = 'siguru_cloud_pending_sync_v1';
    let _cloudDbPushTimer = null;
    let _deferredPwaInstallPrompt = null;

    function getCloudApiConfig() {
        let saved = {};
        try {
            const raw = localStorage.getItem(SIGURU_CLOUD_API_CONFIG_KEY);
            if (raw) saved = JSON.parse(raw) || {};
        } catch (e) {}
        const envUrl = (window.SIGURU_ENV && window.SIGURU_ENV.CLOUD_API_URL) ? String(window.SIGURU_ENV.CLOUD_API_URL).trim() : '';
        const envToken = (window.SIGURU_ENV && window.SIGURU_ENV.CLOUD_API_TOKEN) ? String(window.SIGURU_ENV.CLOUD_API_TOKEN).trim() : '';
        const envApkUrl = (window.SIGURU_ENV && window.SIGURU_ENV.APK_DOWNLOAD_URL) ? String(window.SIGURU_ENV.APK_DOWNLOAD_URL).trim() : '';
        return {
            url: String(saved.url || envUrl || '').trim(),
            token: String(saved.token !== undefined ? saved.token : envToken).trim(),
            apkUrl: String(saved.apkUrl || envApkUrl || '').trim(),
            enabled: saved.enabled !== false
        };
    }

    function saveCloudApiConfig(cfg) {
        const prev = getCloudApiConfig();
        const clean = {
            url: String((cfg && cfg.url) !== undefined ? cfg.url : prev.url || '').trim(),
            token: String((cfg && cfg.token) !== undefined ? cfg.token : prev.token || '').trim(),
            apkUrl: String((cfg && cfg.apkUrl) !== undefined ? cfg.apkUrl : prev.apkUrl || '').trim(),
            enabled: !cfg || cfg.enabled !== false
        };
        try { localStorage.setItem(SIGURU_CLOUD_API_CONFIG_KEY, JSON.stringify(clean)); } catch (e) {}
        return clean;
    }

    function getResolvedAndroidApkUrl() {
        const fromAdmin = (typeof adminData !== 'undefined' && adminData && adminData.mobileApkUrl)
            ? String(adminData.mobileApkUrl).trim()
            : '';
        if (fromAdmin) return fromAdmin;
        const cfg = getCloudApiConfig();
        if (cfg.apkUrl) return cfg.apkUrl;
        try {
            const host = String(window.location.hostname || '').toLowerCase();
            if (host.endsWith('.github.io')) {
                const owner = host.replace(/\.github\.io$/, '');
                const pathParts = String(window.location.pathname || '/').split('/').filter(Boolean);
                const repoName = pathParts[0] || '';
                if (owner && repoName) {
                    return `https://github.com/${owner}/${repoName}/releases/latest/download/SI-GURU-AI-Android.apk`;
                }
            }
        } catch (e) {}
        return 'https://github.com/agussarip011/app-adm-guru/releases/latest/download/SI-GURU-AI-Android.apk';
    }

    function updateAndroidApkDownloadButtons() {
        const isNativeCap = typeof window.Capacitor !== 'undefined'
            && window.Capacitor
            && typeof window.Capacitor.isNativePlatform === 'function'
            && window.Capacitor.isNativePlatform();
        const apkUrl = getResolvedAndroidApkUrl();
        const loginBox = document.getElementById('loginAndroidApkBox');
        if (loginBox) {
            loginBox.classList.toggle('hidden', isNativeCap || !apkUrl);
        }
        const admBtn = document.getElementById('admDownloadAndroidApkBtn');
        if (admBtn) {
            admBtn.classList.toggle('hidden', isNativeCap);
        }
    }

    function downloadAndroidApkFromApp() {
        const apkUrl = getResolvedAndroidApkUrl();
        if (!apkUrl) {
            showToast('Link APK belum diatur. Buka Admin -> Pengaturan Sistem lalu isi Link Unduh APK Android (atau deploy ke GitHub Pages).');
            return;
        }
        window.open(apkUrl, '_blank', 'noopener');
        showToast('Membuka unduhan installer SI-GURU-AI-Android.apk...');
    }

    function isAllowedCloudApiUrl(url) {
        const clean = String(url || '').trim();
        if (!clean) return false;
        if (/^https:\/\/script\.google\.com\//i.test(clean)) return true;
        return /^https?:\/\/[a-z0-9.\-:]+(\/|$)/i.test(clean);
    }

    function isCloudHttpBridgeConfigured() {
        if (typeof google !== 'undefined' && google.script && google.script.run) return false;
        const cfg = getCloudApiConfig();
        return Boolean(cfg.enabled && isAllowedCloudApiUrl(cfg.url));
    }

    async function callCloudHttpApi(action, payloadObj = {}) {
        const cfg = getCloudApiConfig();
        if (!cfg.url) return { ok: false, error: 'URL Cloud Apps Script belum diisi.' };
        try {
            const resp = await fetch(cfg.url, {
                method: 'POST',
                redirect: 'follow',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: JSON.stringify({
                    action: String(action || ''),
                    token: cfg.token || '',
                    ...payloadObj
                })
            });
            if (!resp.ok) {
                return { ok: false, status: resp.status, error: 'Server Cloud merespons HTTP ' + resp.status };
            }
            const text = await resp.text();
            try {
                return JSON.parse(text);
            } catch (parseErr) {
                return { ok: false, error: 'Respons Cloud bukan JSON (pastikan Code.gs sudah di-deploy ulang).' };
            }
        } catch (err) {
            return { ok: false, networkError: true, error: err?.message || 'Tidak terhubung ke internet.' };
        }
    }

    function isCloudSyncConfiguredAny() {
        return (typeof google !== 'undefined' && google.script && google.script.run)
            || isCloudHttpBridgeConfigured();
    }

    function updateCloudSafetyBadgeUI() {
        const el = document.getElementById('admCloudSafetyBadge');
        if (!el) return;
        if (_isDefaultSeedState) {
            el.textContent = 'Mode Contoh (Terlindung)';
            el.className = 'px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-[10.5px] font-bold text-amber-800';
            return;
        }
        const revLabel = _knownCloudRevision > 0 ? (' • Rev #' + _knownCloudRevision) : '';
        el.textContent = 'Anti-Timpa Aktif' + revLabel;
        el.className = 'px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[10.5px] font-bold text-emerald-800';
    }

    function mergeUniqueById(serverArr, localArr) {
        const map = new Map();
        (Array.isArray(serverArr) ? serverArr : []).forEach((item, idx) => {
            if (!item || typeof item !== 'object') return;
            const k = item.id ? String(item.id) : ('srv_' + idx + '_' + JSON.stringify(item).slice(0, 40));
            map.set(k, item);
        });
        (Array.isArray(localArr) ? localArr : []).forEach((item, idx) => {
            if (!item || typeof item !== 'object') return;
            const k = item.id ? String(item.id) : ('loc_' + idx + '_' + JSON.stringify(item).slice(0, 40));
            if (map.has(k)) {
                map.set(k, { ...map.get(k), ...item });
            } else {
                map.set(k, item);
            }
        });
        return Array.from(map.values());
    }

    function mergeStudentsListNonDestructive(serverList, localList) {
        const result = [];
        const keyMap = new Map();
        const getStudentKey = (s, idx) => {
            if (!s) return 'idx_' + idx;
            return String(s.id || s.nisn || s.nis || s.barcode || s.name || ('idx_' + idx)).trim().toLowerCase();
        };
        (Array.isArray(serverList) ? serverList : []).forEach((s, idx) => {
            if (!s || typeof s !== 'object') return;
            const copy = { ...s };
            const k = getStudentKey(copy, idx);
            keyMap.set(k, result.length);
            result.push(copy);
        });
        (Array.isArray(localList) ? localList : []).forEach((s, idx) => {
            if (!s || typeof s !== 'object') return;
            const k = getStudentKey(s, idx);
            if (keyMap.has(k)) {
                const pos = keyMap.get(k);
                const prev = result[pos];
                const merged = { ...prev, ...s };
                ['tp1', 'tp2', 'tp3', 'tp4', 'praktik', 'sts', 'sas'].forEach((f) => {
                    if ((merged[f] === null || merged[f] === undefined || merged[f] === '') && prev[f] !== null && prev[f] !== undefined && prev[f] !== '') {
                        merged[f] = prev[f];
                    }
                });
                if ((!merged.attendance || merged.attendance === '-') && prev.attendance && prev.attendance !== '-') {
                    merged.attendance = prev.attendance;
                    merged.scanTime = prev.scanTime || merged.scanTime;
                }
                result[pos] = merged;
            } else {
                keyMap.set(k, result.length);
                result.push({ ...s });
            }
        });
        return result;
    }

    function mergeServerAndLocalStateNonDestructively(serverParsed, localPayload) {
        if (!serverParsed || !isValidParsedState(serverParsed)) return null;
        const base = localPayload && isValidParsedState(localPayload) ? localPayload : buildSanitizedPersistPayload(false);

        const mergedAttendance = { ...(serverParsed.attendanceSessionRecords || {}) };
        Object.keys(base.attendanceSessionRecords || {}).forEach((sessKey) => {
            const srvVal = mergedAttendance[sessKey];
            const locVal = base.attendanceSessionRecords[sessKey];
            if (srvVal && typeof srvVal === 'object' && !Array.isArray(srvVal) && locVal && typeof locVal === 'object' && !Array.isArray(locVal)) {
                mergedAttendance[sessKey] = { ...srvVal, ...locVal };
            } else if (locVal !== undefined) {
                mergedAttendance[sessKey] = locVal;
            }
        });

        const mergedStudents = {};
        for (let c = 1; c <= 6; c++) {
            const k = String(c);
            mergedStudents[k] = mergeStudentsListNonDestructive(
                (serverParsed.studentsByClass || {})[k],
                (base.studentsByClass || {})[k]
            );
        }

        const srvAdmin = serverParsed.adminData || {};
        const locAdmin = base.adminData || {};
        const mergedAdmin = {
            ...JSON.parse(JSON.stringify(defaultAdminData)),
            ...srvAdmin,
            ...locAdmin,
            schoolMeta: { ...defaultAdminData.schoolMeta, ...(srvAdmin.schoolMeta || {}), ...(locAdmin.schoolMeta || {}) },
            meetingSchedules: mergeUniqueById(srvAdmin.meetingSchedules, locAdmin.meetingSchedules),
            activityLogs: mergeUniqueById(srvAdmin.activityLogs, locAdmin.activityLogs).slice(0, 60)
        };

        return {
            ...serverParsed,
            ...base,
            _schemaVersion: CURRENT_SCHEMA_VERSION,
            _revision: Number(serverParsed._revision || 0),
            _baseRevision: Number(serverParsed._revision || 0),
            _isDefaultSeedData: false,
            _schoolTenantId: String(serverParsed._schoolTenantId || base._schoolTenantId || ensureSchoolTenantId() || '').trim(),
            _savedAt: Date.now(),
            studentsByClass: mergedStudents,
            graduatedStudents: mergeUniqueById(serverParsed.graduatedStudents, base.graduatedStudents),
            jurnalGuru: mergeUniqueById(serverParsed.jurnalGuru, base.jurnalGuru),
            konselingSiswa: mergeUniqueById(serverParsed.konselingSiswa, base.konselingSiswa),
            rapatGuru: mergeUniqueById(serverParsed.rapatGuru, base.rapatGuru),
            kaldikEvents: mergeUniqueById(serverParsed.kaldikEvents, base.kaldikEvents),
            savedDocuments: mergeUniqueById(serverParsed.savedDocuments, base.savedDocuments),
            dailyAssessmentLogs: mergeUniqueById(serverParsed.dailyAssessmentLogs, base.dailyAssessmentLogs),
            attendanceSessionRecords: mergedAttendance,
            adminData: mergedAdmin
        };
    }

    async function handleCloudSaveResponse(res, localPayload, retryCount = 0) {
        if (!res) return;
        if (res.ok) {
            if (res.revision) _knownCloudRevision = Math.max(_knownCloudRevision, Number(res.revision || 0));
            try { localStorage.removeItem(SIGURU_CLOUD_PENDING_KEY); } catch (e) {}
            updateCloudSafetyBadgeUI();
            return;
        }
        if (res.conflict) {
            if (res.reason === 'SEED_BLOCKED' && res.serverData) {
                try {
                    const srvParsed = JSON.parse(res.serverData);
                    if (isValidParsedState(srvParsed)) {
                        applyHydratedDatabaseFromCloud({ ok: true, found: true, data: res.serverData }, false);
                        showToast('Data sekolah asli dimuat dari Google Drive (data contoh diblokir agar tidak menimpa).');
                    }
                } catch (e) {}
                return;
            }
            if (res.reason === 'SCHOOL_MISMATCH') {
                setAdmCloudStatusMsg(res.error || 'Sinkronisasi ditolak: Google Drive ini milik sekolah lain.', 'error');
                showToast('Peringatan: Sinkronisasi diblokir karena Google Drive milik sekolah berbeda.');
                return;
            }
            if (res.reason === 'NEWER_ON_SERVER' && res.serverData && retryCount < 2) {
                try {
                    const srvParsed = JSON.parse(res.serverData);
                    const merged = mergeServerAndLocalStateNonDestructively(srvParsed, localPayload);
                    if (merged) {
                        _knownCloudRevision = Number(srvParsed._revision || 0);
                        applyLoadedParsedState(merged);
                        normalizeLoadedStudentsSchema();
                        _isDefaultSeedState = false;
                        const mergedPayload = buildSanitizedPersistPayload(false);
                        mergedPayload._checksum = computeStateChecksum(mergedPayload);
                        const mergedJson = JSON.stringify(mergedPayload);
                        SiGuruIndexedDB.setItem(STORAGE_KEY, mergedPayload);
                        try {
                            localStorage.setItem(STORAGE_KEY, mergedJson);
                            localStorage.setItem(BACKUP_GOOD_KEY, mergedJson);
                        } catch (eLs) {}
                        renderAll(true);
                        if (typeof google !== 'undefined' && google.script && google.script.run) {
                            google.script.run
                                .withSuccessHandler((r2) => handleCloudSaveResponse(r2, mergedPayload, retryCount + 1))
                                .saveAppDatabaseToDrive(mergedJson, false);
                        } else if (isCloudHttpBridgeConfigured()) {
                            const r2 = await callCloudHttpApi('saveDatabase', { data: mergedJson, forceOverwrite: false });
                            await handleCloudSaveResponse(r2, mergedPayload, retryCount + 1);
                        }
                        showToast('Perubahan dari 2 perangkat berhasil digabungkan otomatis tanpa kehilangan data!');
                        return;
                    }
                } catch (eMerge) {}
            }
        }
        try { localStorage.setItem(SIGURU_CLOUD_PENDING_KEY, '1'); } catch (e) {}
    }

    function scheduleCloudHttpDatabasePush(jsonStr, payloadObj = null, forceOverwrite = false) {
        if (!jsonStr || !isCloudHttpBridgeConfigured()) return;
        if (!forceOverwrite && (!_cloudHydrationDone || _isDefaultSeedState)) return;
        if (navigator.onLine === false) {
            try { localStorage.setItem(SIGURU_CLOUD_PENDING_KEY, '1'); } catch (e) {}
            return;
        }
        if (_cloudDbPushTimer) clearTimeout(_cloudDbPushTimer);
        _cloudDbPushTimer = setTimeout(async () => {
            const res = await callCloudHttpApi('saveDatabase', { data: jsonStr, forceOverwrite: Boolean(forceOverwrite) });
            await handleCloudSaveResponse(res, payloadObj, 0);
        }, 2200);
    }

    window.addEventListener('online', () => {
        try {
            if (localStorage.getItem(SIGURU_CLOUD_PENDING_KEY) === '1' && isCloudHttpBridgeConfigured() && _cloudHydrationDone && !_isDefaultSeedState) {
                const localRaw = localStorage.getItem(STORAGE_KEY);
                if (localRaw) {
                    let parsedLoc = null;
                    try { parsedLoc = JSON.parse(localRaw); } catch (e) {}
                    callCloudHttpApi('saveDatabase', { data: localRaw, forceOverwrite: false }).then((res) => {
                        handleCloudSaveResponse(res, parsedLoc, 0).then(() => {
                            if (res && res.ok) showToast('Antrean data offline berhasil disinkronkan ke Cloud!');
                        });
                    });
                }
            }
        } catch (e) {}
    });

    function applyHydratedAccountsFromCloud(accRes) {
        if (!accRes || !accRes.ok || !accRes.found || !accRes.data) return;
        try {
            const parsedAcc = JSON.parse(accRes.data);
            if (Array.isArray(parsedAcc) && parsedAcc.length > 0 && parsedAcc.find(a => a.username === 'admin')) {
                const localAccAt = getLocalAccountsSavedAt();
                const cloudAccAt = Number(accRes.updatedAt || 0);
                const shouldApply = !_hadLocalAccountsOnBoot || !_accountsDirtyInSession || (cloudAccAt >= localAccAt);
                if (shouldApply) {
                    teacherAccounts = normalizeTeacherAccountsList(parsedAcc);
                    _hydratedAccountsFromCloud = true;
                    saveTeacherAccounts({ skipCloud: true, savedAt: cloudAccAt || Date.now() });
                    if (currentUser) {
                        const refreshedUser = teacherAccounts.find(a => a.username === currentUser.username);
                        if (refreshedUser) currentUser = refreshedUser;
                    }
                    renderAll(true);
                }
            }
        } catch (e) {}
    }

    function applyHydratedDatabaseFromCloud(dbRes, showSuccessToast = true, forceApplyCloud = false) {
        if (!dbRes || !dbRes.ok || !dbRes.found || !dbRes.data) return false;
        try {
            const cloudParsed = JSON.parse(dbRes.data);
            if (isValidParsedState(cloudParsed)) {
                let localSavedAt = 0;
                try {
                    const localRaw = localStorage.getItem(STORAGE_KEY);
                    if (localRaw) localSavedAt = JSON.parse(localRaw)._savedAt || 0;
                } catch (e) {}
                const cloudRev = Number(cloudParsed._revision || 0);
                const cloudIsSeed = Boolean(cloudParsed._isDefaultSeedData);
                const shouldPullCloud = forceApplyCloud
                    || !_hadLocalStateOnBoot
                    || (_isDefaultSeedState && !cloudIsSeed)
                    || cloudRev > _knownCloudRevision
                    || (cloudParsed._savedAt || 0) >= localSavedAt;
                if (shouldPullCloud) {
                    applyLoadedParsedState(cloudParsed);
                    normalizeLoadedStudentsSchema();
                    if (!_hydratedAccountsFromCloud && !_hadLocalAccountsOnBoot && Array.isArray(cloudParsed.teacherAccountsBackup) && cloudParsed.teacherAccountsBackup.find(a => a.username === 'admin')) {
                        teacherAccounts = normalizeTeacherAccountsList(cloudParsed.teacherAccountsBackup);
                        saveTeacherAccounts({ skipCloud: true, savedAt: Number(cloudParsed._accountsSavedAt || cloudParsed._savedAt || Date.now()) });
                        if (currentUser) {
                            const refreshedUser = teacherAccounts.find(a => a.username === currentUser.username);
                            if (refreshedUser) currentUser = refreshedUser;
                        }
                    }
                    SiGuruIndexedDB.setItem(STORAGE_KEY, cloudParsed);
                    try {
                        localStorage.setItem(STORAGE_KEY, dbRes.data);
                        localStorage.setItem(BACKUP_GOOD_KEY, dbRes.data);
                    } catch (e) {}
                    _hadLocalStateOnBoot = true;
                    renderAll(true);
                    updateCloudSafetyBadgeUI();
                    if (showSuccessToast) showToast('Data sekolah tersinkron otomatis dari Google Drive Cloud!');
                    return true;
                }
            }
        } catch (e) {}
        return false;
    }

    async function hydrateFromAppsScriptCloudIfAvailable() {
        if (typeof google !== 'undefined' && google.script && google.script.run) {
            _lastStorageMode = 'Google Drive Cloud (Apps Script) + IndexedDB';
            try {
                google.script.run
                    .withSuccessHandler((accRes) => applyHydratedAccountsFromCloud(accRes))
                    .withFailureHandler(() => {})
                    .loadTeacherAccountsFromDrive();
                google.script.run
                    .withSuccessHandler((dbRes) => {
                        applyHydratedDatabaseFromCloud(dbRes, true);
                        _cloudHydrationDone = true;
                        updateCloudSafetyBadgeUI();
                    })
                    .withFailureHandler(() => {
                        _cloudHydrationDone = true;
                        updateCloudSafetyBadgeUI();
                    })
                    .loadAppDatabaseFromDrive();
            } catch (e) {
                _cloudHydrationDone = true;
            }
            return;
        }
        if (isCloudHttpBridgeConfigured()) {
            _lastStorageMode = 'Google Drive Cloud API (Mobile) + IndexedDB';
            try {
                const [accRes, dbRes] = await Promise.all([
                    callCloudHttpApi('loadAccounts', {}),
                    callCloudHttpApi('loadDatabase', {})
                ]);
                applyHydratedAccountsFromCloud(accRes);
                applyHydratedDatabaseFromCloud(dbRes, true);
            } finally {
                _cloudHydrationDone = true;
                updateCloudSafetyBadgeUI();
            }
            return;
        }
        _cloudHydrationDone = true;
        updateCloudSafetyBadgeUI();
    }

    function getMobileRuntimeModeLabel() {
        if (typeof window.Capacitor !== 'undefined' && window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) {
            const p = typeof window.Capacitor.getPlatform === 'function' ? window.Capacitor.getPlatform() : 'mobile';
            return p === 'ios' ? 'Aplikasi Native iOS' : 'Aplikasi Native Android (.APK)';
        }
        if (typeof google !== 'undefined' && google.script && google.script.run) {
            return 'Web App Google Apps Script';
        }
        if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true) {
            return 'Aplikasi Terpasang (PWA Standalone)';
        }
        return 'Browser Web / Siap Pasang PWA';
    }

    function renderAdminMobileCloudSyncCard() {
        const badge = document.getElementById('admMobileRuntimeBadge');
        const urlInp = document.getElementById('admCloudApiUrlInput');
        const tokInp = document.getElementById('admCloudApiTokenInput');
        const apkInp = document.getElementById('admApkDownloadUrlInput');
        const enaInp = document.getElementById('admCloudApiEnabledInput');
        if (badge) badge.textContent = getMobileRuntimeModeLabel();
        const cfg = getCloudApiConfig();
        if (urlInp && !urlInp.value) urlInp.value = cfg.url || '';
        if (tokInp && !tokInp.value && cfg.token) tokInp.value = cfg.token;
        if (apkInp && !apkInp.value) apkInp.value = getResolvedAndroidApkUrl();
        if (enaInp) enaInp.checked = cfg.enabled !== false;
        updateAndroidApkDownloadButtons();
        updateCloudSafetyBadgeUI();
        if (typeof updateLicenseBadgeUI === 'function') updateLicenseBadgeUI();
    }

    function setAdmCloudStatusMsg(msg, tone = 'info') {
        const box = document.getElementById('admCloudApiStatusBox');
        if (!box) return;
        if (!msg) {
            box.classList.add('hidden');
            return;
        }
        const clsMap = {
            ok: 'bg-emerald-50 text-emerald-800 border-emerald-200',
            warn: 'bg-amber-50 text-amber-800 border-amber-200',
            error: 'bg-rose-50 text-rose-800 border-rose-200',
            info: 'bg-blue-50 text-blue-800 border-blue-200'
        };
        box.textContent = msg;
        box.className = 'px-3 py-2 rounded-xl text-[11px] font-semibold border ' + (clsMap[tone] || clsMap.info);
    }

    async function saveAndTestMobileCloudConfig() {
        const url = String(document.getElementById('admCloudApiUrlInput')?.value || '').trim();
        const token = String(document.getElementById('admCloudApiTokenInput')?.value || '').trim();
        const apkUrl = String(document.getElementById('admApkDownloadUrlInput')?.value || '').trim();
        const enabled = Boolean(document.getElementById('admCloudApiEnabledInput')?.checked);
        saveCloudApiConfig({ url, token, apkUrl, enabled });
        if (typeof adminData !== 'undefined' && adminData) {
            adminData.mobileApkUrl = apkUrl;
            if (typeof saveTeacherState === 'function') saveTeacherState(true);
        }
        updateAndroidApkDownloadButtons();
        if (!url) {
            setAdmCloudStatusMsg('Pengaturan disimpan. Isi URL Google Apps Script (/exec) atau Backend Rust (/api/cloud) untuk mengaktifkan Cloud Sync.', 'warn');
            return;
        }
        setAdmCloudStatusMsg('Menguji koneksi ke Server Cloud / Backend API...', 'info');
        const res = await callCloudHttpApi('ping', {});
        if (res && res.ok) {
            setAdmCloudStatusMsg('Terhubung! Server Cloud aktif (' + (res.version || 'v36-mobile') + '). Data PC & HP siap disinkronkan.', 'ok');
            showToast('Koneksi Cloud / Backend berhasil terhubung!');
        } else {
            setAdmCloudStatusMsg('Gagal terhubung: ' + (res?.error || 'Pastikan URL /exec atau Server Rust (/api/cloud) aktif dan dapat diakses.'), 'error');
        }
    }

    async function manualSyncCloudNow() {
        if (typeof google !== 'undefined' && google.script && google.script.run) {
            flushTeacherStateNow();
            saveTeacherAccounts();
            hydrateFromAppsScriptCloudIfAvailable();
            setAdmCloudStatusMsg('Sinkronisasi langsung lewat Google Apps Script dijalankan.', 'ok');
            return;
        }
        if (!isCloudHttpBridgeConfigured()) {
            setAdmCloudStatusMsg('Isi dan aktifkan URL Web App Google Apps Script terlebih dahulu.', 'warn');
            return;
        }
        setAdmCloudStatusMsg('Menyinkronkan data sekolah & akun guru ke Google Drive...', 'info');
        flushTeacherStateNow();
        const localRaw = localStorage.getItem(STORAGE_KEY) || '';
        const pushPayload = buildSanitizedPersistPayload(false);
        const pushDb = localRaw ? await callCloudHttpApi('saveDatabase', { data: localRaw, forceOverwrite: false }) : { ok: true };
        await handleCloudSaveResponse(pushDb, pushPayload, 0);
        const pushAcc = await callCloudHttpApi('saveAccounts', { data: JSON.stringify(teacherAccounts) });
        const pullDb = await callCloudHttpApi('loadDatabase', {});
        applyHydratedDatabaseFromCloud(pullDb, false);
        if ((pushDb && pushDb.ok) && (pushAcc && pushAcc.ok)) {
            setAdmCloudStatusMsg('Sinkronisasi 2 arah berhasil! Data terbaru sudah aman di Google Drive.', 'ok');
            showToast('Sinkronisasi Cloud selesai!');
        } else if (pushDb && pushDb.conflict && pushDb.reason === 'NEWER_ON_SERVER') {
            setAdmCloudStatusMsg('Data dari perangkat lain berhasil digabungkan otomatis tanpa kehilangan data.', 'ok');
        } else {
            setAdmCloudStatusMsg('Sebagian sinkronisasi gagal: ' + (pushDb?.error || pushAcc?.error || 'Periksa koneksi internet.'), 'error');
        }
    }

    async function restoreCloudDriveBackupNow() {
        if (!currentUser || currentUser.role !== 'ADMIN') {
            showToast('Hanya Admin Sekolah yang dapat memulihkan backup Drive.');
            return;
        }
        if (!isCloudSyncConfiguredAny()) {
            setAdmCloudStatusMsg('Hubungkan URL Web App Google Apps Script terlebih dahulu untuk memulihkan backup Drive.', 'warn');
            return;
        }
        if (!confirm('Pulihkan cadangan otomatis terakhir dari Google Drive (SI_GURU_AI_DATABASE_BACKUP.json)? Data saat ini akan diganti dengan cadangan tersebut.')) {
            return;
        }
        setAdmCloudStatusMsg('Mengambil cadangan terakhir dari Google Drive...', 'info');
        let res = null;
        if (typeof google !== 'undefined' && google.script && google.script.run) {
            res = await new Promise((resolve) => {
                google.script.run
                    .withSuccessHandler((r) => resolve(r))
                    .withFailureHandler((err) => resolve({ ok: false, error: err?.message || 'Gagal membaca backup' }))
                    .restoreAppDatabaseBackupFromDrive();
            });
        } else {
            res = await callCloudHttpApi('restoreBackup', {});
        }
        if (res && res.ok && res.found && res.data) {
            const applied = applyHydratedDatabaseFromCloud({ ok: true, found: true, data: res.data }, false, true);
            if (applied) {
                saveTeacherState(true, { forceOverwrite: true });
                setAdmCloudStatusMsg('Cadangan Google Drive berhasil dipulihkan!', 'ok');
                showToast('Data sekolah berhasil dipulihkan dari Backup Google Drive!');
                return;
            }
        }
        setAdmCloudStatusMsg(res?.error || 'Belum ada file backup otomatis di Google Drive atau data kosong.', 'warn');
    }

    function initializeCleanBuyerSchool() {
        if (!currentUser || currentUser.role !== 'ADMIN') {
            showToast('Fitur ini khusus Admin Sekolah.');
            return;
        }
        const schoolNameInp = prompt('Masukkan Nama Sekolah Baru (contoh: SDN 01 SUKAMAJU):', teacherProfile.schoolName || '');
        if (schoolNameInp === null) return;
        const cleanSchool = String(schoolNameInp || '').trim();
        if (!cleanSchool) {
            showToast('Nama sekolah tidak boleh kosong.');
            return;
        }
        const npsnInp = prompt('Masukkan NPSN Sekolah Baru (8 digit angka):', (adminData && adminData.schoolMeta && adminData.schoolMeta.npsn) || '');
        if (npsnInp === null) return;
        const cleanNpsn = String(npsnInp || '').replace(/\D/g, '');
        if (!cleanNpsn) {
            showToast('NPSN wajib diisi angka agar data sekolah terisolasi aman.');
            return;
        }
        if (!confirm(`Siapkan sekolah bersih untuk "${cleanSchool}" (NPSN: ${cleanNpsn})?\n\nSeluruh 5 siswa contoh dan catatan contoh akan dikosongkan agar siap impor Dapodik sekolah ini.`)) {
            return;
        }

        studentsByClass = { '1': [], '2': [], '3': [], '4': [], '5': [], '6': [] };
        graduatedStudents = [];
        jurnalGuru = [];
        konselingSiswa = [];
        rapatGuru = [];
        dailyAssessmentLogs = [];
        attendanceSessionRecords = {};
        if (!adminData || typeof adminData !== 'object') adminData = JSON.parse(JSON.stringify(defaultAdminData));
        if (!adminData.schoolMeta) adminData.schoolMeta = { ...defaultAdminData.schoolMeta };
        adminData.schoolMeta.npsn = cleanNpsn;
        adminData.schoolTenantId = 'SCH-' + cleanNpsn;
        adminData.meetingSchedules = [];
        adminData.activityLogs = [{
            time: new Date().toLocaleDateString('id-ID'),
            actor: currentUser.teacherName || 'Admin Sekolah',
            action: `Inisialisasi database bersih untuk ${cleanSchool} (NPSN ${cleanNpsn}).`
        }];
        teacherProfile.schoolName = cleanSchool;

        _activeSchoolTenantId = adminData.schoolTenantId;
        _isDefaultSeedState = false;
        _cloudHydrationDone = true;
        _knownCloudRevision = 0;

        saveTeacherState(true, { forceOverwrite: true });
        renderAll(true);
        updateCloudSafetyBadgeUI();
        setAdmCloudStatusMsg(`Sekolah "${cleanSchool}" (ID: ${adminData.schoolTenantId}) siap digunakan! Silakan lanjut ke menu Ambil Data Dapodik.`, 'ok');
        showToast(`Database bersih untuk ${cleanSchool} berhasil disiapkan!`);
    }

    const SIGURU_LICENSE_SALT = 'SIGURU-AI-MASTER-KEY-2026-ID';
    const SIGURU_LICENSE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    const SIGURU_MASTER_NPSN_WHITELIST = ['20207517'];

    function computeLicenseSignaturePart(npsnClean, planCode) {
        const input = `${SIGURU_LICENSE_SALT}|${String(npsnClean || '').trim()}|${String(planCode || '').toUpperCase().trim()}`;
        let h1 = 0x811c9dc5;
        let h2 = 0x9e3779b9;
        for (let i = 0; i < input.length; i++) {
            const ch = input.charCodeAt(i);
            h1 ^= ch;
            h1 = Math.imul(h1, 0x01000193) >>> 0;
            h2 ^= ((ch << 5) ^ (i * 131)) >>> 0;
            h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
        }
        for (let r = 0; r < 4; r++) {
            h1 ^= (h2 >>> 13);
            h1 = Math.imul(h1, 0xc2b2ae35) >>> 0;
            h2 ^= (h1 >>> 15);
            h2 = Math.imul(h2, 0x27d4eb2f) >>> 0;
        }
        const encode4 = (val) => {
            let v = val >>> 0;
            let out = '';
            for (let k = 0; k < 4; k++) {
                out += SIGURU_LICENSE_ALPHABET[v & 31];
                v = (v >>> 5) ^ (v << 3);
            }
            return out;
        };
        return encode4(h1) + '-' + encode4(h2);
    }

    function verifySchoolLicenseKey(npsnRaw, keyRaw) {
        const npsnClean = String(npsnRaw || '').replace(/\D/g, '');
        if (SIGURU_MASTER_NPSN_WHITELIST.includes(npsnClean)) {
            return { ok: true, isMaster: true, plan: 'MASTER', npsn: npsnClean, label: 'Lisensi Master (Pemilik)' };
        }
        if (npsnClean.length < 6) {
            return { ok: false, error: 'NPSN sekolah minimal 6-8 digit angka.' };
        }
        const cleanKey = String(keyRaw || '').trim().toUpperCase().replace(/\s+/g, '');
        const match = cleanKey.match(/^SG-(PERM|20\d\d)-([A-Z0-9]{4})-([A-Z0-9]{4})$/);
        if (!match) {
            return { ok: false, error: 'Format kode lisensi tidak valid (contoh: SG-PERM-XXXX-XXXX).' };
        }
        const plan = match[1];
        const sigPart = match[2] + '-' + match[3];
        if (plan !== 'PERM') {
            const expYear = Number(plan);
            const curYear = new Date().getFullYear();
            if (expYear < curYear) {
                return { ok: false, error: `Masa berlaku lisensi (${plan}) sudah berakhir.` };
            }
        }
        const expectedSig = computeLicenseSignaturePart(npsnClean, plan);
        if (sigPart !== expectedSig) {
            return { ok: false, error: 'Kode lisensi tidak cocok dengan NPSN sekolah tersebut.' };
        }
        return {
            ok: true,
            isMaster: false,
            plan,
            npsn: npsnClean,
            code: cleanKey,
            label: plan === 'PERM' ? `Lisensi Permanen (${npsnClean})` : `Lisensi Aktif s.d. ${plan} (${npsnClean})`
        };
    }

    function getActiveSchoolLicenseStatus() {
        const curNpsn = String((adminData && adminData.schoolMeta && adminData.schoolMeta.npsn) || '').replace(/\D/g, '');
        if (SIGURU_MASTER_NPSN_WHITELIST.includes(curNpsn)) {
            return { ok: true, isMaster: true, plan: 'MASTER', npsn: curNpsn, label: 'Lisensi Master (Pemilik)' };
        }
        const savedLic = adminData && adminData.licenseInfo ? adminData.licenseInfo : null;
        if (savedLic && savedLic.code && (savedLic.npsn || curNpsn)) {
            return verifySchoolLicenseKey(savedLic.npsn || curNpsn, savedLic.code);
        }
        return { ok: false, label: 'Belum Aktivasi Lisensi' };
    }

    function updateLicenseBadgeUI() {
        const el = document.getElementById('admLicenseStatusBadge');
        if (!el) return;
        const st = getActiveSchoolLicenseStatus();
        if (st.ok) {
            el.textContent = st.label;
            el.className = st.isMaster
                ? 'px-2.5 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-[10.5px] font-bold text-indigo-800'
                : 'px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-[10.5px] font-bold text-blue-800';
        } else {
            el.textContent = 'Mode Uji Coba / Belum Aktivasi';
            el.className = 'px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-[10.5px] font-bold text-amber-800';
        }
    }

    function resetLocalCacheForSchoolSwitch() {
        try {
            localStorage.removeItem(STORAGE_KEY);
            localStorage.removeItem(BACKUP_GOOD_KEY);
            localStorage.removeItem(ACCOUNTS_KEY);
            localStorage.removeItem(ACCOUNTS_META_KEY);
            localStorage.removeItem(SESSION_KEY);
            localStorage.removeItem(SIGURU_CLOUD_PENDING_KEY);
            localStorage.removeItem(LAST_ROUTE_KEY);
        } catch (e) {}
        try {
            if (typeof SiGuruIndexedDB !== 'undefined' && typeof SiGuruIndexedDB.setItem === 'function') {
                SiGuruIndexedDB.setItem(STORAGE_KEY, null);
                SiGuruIndexedDB.setItem(ACCOUNTS_KEY, null);
            }
        } catch (eIdb) {}
        _hadLocalStateOnBoot = false;
        _hadLocalAccountsOnBoot = false;
        _accountsDirtyInSession = false;
        _knownCloudRevision = 0;
        _cloudHydrationDone = false;
        _isDefaultSeedState = true;
        _activeSchoolTenantId = '';
    }

    function getMasterCodeGsTemplateText() {
        return [
            '/**',
            ' * SI-GURU AI — SERVER GOOGLE APPS SCRIPT (Code.gs) PER SEKOLAH',
            ' * Mendukung: Google Drive DB, Auto-Backup, LockService, Anti-Timpa, Mobile API & Gemini Proxy',
            ' */',
            "const DB_DRIVE_FILENAME = 'SI_GURU_AI_DATABASE.json';",
            "const DB_DRIVE_BACKUP_FILENAME = 'SI_GURU_AI_DATABASE_BACKUP.json';",
            "const ACCOUNTS_DRIVE_FILENAME = 'SI_GURU_AI_ACCOUNTS.json';",
            '',
            'function jsonResponse_(obj) {',
            '  return ContentService.createTextOutput(JSON.stringify(obj || {})).setMimeType(ContentService.MimeType.JSON);',
            '}',
            '',
            'function verifyCloudApiToken_(incomingToken) {',
            "  var expected = String(PropertiesService.getScriptProperties().getProperty('CLOUD_API_TOKEN') || '').trim();",
            '  if (!expected) return true;',
            "  return String(incomingToken || '').trim() === expected;",
            '}',
            '',
            'function doGet(e) {',
            '  if (e && e.parameter && e.parameter.api) {',
            '    try {',
            "      var apiName = String(e.parameter.api || '').trim();",
            "      if (!verifyCloudApiToken_(e.parameter.token)) return jsonResponse_({ ok: false, error: 'Token Cloud tidak valid.' });",
            "      if (apiName === 'ping') return jsonResponse_({ ok: true, service: 'SI-GURU-AI-CLOUD', version: 'v36-multi-school', timestamp: Date.now() });",
            "      if (apiName === 'loadDatabase') return jsonResponse_(loadAppDatabaseFromDrive());",
            "      if (apiName === 'loadAccounts') return jsonResponse_(loadTeacherAccountsFromDrive());",
            "      return jsonResponse_({ ok: false, error: 'Endpoint GET tidak dikenal: ' + apiName });",
            '    } catch (err) {',
            '      return jsonResponse_({ ok: false, error: err && err.message ? err.message : String(err) });',
            '    }',
            '  }',
            "  return HtmlService.createHtmlOutput('<h3>SI-GURU AI Server Aktif</h3><p>Gunakan URL Web App (/exec) ini di aplikasi SI-GURU AI sekolah Anda.</p>').setTitle('SI-GURU AI Cloud Server');",
            '}',
            '',
            'function doPost(e) {',
            '  try {',
            "    var rawBody = e && e.postData && e.postData.contents ? e.postData.contents : '{}';",
            '    var body = JSON.parse(rawBody);',
            "    var action = String((body && body.action) || '').trim();",
            "    if (!verifyCloudApiToken_(body && body.token)) return jsonResponse_({ ok: false, error: 'Token Cloud tidak valid.' });",
            "    if (action === 'ping') return jsonResponse_({ ok: true, service: 'SI-GURU-AI-CLOUD', version: 'v36-multi-school', timestamp: Date.now() });",
            "    if (action === 'loadDatabase') return jsonResponse_(loadAppDatabaseFromDrive());",
            "    if (action === 'saveDatabase') return jsonResponse_(saveAppDatabaseToDrive(body.data, Boolean(body.forceOverwrite)));",
            "    if (action === 'restoreBackup') return jsonResponse_(restoreAppDatabaseBackupFromDrive());",
            "    if (action === 'loadAccounts') return jsonResponse_(loadTeacherAccountsFromDrive());",
            "    if (action === 'saveAccounts') return jsonResponse_(saveTeacherAccountsToDrive(body.data));",
            "    if (action === 'geminiProxy') return jsonResponse_(callGeminiServerProxy(body.reqBody));",
            "    return jsonResponse_({ ok: false, error: 'Aksi POST tidak dikenal: ' + action });",
            '  } catch (err) {',
            '    return jsonResponse_({ ok: false, error: err && err.message ? err.message : String(err) });',
            '  }',
            '}',
            '',
            'function getOrCreateDriveJsonFile_(filename, defaultContent) {',
            '  var files = DriveApp.getFilesByName(filename);',
            '  if (files.hasNext()) return files.next();',
            "  return DriveApp.createFile(filename, defaultContent || '{}', MimeType.PLAIN_TEXT);",
            '}',
            '',
            'function saveAppDatabaseToDrive(jsonString, forceOverwrite) {',
            '  var lock = LockService.getScriptLock();',
            '  var lockAcquired = false;',
            '  try {',
            '    lockAcquired = lock.tryLock(10000);',
            "    if (!jsonString || typeof jsonString !== 'string') return { ok: false, error: 'Payload kosong' };",
            '    var parsed = JSON.parse(jsonString);',
            "    if (!parsed || !parsed.studentsByClass) return { ok: false, error: 'Struktur data tidak valid' };",
            "    var file = getOrCreateDriveJsonFile_(DB_DRIVE_FILENAME, '{}');",
            "    var existingContent = String(file.getBlob().getDataAsString('UTF-8') || '').trim();",
            '    var existingRev = 0;',
            "    if (existingContent && existingContent !== '{}') {",
            '      try {',
            '        var existing = JSON.parse(existingContent);',
            '        if (existing && existing.studentsByClass) {',
            '          existingRev = Number(existing._revision || 0);',
            '          var incomingBaseRev = Number(parsed._baseRevision || 0);',
            '          var existingIsSeed = Boolean(existing._isDefaultSeedData);',
            '          var incomingIsSeed = Boolean(parsed._isDefaultSeedData);',
            "          var existingTenant = String(existing._schoolTenantId || '').trim();",
            "          var incomingTenant = String(parsed._schoolTenantId || '').trim();",
            '          if (!forceOverwrite && !existingIsSeed && incomingIsSeed) {',
            "            return { ok: false, conflict: true, reason: 'SEED_BLOCKED', serverRevision: existingRev, serverData: existingContent };",
            '          }',
            '          if (!forceOverwrite && !existingIsSeed && !incomingIsSeed && existingTenant && incomingTenant && existingTenant !== incomingTenant) {',
            "            return { ok: false, conflict: true, reason: 'SCHOOL_MISMATCH', serverRevision: existingRev, error: 'Google Drive ini milik sekolah lain (' + existingTenant + ').' };",
            '          }',
            '          if (!forceOverwrite && existingRev > 0 && incomingBaseRev < existingRev) {',
            "            return { ok: false, conflict: true, reason: 'NEWER_ON_SERVER', serverRevision: existingRev, serverData: existingContent };",
            '          }',
            '          if (!existingIsSeed) {',
            "            getOrCreateDriveJsonFile_(DB_DRIVE_BACKUP_FILENAME, '{}').setContent(existingContent);",
            '          }',
            '        }',
            '      } catch (eOld) {}',
            '    }',
            '    parsed._revision = existingRev + 1;',
            '    parsed._savedAt = Date.now();',
            '    file.setContent(JSON.stringify(parsed));',
            '    return { ok: true, revision: parsed._revision, updatedAt: new Date().toISOString(), fileId: file.getId() };',
            '  } catch (err) {',
            '    return { ok: false, error: err && err.message ? err.message : String(err) };',
            '  } finally {',
            '    if (lockAcquired) { try { lock.releaseLock(); } catch (eR) {} }',
            '  }',
            '}',
            '',
            'function restoreAppDatabaseBackupFromDrive() {',
            '  try {',
            '    var files = DriveApp.getFilesByName(DB_DRIVE_BACKUP_FILENAME);',
            '    if (!files.hasNext()) return { ok: true, found: false, data: null };',
            "    var content = files.next().getBlob().getDataAsString('UTF-8');",
            "    if (!content || content.trim() === '' || content.trim() === '{}') return { ok: true, found: false, data: null };",
            '    return { ok: true, found: true, data: content };',
            '  } catch (err) { return { ok: false, error: err.message }; }',
            '}',
            '',
            'function loadAppDatabaseFromDrive() {',
            '  try {',
            '    var files = DriveApp.getFilesByName(DB_DRIVE_FILENAME);',
            '    if (!files.hasNext()) return { ok: true, found: false, data: null };',
            "    var content = files.next().getBlob().getDataAsString('UTF-8');",
            "    if (!content || content.trim() === '' || content.trim() === '{}') return { ok: true, found: false, data: null };",
            '    return { ok: true, found: true, data: content };',
            '  } catch (err) { return { ok: false, error: err.message }; }',
            '}',
            '',
            'function saveTeacherAccountsToDrive(jsonString) {',
            '  var lock = LockService.getScriptLock();',
            '  var lockAcquired = false;',
            '  try {',
            '    lockAcquired = lock.tryLock(10000);',
            "    if (!jsonString || typeof jsonString !== 'string') return { ok: false, error: 'Payload akun kosong' };",
            '    var parsed = JSON.parse(jsonString);',
            "    if (!Array.isArray(parsed) || parsed.length === 0 || !parsed.some(function(a){ return a && a.username === 'admin'; })) {",
            "      return { ok: false, error: 'Daftar akun tidak valid' };",
            '    }',
            "    getOrCreateDriveJsonFile_(ACCOUNTS_DRIVE_FILENAME, '[]').setContent(jsonString);",
            '    return { ok: true, updatedAt: Date.now() };',
            '  } catch (err) {',
            '    return { ok: false, error: err && err.message ? err.message : String(err) };',
            '  } finally {',
            '    if (lockAcquired) { try { lock.releaseLock(); } catch (eR) {} }',
            '  }',
            '}',
            '',
            'function loadTeacherAccountsFromDrive() {',
            '  try {',
            '    var files = DriveApp.getFilesByName(ACCOUNTS_DRIVE_FILENAME);',
            '    if (!files.hasNext()) return { ok: true, found: false, data: null, updatedAt: 0 };',
            '    var file = files.next();',
            "    var content = file.getBlob().getDataAsString('UTF-8');",
            '    var updatedAt = file.getLastUpdated ? file.getLastUpdated().getTime() : 0;',
            "    return { ok: true, found: Boolean(content && content.trim() !== '[]' && content.trim() !== ''), data: content, updatedAt: updatedAt };",
            '  } catch (err) { return { ok: false, error: err.message }; }',
            '}',
            '',
            'function callGeminiServerProxy(reqBodyJson) {',
            '  try {',
            '    var props = PropertiesService.getScriptProperties();',
            "    var serverKey = (props.getProperty('GEMINI_API_KEY') || '').trim();",
            "    var bodyObj = typeof reqBodyJson === 'string' ? JSON.parse(reqBodyJson) : reqBodyJson;",
            "    var apiKey = serverKey || (bodyObj && bodyObj._fallbackKey ? String(bodyObj._fallbackKey).trim() : '');",
            "    if (!apiKey) return { ok: false, error: 'GEMINI_API_KEY belum diatur di Script Properties atau Pengaturan.' };",
            '    var cleanBody = Object.assign({}, bodyObj);',
            '    delete cleanBody._fallbackKey;',
            "    var resp = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1/interactions', {",
            "      method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': apiKey },",
            '      payload: JSON.stringify(cleanBody), muteHttpExceptions: true',
            '    });',
            '    var status = resp.getResponseCode();',
            '    var text = resp.getContentText();',
            '    if (status < 200 || status >= 300) return { ok: false, status: status, error: text };',
            '    return { ok: true, status: status, data: JSON.parse(text) };',
            '  } catch (err) { return { ok: false, error: err.message }; }',
            '}'
        ].join('\n');
    }

    function copyMasterCodeGsTemplate() {
        const codeStr = getMasterCodeGsTemplateText();
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(codeStr).then(() => {
                setWizardStatusMsg('Kode Server (Code.gs) disalin! Tempel ke editor Google Apps Script milik Gmail sekolah Anda.', 'ok');
                showToast('Kode Server Code.gs berhasil disalin!');
            }).catch(() => {
                prompt('Salin Kode Server Code.gs berikut:', codeStr);
            });
        } else {
            prompt('Salin Kode Server Code.gs berikut:', codeStr);
        }
    }

    function setWizardStatusMsg(msg, tone = 'info') {
        const box = document.getElementById('wizOnboardingStatusBox');
        if (!box) return;
        if (!msg) { box.classList.add('hidden'); return; }
        const clsMap = {
            ok: 'bg-emerald-50 text-emerald-800 border-emerald-200',
            warn: 'bg-amber-50 text-amber-800 border-amber-200',
            error: 'bg-rose-50 text-rose-800 border-rose-200',
            info: 'bg-blue-50 text-blue-800 border-blue-200'
        };
        box.textContent = msg;
        box.className = 'px-3.5 py-2.5 rounded-xl text-[11.5px] font-semibold border ' + (clsMap[tone] || clsMap.info);
    }

    function openSchoolOnboardingWizard() {
        const modal = document.getElementById('schoolOnboardingWizardModal');
        if (!modal) return;
        const nameInp = document.getElementById('wizSchoolNameInput');
        const npsnInp = document.getElementById('wizSchoolNpsnInput');
        const licInp = document.getElementById('wizSchoolLicenseInput');
        const urlInp = document.getElementById('wizCloudApiUrlInput');
        const cfg = getCloudApiConfig();
        if (nameInp && !nameInp.value) nameInp.value = (teacherProfile && teacherProfile.schoolName && teacherProfile.schoolName !== 'SD Negeri Contoh Nusantara') ? teacherProfile.schoolName : '';
        if (npsnInp && !npsnInp.value) npsnInp.value = (adminData && adminData.schoolMeta && adminData.schoolMeta.npsn) || '';
        if (licInp && !licInp.value && adminData && adminData.licenseInfo && adminData.licenseInfo.code) licInp.value = adminData.licenseInfo.code;
        if (urlInp && !urlInp.value) urlInp.value = cfg.url || '';
        setWizardStatusMsg('', 'info');
        modal.classList.remove('hidden');
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function closeSchoolOnboardingWizard() {
        document.getElementById('schoolOnboardingWizardModal')?.classList.add('hidden');
    }

    function openSchoolOnboardingWizardFromLogin() {
        openSchoolOnboardingWizard();
    }

    function requestLicenseViaWhatsapp() {
        const schoolName = String(document.getElementById('wizSchoolNameInput')?.value || '').trim() || '[Nama Sekolah]';
        const npsn = String(document.getElementById('wizSchoolNpsnInput')?.value || '').replace(/\D/g, '') || '[NPSN Sekolah]';
        const waNum = (window.SIGURU_ENV && window.SIGURU_ENV.ADMIN_NOTIFY_WHATSAPP) || '6285155252380';
        const msg = `Halo Pak Agus, saya ingin aktivasi aplikasi SI-GURU AI untuk sekolah:\nNama Sekolah: ${schoolName}\nNPSN: ${npsn}`;
        window.open(`https://wa.me/${waNum}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    }

    async function submitSchoolOnboardingWizard() {
        const schoolName = String(document.getElementById('wizSchoolNameInput')?.value || '').trim();
        const cleanNpsn = String(document.getElementById('wizSchoolNpsnInput')?.value || '').replace(/\D/g, '');
        const licCode = String(document.getElementById('wizSchoolLicenseInput')?.value || '').trim().toUpperCase();
        const cloudUrl = String(document.getElementById('wizCloudApiUrlInput')?.value || '').trim();
        const resetDemo = Boolean(document.getElementById('wizResetDemoDataCheckbox')?.checked);

        if (!schoolName) {
            setWizardStatusMsg('Nama Sekolah wajib diisi.', 'error');
            return;
        }
        const licCheck = verifySchoolLicenseKey(cleanNpsn, licCode);
        if (!licCheck.ok) {
            setWizardStatusMsg(licCheck.error || 'Kode Lisensi tidak valid untuk NPSN tersebut.', 'error');
            return;
        }
        if (cloudUrl && !isAllowedCloudApiUrl(cloudUrl)) {
            setWizardStatusMsg('URL Server Cloud harus berupa link Google Apps Script (https://script.google.com/.../exec) atau Backend API (http://.../api/cloud atau https://...).', 'error');
            return;
        }

        const prevUrl = getCloudApiConfig().url;
        if (cloudUrl) {
            setWizardStatusMsg('Menguji koneksi ke Server Cloud / Backend sekolah...', 'info');
            saveCloudApiConfig({ url: cloudUrl, enabled: true });
            const pingRes = await callCloudHttpApi('ping', {});
            if (!pingRes || !pingRes.ok) {
                saveCloudApiConfig({ url: prevUrl });
                setWizardStatusMsg('Gagal terhubung ke URL Server: ' + (pingRes?.error || 'Pastikan Web App Apps Script ("Anyone") atau Backend Rust lokal/domain sedang berjalan.'), 'error');
                return;
            }
        }

        if (prevUrl && cloudUrl && prevUrl !== cloudUrl && resetDemo) {
            resetLocalCacheForSchoolSwitch();
            loadTeacherAccounts();
            loadTeacherState();
        }

        if (resetDemo) {
            studentsByClass = { '1': [], '2': [], '3': [], '4': [], '5': [], '6': [] };
            graduatedStudents = [];
            jurnalGuru = [];
            konselingSiswa = [];
            rapatGuru = [];
            dailyAssessmentLogs = [];
            attendanceSessionRecords = {};
            if (!adminData || typeof adminData !== 'object') adminData = JSON.parse(JSON.stringify(defaultAdminData));
            adminData.meetingSchedules = [];
            adminData.activityLogs = [{
                time: new Date().toLocaleDateString('id-ID'),
                actor: 'Admin Sekolah',
                action: `Aktivasi sekolah baru ${schoolName} (NPSN ${cleanNpsn}).`
            }];
        }

        if (!adminData || typeof adminData !== 'object') adminData = JSON.parse(JSON.stringify(defaultAdminData));
        if (!adminData.schoolMeta) adminData.schoolMeta = { ...defaultAdminData.schoolMeta };
        adminData.schoolMeta.npsn = cleanNpsn;
        adminData.schoolTenantId = 'SCH-' + cleanNpsn;
        adminData.licenseInfo = {
            npsn: cleanNpsn,
            code: licCheck.code || 'MASTER',
            plan: licCheck.plan,
            activatedAt: new Date().toISOString()
        };
        teacherProfile.schoolName = schoolName;

        _activeSchoolTenantId = adminData.schoolTenantId;
        _isDefaultSeedState = false;
        _cloudHydrationDone = true;
        _knownCloudRevision = 0;

        saveTeacherState(true, { forceOverwrite: true });
        if (cloudUrl && isCloudHttpBridgeConfigured()) {
            await callCloudHttpApi('saveAccounts', { data: JSON.stringify(teacherAccounts) });
        }
        renderAll(true);
        updateLicenseBadgeUI();
        updateCloudSafetyBadgeUI();
        setWizardStatusMsg(`Berhasil! ${schoolName} (NPSN ${cleanNpsn}) sudah aktif dan terhubung.`, 'ok');
        showToast(`Aktivasi ${schoolName} berhasil!`);

        if (cloudUrl) {
            setTimeout(() => {
                closeSchoolOnboardingWizard();
                openSchoolQrPairingModal();
            }, 600);
        }
    }

    function buildTeacherPairingUrlString() {
        const cfg = getCloudApiConfig();
        if (!cfg.url) return '';
        const baseAppUrl = window.location.origin + window.location.pathname;
        const params = new URLSearchParams();
        params.set('cloud', cfg.url);
        if (cfg.token) params.set('ctok', cfg.token);
        const resolvedApk = getResolvedAndroidApkUrl();
        if (resolvedApk) params.set('apk', resolvedApk);
        if (teacherProfile && teacherProfile.schoolName) params.set('sch', teacherProfile.schoolName);
        return baseAppUrl + '?' + params.toString();
    }

    function openSchoolQrPairingModal() {
        const pairingUrl = buildTeacherPairingUrlString();
        if (!pairingUrl) {
            setAdmCloudStatusMsg('Simpan atau aktifkan URL Web App Google Apps Script dulu sebelum membuat QR Pairing Guru.', 'warn');
            showToast('Masukkan URL Google Apps Script (/exec) terlebih dahulu.');
            return;
        }
        const modal = document.getElementById('schoolQrPairingModal');
        const box = document.getElementById('qrPairCodeCanvasBox');
        const urlInp = document.getElementById('qrPairUrlPreview');
        const titleEl = document.getElementById('qrPairSchoolTitle');
        if (titleEl) titleEl.textContent = `Hubungkan HP Guru ke: ${teacherProfile.schoolName || 'Sekolah'}`;
        if (urlInp) urlInp.value = pairingUrl;
        if (box) {
            box.innerHTML = '';
            if (typeof QRCode !== 'undefined') {
                new QRCode(box, {
                    text: pairingUrl,
                    width: 210,
                    height: 210,
                    colorDark: '#0f172a',
                    colorLight: '#ffffff',
                    correctLevel: QRCode.CorrectLevel.M
                });
            } else {
                box.innerHTML = '<p class="text-[11px] text-slate-500 p-4">Library QR belum dimuat. Gunakan tombol Salin Link.</p>';
            }
        }
        if (modal) {
            modal.classList.remove('hidden');
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }
    }

    function closeSchoolQrPairingModal() {
        document.getElementById('schoolQrPairingModal')?.classList.add('hidden');
    }

    function sharePairingLinkToWhatsapp() {
        const pairingUrl = buildTeacherPairingUrlString();
        if (!pairingUrl) return;
        const msg = `*AKSES APLIKASI SI-GURU AI (${teacherProfile.schoolName || 'Sekolah'})*\nSilakan klik link di bawah ini sekali dari HP Bapak/Ibu Guru agar otomatis terhubung ke database sekolah:\n${pairingUrl}`;
        window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    }

    function copyTeacherCloudPairingLink() {
        const pairingUrl = buildTeacherPairingUrlString();
        if (!pairingUrl) {
            setAdmCloudStatusMsg('Simpan URL Web App Google Apps Script dulu sebelum membuat Link Pairing Guru.', 'warn');
            return;
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(pairingUrl).then(() => {
                setAdmCloudStatusMsg('Link Pairing Guru disalin! Bagikan ke WA guru agar HP mereka langsung tersambung.', 'ok');
                showToast('Link Pairing Guru berhasil disalin!');
            }).catch(() => {
                prompt('Salin Link Pairing Guru berikut:', pairingUrl);
            });
        } else {
            prompt('Salin Link Pairing Guru berikut:', pairingUrl);
        }
    }

    function isIosSafariDevice() {
        const ua = navigator.userAgent || '';
        const isIos = /iPad|iPhone|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        return isIos && !window.navigator.standalone;
    }

    function updateMobileInstallButtonVisibility() {
        const btn = document.getElementById('btnHeaderInstallMobileApp');
        if (!btn) return;
        const isStandalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
            || window.navigator.standalone === true
            || (typeof window.Capacitor !== 'undefined' && window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
        const isGasHost = location.hostname.includes('googleusercontent.com') || location.hostname.includes('script.google.com');
        const shouldShow = !isStandalone && !isGasHost && (Boolean(_deferredPwaInstallPrompt) || isIosSafariDevice());
        btn.classList.toggle('hidden', !shouldShow);
    }

    async function triggerMobileAppInstall() {
        if (_deferredPwaInstallPrompt) {
            try {
                _deferredPwaInstallPrompt.prompt();
                await _deferredPwaInstallPrompt.userChoice;
            } catch (e) {}
            _deferredPwaInstallPrompt = null;
            updateMobileInstallButtonVisibility();
            return;
        }
        if (isIosSafariDevice()) {
            const modal = document.getElementById('pwaIosInstallModal');
            if (modal) {
                modal.classList.remove('hidden');
                if (typeof lucide !== 'undefined') lucide.createIcons();
            }
            return;
        }
        showToast('Buka aplikasi ini lewat Chrome (Android) atau Safari (iPhone) pada link HTTPS untuk memasang ke layar utama.');
    }

    function closeIosInstallModal() {
        document.getElementById('pwaIosInstallModal')?.classList.add('hidden');
    }

    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        _deferredPwaInstallPrompt = e;
        updateMobileInstallButtonVisibility();
    });

    window.addEventListener('appinstalled', () => {
        _deferredPwaInstallPrompt = null;
        updateMobileInstallButtonVisibility();
        showToast('SI-GURU AI berhasil dipasang di perangkat Anda!');
    });

    window.siguruShareOrDownloadFile = async function(blob, filename, mimeType) {
        const fileObj = blob instanceof Blob ? blob : new Blob([blob], { type: mimeType || 'application/octet-stream' });
        const safeName = filename || ('si-guru-' + Date.now());
        try {
            const isMobileScreen = window.innerWidth < 900 || (typeof window.Capacitor !== 'undefined' && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
            if (isMobileScreen && navigator.share && typeof File !== 'undefined') {
                const file = new File([fileObj], safeName, { type: fileObj.type || mimeType || 'application/octet-stream' });
                if (!navigator.canShare || navigator.canShare({ files: [file] })) {
                    await navigator.share({ files: [file], title: safeName });
                    return true;
                }
            }
        } catch (err) {
            if (err && err.name === 'AbortError') return false;
        }
        const url = URL.createObjectURL(fileObj);
        const a = document.createElement('a');
        a.href = url;
        a.download = safeName;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => {
            a.remove();
            URL.revokeObjectURL(url);
        }, 1200);
        return true;
    };

    function applyCloudPairingFromUrlParams() {
        try {
            const params = new URLSearchParams(window.location.search || '');
            const cloudUrl = (params.get('cloud') || '').trim();
            const apkParam = (params.get('apk') || '').trim();
            const schParam = (params.get('sch') || '').trim();
            let updated = false;
            if (cloudUrl && isAllowedCloudApiUrl(cloudUrl)) {
                const prevUrl = getCloudApiConfig().url;
                if (prevUrl && prevUrl !== cloudUrl) {
                    resetLocalCacheForSchoolSwitch();
                }
                const ctok = (params.get('ctok') || '').trim();
                saveCloudApiConfig({ url: cloudUrl, token: ctok, apkUrl: apkParam || getCloudApiConfig().apkUrl, enabled: true });
                params.delete('cloud');
                params.delete('ctok');
                updated = true;
                showToast(schParam ? `Perangkat terhubung ke Cloud ${schParam}!` : 'Perangkat berhasil terhubung ke Cloud Sekolah!');
            } else if (apkParam && /^https?:\/\//i.test(apkParam)) {
                saveCloudApiConfig({ apkUrl: apkParam });
                updated = true;
            }
            if (apkParam) params.delete('apk');
            if (schParam) params.delete('sch');
            if (updated) {
                const cleanQs = params.toString();
                const nextUrl = window.location.pathname + (cleanQs ? '?' + cleanQs : '') + (window.location.hash || '');
                window.history.replaceState({}, document.title, nextUrl);
            }
        } catch (e) {}
    }

    function registerOfflineServiceWorker() {
        const isGasHost = location.hostname.includes('googleusercontent.com') || location.hostname.includes('script.google.com');
        if (!isGasHost && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
            navigator.serviceWorker.register('./sw.js').catch(() => {});
        }
    }

    async function downloadFullAppArchiveZip() {
        if (typeof JSZip === 'undefined') {
            showToast('Library pengarsipan belum siap. Pastikan koneksi internet aktif saat memuat halaman.');
            return;
        }
        try {
            showToast('Menyiapkan arsip paket lengkap SI-GURU AI...');
            const zip = new JSZip();

            // 1. index.html (diambil langsung dari dokumen saat ini agar selalu versi terbaru)
            const htmlDoc = '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
            zip.file('index.html', htmlDoc);

            // 2. apps-script/Code.gs
            const codeGsContent = `/**
 * SI-GURU AI — GOOGLE APPS SCRIPT BACKEND (Code.gs)
 */
const DB_DRIVE_FILENAME = 'SI_GURU_AI_DATABASE.json';
const ACCOUNTS_DRIVE_FILENAME = 'SI_GURU_AI_ACCOUNTS.json';

function doGet(e) {
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('SI-GURU AI — Dashboard Administrasi Guru & Sekolah')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0, viewport-fit=cover');
}

function getOrCreateDriveJsonFile_(filename, defaultContent) {
  const files = DriveApp.getFilesByName(filename);
  if (files.hasNext()) return files.next();
  return DriveApp.createFile(filename, defaultContent || '{}', MimeType.PLAIN_TEXT);
}

function saveAppDatabaseToDrive(jsonString) {
  try {
    if (!jsonString || typeof jsonString !== 'string') return { ok: false, error: 'Payload kosong' };
    const parsed = JSON.parse(jsonString);
    if (!parsed || !parsed.studentsByClass) return { ok: false, error: 'Struktur data tidak valid' };
    const file = getOrCreateDriveJsonFile_(DB_DRIVE_FILENAME, '{}');
    file.setContent(jsonString);
    return { ok: true, updatedAt: new Date().toISOString(), fileId: file.getId() };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function loadAppDatabaseFromDrive() {
  try {
    const files = DriveApp.getFilesByName(DB_DRIVE_FILENAME);
    if (!files.hasNext()) return { ok: true, found: false, data: null };
    const content = files.next().getBlob().getDataAsString('UTF-8');
    if (!content || content.trim() === '' || content.trim() === '{}') return { ok: true, found: false, data: null };
    return { ok: true, found: true, data: content };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function saveTeacherAccountsToDrive(jsonString) {
  try {
    if (!jsonString || typeof jsonString !== 'string') return { ok: false, error: 'Payload akun kosong' };
    const file = getOrCreateDriveJsonFile_(ACCOUNTS_DRIVE_FILENAME, '[]');
    file.setContent(jsonString);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function loadTeacherAccountsFromDrive() {
  try {
    const files = DriveApp.getFilesByName(ACCOUNTS_DRIVE_FILENAME);
    if (!files.hasNext()) return { ok: true, found: false, data: null };
    const content = files.next().getBlob().getDataAsString('UTF-8');
    return { ok: true, found: Boolean(content && content.trim() !== '[]'), data: content };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function callGeminiServerProxy(reqBodyJson) {
  try {
    const props = PropertiesService.getScriptProperties();
    const serverKey = (props.getProperty('GEMINI_API_KEY') || '').trim();
    const bodyObj = typeof reqBodyJson === 'string' ? JSON.parse(reqBodyJson) : reqBodyJson;
    const apiKey = serverKey || (bodyObj && bodyObj._fallbackKey ? String(bodyObj._fallbackKey).trim() : '');
    if (!apiKey) return { ok: false, error: 'GEMINI_API_KEY belum diatur di Script Properties.' };
    const cleanBody = Object.assign({}, bodyObj);
    delete cleanBody._fallbackKey;
    const response = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1/interactions', {
      method: 'post',
      contentType: 'application/json',
      headers: { 'x-goog-api-key': apiKey },
      payload: JSON.stringify(cleanBody),
      muteHttpExceptions: true
    });
    const status = response.getResponseCode();
    const text = response.getContentText();
    if (status < 200 || status >= 300) return { ok: false, status: status, error: text };
    return { ok: true, status: status, data: JSON.parse(text) };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}`;
            zip.file('apps-script/Code.gs', codeGsContent);

            // 3. Tutorial Apps Script
            zip.file('apps-script/TUTORIAL_GOOGLE_APPS_SCRIPT.txt',
                'PANDUAN CEPAT GOOGLE APPS SCRIPT (SI-GURU AI):\n' +
                '1. Buka https://script.google.com -> klik + Proyek baru.\n' +
                '2. Buka file Code.gs -> tempel seluruh isi file apps-script/Code.gs -> Ctrl+S.\n' +
                '3. Klik (+) di panel File -> pilih HTML -> beri nama "index" -> tempel seluruh isi index.html -> Ctrl+S.\n' +
                '4. (Opsional) Project Settings -> Script Properties -> Add: GEMINI_API_KEY.\n' +
                '5. Klik Deploy -> New deployment -> Web app -> Execute as: Me -> Who has access: Anyone -> Deploy!'
            );

            // 4. File pendukung PWA & Vercel
            zip.file('.gitignore', 'env.config.js\n.env\n.env.local\n*.local.json\n');
            zip.file('env.config.example.js', 'window.SIGURU_ENV = {\n  GEMINI_API_KEY: "",\n  GEMINI_MODEL: "gemini-4-hydrogen",\n  ADMIN_NOTIFY_WHATSAPP: "6285155252380"\n};\n');
            zip.file('vercel.json', '{\n  "version": 2,\n  "name": "si-guru-ai-administrasi",\n  "cleanUrls": true\n}\n');

            const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `SI-GURU-AI-Paket-Lengkap_${new Date().toISOString().slice(0, 10)}.zip`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 2000);
            showToast('Paket lengkap aplikasi (.zip — siap dibuka di WinRAR) berhasil diunduh!');
        } catch (err) {
            showToast('Gagal membuat arsip: ' + (err?.message || 'Error'));
        }
    }

    // =========================================================================
    // PENGATURAN BACKGROUND & ANIMASI HALAMAN LOGIN (ADMIN)
    // =========================================================================
    const LOGIN_BG_STORAGE_KEY = 'siguru_login_bg_v1';
    const LOGIN_BG_PRESETS = [
        {
            id: 'sekolah-hangat',
            label: 'Senja Sekolah Hangat (Default)',
            desc: 'Cahaya emas pagi & biru laut tenang (cocok dengan ikon guru)',
            css: 'radial-gradient(circle at 12% 18%, rgba(251, 191, 36, 0.42) 0%, transparent 45%), radial-gradient(circle at 88% 82%, rgba(245, 158, 11, 0.34) 0%, transparent 44%), radial-gradient(circle at 85% 15%, rgba(56, 189, 248, 0.22) 0%, transparent 40%), linear-gradient(135deg, #1b4965 0%, #0d3b4c 48%, #0f2c3f 100%)',
            gridOpacity: '1'
        },
        {
            id: 'papan-tulis',
            label: 'Papan Tulis Hijau Klasik',
            desc: 'Nuansa hijau zamrud papan tulis sekolah yang adem',
            css: 'radial-gradient(circle at 16% 20%, rgba(251, 191, 36, 0.26) 0%, transparent 44%), radial-gradient(circle at 84% 82%, rgba(16, 185, 129, 0.28) 0%, transparent 45%), linear-gradient(135deg, #064e3b 0%, #022c22 55%, #065f46 100%)',
            gridOpacity: '1'
        },
        {
            id: 'biru-akademik',
            label: 'Biru Akademik Modern',
            desc: 'Biru dongker institusi dengan cahaya langit cerah',
            css: 'radial-gradient(circle at 15% 20%, rgba(56, 189, 248, 0.35) 0%, transparent 45%), radial-gradient(circle at 85% 80%, rgba(129, 140, 248, 0.30) 0%, transparent 45%), linear-gradient(135deg, #0f172a 0%, #1e3a8a 52%, #0c4a6e 100%)',
            gridOpacity: '0.85'
        },
        {
            id: 'pagi-cerah',
            label: 'Pagi Cerah & Segar',
            desc: 'Latar terang lembut biru langit & kuning mentari',
            css: 'radial-gradient(circle at 12% 18%, rgba(253, 224, 71, 0.45) 0%, transparent 46%), radial-gradient(circle at 88% 82%, rgba(56, 189, 248, 0.32) 0%, transparent 46%), linear-gradient(135deg, #dbeafe 0%, #ecfdf5 52%, #fef3c7 100%)',
            gridOpacity: '0.35'
        },
        {
            id: 'senja-inspiratif',
            label: 'Senja Inspiratif Nusantara',
            desc: 'Gradien jingga hangat & ungu senja yang berenergi',
            css: 'radial-gradient(circle at 14% 20%, rgba(251, 146, 60, 0.42) 0%, transparent 46%), radial-gradient(circle at 86% 80%, rgba(244, 114, 182, 0.26) 0%, transparent 46%), linear-gradient(135deg, #312e81 0%, #1e1b4b 48%, #4c1d95 100%)',
            gridOpacity: '0.85'
        }
    ];

    function getLoginBgConfig() {
        const fromAdmin = (typeof adminData !== 'undefined' && adminData && adminData.loginBgConfig) ? adminData.loginBgConfig : null;
        if (fromAdmin && typeof fromAdmin === 'object') {
            return {
                presetId: fromAdmin.presetId || 'sekolah-hangat',
                customImageDataUrl: fromAdmin.customImageDataUrl || '',
                animationsEnabled: fromAdmin.animationsEnabled !== false
            };
        }
        try {
            const raw = localStorage.getItem(LOGIN_BG_STORAGE_KEY);
            if (raw) {
                const p = JSON.parse(raw);
                if (p && typeof p === 'object') {
                    return {
                        presetId: p.presetId || 'sekolah-hangat',
                        customImageDataUrl: p.customImageDataUrl || '',
                        animationsEnabled: p.animationsEnabled !== false
                    };
                }
            }
        } catch (e) {}
        return { presetId: 'sekolah-hangat', customImageDataUrl: '', animationsEnabled: true };
    }

    function persistLoginBgConfig(cfg) {
        const clean = {
            presetId: cfg.presetId || 'sekolah-hangat',
            customImageDataUrl: cfg.customImageDataUrl || '',
            animationsEnabled: cfg.animationsEnabled !== false
        };
        if (typeof adminData !== 'undefined' && adminData) {
            adminData.loginBgConfig = clean;
        }
        try { localStorage.setItem(LOGIN_BG_STORAGE_KEY, JSON.stringify(clean)); } catch (e) {}
        if (typeof saveTeacherState === 'function') saveTeacherState(true);
    }

    function applyLoginBackgroundTheme() {
        const cfg = getLoginBgConfig();
        const preset = LOGIN_BG_PRESETS.find(p => p.id === cfg.presetId) || LOGIN_BG_PRESETS[0];
        const overlay = document.getElementById('loginScreenOverlay');
        const customLayer = document.getElementById('loginBgCustomImgLayer');
        const gridLayer = document.getElementById('loginBgGridLayer');
        const decorLayer = document.getElementById('loginAnimatedDecorLayer');

        if (overlay) {
            overlay.style.background = preset.css;
            overlay.classList.toggle('login-decor-paused', !cfg.animationsEnabled);
        }
        if (customLayer) {
            if (cfg.customImageDataUrl) {
                customLayer.style.backgroundImage = `linear-gradient(rgba(11, 20, 55, 0.35), rgba(11, 20, 55, 0.45)), url("${cfg.customImageDataUrl}")`;
                customLayer.style.opacity = '1';
            } else {
                customLayer.style.backgroundImage = '';
                customLayer.style.opacity = '0';
            }
        }
        if (gridLayer) {
            gridLayer.style.opacity = cfg.customImageDataUrl ? '0.25' : (preset.gridOpacity || '1');
        }
        if (decorLayer) {
            decorLayer.style.display = cfg.animationsEnabled ? '' : 'none';
        }
    }

    function renderAdminLoginBgSettings() {
        const cfg = getLoginBgConfig();
        const preset = LOGIN_BG_PRESETS.find(p => p.id === cfg.presetId) || LOGIN_BG_PRESETS[0];
        const previewBox = document.getElementById('admLoginBgPreviewBox');
        const previewImg = document.getElementById('admLoginBgPreviewCustomImg');
        const activeLbl = document.getElementById('admLoginBgActiveLabel');
        const animToggle = document.getElementById('admLoginAnimToggle');
        const grid = document.getElementById('admLoginBgPresetGrid');

        if (previewBox) previewBox.style.background = preset.css;
        if (previewImg) {
            if (cfg.customImageDataUrl) {
                previewImg.style.backgroundImage = `linear-gradient(rgba(11,20,55,0.3), rgba(11,20,55,0.4)), url("${cfg.customImageDataUrl}")`;
                previewImg.style.opacity = '1';
            } else {
                previewImg.style.backgroundImage = '';
                previewImg.style.opacity = '0';
            }
        }
        if (activeLbl) {
            activeLbl.textContent = cfg.customImageDataUrl
                ? 'Foto Kustom Sekolah Aktif'
                : `Tema: ${preset.label}`;
        }
        if (animToggle) animToggle.checked = cfg.animationsEnabled !== false;

        if (grid) {
            grid.innerHTML = LOGIN_BG_PRESETS.map(p => {
                const isActive = !cfg.customImageDataUrl && cfg.presetId === p.id;
                return `
                    <button type="button" onclick="setAdminLoginBgPreset('${p.id}')" class="p-3 rounded-xl border-2 ${isActive ? 'border-blue-600 bg-blue-50/70' : 'border-slate-200 bg-white hover:border-slate-300'} text-left flex items-center gap-3 transition cursor-pointer">
                        <span class="w-11 h-11 rounded-xl shrink-0 border border-white/60 shadow-xs" style="background: ${p.css};"></span>
                        <div class="min-w-0 flex-1">
                            <div class="flex items-center justify-between gap-1">
                                <p class="font-extrabold text-slate-900 truncate">${p.label}</p>
                                ${isActive ? '<span class="px-1.5 py-0.5 rounded bg-blue-600 text-white text-[9px] font-black shrink-0">AKTIF</span>' : ''}
                            </div>
                            <p class="text-[10.5px] text-slate-500 line-clamp-2 mt-0.5">${p.desc}</p>
                        </div>
                    </button>
                `;
            }).join('');
        }
    }

    function setAdminLoginBgPreset(presetId) {
        const cfg = getLoginBgConfig();
        cfg.presetId = presetId;
        cfg.customImageDataUrl = '';
        persistLoginBgConfig(cfg);
        applyLoginBackgroundTheme();
        renderAdminLoginBgSettings();
        const preset = LOGIN_BG_PRESETS.find(p => p.id === presetId);
        showToast(`Background halaman login diubah ke "${preset ? preset.label : presetId}".`);
    }

    function toggleAdminLoginBgAnimations(enabled) {
        const cfg = getLoginBgConfig();
        cfg.animationsEnabled = Boolean(enabled);
        persistLoginBgConfig(cfg);
        applyLoginBackgroundTheme();
        showToast(enabled ? 'Animasi ikon guru di halaman login diaktifkan.' : 'Animasi ikon halaman login dimatikan.');
    }

    function handleAdminLoginBgUpload(event) {
        const file = event.target && event.target.files && event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(ev) {
            const img = new Image();
            img.onload = function() {
                try {
                    const maxW = 1280;
                    const maxH = 720;
                    let w = img.width;
                    let h = img.height;
                    const ratio = Math.min(maxW / w, maxH / h, 1);
                    w = Math.round(w * ratio);
                    h = Math.round(h * ratio);
                    const canvas = document.createElement('canvas');
                    canvas.width = w;
                    canvas.height = h;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, w, h);
                    const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.78);
                    const cfg = getLoginBgConfig();
                    cfg.customImageDataUrl = compressedDataUrl;
                    persistLoginBgConfig(cfg);
                    applyLoginBackgroundTheme();
                    renderAdminLoginBgSettings();
                    showToast('Foto background halaman login berhasil dipasang & disimpan!');
                } catch (err) {
                    showToast('Gagal memproses gambar background.');
                }
            };
            img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
    }

    function resetAdminLoginBgToDefault() {
        const cfg = { presetId: 'sekolah-hangat', customImageDataUrl: '', animationsEnabled: true };
        const fileInp = document.getElementById('admLoginBgFileInput');
        if (fileInp) fileInp.value = '';
        persistLoginBgConfig(cfg);
        applyLoginBackgroundTheme();
        renderAdminLoginBgSettings();
        showToast('Background halaman login dikembalikan ke tema Senja Sekolah Hangat.');
    }

    function previewLoginScreenFromAdmin() {
        applyLoginBackgroundTheme();
        const overlay = document.getElementById('loginScreenOverlay');
        const bar = document.getElementById('adminLoginBgPreviewBar');
        if (overlay) overlay.classList.remove('hidden');
        if (bar) bar.classList.remove('hidden');
    }

    function closeAdminLoginPreview() {
        const bar = document.getElementById('adminLoginBgPreviewBar');
        if (bar) bar.classList.add('hidden');
        if (currentUser) {
            const overlay = document.getElementById('loginScreenOverlay');
            if (overlay) overlay.classList.add('hidden');
        }
    }

    window.onload = function() {
        loadRuntimeErrorLogs();
        applyCloudPairingFromUrlParams();
        loadTeacherAccounts();
        loadTeacherState();
        applyLoginBackgroundTheme();
        registerOfflineServiceWorker();
        updateMobileInstallButtonVisibility();
        updateAndroidApkDownloadButtons();
        if (savedDocuments.length > 0 && savedDocuments[0].id === 'doc-1' && savedDocuments[0].type !== 'MODUL_AJAR_DEEP_LEARNING_V2') {
            savedDocuments[0] = {
                id: 'doc-1',
                type: 'MODUL_AJAR_DEEP_LEARNING_V2',
                title: 'Modul Ajar Deep Learning: Kombinasi Gerak Dasar Permainan Kasti (SD / Kelas 4 / Fase B)',
                faseKelas: 'SD / Kelas 4 / Fase B',
                subject: teacherProfile.shortSubject || 'PJOK',
                createdAt: new Date().toLocaleDateString('id-ID'),
                contentHtml: buildDeepLearningModulAjarHtml({
                    teacherName: teacherProfile.teacherName,
                    teacherNip: teacherProfile.teacherNip,
                    schoolName: teacherProfile.schoolName,
                    principalName: teacherProfile.principalName,
                    principalNip: teacherProfile.principalNip,
                    academicYear: teacherProfile.academicYear,
                    subject: teacherProfile.shortSubject || 'PJOK',
                    jenjangKelasFase: 'SD / Kelas 4 / Fase B',
                    kelasNum: '4',
                    topic: 'Kombinasi Gerak Dasar Lokomotor, Non-Lokomotor, dan Manipulatif dalam Permainan Bola Kasti',
                    contextReal: 'Pemanfaatan halaman sekolah & alat bola modifikasi aman untuk melatih ketangkasan, kerja sama tim, dan kebugaran',
                    duration: '2 Pertemuan x 2 JP (@35 Menit)',
                    model: 'Problem-Based Learning (PBL)',
                    selectedDimCodes: ['1', '3', '5', '6', '7'],
                    customNote: '',
                    cpText: cpDefaultTemplates['Fase B (Kelas 3–4)'],
                    kktp: Number(teacherProfile.kktp) || 75,
                    aiCustomSynthesis: null
                })
            };
            if (_hadLocalStateOnBoot) saveTeacherState(true);
        }

        // Cek sesi login terakhir (sessionStorage sementara atau localStorage jika 'Tetap masuk' dicentang)
        let savedSessionUser = null;
        let savedRememberUser = null;
        try {
            savedSessionUser = sessionStorage.getItem(SESSION_KEY);
            savedRememberUser = localStorage.getItem(SESSION_KEY);
        } catch (e) {}
        const activeSavedUsername = savedSessionUser || savedRememberUser;
        const savedAcc = activeSavedUsername ? teacherAccounts.find(a => a.username === activeSavedUsername) : null;
        if (savedAcc) {
            loginAsAccount(savedAcc, Boolean(savedRememberUser || !savedSessionUser), { restoreLastRoute: true, fromUserAction: false });
        } else {
            applySidebarVisibilityState();
            renderAll();
            initTeacherAiChat();
            document.getElementById('loginScreenOverlay').classList.remove('hidden');
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }

        // Jalankan sinkronisasi IndexedDB, Google Apps Script Cloud & Self-Test Otomatis Lapis 2
        hydrateFromIndexedDbIfNewer();
        hydrateFromAppsScriptCloudIfAvailable();
        setTimeout(() => runAppAutomatedSelfTests(true), 250);
    };
