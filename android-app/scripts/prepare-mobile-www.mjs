import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateMobileIcons } from './generate-mobile-icons.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const APP_DIR = path.resolve(__dirname, '..');
const ROOT_DIR = path.resolve(APP_DIR, '..');
const WWW_DIR = path.join(APP_DIR, 'www');
const VENDOR_DIR = path.join(WWW_DIR, 'vendor');
const VITE_DIST_DIR = path.join(ROOT_DIR, 'siguru-vite', 'dist');

const VENDOR_LIBS = [
    {
        name: 'tailwindcss.js',
        remoteUrl: 'https://cdn.tailwindcss.com',
        matchExact: '<script src="https://cdn.tailwindcss.com"></script>',
        localTag: '<script src="./vendor/tailwindcss.js"></script>'
    },
    {
        name: 'lucide.min.js',
        remoteUrl: 'https://unpkg.com/lucide@latest',
        matchExact: '<script src="https://unpkg.com/lucide@latest"></script>',
        localTag: '<script src="./vendor/lucide.min.js"></script>'
    },
    {
        name: 'qrcode.min.js',
        remoteUrl: 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js',
        matchExact: '<script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"></script>',
        localTag: '<script src="./vendor/qrcode.min.js"></script>'
    },
    {
        name: 'html5-qrcode.min.js',
        remoteUrl: 'https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js',
        matchExact: '<script src="https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js"></script>',
        localTag: '<script src="./vendor/html5-qrcode.min.js"></script>'
    },
    {
        name: 'xlsx.full.min.js',
        remoteUrl: 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js',
        matchExact: '<script src="https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js"></script>',
        localTag: '<script src="./vendor/xlsx.full.min.js"></script>'
    },
    {
        name: 'exceljs.min.js',
        remoteUrl: 'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js',
        matchExact: '<script src="https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js"></script>',
        localTag: '<script src="./vendor/exceljs.min.js"></script>'
    },
    {
        name: 'jszip.min.js',
        remoteUrl: 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js',
        matchExact: '<script src="https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"></script>',
        localTag: '<script src="./vendor/jszip.min.js"></script>'
    }
];

async function downloadVendorIfNeeded(lib) {
    const dest = path.join(VENDOR_DIR, lib.name);
    if (fs.existsSync(dest) && fs.statSync(dest).size > 1024) {
        return { name: lib.name, ok: true, cached: true };
    }
    try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 25000);
        const resp = await fetch(lib.remoteUrl, { redirect: 'follow', signal: controller.signal });
        clearTimeout(timer);
        if (!resp.ok) {
            return { name: lib.name, ok: false, reason: 'HTTP ' + resp.status };
        }
        const text = await resp.text();
        if (!text || text.length < 512) {
            return { name: lib.name, ok: false, reason: 'Empty payload' };
        }
        fs.writeFileSync(dest, text, 'utf8');
        return { name: lib.name, ok: true, cached: false };
    } catch (err) {
        return { name: lib.name, ok: false, reason: err?.message || String(err) };
    }
}

function copyIfExists(src, dest) {
    if (!fs.existsSync(src)) return false;
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
    return true;
}

async function prepareMobileWww() {
    const viteIndexPath = path.join(VITE_DIST_DIR, 'index.html');
    if (fs.existsSync(viteIndexPath)) {
        console.log('[SI-GURU Mobile] 1. Menggunakan bundle produksi Vite dari siguru-vite/dist/...');
        fs.rmSync(WWW_DIR, { recursive: true, force: true });
        fs.mkdirSync(WWW_DIR, { recursive: true });
        fs.cpSync(VITE_DIST_DIR, WWW_DIR, { recursive: true, force: true });

        const hasEnvConfig = copyIfExists(path.join(APP_DIR, 'env.config.js'), path.join(WWW_DIR, 'env.config.js'))
            || copyIfExists(path.join(ROOT_DIR, 'env.config.js'), path.join(WWW_DIR, 'env.config.js'))
            || fs.existsSync(path.join(WWW_DIR, 'env.config.js'));
        if (!hasEnvConfig) {
            fs.writeFileSync(
                path.join(WWW_DIR, 'env.config.js'),
                'window.SIGURU_ENV = window.SIGURU_ENV || {};\n',
                'utf8'
            );
        }
        console.log('[SI-GURU Mobile] Selesai! Bundle Vite tersalin bersih ke android-app/www/.');
        return;
    }

    console.log('[SI-GURU Mobile] 1. Menyiapkan ikon PNG di folder root icons/...');
    const iconsDir = path.join(ROOT_DIR, 'icons');
    generateMobileIcons(iconsDir);

    fs.mkdirSync(WWW_DIR, { recursive: true });
    fs.mkdirSync(VENDOR_DIR, { recursive: true });

    console.log('[SI-GURU Mobile] 2. Menyalin ikon, manifest, sw.js & env.config ke android-app/www/...');
    const wwwIconsDir = path.join(WWW_DIR, 'icons');
    fs.mkdirSync(wwwIconsDir, { recursive: true });
    for (const file of fs.readdirSync(iconsDir)) {
        copyIfExists(path.join(iconsDir, file), path.join(wwwIconsDir, file));
    }

    copyIfExists(path.join(ROOT_DIR, 'manifest.json'), path.join(WWW_DIR, 'manifest.json'));
    copyIfExists(path.join(ROOT_DIR, 'sw.js'), path.join(WWW_DIR, 'sw.js'));
    const hasEnvConfig = copyIfExists(path.join(APP_DIR, 'env.config.js'), path.join(WWW_DIR, 'env.config.js'))
        || copyIfExists(path.join(ROOT_DIR, 'env.config.js'), path.join(WWW_DIR, 'env.config.js'));
    if (!hasEnvConfig) {
        fs.writeFileSync(
            path.join(WWW_DIR, 'env.config.js'),
            'window.SIGURU_ENV = window.SIGURU_ENV || {};\n',
            'utf8'
        );
    }

    console.log('[SI-GURU Mobile] 3. Membundle library CDN ke android-app/www/vendor/ agar 100% offline...');
    const fallbackRootHtml = path.join(ROOT_DIR, 'index.html');
    const fallbackArchiveHtml = path.join(ROOT_DIR, '_arsip_lama', 'index.monolith.backup.html');
    const sourceHtmlPath = fs.existsSync(fallbackRootHtml) ? fallbackRootHtml : fallbackArchiveHtml;
    let html = fs.readFileSync(sourceHtmlPath, 'utf8');
    for (const lib of VENDOR_LIBS) {
        const res = await downloadVendorIfNeeded(lib);
        if (res.ok && html.includes(lib.matchExact)) {
            html = html.replace(lib.matchExact, lib.localTag);
            console.log(`   [OK] ${lib.name} ${res.cached ? '(cache lokal)' : '(diunduh)'}`);
        } else if (!res.ok) {
            console.warn(`   [SKIP] ${lib.name} gagal diunduh (${res.reason}), tetap pakai CDN fallback.`);
        }
    }

    fs.writeFileSync(path.join(WWW_DIR, 'index.html'), html, 'utf8');
    console.log('[SI-GURU Mobile] Selesai! Folder android-app/www/ siap untuk Capacitor (Android/iOS).');
}

prepareMobileWww().catch((err) => {
    console.error('[SI-GURU Mobile] Gagal menyiapkan folder www:', err);
    process.exit(1);
});
