/**
 * Jembatan Library Eksternal Anti-Lag:
 * 1. Lucide Icons: dibundel lokal + batching per-microtask agar tidak memindai DOM berulang kali.
 * 2. QRCode: dibundel lokal + cache canvas per payload siswa agar scan absensi tidak me-render ulang semua kartu QR.
 * 3. ExcelJS, SheetJS (XLSX), JSZip, Html5Qrcode: di-lazy-load dengan dynamic import() hanya saat dipakai.
 */

import { createIcons as rawLucideCreateIcons, icons as lucideIconsMap } from 'lucide';
import QRCodeLib from 'qrcode';

let _lucideScheduled = false;
let _pendingLucideOpts = null;

function runLucideCreateIcons(opts) {
    try {
        rawLucideCreateIcons({
            icons: lucideIconsMap,
            ...(opts || {})
        });
    } catch (err) {
        console.warn('[SI-GURU Icons] Gagal merender ikon Lucide:', err);
    }
}

export function installLucideBridge() {
    if (typeof window === 'undefined') return;
    window.lucide = {
        icons: lucideIconsMap,
        createIcons(opts) {
            // Jika ada pemanggilan spesifik node/root tertentu, langsung proses tanpa antre
            if (opts && (opts.root || opts.nodes)) {
                runLucideCreateIcons(opts);
                return;
            }
            _pendingLucideOpts = opts || null;
            if (_lucideScheduled) return;
            _lucideScheduled = true;
            queueMicrotask(() => {
                _lucideScheduled = false;
                const currentOpts = _pendingLucideOpts;
                _pendingLucideOpts = null;
                runLucideCreateIcons(currentOpts);
            });
        }
    };
}

// Cache canvas QRCode agar scan berulang tidak membuat CPU bekerja ulang untuk siswa yang sama
const _qrCanvasCache = new Map();
const MAX_QR_CACHE = 400;

function mapCorrectLevel(level) {
    if (level === 1 || level === 'L') return 'L';
    if (level === 3 || level === 'Q') return 'Q';
    if (level === 2 || level === 'H') return 'H';
    return 'M';
}

export function installQRCodeCompat() {
    if (typeof window === 'undefined') return;

    class QRCodeCompat {
        constructor(elOrId, optionsOrText) {
            const container = typeof elOrId === 'string' ? document.getElementById(elOrId) : elOrId;
            if (!container) return;

            const opts = typeof optionsOrText === 'string' ? { text: optionsOrText } : (optionsOrText || {});
            this._container = container;
            this._opts = {
                text: String(opts.text || ''),
                width: Number(opts.width) || 160,
                height: Number(opts.height) || Number(opts.width) || 160,
                colorDark: opts.colorDark || '#0f172a',
                colorLight: opts.colorLight || '#ffffff',
                correctLevel: mapCorrectLevel(opts.correctLevel)
            };

            this.makeCode(this._opts.text);
        }

        clear() {
            if (this._container) this._container.innerHTML = '';
        }

        makeCode(text) {
            if (!this._container) return;
            const payload = String(text || '');
            const { width, height, colorDark, colorLight, correctLevel } = this._opts;
            const cacheKey = `${payload}|${width}|${height}|${colorDark}|${colorLight}|${correctLevel}`;

            this._container.innerHTML = '';
            const targetCanvas = document.createElement('canvas');
            targetCanvas.width = width;
            targetCanvas.height = height;
            targetCanvas.style.width = `${width}px`;
            targetCanvas.style.height = `${height}px`;
            this._container.appendChild(targetCanvas);

            const cached = _qrCanvasCache.get(cacheKey);
            if (cached) {
                const ctx = targetCanvas.getContext('2d');
                if (ctx) ctx.drawImage(cached, 0, 0, width, height);
                return;
            }

            QRCodeLib.toCanvas(
                targetCanvas,
                payload,
                {
                    width,
                    margin: 1,
                    errorCorrectionLevel: correctLevel,
                    color: {
                        dark: colorDark,
                        light: colorLight
                    }
                },
                (err) => {
                    if (err) return;
                    if (_qrCanvasCache.size >= MAX_QR_CACHE) {
                        const firstKey = _qrCanvasCache.keys().next().value;
                        if (firstKey) _qrCanvasCache.delete(firstKey);
                    }
                    const snapshot = document.createElement('canvas');
                    snapshot.width = targetCanvas.width;
                    snapshot.height = targetCanvas.height;
                    const sCtx = snapshot.getContext('2d');
                    if (sCtx) sCtx.drawImage(targetCanvas, 0, 0);
                    _qrCanvasCache.set(cacheKey, snapshot);
                }
            );
        }
    }

    QRCodeCompat.CorrectLevel = { L: 1, M: 0, Q: 3, H: 2 };
    window.QRCode = QRCodeCompat;
}

const _vendorPromises = new Map();

function notifyLoadingVendor(label) {
    if (typeof window.showToast === 'function' && label) {
        window.showToast(label);
    }
}

export function ensureXLSX(silent = false) {
    if (typeof window.XLSX !== 'undefined' && window.XLSX?.utils) {
        globalThis.XLSX = window.XLSX;
        return Promise.resolve(window.XLSX);
    }
    if (_vendorPromises.has('XLSX')) return _vendorPromises.get('XLSX');
    if (!silent) notifyLoadingVendor('Memuat modul Excel (.xlsx)...');

    const p = import('xlsx')
        .then((mod) => {
            const lib =
                (mod?.utils && mod) ||
                (mod?.default?.utils && mod.default) ||
                (typeof window !== 'undefined' && window.XLSX?.utils && window.XLSX) ||
                (typeof globalThis !== 'undefined' && globalThis.XLSX?.utils && globalThis.XLSX) ||
                null;
            if (!lib || !lib.utils) {
                throw new Error('Modul SheetJS (XLSX) tidak memiliki API utils.');
            }
            window.XLSX = lib;
            globalThis.XLSX = lib;
            return lib;
        })
        .catch((err) => {
            _vendorPromises.delete('XLSX');
            throw err;
        });

    _vendorPromises.set('XLSX', p);
    return p;
}

export function ensureExcelJS(silent = false) {
    if (typeof window.ExcelJS !== 'undefined' && window.ExcelJS?.Workbook) {
        globalThis.ExcelJS = window.ExcelJS;
        return Promise.resolve(window.ExcelJS);
    }
    if (_vendorPromises.has('ExcelJS')) return _vendorPromises.get('ExcelJS');
    if (!silent) notifyLoadingVendor('Memuat generator Excel berformat lengkap...');

    const p = import('exceljs/dist/exceljs.min.js')
        .then((mod) => {
            const lib =
                (mod?.Workbook && mod) ||
                (mod?.default?.Workbook && mod.default) ||
                (typeof window !== 'undefined' && window.ExcelJS?.Workbook && window.ExcelJS) ||
                (typeof globalThis !== 'undefined' && globalThis.ExcelJS?.Workbook && globalThis.ExcelJS) ||
                null;
            if (!lib || !lib.Workbook) {
                throw new Error('Modul ExcelJS browser bundle gagal menginisialisasi Workbook.');
            }
            window.ExcelJS = lib;
            globalThis.ExcelJS = lib;
            return lib;
        })
        .catch((err) => {
            _vendorPromises.delete('ExcelJS');
            throw err;
        });

    _vendorPromises.set('ExcelJS', p);
    return p;
}

export async function ensureExcelReady(silent = false) {
    const [excelJsRes, xlsxRes] = await Promise.allSettled([
        ensureExcelJS(true),
        ensureXLSX(silent)
    ]);

    const hasExcelJs = excelJsRes.status === 'fulfilled' && Boolean(window.ExcelJS?.Workbook);
    const hasXlsx = xlsxRes.status === 'fulfilled' && Boolean(window.XLSX?.utils);

    if (!hasExcelJs && !hasXlsx) {
        const reason =
            (xlsxRes.status === 'rejected' && xlsxRes.reason?.message) ||
            (excelJsRes.status === 'rejected' && excelJsRes.reason?.message) ||
            'Library Excel gagal dimuat.';
        throw new Error(reason);
    }

    return {
        ExcelJS: hasExcelJs ? window.ExcelJS : null,
        XLSX: hasXlsx ? window.XLSX : null
    };
}

export function ensureJSZip(silent = false) {
    if (typeof window.JSZip !== 'undefined') return Promise.resolve(window.JSZip);
    if (_vendorPromises.has('JSZip')) return _vendorPromises.get('JSZip');
    if (!silent) notifyLoadingVendor('Memuat modul arsip ZIP...');

    const p = import('jszip')
        .then((mod) => {
            const lib = mod?.default || mod;
            window.JSZip = lib;
            return lib;
        })
        .catch((err) => {
            _vendorPromises.delete('JSZip');
            throw err;
        });

    _vendorPromises.set('JSZip', p);
    return p;
}

export function ensureHtml5Qrcode(silent = false) {
    if (typeof window.Html5Qrcode !== 'undefined') return Promise.resolve(window.Html5Qrcode);
    if (_vendorPromises.has('Html5Qrcode')) return _vendorPromises.get('Html5Qrcode');
    if (!silent) notifyLoadingVendor('Menyiapkan modul kamera pemindai QR...');

    const p = import('html5-qrcode')
        .then((mod) => {
            const lib = mod?.Html5Qrcode || mod?.default?.Html5Qrcode || mod?.default;
            if (lib) window.Html5Qrcode = lib;
            if (mod?.Html5QrcodeSupportedFormats) {
                window.Html5QrcodeSupportedFormats = mod.Html5QrcodeSupportedFormats;
            }
            return lib;
        })
        .catch((err) => {
            _vendorPromises.delete('Html5Qrcode');
            throw err;
        });

    _vendorPromises.set('Html5Qrcode', p);
    return p;
}
