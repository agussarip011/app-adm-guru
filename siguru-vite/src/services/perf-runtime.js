/**
 * Lapisan Optimasi Anti-Lag Runtime:
 * 1. Menjamin library berat (ExcelJS, XLSX, JSZip, Html5Qrcode) otomatis di-lazy-load sebelum fungsi fitur dipanggil.
 * 2. Pre-warm library di latar belakang (requestIdleCallback) atau saat membuka tab/modal terkait agar terasa instan.
 * 3. Memasang debounce 180ms pada pencarian real-time (Klaper & Header V35) agar tidak memblokir input ketikan.
 * 4. Memasang memoization cache untuk kalkulasi nilai akhir siswa (`calcStudentFinalScore`) agar Dashboard tidak menghitung ulang 3x per render.
 */

import { debounce, runWhenIdle } from '../utils/debounce.js';
import {
    ensureExcelJS,
    ensureExcelReady,
    ensureXLSX,
    ensureJSZip,
    ensureHtml5Qrcode
} from '../utils/lazy-vendors.js';
import { SiGuruMediaBlobStore } from './media-blob-store.js';

function wrapWithLazyVendor(fnName, loader) {
    const original = window[fnName];
    if (typeof original !== 'function' || original.__siguruLazyWrapped) return;

    const wrapped = async function (...args) {
        try {
            await loader();
        } catch (err) {
            console.error(`[SI-GURU Vendor] Gagal memuat modul untuk ${fnName}:`, err);
            if (typeof window.showToast === 'function') {
                window.showToast('Gagal memuat modul pendukung: ' + (err?.message || 'Periksa koneksi atau refresh halaman.'));
            }
            return undefined;
        }
        return original.apply(this, args);
    };
    wrapped.__siguruLazyWrapped = true;
    window[fnName] = wrapped;
}

function wrapSyncFileEventHandlerWithLazyXlsx(fnName) {
    const original = window[fnName];
    if (typeof original !== 'function' || original.__siguruLazyWrapped) return;

    const wrapped = async function (event, ...rest) {
        if (typeof window.XLSX !== 'undefined') {
            return original.call(this, event, ...rest);
        }
        // Snapshot input & file sebelum await karena browser bisa membersihkan event target setelah handler sinkron selesai
        const inputEl = event?.target;
        const files = inputEl?.files ? Array.from(inputEl.files) : null;
        await ensureXLSX();
        const syntheticEvent = files ? { ...event, target: inputEl, currentTarget: event.currentTarget } : event;
        return original.call(this, syntheticEvent, ...rest);
    };
    wrapped.__siguruLazyWrapped = true;
    window[fnName] = wrapped;
}

function installScoreMemoization() {
    const origCalc = window.calcStudentFinalScore;
    if (typeof origCalc !== 'function' || origCalc.__siguruMemoized) return;

    let scoreCache = new Map();
    const invalidateCache = () => {
        scoreCache.clear();
    };

    const memoized = function (student, subjectName, cls) {
        if (!student || !student.id) return origCalc.call(this, student, subjectName, cls);
        const subj = subjectName || '';
        const kls = cls || '';
        const key = `${student.id}|${subj}|${kls}`;
        if (scoreCache.has(key)) return scoreCache.get(key);
        const val = origCalc.call(this, student, subjectName, cls);
        if (scoreCache.size > 2000) scoreCache.clear();
        scoreCache.set(key, val);
        return val;
    };
    memoized.__siguruMemoized = true;
    window.calcStudentFinalScore = memoized;

    for (const mutatorName of ['saveTeacherState', 'flushTeacherStateNow', 'renderAll', 'swapStudentScoresForSemester', 'selectActiveSemesterMode']) {
        const origMut = window[mutatorName];
        if (typeof origMut === 'function' && !origMut.__siguruCacheInvalidator) {
            const wrappedMut = function (...args) {
                invalidateCache();
                return origMut.apply(this, args);
            };
            wrappedMut.__siguruCacheInvalidator = true;
            window[mutatorName] = wrappedMut;
        }
    }
}

function installDebouncedInputs() {
    const debouncedTargets = [
        { name: 'handleKlaperSearchInput', wait: 180 },
        { name: 'handleV35HeaderSearch', wait: 180 }
    ];

    for (const { name, wait } of debouncedTargets) {
        const orig = window[name];
        if (typeof orig !== 'function' || orig.__siguruDebounced) continue;
        const debouncedFn = debounce(function (ctx, args) {
            orig.apply(ctx, args);
        }, wait);
        const wrapper = function (...args) {
            debouncedFn(this, args);
        };
        wrapper.__siguruDebounced = true;
        window[name] = wrapper;
    }
}

function installPreWarmHooks() {
    // Saat user membuka modal impor Excel atau tab Absensi QR, siapkan library-nya sebelum tombol proses diklik
    for (const modalFn of ['openImportExcelStudentModal', 'openBiBioImportModal', 'openBiGradeImportModal']) {
        const orig = window[modalFn];
        if (typeof orig === 'function' && !orig.__siguruPrewarmed) {
            const wrapped = function (...args) {
                ensureXLSX(true).catch(() => {});
                return orig.apply(this, args);
            };
            wrapped.__siguruPrewarmed = true;
            window[modalFn] = wrapped;
        }
    }

    const origSwitchTab = window.switchTab;
    if (typeof origSwitchTab === 'function' && !origSwitchTab.__siguruPrewarmed) {
        const wrappedSwitch = function (tabName, ...rest) {
            if (tabName === 'absensi') {
                ensureHtml5Qrcode(true).catch(() => {});
            } else if (tabName === 'klaper' || tabName === 'buku-induk' || tabName === 'nilai' || tabName === 'rapat') {
                runWhenIdle(() => {
                    ensureExcelJS(true).catch(() => {});
                });
            }
            return origSwitchTab.call(this, tabName, ...rest);
        };
        wrappedSwitch.__siguruPrewarmed = true;
        window.switchTab = wrappedSwitch;
    }
}

export function installAntiLagOptimizations() {
    if (typeof window === 'undefined') return;

    window.SiGuruMediaBlobStore = SiGuruMediaBlobStore;

    // 1. Pembungkus Lazy-Load untuk ExcelJS & SheetJS (XLSX) — aman terhadap fallback
    const excelHandlers = [
        'exportAoAToExcel',
        'exportRapatToExcel',
        'exportKontrolKlaperExcel',
        'exportKlaperToExcel',
        'exportKontrolBukuIndukExcel',
        'downloadStudentImportTemplate',
        'exportStudentsExcel',
        'exportAttendanceToExcel',
        'exportGradesToExcel',
        'exportGradesToCsv',
        'exportAdminComplianceCsv',
        'downloadBiPhotoNamingGuideExcel',
        'downloadBiBioTemplateExcel',
        'downloadBiGradeTemplateExcel'
    ];
    for (const fn of excelHandlers) {
        wrapWithLazyVendor(fn, () => ensureExcelReady());
    }
    for (const fn of ['handleImportExcelFileSelect', 'handleAdmDapoPdFileSelect', 'handleBiBioExcelFile', 'handleBiGradeExcelFile']) {
        wrapSyncFileEventHandlerWithLazyXlsx(fn);
    }

    // 2. Pembungkus Lazy-Load untuk JSZip
    wrapWithLazyVendor('handleBiBulkPhotoFiles', () => ensureJSZip());
    wrapWithLazyVendor('downloadFullAppArchiveZip', () => ensureJSZip());

    // 3. Pembungkus Lazy-Load untuk Html5Qrcode Scanner
    for (const fn of ['populateQrCameraDropdown', 'startHtml5QrWithFallback', 'startCameraScanner']) {
        wrapWithLazyVendor(fn, () => ensureHtml5Qrcode());
    }

    // 4. Optimasi runtime tambahan (Debounce + Memoize + Pre-warm + Storage Health log)
    installScoreMemoization();
    installDebouncedInputs();
    installPreWarmHooks();

    runWhenIdle(() => {
        ensureXLSX(true).catch(() => {});
    }, 1500);

    runWhenIdle(() => {
        const usedKb = Math.round(SiGuruMediaBlobStore.estimateLocalStorageUsageBytes() / 1024);
        if (usedKb > 3500) {
            console.info(`[SI-GURU Perf] Penggunaan localStorage saat ini ~${usedKb} KB (mendekati batas browser ~5 MB). Disarankan rutin backup.`);
        }
    }, 2500);
}
