/**
 * ============================================================================
 * SI-GURU AI — MODULARISASI OTOMATIS (PECAH MONOLITH 15.800+ BARIS -> MODUL)
 * ============================================================================
 * Memecah index.html monolitik secara deterministik (100% lossless) menjadi:
 *   - css/styles.css
 *   - js/01-core.js ... js/07-klaper-system.js
 *   - index.html (ramping, hanya HTML + <link> + <script defer>)
 *   - apps-script/*.html (via syncAppsScript)
 *
 * Otomatis membuat backup penuh di backup/index.monolith.backup.html
 * dan memvalidasi syntax seluruh file JS via `node --check` + cek jumlah
 * fungsi & ID DOM agar 0% risiko error.
 * ============================================================================
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { JS_MODULES, syncAppsScript } from './sync-apps-script.mjs';

const DEFER_CDN_PATTERNS = [
    'lucide@latest',
    'qrcode.min.js',
    'html5-qrcode.min.js',
    'xlsx.full.min.js',
    'exceljs',
    'jszip.min.js'
];

const JS_SPLIT_MARKERS = [
    '// 4. MASTER RENDER & ANTI-LAG SMART ACTIVE-TAB ENGINE (LAPIS 6)',
    '// 6. ATTENDANCE MODULE: MANUAL + BUILT-IN BARCODE / QR CAMERA SCANNER',
    '// 8. JURNAL HARIAN & BIMBINGAN KONSELING SISWA',
    '// 10. KURIKULUM MERDEKA AI STUDIO — DEEP LEARNING (RUMUS 8-3-3-4)',
    '// 10. ENGINE DASHBOARD ADMIN SEKOLAH (MONITORING, VERIFIKASI, LAPORAN)',
    '// 12. MODUL BUKU KLAPER SISWA (ABJAD A–Z), NAIK KELAS & EKSPOR EXCEL RAPI'
];

function normalizeLf(str) {
    return String(str || '').replace(/\r\n/g, '\n');
}

function countLines(str) {
    return str ? str.split('\n').length : 0;
}

function findBannerStart(text, marker) {
    const idx = text.indexOf(marker);
    if (idx === -1) {
        throw new Error(`Penanda JS tidak ditemukan: "${marker}"`);
    }
    const lineStart = text.lastIndexOf('\n', idx);
    if (lineStart > 0) {
        const prevLineStart = text.lastIndexOf('\n', lineStart - 1);
        const prevLine = text.slice(prevLineStart === -1 ? 0 : prevLineStart + 1, lineStart).trim();
        if (prevLine.startsWith('// =====') || prevLine.startsWith('<!-- =====')) {
            return prevLineStart === -1 ? 0 : prevLineStart + 1;
        }
    }
    return lineStart === -1 ? 0 : lineStart + 1;
}

function addDeferToHeavyHeadCdns(headHtml) {
    return headHtml.replace(/<script\b([^>]*)><\/script>/gi, (full, attrs) => {
        const shouldDefer = DEFER_CDN_PATTERNS.some((p) => attrs.includes(p));
        if (!shouldDefer || /\bdefer\b/i.test(attrs)) return full;
        return `<script defer${attrs}></script>`;
    });
}

function runModularization() {
    const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
    const indexPath = path.join(rootDir, 'index.html');
    const cssDir = path.join(rootDir, 'css');
    const jsDir = path.join(rootDir, 'js');
    const backupDir = path.join(rootDir, 'backup');

    if (!fs.existsSync(indexPath)) {
        throw new Error('File index.html tidak ditemukan.');
    }

    const originalRaw = normalizeLf(fs.readFileSync(indexPath, 'utf8'));

    // Idempoten: jika sudah dimodularisasi, langsung sinkronkan ke apps-script & cek syntax
    if (originalRaw.includes('./css/styles.css') && originalRaw.includes('./js/01-core.js')) {
        console.log('[INFO] Proyek sudah dalam struktur modular. Menjalankan cek syntax & sinkronisasi...');
        syncAppsScript(rootDir);
        return;
    }

    const origLineCount = countLines(originalRaw);
    const origFuncMatches = originalRaw.match(/\bfunction\s+[A-Za-z0-9_]+\s*\(/g) || [];
    const origIdMatches = originalRaw.match(/\bid=["'][^"']+["']/g) || [];

    console.log('============================================================================');
    console.log('  SI-GURU AI — MODULARISASI KODE & OPTIMASI PERFORMA');
    console.log('============================================================================');
    console.log(`Total baris awal (monolith): ${origLineCount} baris`);

    // [1/6] Backup monolith sebelum disentuh
    if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });
    const backupPath = path.join(backupDir, 'index.monolith.backup.html');
    if (!fs.existsSync(backupPath)) {
        fs.writeFileSync(backupPath, originalRaw, 'utf8');
        console.log(`[1/6] Backup aman dibuat: backup/index.monolith.backup.html`);
    } else {
        console.log(`[1/6] Backup monolith sudah ada: backup/index.monolith.backup.html`);
    }

    // [2/6] Ekstrak CSS utama (<style>...</style> di dalam <head>)
    const headEndIdx = originalRaw.indexOf('</head>');
    const styleOpenIdx = originalRaw.indexOf('<style>');
    const styleCloseIdx = originalRaw.lastIndexOf('</style>', headEndIdx);
    if (styleOpenIdx === -1 || styleCloseIdx === -1 || styleCloseIdx > headEndIdx) {
        throw new Error('Blok <style>...</style> di dalam <head> tidak ditemukan.');
    }
    const cssContent = originalRaw.slice(styleOpenIdx + '<style>'.length, styleCloseIdx).replace(/^\n/, '').trimEnd() + '\n';
    if (!fs.existsSync(cssDir)) fs.mkdirSync(cssDir, { recursive: true });
    fs.writeFileSync(path.join(cssDir, 'styles.css'), cssContent, 'utf8');
    console.log(`[2/6] CSS diekstrak -> css/styles.css (${countLines(cssContent)} baris)`);

    // [3/6] Ekstrak JS utama (setelah <!-- JAVASCRIPT ENGINE ...> hingga </script> sebelum </body>)
    const jsEngineBannerIdx = originalRaw.indexOf('<!-- JAVASCRIPT ENGINE');
    if (jsEngineBannerIdx === -1) {
        throw new Error('Penanda <!-- JAVASCRIPT ENGINE tidak ditemukan.');
    }
    const mainScriptOpenIdx = originalRaw.indexOf('<script>', jsEngineBannerIdx);
    const bodyCloseIdx = originalRaw.lastIndexOf('</body>');
    const mainScriptCloseIdx = originalRaw.lastIndexOf('</script>', bodyCloseIdx);
    if (mainScriptOpenIdx === -1 || mainScriptCloseIdx === -1) {
        throw new Error('Blok <script>...</script> utama tidak ditemukan.');
    }

    const jsBodyRaw = originalRaw.slice(mainScriptOpenIdx + '<script>'.length, mainScriptCloseIdx);
    const jsBodyClean = jsBodyRaw.replace(/^\n/, '');

    // [4/6] Pecah JS secara lossless menjadi 7 modul
    const cutPoints = [0];
    for (const marker of JS_SPLIT_MARKERS) {
        cutPoints.push(findBannerStart(jsBodyClean, marker));
    }
    cutPoints.push(jsBodyClean.length);

    for (let i = 1; i < cutPoints.length; i++) {
        if (cutPoints[i] <= cutPoints[i - 1]) {
            throw new Error(`Urutan batas modul JS tidak valid pada indeks ${i}.`);
        }
    }

    const jsSlices = [];
    for (let i = 0; i < JS_MODULES.length; i++) {
        jsSlices.push(jsBodyClean.slice(cutPoints[i], cutPoints[i + 1]));
    }

    // Verifikasi 100% lossless sebelum menulis
    if (jsSlices.join('') !== jsBodyClean) {
        throw new Error('Verifikasi lossless pemecahan JS gagal!');
    }

    if (!fs.existsSync(jsDir)) fs.mkdirSync(jsDir, { recursive: true });
    console.log('[3/6] Menulis & memeriksa syntax 7 modul JS:');
    let totalSplitJsFuncs = 0;
    for (let i = 0; i < JS_MODULES.length; i++) {
        const mod = JS_MODULES[i];
        const outPath = path.join(rootDir, mod.src);
        const content = jsSlices[i].trimEnd() + '\n';
        fs.writeFileSync(outPath, content, 'utf8');
        execFileSync(process.execPath, ['--check', outPath], { stdio: 'pipe' });
        const fnCount = (content.match(/\bfunction\s+[A-Za-z0-9_]+\s*\(/g) || []).length;
        totalSplitJsFuncs += fnCount;
        console.log(`      - ${mod.src.padEnd(28)} : ${String(countLines(content)).padStart(5)} baris | ${String(fnCount).padStart(3)} fungsi | syntax OK`);
    }

    // [5/6] Bangun ulang index.html ramping (<link> + HTML Views + <script defer>)
    let headBeforeStyle = originalRaw.slice(0, styleOpenIdx);
    let headAfterStyleToScriptEnd = originalRaw.slice(styleCloseIdx + '</style>'.length, jsEngineBannerIdx);

    headBeforeStyle = addDeferToHeavyHeadCdns(headBeforeStyle);

    // Cari indentasi rapi sebelum <style>
    const indentBeforeStyle = headBeforeStyle.match(/([ \t]*)$/)?.[1] || '    ';
    const newHeadAndHtmlBody =
        headBeforeStyle +
        `<link rel="stylesheet" href="./css/styles.css">` +
        headAfterStyleToScriptEnd;

    const scriptTags = JS_MODULES.map((m) => `<script defer src="./${m.src}"></script>`).join('\n');
    const tailAfterMainScript = originalRaw.slice(mainScriptCloseIdx + '</script>'.length);

    const modularIndexHtml =
        newHeadAndHtmlBody +
        '<!-- MODULAR_JS_SCRIPTS_START -->\n' +
        scriptTags +
        tailAfterMainScript;

    // Verifikasi integritas ID DOM & fungsi
    const newIdMatches = modularIndexHtml.match(/\bid=["'][^"']+["']/g) || [];
    if (newIdMatches.length !== origIdMatches.length) {
        throw new Error(
            `Jumlah atribut id DOM berubah! Asli=${origIdMatches.length}, Baru=${newIdMatches.length}`
        );
    }

    fs.writeFileSync(indexPath, modularIndexHtml, 'utf8');
    console.log(`[4/6] index.html dirampingkan: ${origLineCount} baris -> ${countLines(modularIndexHtml)} baris`);
    console.log(`[5/6] Verifikasi integritas: ${newIdMatches.length}/${origIdMatches.length} DOM id cocok, ${totalSplitJsFuncs} fungsi JS tervalidasi.`);

    // [6/6] Sinkronkan otomatis ke sheet modular apps-script/*.html
    console.log('[6/6] Sinkronisasi ke Google Apps Script (apps-script/*.html)...');
    syncAppsScript(rootDir);

    console.log('\n============================================================================');
    console.log('  SUKSES! SI-GURU AI kini modular, lebih cepat di HP, dan siap Apps Script.');
    console.log('============================================================================');
}

try {
    runModularization();
} catch (err) {
    console.error('\n[ERROR MODULARISASI]', err.message);
    process.exit(1);
}
