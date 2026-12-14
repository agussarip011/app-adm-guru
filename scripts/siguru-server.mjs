#!/usr/bin/env node
/**
 * SI-GURU AI — SERVER LOKAL TERPADU & JEMBATAN DAPODIK (1 KESATUAN)
 * Menjalankan index.html di http://127.0.0.1:5785/ sekaligus menyediakan API
 * lokal agar tombol "Tarik & Terapkan Data" di menu Admin -> Ambil Data Dapodik
 * langsung menarik data Web Service Dapodik tanpa skrip/file terpisah.
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import {
    sanitizeBaseUrl,
    loadLocalConfig,
    saveLocalConfig,
    findLocalDapodikPdExportFile,
    pullDapodikPayload,
    OUTPUT_JSON_PATH,
    ROOT_DIR
} from './fetch-dapodik.mjs';

const DEFAULT_PORT = 5785;
const HOST = '127.0.0.1';

function parseArgs(argv) {
    const res = { port: DEFAULT_PORT, open: false, hash: '' };
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === '--open') res.open = true;
        else if (a === '--port' && argv[i + 1]) res.port = Number(argv[++i]) || DEFAULT_PORT;
        else if (a === '--hash' && argv[i + 1]) res.hash = String(argv[++i] || '').trim();
    }
    return res;
}

function buildCorsHeaders() {
    return {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, Accept',
        'Access-Control-Allow-Private-Network': 'true'
    };
}

function sendJson(res, statusCode, obj) {
    const body = JSON.stringify(obj);
    res.writeHead(statusCode, {
        ...buildCorsHeaders(),
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
    });
    res.end(body);
}

function readJsonBody(req, maxBytes = 1024 * 1024) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        let total = 0;
        req.on('data', (chunk) => {
            total += chunk.length;
            if (total > maxBytes) {
                reject(new Error('Body request terlalu besar.'));
                req.destroy();
                return;
            }
            chunks.push(chunk);
        });
        req.on('end', () => {
            const raw = Buffer.concat(chunks).toString('utf8').trim();
            if (!raw) return resolve({});
            try {
                resolve(JSON.parse(raw));
            } catch (e) {
                reject(new Error('Format JSON request tidak valid.'));
            }
        });
        req.on('error', reject);
    });
}

function openBrowserUrl(targetUrl) {
    try {
        if (process.platform === 'win32') {
            const child = spawn('cmd', ['/c', 'start', '', targetUrl], {
                detached: true,
                stdio: 'ignore'
            });
            child.unref();
        } else if (process.platform === 'darwin') {
            const child = spawn('open', [targetUrl], { detached: true, stdio: 'ignore' });
            child.unref();
        } else {
            const child = spawn('xdg-open', [targetUrl], { detached: true, stdio: 'ignore' });
            child.unref();
        }
    } catch (e) {
        console.warn('[INFO] Silakan buka manual di browser:', targetUrl);
    }
}

function buildTargetUrl(port, hashStr = '') {
    let h = String(hashStr || '').trim();
    if (h && !h.startsWith('#')) h = '#' + h;
    return `http://${HOST}:${port}/${h}`;
}

function getBridgeSnapshot() {
    const cfg = loadLocalConfig();
    const detectedPdFull = findLocalDapodikPdExportFile('');
    const detectedPdFile = detectedPdFull ? path.basename(detectedPdFull) : '';
    const hasLatestJson = fs.existsSync(OUTPUT_JSON_PATH);
    return {
        cfg,
        detectedPdFile,
        hasLatestJson,
        hasSavedConfig: Boolean(cfg && cfg.baseUrl && cfg.npsn && cfg.token)
    };
}

const args = parseArgs(process.argv.slice(2));
const VITE_DIST_DIR = path.resolve(ROOT_DIR, 'siguru-vite', 'dist');
const INDEX_HTML_PATH = path.join(ROOT_DIR, 'index.html');
const ARCHIVE_INDEX_HTML_PATH = path.join(ROOT_DIR, '_arsip_lama', 'index.monolith.backup.html');

const STATIC_MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.mjs': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.ico': 'image/x-icon',
    '.woff2': 'font/woff2',
    '.txt': 'text/plain; charset=utf-8'
};

function resolveFallbackMonolithPath() {
    if (fs.existsSync(INDEX_HTML_PATH)) return INDEX_HTML_PATH;
    if (fs.existsSync(ARCHIVE_INDEX_HTML_PATH)) return ARCHIVE_INDEX_HTML_PATH;
    return null;
}

const server = http.createServer(async (req, res) => {
    const method = String(req.method || 'GET').toUpperCase();
    let reqUrl;
    try {
        reqUrl = new URL(req.url || '/', `http://${HOST}:${args.port}`);
    } catch (e) {
        sendJson(res, 400, { ok: false, error: 'URL request tidak valid.' });
        return;
    }

    if (method === 'OPTIONS') {
        res.writeHead(204, {
            ...buildCorsHeaders(),
            'Cache-Control': 'no-store'
        });
        res.end();
        return;
    }

    const pathname = reqUrl.pathname;
    const useViteDist = fs.existsSync(path.join(VITE_DIST_DIR, 'index.html'));

    if (method === 'GET' && !pathname.startsWith('/api/')) {
        if (useViteDist) {
            const relReq = pathname === '/' ? 'index.html' : decodeURIComponent(pathname).replace(/^\/+/, '');
            const resolvedAsset = path.resolve(VITE_DIST_DIR, relReq);
            if (resolvedAsset.startsWith(VITE_DIST_DIR + path.sep) && fs.existsSync(resolvedAsset) && fs.statSync(resolvedAsset).isFile()) {
                const ext = path.extname(resolvedAsset).toLowerCase();
                res.writeHead(200, {
                    ...buildCorsHeaders(),
                    'Content-Type': STATIC_MIME_TYPES[ext] || 'application/octet-stream',
                    'Cache-Control': ext === '.html' || relReq === 'sw.js' ? 'no-store' : 'public, max-age=3600'
                });
                fs.createReadStream(resolvedAsset).pipe(res);
                return;
            }
            if (relReq === 'env.config.js') {
                const rootEnv = path.join(ROOT_DIR, 'env.config.js');
                const envJs = fs.existsSync(rootEnv) ? fs.readFileSync(rootEnv, 'utf8') : 'window.SIGURU_ENV = window.SIGURU_ENV || {};\n';
                res.writeHead(200, {
                    ...buildCorsHeaders(),
                    'Content-Type': 'application/javascript; charset=utf-8',
                    'Cache-Control': 'no-store'
                });
                res.end(envJs);
                return;
            }
        } else if (pathname === '/' || pathname === '/index.html') {
            try {
                const fallbackHtml = resolveFallbackMonolithPath();
                if (!fallbackHtml) throw new Error('index.html maupun siguru-vite/dist/index.html tidak ditemukan.');
                const html = fs.readFileSync(fallbackHtml, 'utf8');
                res.writeHead(200, {
                    ...buildCorsHeaders(),
                    'Content-Type': 'text/html; charset=utf-8',
                    'Cache-Control': 'no-store'
                });
                res.end(html);
            } catch (err) {
                sendJson(res, 500, { ok: false, error: 'Gagal membaca index.html: ' + err.message });
            }
            return;
        }
    }

    if (method === 'GET' && pathname === '/api/health') {
        const snap = getBridgeSnapshot();
        sendJson(res, 200, {
            ok: true,
            service: 'SI-GURU-UNIFIED-BRIDGE',
            port: args.port,
            hasSavedConfig: snap.hasSavedConfig,
            savedConfig: {
                baseUrl: sanitizeBaseUrl(snap.cfg?.baseUrl || '') || 'http://localhost:5774',
                npsn: String(snap.cfg?.npsn || '').trim(),
                hasToken: Boolean(snap.cfg?.token)
            },
            detectedPdFile: snap.detectedPdFile,
            hasLatestJson: snap.hasLatestJson
        });
        return;
    }

    if (method === 'GET' && pathname === '/api/dapodik/config') {
        const snap = getBridgeSnapshot();
        sendJson(res, 200, {
            ok: true,
            baseUrl: sanitizeBaseUrl(snap.cfg?.baseUrl || '') || 'http://localhost:5774',
            npsn: String(snap.cfg?.npsn || '').trim(),
            token: String(snap.cfg?.token || '').trim(),
            detectedPdFile: snap.detectedPdFile,
            hasLatestJson: snap.hasLatestJson
        });
        return;
    }

    if (method === 'GET' && pathname === '/api/dapodik/latest') {
        try {
            if (!fs.existsSync(OUTPUT_JSON_PATH)) {
                sendJson(res, 404, { ok: false, error: 'DATA-DAPODIK-SIGURU.json belum tersedia.' });
                return;
            }
            const parsed = JSON.parse(fs.readFileSync(OUTPUT_JSON_PATH, 'utf8'));
            sendJson(res, 200, { ok: true, payload: parsed });
        } catch (err) {
            sendJson(res, 500, { ok: false, error: 'Gagal membaca DATA-DAPODIK-SIGURU.json: ' + err.message });
        }
        return;
    }

    if (method === 'POST' && pathname === '/api/dapodik/fetch') {
        let body;
        try {
            body = await readJsonBody(req);
        } catch (err) {
            sendJson(res, 400, { ok: false, error: err.message });
            return;
        }

        const mode = String(body?.mode || 'all').trim();
        const rememberConfig = Boolean(body?.rememberConfig);
        const autoMergePd = body?.autoMergePd !== false;

        try {
            console.log(`[DAPODIK] Menarik data (mode=${mode}, url=${body?.baseUrl || '-'}, npsn=${body?.npsn || '-'})...`);
            const result = await pullDapodikPayload({
                baseUrl: body?.baseUrl,
                npsn: body?.npsn,
                token: body?.token,
                mode,
                autoMergePd,
                saveJson: true,
                rememberConfig
            });
            if (rememberConfig && result?.meta?.baseUrl) {
                saveLocalConfig({
                    baseUrl: result.meta.baseUrl,
                    npsn: result.meta.npsn,
                    token: body?.token || loadLocalConfig().token
                });
            }
            console.log(`[DAPODIK] Berhasil (${result.payload?.summary?.totalTeachers || 0} guru, ${result.payload?.summary?.totalStudents || 0} siswa).`);
            sendJson(res, 200, {
                ok: true,
                payload: result.payload,
                meta: result.meta
            });
        } catch (err) {
            const msg = String(err?.message || 'Gagal menarik data dari Web Service Dapodik.');
            console.error('[DAPODIK GAGAL]', msg);
            sendJson(res, 502, { ok: false, error: msg });
        }
        return;
    }

    sendJson(res, 404, { ok: false, error: 'Endpoint tidak ditemukan.' });
});

server.on('error', (err) => {
    if (err && err.code === 'EADDRINUSE') {
        const activeUrl = buildTargetUrl(args.port, args.hash);
        console.log('============================================================================');
        console.log(`  SI-GURU AI sudah aktif di ${activeUrl}`);
        console.log('============================================================================');
        if (args.open) {
            openBrowserUrl(activeUrl);
        }
        process.exit(0);
    }
    console.error('[SERVER ERROR]', err?.message || err);
    process.exit(1);
});

server.listen(args.port, HOST, () => {
    const appUrl = buildTargetUrl(args.port, args.hash);
    const snap = getBridgeSnapshot();
    console.log('============================================================================');
    console.log('  SI-GURU AI — SERVER TERPADU & JEMBATAN DAPODIK AKTIF');
    console.log('============================================================================');
    console.log(`  Alamat Aplikasi : ${appUrl}`);
    console.log(`  Jembatan Lokal  : http://${HOST}:${args.port}/api/health`);
    if (snap.detectedPdFile) {
        console.log(`  Auto-Gabung PD  : ${snap.detectedPdFile} (66 kolom Buku Induk siap)`);
    }
    console.log('  Biarkan jendela ini tetap terbuka selama menggunakan SI-GURU AI / Dapodik.');
    console.log('  Tekan Ctrl+C atau tutup jendela ini jika sudah selesai.');
    console.log('============================================================================\n');
    if (args.open) {
        openBrowserUrl(appUrl);
    }
});
