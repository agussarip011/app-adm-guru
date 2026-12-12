/**
 * ============================================================================
 * SI-GURU AI — SINKRONISASI MODUL KE GOOGLE APPS SCRIPT + CEK SYNTAX JS
 * ============================================================================
 * Tugas skrip ini:
 * 1. Memvalidasi syntax seluruh file js/*.js menggunakan `node --check`.
 * 2. Membungkus css/styles.css -> apps-script/css_styles.html (<style>...</style>).
 * 3. Memecah HTML body dari index.html -> 3 sheet view di apps-script/.
 * 4. Membungkus js/01..07-*.js -> apps-script/js_01..07_*.html (<script>...</script>).
 * 5. Membangun ulang apps-script/index.html (~45 baris) memakai <?!= include(...); ?>.
 * ============================================================================
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const JS_MODULES = [
    { src: 'js/01-core.js', gas: 'js_01_core.html', includeName: 'js_01_core', label: 'Inti, DB, Auth & Navigasi' },
    { src: 'js/02-dashboard-siswa.js', gas: 'js_02_dashboard_siswa.html', includeName: 'js_02_dashboard_siswa', label: 'Dashboard V35 & Data Siswa' },
    { src: 'js/03-absensi-nilai.js', gas: 'js_03_absensi_nilai.html', includeName: 'js_03_absensi_nilai', label: 'Absensi QR & Daftar Nilai' },
    { src: 'js/04-administrasi.js', gas: 'js_04_administrasi.html', includeName: 'js_04_administrasi', label: 'Jurnal, Konseling, Jadwal, Rapat, Kaldik' },
    { src: 'js/05-kurikulum-ai.js', gas: 'js_05_kurikulum_ai.html', includeName: 'js_05_kurikulum_ai', label: 'Modul Ajar 8-3-3-4 & Chat Gemini' },
    { src: 'js/06-admin-profil.js', gas: 'js_06_admin_profil.html', includeName: 'js_06_admin_profil', label: 'Dashboard Admin & Profil Guru' },
    { src: 'js/07-klaper-system.js', gas: 'js_07_klaper_system.html', includeName: 'js_07_klaper_system', label: 'Buku Klaper A-Z, Alumni, PDF & Self-Test' }
];

const DEFER_CDN_PATTERNS = [
    'lucide@latest',
    'qrcode.min.js',
    'html5-qrcode.min.js',
    'xlsx.full.min.js',
    'exceljs',
    'jszip.min.js'
];

function normalizeLf(str) {
    return String(str || '').replace(/\r\n/g, '\n');
}

function countLines(str) {
    if (!str) return 0;
    return str.split('\n').length;
}

function findSectionBannerStart(text, marker) {
    const idx = text.indexOf(marker);
    if (idx === -1) {
        throw new Error(`Penanda HTML tidak ditemukan saat sinkronisasi: "${marker}"`);
    }
    const lineStart = text.lastIndexOf('\n', idx);
    if (lineStart > 0) {
        const prevLineStart = text.lastIndexOf('\n', lineStart - 1);
        const prevLine = text.slice(prevLineStart === -1 ? 0 : prevLineStart + 1, lineStart).trim();
        if (prevLine.startsWith('<!-- =====') || prevLine.startsWith('// =====')) {
            return prevLineStart === -1 ? 0 : prevLineStart + 1;
        }
    }
    return lineStart === -1 ? 0 : lineStart + 1;
}

function ensureDeferOnHeadScripts(headHtml) {
    return headHtml.replace(/<script\b([^>]*)><\/script>/gi, (full, attrs) => {
        const shouldDefer = DEFER_CDN_PATTERNS.some((p) => attrs.includes(p));
        if (!shouldDefer || /\bdefer\b/i.test(attrs)) return full;
        return `<script defer${attrs}></script>`;
    });
}

export function syncAppsScript(rootDir) {
    const gasDir = path.join(rootDir, 'apps-script');
    const indexPath = path.join(rootDir, 'index.html');
    const cssPath = path.join(rootDir, 'css', 'styles.css');

    if (!fs.existsSync(indexPath)) {
        throw new Error('File index.html utama tidak ditemukan.');
    }
    if (!fs.existsSync(cssPath)) {
        throw new Error('File css/styles.css tidak ditemukan. Jalankan MODULARISASI-SI-GURU.bat terlebih dahulu.');
    }
    if (!fs.existsSync(gasDir)) {
        fs.mkdirSync(gasDir, { recursive: true });
    }

    // 1. Validasi syntax seluruh modul JS dengan `node --check`
    console.log('[SYNC 1/4] Memeriksa syntax semua modul JavaScript (node --check)...');
    for (const mod of JS_MODULES) {
        const modPath = path.join(rootDir, mod.src);
        if (!fs.existsSync(modPath)) {
            throw new Error(`Modul tidak ditemukan: ${mod.src}`);
        }
        try {
            execFileSync(process.execPath, ['--check', modPath], { stdio: 'pipe' });
        } catch (err) {
            const stderr = err.stderr ? err.stderr.toString('utf8') : err.message;
            throw new Error(`Error syntax JS pada ${mod.src}:\n${stderr}`);
        }
    }
    console.log(`           OK! Semua ${JS_MODULES.length} file JS lulus pemeriksaan syntax.`);

    // 2. Sinkronkan CSS -> apps-script/css_styles.html
    const cssRaw = normalizeLf(fs.readFileSync(cssPath, 'utf8')).trim();
    const gasCss = `<style>\n${cssRaw}\n</style>\n`;
    fs.writeFileSync(path.join(gasDir, 'css_styles.html'), gasCss, 'utf8');

    // 3. Pecah <head> & <body> dari root index.html -> 3 view sheet
    const indexRaw = normalizeLf(fs.readFileSync(indexPath, 'utf8'));
    const headStartMatch = indexRaw.match(/<head\b[^>]*>/i);
    const headEndIdx = indexRaw.indexOf('</head>');
    const bodyStartMatch = indexRaw.match(/<body\b[^>]*>/i);
    const bodyEndIdx = indexRaw.lastIndexOf('</body>');

    if (!headStartMatch || headEndIdx === -1 || !bodyStartMatch || bodyEndIdx === -1) {
        throw new Error('Struktur <head> atau <body> di index.html tidak lengkap.');
    }

    const headInnerRaw = indexRaw.slice(headStartMatch.index + headStartMatch[0].length, headEndIdx);
    const headForGas = ensureDeferOnHeadScripts(
        headInnerRaw
            .replace(/<link\s+rel=["']stylesheet["']\s+href=["']\.\/css\/styles\.css["']\s*>/i, "<?!= include('css_styles'); ?>")
            .trim()
    );

    const bodyStartPos = bodyStartMatch.index + bodyStartMatch[0].length;
    const scriptsMarkerIdx = indexRaw.indexOf('<!-- MODULAR_JS_SCRIPTS_START -->');
    const bodyContentEnd = (scriptsMarkerIdx !== -1 && scriptsMarkerIdx < bodyEndIdx)
        ? scriptsMarkerIdx
        : bodyEndIdx;

    let bodyHtml = indexRaw.slice(bodyStartPos, bodyContentEnd);
    // Pastikan tag <script src="./js/..."> tidak ikut masuk ke sheet view HTML
    bodyHtml = bodyHtml.replace(/^\s*<script[^>]+src=["']\.\/js\/[^"']+["'][^>]*><\/script>\s*$/gm, '').trimEnd();

    const split1 = findSectionBannerStart(bodyHtml, '<!-- TAB 5: JURNAL HARIAN MENGAJAR');
    const split2 = findSectionBannerStart(bodyHtml, '<!-- ADMIN TAB 1: OVERVIEW DASHBOARD ADMIN');

    const view1 = bodyHtml.slice(0, split1).trimStart();
    const view2 = bodyHtml.slice(split1, split2);
    const view3 = bodyHtml.slice(split2);

    fs.writeFileSync(path.join(gasDir, 'view_shell_guru.html'), view1 + '\n', 'utf8');
    fs.writeFileSync(path.join(gasDir, 'view_guru_lanjutan.html'), view2 + '\n', 'utf8');
    fs.writeFileSync(path.join(gasDir, 'view_admin_modals.html'), view3 + '\n', 'utf8');

    // 4. Bungkus seluruh 7 modul JS -> apps-script/js_0X_*.html
    console.log('[SYNC 2/4] Menyusun sheet HTML & JS modular untuk Google Apps Script...');
    const summaryRows = [
        { file: 'apps-script/css_styles.html', lines: countLines(gasCss) },
        { file: 'apps-script/view_shell_guru.html', lines: countLines(view1) },
        { file: 'apps-script/view_guru_lanjutan.html', lines: countLines(view2) },
        { file: 'apps-script/view_admin_modals.html', lines: countLines(view3) }
    ];

    for (const mod of JS_MODULES) {
        const jsRaw = normalizeLf(fs.readFileSync(path.join(rootDir, mod.src), 'utf8')).trim();
        const wrapped = `<script>\n${jsRaw}\n</script>\n`;
        fs.writeFileSync(path.join(gasDir, mod.gas), wrapped, 'utf8');
        summaryRows.push({ file: `apps-script/${mod.gas}`, lines: countLines(wrapped) });
    }

    // 5. Bangun apps-script/index.html yang ramping memakai <?!= include(...); ?>
    const bodyTag = bodyStartMatch[0];
    const jsIncludes = JS_MODULES.map((m) => `    <?!= include('${m.includeName}'); ?>`).join('\n');
    const gasIndexHtml = [
        '<!DOCTYPE html>',
        '<html lang="id">',
        '<head>',
        headForGas.split('\n').map((l) => (l.trim() ? '    ' + l.trimStart() : '')).join('\n'),
        '</head>',
        bodyTag,
        "    <?!= include('view_shell_guru'); ?>",
        "    <?!= include('view_guru_lanjutan'); ?>",
        "    <?!= include('view_admin_modals'); ?>",
        '',
        '    <!-- MODULAR JS ENGINES (01-07) -->',
        jsIncludes,
        '</body>',
        '</html>',
        ''
    ].join('\n');

    fs.writeFileSync(path.join(gasDir, 'index.html'), gasIndexHtml, 'utf8');
    summaryRows.unshift({ file: 'apps-script/index.html', lines: countLines(gasIndexHtml) });

    console.log('[SYNC 3/4] Daftar sheet apps-script yang tersinkronisasi:');
    for (const r of summaryRows) {
        console.log(`           - ${r.file.padEnd(36)} : ${String(r.lines).padStart(5)} baris`);
    }
    console.log('[SYNC 4/4] Sinkronisasi ke folder apps-script/ selesai 100%!');
    return summaryRows;
}

const isCliRun = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isCliRun) {
    const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
    try {
        syncAppsScript(rootDir);
    } catch (err) {
        console.error('\n[ERROR SINKRONISASI]', err.message);
        process.exit(1);
    }
}
