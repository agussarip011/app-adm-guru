import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SRC_DIR = path.resolve(__dirname, 'src');

const HTML_PARTIAL_PATHS = [
    'components/login-screen.html',
    'components/app-shell-start.html',
    'pages/teacher/dashboard.html',
    'pages/teacher/siswa.html',
    'pages/teacher/klaper.html',
    'pages/teacher/buku-induk.html',
    'pages/teacher/nilai.html',
    'pages/teacher/absensi.html',
    'pages/teacher/jurnal-jadwal-rapat-kaldik.html',
    'pages/teacher/kurikulum-aichat-profil.html',
    'pages/admin/admin-tabs.html',
    'components/app-shell-end.html',
    'components/modals-core.html',
    'components/modals-advanced.html'
];

const ENGINE_JS_MODULES = [
    'services/storage-state.js',
    'modules/auth/auth.js',
    'services/router.js',
    'services/render-engine.js',
    'modules/dashboard/dashboard-v35.js',
    'modules/siswa/siswa.js',
    'modules/dapodik/dapodik.js',
    'modules/absensi-qr/absensi-qr.js',
    'modules/nilai/nilai.js',
    'modules/jurnal-konseling/jurnal-konseling.js',
    'modules/jadwal-rapat-kaldik/jadwal-rapat-kaldik.js',
    'modules/kurikulum-ai/kurikulum-aichat.js',
    'modules/settings/settings.js',
    'modules/admin/admin.js',
    'modules/profil-guru/profil-guru.js',
    'modules/klaper/klaper-kontrol.js',
    'modules/buku-induk/buku-induk-kontrol.js',
    'services/print-health-cloud-boot.js'
];

function buildSetupRequiredHtmlFallback() {
    return `
<div class="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
    <div class="max-w-lg w-full bg-slate-900 border border-slate-700 rounded-2xl p-6 space-y-3 shadow-xl">
        <h1 class="text-lg font-extrabold text-amber-300">File Partial HTML Belum Diekstrak</h1>
        <p class="text-sm text-slate-300">Jalankan skrip ekstraktor terlebih dahulu agar modul HTML, CSS, dan JS dari <code>../index.html</code> tersalin ke <code>siguru-vite/src/</code>:</p>
        <pre class="bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-emerald-300 overflow-x-auto">node scripts/extract-from-monolith.mjs</pre>
    </div>
</div>`;
}

function collectTopLevelFunctions(sourceText) {
    const names = new Set();
    const regex = /^[ \t]{0,6}(?:async\s+)?function\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*\(/gm;
    let m;
    while ((m = regex.exec(sourceText)) !== null) {
        if (m[1] && m[1] !== '__siguruBootApp') {
            names.add(m[1]);
        }
    }
    return Array.from(names);
}

function siguruAssemblyPlugin() {
    const virtualId = 'virtual:siguru-engine';
    const resolvedVirtualId = '\0' + virtualId;

    return {
        name: 'siguru-assembly-plugin',

        configureServer(server) {
            for (const rel of [...HTML_PARTIAL_PATHS, ...ENGINE_JS_MODULES]) {
                server.watcher.add(path.join(SRC_DIR, rel));
            }
        },

        transformIndexHtml(html) {
            const missing = [];
            const parts = [];
            for (const rel of HTML_PARTIAL_PATHS) {
                const abs = path.join(SRC_DIR, rel);
                if (!fs.existsSync(abs)) {
                    missing.push(rel);
                } else {
                    parts.push(fs.readFileSync(abs, 'utf8'));
                }
            }
            const replacement = missing.length === 0 ? parts.join('\n') : buildSetupRequiredHtmlFallback();
            return html.replace('<!-- SIGURU_HTML_MOUNT -->', () => replacement);
        },

        resolveId(id) {
            if (id === virtualId) return resolvedVirtualId;
            return null;
        },

        load(id) {
            if (id !== resolvedVirtualId) return null;

            const missing = [];
            const chunks = [];
            for (const rel of ENGINE_JS_MODULES) {
                const abs = path.join(SRC_DIR, rel);
                this.addWatchFile(abs);
                if (!fs.existsSync(abs)) {
                    missing.push(rel);
                } else {
                    chunks.push(`// --- MODULE: ${rel} ---\n` + fs.readFileSync(abs, 'utf8'));
                }
            }

            if (missing.length > 0) {
                return `export function createSiguruEngine() {
    console.warn('[SI-GURU Vite] Modul belum diekstrak:', ${JSON.stringify(missing)});
    return { ready: false, boot() {} };
}`;
            }

            let combined = chunks.join('\n\n');
            const bootReplaceRegex = /window\.onload\s*=\s*function\s*\(\s*\)\s*\{/;
            if (bootReplaceRegex.test(combined)) {
                combined = combined.replace(bootReplaceRegex, 'function __siguruBootApp() {');
            } else {
                combined += '\nfunction __siguruBootApp() {}\n';
            }

            const exportedFns = collectTopLevelFunctions(combined);
            const globalBridgeLines = exportedFns
                .map((fn) => `    if (typeof ${fn} === 'function') window.${fn} = ${fn};`)
                .join('\n');

            return `export function createSiguruEngine() {
${combined}

    // Ekspos seluruh handler global ke window agar onclick/onchange di HTML & template string berjalan 100% di Vite ESM
${globalBridgeLines}

    return {
        ready: true,
        boot() {
            __siguruBootApp();
            // Pastikan referensi window.switchTab tetap mengarah ke versi final setelah profil-guru melakukan wrap
            if (typeof switchTab === 'function') window.switchTab = switchTab;
        }
    };
}
`;
        }
    };
}

export default defineConfig({
    base: './',
    plugins: [siguruAssemblyPlugin()],
    optimizeDeps: {
        include: ['xlsx', 'lucide', 'qrcode', 'jszip']
    },
    server: {
        port: 5173,
        open: false
    },
    build: {
        outDir: 'dist',
        assetsDir: 'assets',
        target: 'es2020',
        sourcemap: false,
        chunkSizeWarningLimit: 1200,
        rollupOptions: {
            output: {
                manualChunks(id) {
                    if (id.includes('node_modules/exceljs')) return 'vendor-excel';
                    if (id.includes('node_modules/xlsx')) return 'vendor-xlsx';
                    if (id.includes('node_modules/jszip')) return 'vendor-zip';
                    if (id.includes('node_modules/html5-qrcode') || id.includes('node_modules/qrcode')) return 'vendor-qr';
                    if (id.includes('node_modules/lucide')) return 'vendor-icons';
                    return undefined;
                }
            }
        }
    }
});
