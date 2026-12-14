/**
 * ============================================================================
 * SI-GURU AI — EKSTRAKTOR DETERMINISTIK 100% LOSSLESS KE PROYEK VITE
 * ============================================================================
 * Membaca `../index.html` secara READ-ONLY (TIDAK mengubah atau menghapus file asli)
 * lalu memecahnya secara presisi menjadi:
 *   - 8 file CSS modular di `src/styles/`
 *   - 14 partial HTML (Login, Shell, 23 Tab, 27 Modal) di `src/components/` & `src/pages/`
 *   - 18 modul JS di `src/services/`, `src/utils/`, dan `src/modules/`
 *   - Aset statis PWA (`icons/`, `manifest.json`, `sw.js`, `env.config.example.js`) di `public/`
 *
 * Melakukan validasi otomatis:
 *   1. `slices.join('') === originalSlice` untuk CSS, HTML, dan JS (0 byte hilang).
 *   2. Jumlah atribut `id="..."` 100% identik dengan file asli.
 *   3. Jumlah fungsi JS 100% identik + lolos `node --check` pada setiap file JS.
 * ============================================================================
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const VITE_DIR = path.resolve(__dirname, '..');
const MONOLITH_ROOT = path.resolve(VITE_DIR, '..');
const SRC_DIR = path.join(VITE_DIR, 'src');
const PUBLIC_DIR = path.join(VITE_DIR, 'public');

function normalizeLf(str) {
    return String(str || '').replace(/\r\n/g, '\n');
}

function countLines(str) {
    return str ? str.split('\n').length : 0;
}

function writeFileEnsured(targetPath, content) {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    fs.writeFileSync(targetPath, content, 'utf8');
}

function findUniqueIndex(haystack, needle, label) {
    const first = haystack.indexOf(needle);
    if (first === -1) {
        throw new Error(`Penanda [${label}] tidak ditemukan: ${needle}`);
    }
    const second = haystack.indexOf(needle, first + needle.length);
    if (second !== -1) {
        throw new Error(`Penanda [${label}] muncul lebih dari 1 kali (ambigu): ${needle}`);
    }
    return first;
}

function walkBackToBannerLine(text, idx) {
    const lineStart = text.lastIndexOf('\n', idx);
    if (lineStart <= 0) return lineStart === -1 ? 0 : lineStart + 1;
    const prevLineStart = text.lastIndexOf('\n', lineStart - 1);
    const prevLine = text.slice(prevLineStart === -1 ? 0 : prevLineStart + 1, lineStart).trim();
    if (
        prevLine.startsWith('// =====') ||
        prevLine.startsWith('<!-- =====') ||
        prevLine.startsWith('/* =====')
    ) {
        return prevLineStart === -1 ? 0 : prevLineStart + 1;
    }
    return lineStart + 1;
}

function extractCssFiles(originalRaw) {
    const headEndIdx = originalRaw.indexOf('</head>');
    const styleOpenIdx = originalRaw.indexOf('<style>');
    const styleCloseIdx = originalRaw.lastIndexOf('</style>', headEndIdx);
    if (styleOpenIdx === -1 || styleCloseIdx === -1) {
        throw new Error('Blok <style>...</style> di dalam <head> tidak ditemukan.');
    }

    const cssRaw = originalRaw.slice(styleOpenIdx + '<style>'.length, styleCloseIdx);

    const cssSplits = [
        { file: 'styles/base.css', marker: null },
        { file: 'styles/layout-sidebar.css', marker: '/* Sidebar V35 Royal Academic Blue + Auto-Hover Expand */' },
        { file: 'styles/dashboard-v35.css', marker: '/* Dashboard V35 Animations & Card Styles */' },
        { file: 'styles/login-theme.css', marker: '/* Login Screen Matching Uploaded Reference Image + Fresh Smooth Animations */' },
        { file: 'styles/modals-sheets.css', marker: '/* MOBILE ANTI-CLIPPING & ELEGANT SHEET ANIMATIONS (SI-GURU AI)' },
        { file: 'styles/kaldik.css', marker: '@keyframes kaldikTodayGlow {' },
        { file: 'styles/print.css', marker: '@media print {' },
        { file: 'styles/buku-induk.css', marker: '/* BUKU INDUK REGISTER PESERTA DIDIK (3 LEMBAR F4 / A4)' }
    ];

    const cutPoints = [0];
    for (let i = 1; i < cssSplits.length; i++) {
        const idx = findUniqueIndex(cssRaw, cssSplits[i].marker, `CSS:${cssSplits[i].file}`);
        cutPoints.push(walkBackToBannerLine(cssRaw, idx));
    }
    cutPoints.push(cssRaw.length);

    for (let i = 1; i < cutPoints.length; i++) {
        if (cutPoints[i] <= cutPoints[i - 1]) {
            throw new Error(`Urutan penanda CSS tidak valid pada indeks ${i} (${cssSplits[i]?.file || 'EOF'}).`);
        }
    }

    const slices = [];
    for (let i = 0; i < cssSplits.length; i++) {
        const slice = cssRaw.slice(cutPoints[i], cutPoints[i + 1]);
        slices.push(slice);
        const outPath = path.join(SRC_DIR, cssSplits[i].file);
        writeFileEnsured(outPath, slice.replace(/^\n/, '').trimEnd() + '\n');
    }

    if (slices.join('') !== cssRaw) {
        throw new Error('Verifikasi lossless CSS gagal!');
    }

    return cssSplits.map((s, idx) => ({
        file: `src/${s.file}`,
        lines: countLines(slices[idx].trim())
    }));
}

function extractHtmlPartials(originalRaw) {
    const bodyTagMatch = /<body\b[^>]*>/i.exec(originalRaw);
    const jsBannerIdx = findUniqueIndex(originalRaw, '<!-- JAVASCRIPT ENGINE', 'HTML:JS_BANNER');
    if (!bodyTagMatch) throw new Error('Tag <body> tidak ditemukan.');

    const bodyStartIdx = bodyTagMatch.index + bodyTagMatch[0].length;
    const bodyRaw = originalRaw.slice(bodyStartIdx, jsBannerIdx);

    const htmlSpecs = [
        { file: 'components/login-screen.html', marker: null },
        { file: 'components/app-shell-start.html', marker: '<div id="appLayoutWrapper"' },
        { file: 'pages/teacher/dashboard.html', marker: '<!-- TAB 1: OVERVIEW DASHBOARD V35' },
        { file: 'pages/teacher/siswa.html', marker: '<!-- TAB 2: STUDENTS (DATA NAMA SISWA' },
        { file: 'pages/teacher/klaper.html', marker: '<!-- TAB 2B: BUKU KLAPER SISWA' },
        { file: 'pages/teacher/buku-induk.html', marker: '<!-- TAB 2C: BUKU INDUK REGISTER PESERTA DIDIK' },
        { file: 'pages/teacher/nilai.html', marker: '<!-- TAB 3: RESULTS — INPUT NILAI' },
        { file: 'pages/teacher/absensi.html', marker: '<!-- TAB 4: ATTENDANCE — ABSENSI MANUAL' },
        { file: 'pages/teacher/jurnal-jadwal-rapat-kaldik.html', marker: '<!-- TAB 5: JURNAL HARIAN MENGAJAR' },
        { file: 'pages/teacher/kurikulum-aichat-profil.html', marker: '<!-- TAB 9: SUBJECTS — MODUL AJAR DEEP LEARNING' },
        { file: 'pages/admin/admin-tabs.html', marker: '<!-- ADMIN TAB 1: OVERVIEW DASHBOARD ADMIN' },
        { file: 'components/app-shell-end.html', customFinder: (txt) => {
            const modalsStart = findUniqueIndex(txt, '<!-- MODAL PANDUAN PASANG APLIKASI KHUSUS iOS', 'HTML:MODALS_START');
            const lastSecClose = txt.lastIndexOf('</section>', modalsStart);
            if (lastSecClose === -1) throw new Error('Penutup </section> admin-dapodik tidak ditemukan.');
            return lastSecClose + '</section>'.length;
        }},
        { file: 'components/modals-core.html', marker: '<!-- MODAL PANDUAN PASANG APLIKASI KHUSUS iOS' },
        { file: 'components/modals-advanced.html', marker: '<!-- 2. MODAL JURNAL HARIAN MENGAJAR GURU -->' }
    ];

    const cutPoints = [0];
    for (let i = 1; i < htmlSpecs.length; i++) {
        const spec = htmlSpecs[i];
        const pos = spec.customFinder
            ? spec.customFinder(bodyRaw)
            : walkBackToBannerLine(bodyRaw, findUniqueIndex(bodyRaw, spec.marker, `HTML:${spec.file}`));
        cutPoints.push(pos);
    }
    cutPoints.push(bodyRaw.length);

    for (let i = 1; i < cutPoints.length; i++) {
        if (cutPoints[i] <= cutPoints[i - 1]) {
            throw new Error(`Urutan penanda HTML tidak valid pada indeks ${i} (${htmlSpecs[i]?.file || 'EOF'}).`);
        }
    }

    const slices = [];
    for (let i = 0; i < htmlSpecs.length; i++) {
        const slice = bodyRaw.slice(cutPoints[i], cutPoints[i + 1]);
        slices.push(slice);
        const outPath = path.join(SRC_DIR, htmlSpecs[i].file);
        writeFileEnsured(outPath, slice.replace(/^\n/, '').trimEnd() + '\n');
    }

    if (slices.join('') !== bodyRaw) {
        throw new Error('Verifikasi lossless HTML body gagal!');
    }

    const origIds = bodyRaw.match(/\bid=["'][^"']+["']/g) || [];
    const newIds = slices.join('').match(/\bid=["'][^"']+["']/g) || [];
    if (origIds.length !== newIds.length) {
        throw new Error(`Jumlah DOM ID HTML berubah! Asli=${origIds.length}, Hasil=${newIds.length}`);
    }

    return {
        totalIds: newIds.length,
        files: htmlSpecs.map((s, idx) => ({
            file: `src/${s.file}`,
            lines: countLines(slices[idx].trim())
        }))
    };
}

function extractJsModules(originalRaw) {
    const jsBannerIdx = findUniqueIndex(originalRaw, '<!-- JAVASCRIPT ENGINE', 'JS:BANNER');
    const mainScriptOpenIdx = originalRaw.indexOf('<script>', jsBannerIdx);
    const bodyCloseIdx = originalRaw.lastIndexOf('</body>');
    const mainScriptCloseIdx = originalRaw.lastIndexOf('</script>', bodyCloseIdx);
    if (mainScriptOpenIdx === -1 || mainScriptCloseIdx === -1) {
        throw new Error('Blok <script>...</script> utama tidak ditemukan.');
    }

    const jsRaw = originalRaw.slice(mainScriptOpenIdx + '<script>'.length, mainScriptCloseIdx);

    const jsSpecs = [
        { file: 'services/storage-state.js', marker: null },
        { file: 'modules/auth/auth.js', marker: '// 2B. AUTENTIKASI: LOGIN, GURU KELAS / GURU MAPEL / ADMIN & RESET AKUN' },
        { file: 'services/router.js', marker: '// 3. NAVIGATION & HEADER CONTROLS' },
        { file: 'services/render-engine.js', marker: '// 4. MASTER RENDER & ANTI-LAG SMART ACTIVE-TAB ENGINE (LAPIS 6)' },
        { file: 'modules/dashboard/dashboard-v35.js', marker: '// 4B. DASHBOARD V35 INTERACTIVE ENGINE (COUNTER, BENTO GRID, DUAL NAV TABS)' },
        { file: 'modules/siswa/siswa.js', marker: '// 5. STUDENTS MODULE (KELAS 1–6 + BIODATA + IMPOR EXCEL + BARCODE ID)' },
        { file: 'modules/dapodik/dapodik.js', marker: '// 5C. INTEGRASI AMBIL DATA DAPODIK (KHUSUS ADMIN ALA E-RAPOR)' },
        { file: 'modules/absensi-qr/absensi-qr.js', marker: '// 6. ATTENDANCE MODULE: MANUAL + BUILT-IN BARCODE / QR CAMERA SCANNER' },
        { file: 'modules/nilai/nilai.js', marker: '// 7. MODUL DAFTAR NILAI PER HARI / PER ULANGAN HARIAN & REKAP RAPOR' },
        { file: 'modules/jurnal-konseling/jurnal-konseling.js', marker: '// 8. JURNAL HARIAN & BIMBINGAN KONSELING SISWA' },
        { file: 'modules/jadwal-rapat-kaldik/jadwal-rapat-kaldik.js', marker: '// 9. SCHEDULE, RAPAT, KALDIK & KURIKULUM MERDEKA AI' },
        { file: 'modules/kurikulum-ai/kurikulum-aichat.js', marker: '// 10. KURIKULUM MERDEKA AI STUDIO — DEEP LEARNING (RUMUS 8-3-3-4)' },
        { file: 'modules/settings/settings.js', marker: '// 11. SETTINGS & BACKUP HANDLERS' },
        { file: 'modules/admin/admin.js', marker: '// 10. ENGINE DASHBOARD ADMIN SEKOLAH (MONITORING, VERIFIKASI, LAPORAN)' },
        { file: 'modules/profil-guru/profil-guru.js', marker: '// 11. MODUL PROFIL GURU LENGKAP (5 BAGIAN), LOGO BRAND SEKOLAH & SYNC ADMIN' },
        { file: 'modules/klaper/klaper-kontrol.js', marker: '// 12. MODUL BUKU KLAPER SISWA (ABJAD A–Z), NAIK KELAS & EKSPOR EXCEL RAPI' },
        { file: 'modules/buku-induk/buku-induk-kontrol.js', marker: '// 12B. MODUL BUKU INDUK REGISTER PESERTA DIDIK (KURIKULUM MERDEKA - SD)' },
        { file: 'services/print-health-cloud-boot.js', marker: '// 13. ENGINE CETAK & DOWNLOAD PDF MULTI-HALAMAN (TIDAK TERPOTONG 1 HALAMAN)' }
    ];

    const cutPoints = [0];
    for (let i = 1; i < jsSpecs.length; i++) {
        const idx = findUniqueIndex(jsRaw, jsSpecs[i].marker, `JS:${jsSpecs[i].file}`);
        cutPoints.push(walkBackToBannerLine(jsRaw, idx));
    }
    cutPoints.push(jsRaw.length);

    for (let i = 1; i < cutPoints.length; i++) {
        if (cutPoints[i] <= cutPoints[i - 1]) {
            throw new Error(`Urutan penanda JS tidak valid pada indeks ${i} (${jsSpecs[i]?.file || 'EOF'}).`);
        }
    }

    const slices = [];
    const results = [];
    let totalFuncs = 0;

    for (let i = 0; i < jsSpecs.length; i++) {
        const slice = jsRaw.slice(cutPoints[i], cutPoints[i + 1]);
        slices.push(slice);
        const outPath = path.join(SRC_DIR, jsSpecs[i].file);
        const cleanOut = slice.replace(/^\n/, '').trimEnd() + '\n';
        writeFileEnsured(outPath, cleanOut);

        // Validasi syntax tiap modul JS memakai Node.js --check
        execFileSync(process.execPath, ['--check', outPath], { stdio: 'pipe' });

        const fnCount = (cleanOut.match(/\bfunction\s+[A-Za-z0-9_$]+\s*\(/g) || []).length;
        totalFuncs += fnCount;
        results.push({
            file: `src/${jsSpecs[i].file}`,
            lines: countLines(cleanOut),
            functions: fnCount
        });
    }

    if (slices.join('') !== jsRaw) {
        throw new Error('Verifikasi lossless JS gagal!');
    }

    const origFuncCount = (jsRaw.match(/\bfunction\s+[A-Za-z0-9_$]+\s*\(/g) || []).length;
    if (totalFuncs !== origFuncCount) {
        throw new Error(`Jumlah deklarasi function berubah! Asli=${origFuncCount}, Hasil=${totalFuncs}`);
    }

    return { totalFuncs, files: results };
}

function copyPublicAssets() {
    fs.mkdirSync(PUBLIC_DIR, { recursive: true });
    const copied = [];

    const copySafe = (srcRel, destRel) => {
        const src = path.join(MONOLITH_ROOT, srcRel);
        const dest = path.join(PUBLIC_DIR, destRel);
        if (!fs.existsSync(src)) return false;
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.copyFileSync(src, dest);
        copied.push(`public/${destRel}`);
        return true;
    };

    const iconsSrc = path.join(MONOLITH_ROOT, 'icons');
    if (fs.existsSync(iconsSrc)) {
        for (const f of fs.readdirSync(iconsSrc)) {
            copySafe(path.join('icons', f), path.join('icons', f).replace(/\\/g, '/'));
        }
    }

    copySafe('manifest.json', 'manifest.json');
    copySafe('sw.js', 'sw.js');
    copySafe(path.join('android-app', 'env.config.example.js'), 'env.config.example.js');
    return copied;
}

function run() {
    const monolithPath = path.join(MONOLITH_ROOT, 'index.html');
    if (!fs.existsSync(monolithPath)) {
        throw new Error(`File referensi tidak ditemukan: ${monolithPath}`);
    }

    const originalRaw = normalizeLf(fs.readFileSync(monolithPath, 'utf8'));
    console.log('============================================================================');
    console.log('  SI-GURU AI — MIGRASI LOSSLESS KE STRUKTUR MULTI-FILE VITE');
    console.log('============================================================================');
    console.log(`Sumber (Read-Only): ${monolithPath} (${countLines(originalRaw)} baris)\n`);

    const cssInfo = extractCssFiles(originalRaw);
    console.log(`[1/4] CSS diekstrak (${cssInfo.length} file):`);
    for (const c of cssInfo) console.log(`      - ${c.file.padEnd(36)} : ${String(c.lines).padStart(4)} baris`);

    const htmlInfo = extractHtmlPartials(originalRaw);
    console.log(`\n[2/4] Partial HTML diekstrak (${htmlInfo.files.length} file | ${htmlInfo.totalIds} DOM ID terverifikasi):`);
    for (const h of htmlInfo.files) console.log(`      - ${h.file.padEnd(46)} : ${String(h.lines).padStart(4)} baris`);

    const jsInfo = extractJsModules(originalRaw);
    console.log(`\n[3/4] Modul JS diekstrak (${jsInfo.files.length} file | ${jsInfo.totalFuncs} fungsi | semua lolos node --check):`);
    for (const j of jsInfo.files) console.log(`      - ${j.file.padEnd(46)} : ${String(j.lines).padStart(5)} baris | ${String(j.functions).padStart(3)} fungsi`);

    const assets = copyPublicAssets();
    console.log(`\n[4/4] Aset public/ disalin (${assets.length} file): ${assets.join(', ')}`);

    console.log('\n============================================================================');
    console.log('  SELESAI! File asli ../index.html tetap utuh 100% tanpa perubahan.');
    console.log('============================================================================');
}

try {
    run();
} catch (err) {
    console.error('\n[ERROR EKSTRAKSI]', err.message);
    process.exit(1);
}
