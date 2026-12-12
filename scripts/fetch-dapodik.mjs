#!/usr/bin/env node
/**
 * SI-GURU AI — PENARIK DATA DAPODIK LOKAL / LAN / E-RAPOR
 * Mendukung Web Service Dapodik resmi:
 *   - /WebService/getSekolah?npsn=...
 *   - /WebService/getGtk?npsn=...
 *   - /WebService/getRombonganBelajar?npsn=...
 *   - /WebService/getPesertaDidik?npsn=...
 *
 * Cara pakai: klik ganda TARIK-DAPODIK.bat atau jalankan:
 *   node scripts/fetch-dapodik.mjs [--url http://localhost:5774] [--npsn 20207517] [--token TOKEN]
 */

import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import https from 'node:https';
import zlib from 'node:zlib';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const LOCAL_CFG_PATH = path.join(ROOT_DIR, 'dapodik.local.json');
const OUTPUT_JSON_PATH = path.join(ROOT_DIR, 'DATA-DAPODIK-SIGURU.json');

function parseCliArgs(argv) {
    const res = {};
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === '--url' && argv[i + 1]) res.url = argv[++i];
        else if (a === '--npsn' && argv[i + 1]) res.npsn = argv[++i];
        else if (a === '--token' && argv[i + 1]) res.token = argv[++i];
        else if (a === '--pd-file' && argv[i + 1]) res.pdFile = argv[++i];
        else if (a === '--auto' || a === '-y') res.auto = true;
    }
    return res;
}

function loadLocalConfig() {
    try {
        if (fs.existsSync(LOCAL_CFG_PATH)) {
            const parsed = JSON.parse(fs.readFileSync(LOCAL_CFG_PATH, 'utf8'));
            if (parsed && typeof parsed === 'object') return parsed;
        }
    } catch (e) {}
    return {};
}

function saveLocalConfig({ baseUrl = '', npsn = '', token = '' } = {}) {
    const cleanUrl = sanitizeBaseUrl(baseUrl);
    const cleanNpsn = String(npsn || '').trim();
    const cleanToken = String(token || '').trim();
    const nextCfg = {
        baseUrl: cleanUrl || 'http://localhost:5774',
        npsn: cleanNpsn,
        token: cleanToken
    };
    fs.writeFileSync(LOCAL_CFG_PATH, JSON.stringify(nextCfg, null, 2), 'utf8');
    return nextCfg;
}

function createPromptHelper() {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const ask = (q) => new Promise((resolve) => rl.question(q, (ans) => resolve(String(ans || '').trim())));
    return { ask, close: () => rl.close() };
}

function httpGetJson(fullUrl, token, timeoutMs = 20000) {
    return new Promise((resolve, reject) => {
        let parsedUrl;
        try {
            parsedUrl = new URL(fullUrl);
        } catch (err) {
            return reject(new Error(`URL tidak valid: ${fullUrl}`));
        }
        const transport = parsedUrl.protocol === 'https:' ? https : http;
        const req = transport.request(
            parsedUrl,
            {
                method: 'GET',
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: 'application/json'
                },
                timeout: timeoutMs
            },
            (res) => {
                const chunks = [];
                res.on('data', (c) => chunks.push(c));
                res.on('end', () => {
                    const text = Buffer.concat(chunks).toString('utf8');
                    if (res.statusCode < 200 || res.statusCode >= 300) {
                        return reject(new Error(`HTTP ${res.statusCode} dari ${parsedUrl.pathname}: ${text.slice(0, 220)}`));
                    }
                    try {
                        const json = JSON.parse(text);
                        resolve(json);
                    } catch (e) {
                        // Sering kali ini halaman error HTML (mis. "Whoops, looks like something went wrong."),
                        // bukan JSON. Tampilkan potongan isi respons supaya penyebabnya terlihat.
                        const snippet = String(text || '').slice(0, 200).replace(/\s+/g, ' ').trim();
                        const looksHtml = /^\s*</.test(String(text || ''));
                        const hint = looksHtml ? ' (terdeteksi halaman HTML, bukan JSON — kemungkinan server Dapodik sibuk/gagal memproses permintaan)' : '';
                        reject(new Error(`Respons dari ${parsedUrl.pathname} bukan JSON valid.${hint} Awal isi respons: ${snippet}`));
                    }
                });
            }
        );
        req.on('timeout', () => {
            req.destroy();
            reject(new Error(`Koneksi timeout ke ${parsedUrl.origin}. Pastikan aplikasi Dapodik sedang berjalan.`));
        });
        req.on('error', (err) => {
            reject(new Error(`Gagal terhubung ke ${parsedUrl.origin}: ${err.message}`));
        });
        req.end();
    });
}

async function httpGetJsonWithRetry(fullUrl, token, timeoutMs = 20000, retries = 1) {
    let lastErr = null;
    for (let attempt = 0; attempt <= retries; attempt++) {
        try {
            return await httpGetJson(fullUrl, token, timeoutMs);
        } catch (err) {
            lastErr = err;
            if (attempt < retries) {
                await new Promise((resolve) => setTimeout(resolve, 600));
            }
        }
    }
    throw lastErr;
}

function normalizeRows(payload) {
    if (!payload) return [];
    if (Array.isArray(payload)) return payload;
    const candidate = payload.rows !== undefined ? payload.rows : (payload.data !== undefined ? payload.data : payload);
    if (Array.isArray(candidate)) return candidate;
    if (candidate && typeof candidate === 'object') {
        if (Object.keys(candidate).length === 0) return [];
        return [candidate];
    }
    return [];
}

function formatDapodikDateToIndo(rawDate) {
    const s = String(rawDate || '').trim();
    if (!s) return '';
    const mIso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (mIso) return `${mIso[3]}/${mIso[2]}/${mIso[1]}`;
    const mId = s.match(/^(\d{2})[\/\-](\d{2})[\/\-](\d{4})/);
    if (mId) return `${mId[1]}/${mId[2]}/${mId[3]}`;
    return s;
}

function normalizeGender(raw) {
    const v = String(raw || '').trim().toUpperCase();
    if (v === 'L' || v.startsWith('LAKI')) return 'L';
    if (v === 'P' || v.startsWith('PEREMPUAN')) return 'P';
    return '';
}

function extractClassNumber(...candidates) {
    for (const c of candidates) {
        const s = String(c || '').trim();
        if (!s) continue;
        const mExact = s.match(/^[1-6]$/);
        if (mExact) return mExact[0];
        const mWord = s.match(/(?:kelas|kls|tingkat)\s*([1-6])\b/i) || s.match(/\b([1-6])\s*[A-Z]?\b/);
        if (mWord) return mWord[1];
    }
    return '';
}

function normalizeEmpStatus(rawStatus) {
    const s = String(rawStatus || '').toUpperCase();
    if (s.includes('PPPK') || s.includes('P3K')) return 'PPPK';
    if (s.includes('PNS') || s.includes('CPNS')) return 'PNS';
    if (s) return 'Honorer';
    return 'Honorer';
}

function deriveTahunMasukFromDate(rawDate) {
    const s = String(rawDate || '').trim();
    if (!s) return '';
    let y = 0, m = 7;
    const mIso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    const mId = s.match(/^(\d{2})[\/\-](\d{2})[\/\-](\d{4})/);
    if (mIso) { y = Number(mIso[1]); m = Number(mIso[2]); }
    else if (mId) { y = Number(mId[3]); m = Number(mId[2]); }
    if (!y || y < 1990) return '';
    return m >= 7 ? `${y}/${y + 1}` : `${y - 1}/${y}`;
}

function deriveNickname(fullName) {
    const first = String(fullName || '').trim().split(/\s+/)[0] || '';
    if (!first) return '';
    return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
}

function parseParentJobAndStatus(rawJobStr, rawJobId) {
    const job = String(rawJobStr || '').trim();
    const id = String(rawJobId || '').trim();
    const lower = job.toLowerCase();
    if (id === '98' || lower.includes('meninggal') || lower.includes('alm')) {
        return { pekerjaan: '-', status: 'Meninggal' };
    }
    return { pekerjaan: job, status: 'Hidup' };
}

function formatWilayahPart(prefix, rawVal) {
    const v = String(rawVal || '').trim();
    if (!v || v === '-') return '';
    if (new RegExp(`^${prefix.replace('.', '\\.')}`, 'i').test(v)) return v;
    if (/^(desa|kel\.?|kelurahan)\s+/i.test(v) && /desa|kel/i.test(prefix)) return v;
    return `${prefix} ${v}`;
}

function cleanDapoText(raw) {
    const s = String(raw ?? '')
        .replace(/â€“|â€”/g, '–')
        .replace(/[\r\n]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    if (!s || s === '-' || s === '--') return '';
    return s;
}

function cleanDapoNik(raw) {
    const s = String(raw ?? '').replace(/\s+/g, '').trim();
    if (!s || s === '-' || /^0+$/.test(s)) return '';
    return s;
}

function cleanParentBirthYear(raw) {
    const m = String(raw ?? '').trim().match(/^(\d{4})$/);
    if (!m) return '';
    const y = Number(m[1]);
    if (y < 1930 || y > 2020) return '';
    return String(y);
}

function cleanDapoAlamat(rawAlamat, rawRt, rawRw, rawDusun) {
    const base = cleanDapoText(rawAlamat).replace(/^[-–—\s]+/, '').trim();
    const rtNum = String(rawRt ?? '').replace(/\D/g, '').trim();
    const rwNum = String(rawRw ?? '').replace(/\D/g, '').trim();
    const dusun = cleanDapoText(rawDusun).replace(/^[-–—\s]+/, '').trim();
    const parts = [];
    if (base) parts.push(base);
    if (rtNum && Number(rtNum) > 0 && !/\brt\.?\s*\d/i.test(base) && !/\b\d{1,3}\s*\/\s*\d{1,3}\b/.test(base)) {
        parts.push(`RT ${rtNum.padStart(3, '0')}`);
    }
    if (rwNum && Number(rwNum) > 0 && !/\brw\.?\s*\d/i.test(base) && !/\b\d{1,3}\s*\/\s*\d{1,3}\b/.test(base)) {
        parts.push(`RW ${rwNum.padStart(3, '0')}`);
    }
    if (dusun && !base.toLowerCase().includes(dusun.toLowerCase()) && !dusun.toLowerCase().includes(base.toLowerCase())) {
        parts.push(/^dusun\s+/i.test(dusun) ? dusun : `Dusun ${dusun}`);
    }
    return parts.join(', ');
}

function decodeXmlEntities(str) {
    return String(str || '')
        .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
        .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&');
}

function readZipEntries(buf) {
    const entries = new Map();
    // Cari End of Central Directory (EOCD: 0x06054b50)
    let eocdOffset = -1;
    for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65558); i--) {
        if (buf.readUInt32LE(i) === 0x06054b50) {
            eocdOffset = i;
            break;
        }
    }
    if (eocdOffset < 0) throw new Error('File XLSX tidak memiliki struktur ZIP yang valid.');
    const cdSize = buf.readUInt32LE(eocdOffset + 12);
    const cdOffset = buf.readUInt32LE(eocdOffset + 16);
    let pos = cdOffset;
    const cdEnd = cdOffset + cdSize;
    while (pos < cdEnd && pos + 46 <= buf.length) {
        if (buf.readUInt32LE(pos) !== 0x02014b50) break;
        const method = buf.readUInt16LE(pos + 10);
        const compSize = buf.readUInt32LE(pos + 20);
        const nameLen = buf.readUInt16LE(pos + 28);
        const extraLen = buf.readUInt16LE(pos + 30);
        const commentLen = buf.readUInt16LE(pos + 32);
        const localOffset = buf.readUInt32LE(pos + 42);
        const name = buf.toString('utf8', pos + 46, pos + 46 + nameLen);
        pos += 46 + nameLen + extraLen + commentLen;

        if (localOffset + 30 <= buf.length && buf.readUInt32LE(localOffset) === 0x04034b50) {
            const lhNameLen = buf.readUInt16LE(localOffset + 26);
            const lhExtraLen = buf.readUInt16LE(localOffset + 28);
            const dataStart = localOffset + 30 + lhNameLen + lhExtraLen;
            const rawSlice = buf.subarray(dataStart, dataStart + compSize);
            if (method === 0) {
                entries.set(name, rawSlice);
            } else if (method === 8) {
                entries.set(name, zlib.inflateRawSync(rawSlice));
            }
        }
    }
    return entries;
}

function parseXlsxToAoa(filePath) {
    const buf = fs.readFileSync(filePath);
    const entries = readZipEntries(buf);
    const sharedStrings = [];
    const ssBuf = entries.get('xl/sharedStrings.xml');
    if (ssBuf) {
        const ssXml = ssBuf.toString('utf8');
        const siRe = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
        let mSi;
        while ((mSi = siRe.exec(ssXml)) !== null) {
            let txt = '';
            const tRe = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
            let mT;
            while ((mT = tRe.exec(mSi[1])) !== null) {
                txt += decodeXmlEntities(mT[1]);
            }
            sharedStrings.push(txt);
        }
    }
    let sheetBuf = entries.get('xl/worksheets/sheet1.xml');
    if (!sheetBuf) {
        for (const [k, v] of entries.entries()) {
            if (/^xl\/worksheets\/sheet\d+\.xml$/i.test(k)) {
                sheetBuf = v;
                break;
            }
        }
    }
    if (!sheetBuf) throw new Error('Worksheet tidak ditemukan dalam file XLSX.');
    const sheetXml = sheetBuf.toString('utf8');
    const aoa = [];
    const rowRe = /<row\b[^>]*>([\s\S]*?)<\/row>/g;
    let mRow;
    while ((mRow = rowRe.exec(sheetXml)) !== null) {
        const rowMap = new Map();
        let maxCol = -1;
        const cellRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
        let mCell;
        while ((mCell = cellRe.exec(mRow[1])) !== null) {
            const attrs = mCell[1];
            const inner = mCell[2];
            if (inner === undefined) continue;
            const refMatch = attrs.match(/\br="([A-Z]+)\d+"/i);
            let colIdx = maxCol + 1;
            if (refMatch) {
                colIdx = 0;
                const letters = refMatch[1].toUpperCase();
                for (let k = 0; k < letters.length; k++) {
                    colIdx = colIdx * 26 + (letters.charCodeAt(k) - 64);
                }
                colIdx -= 1;
            }
            const tMatch = attrs.match(/\bt="([^"]+)"/i);
            const cellType = tMatch ? tMatch[1] : '';
            let val = '';
            if (cellType === 's') {
                const vMatch = inner.match(/<v>([\s\S]*?)<\/v>/);
                if (vMatch) val = sharedStrings[Number(vMatch[1])] ?? '';
            } else if (cellType === 'inlineStr') {
                const tRe = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
                let mT;
                while ((mT = tRe.exec(inner)) !== null) val += decodeXmlEntities(mT[1]);
            } else {
                const vMatch = inner.match(/<v>([\s\S]*?)<\/v>/);
                if (vMatch) val = decodeXmlEntities(vMatch[1]);
            }
            rowMap.set(colIdx, val);
            if (colIdx > maxCol) maxCol = colIdx;
        }
        const rowArr = [];
        for (let c = 0; c <= maxCol; c++) rowArr.push(rowMap.get(c) ?? '');
        aoa.push(rowArr);
    }
    return aoa;
}

function parseCsvToAoa(filePath) {
    let text = fs.readFileSync(filePath, 'utf8');
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
    // Deteksi delimiter: koma vs titik koma di baris header
    const sampleLines = text.split(/\r?\n/).slice(0, 8).join('\n');
    const commaCount = (sampleLines.match(/,/g) || []).length;
    const semiCount = (sampleLines.match(/;/g) || []).length;
    const delim = semiCount > commaCount ? ';' : ',';

    const aoa = [];
    let row = [];
    let field = '';
    let inQuotes = false;
    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (inQuotes) {
            if (ch === '"') {
                if (text[i + 1] === '"') {
                    field += '"';
                    i++;
                } else {
                    inQuotes = false;
                }
            } else {
                field += ch;
            }
        } else {
            if (ch === '"') {
                inQuotes = true;
            } else if (ch === delim) {
                row.push(field);
                field = '';
            } else if (ch === '\r') {
                if (text[i + 1] === '\n') i++;
                row.push(field);
                aoa.push(row);
                row = [];
                field = '';
            } else if (ch === '\n') {
                row.push(field);
                aoa.push(row);
                row = [];
                field = '';
            } else {
                field += ch;
            }
        }
    }
    if (field.length > 0 || row.length > 0) {
        row.push(field);
        aoa.push(row);
    }
    return aoa;
}

function findLocalDapodikPdExportFile(explicitPath = '') {
    if (explicitPath) {
        const resolved = path.isAbsolute(explicitPath) ? explicitPath : path.resolve(ROOT_DIR, explicitPath);
        if (fs.existsSync(resolved)) return resolved;
    }
    try {
        const candidates = fs.readdirSync(ROOT_DIR)
            .filter((name) => /^(daftar[_\s-]*pd|data[_\s-]*peserta[_\s-]*didik|peserta[_\s-]*didik).*\.(xlsx|csv)$/i.test(name))
            .map((name) => {
                const full = path.join(ROOT_DIR, name);
                const stat = fs.statSync(full);
                return { full, name, mtimeMs: stat.mtimeMs };
            })
            .sort((a, b) => b.mtimeMs - a.mtimeMs);
        if (candidates.length > 0) return candidates[0].full;
    } catch (e) {}
    return '';
}

function parseLocalDapodikPdExport(filePath) {
    if (!filePath || !fs.existsSync(filePath)) return null;
    const ext = path.extname(filePath).toLowerCase();
    const aoa = ext === '.xlsx' ? parseXlsxToAoa(filePath) : parseCsvToAoa(filePath);
    if (!Array.isArray(aoa) || aoa.length < 2) return null;

    let headerIdx = 0;
    for (let r = 0; r < Math.min(12, aoa.length); r++) {
        const joined = (aoa[r] || []).map((c) => String(c || '').toLowerCase()).join(' ');
        if (joined.includes('nama') && (joined.includes('nisn') || joined.includes('nipd') || joined.includes('nik'))) {
            headerIdx = r;
            break;
        }
    }

    const rowTop = aoa[headerIdx] || [];
    const rowNext = aoa[headerIdx + 1] || [];
    const topJoined = rowTop.map((c) => String(c || '').toLowerCase()).join(' ');
    const nextJoined = rowNext.map((c) => String(c || '').toLowerCase()).join(' ');
    const isGrouped =
        (topJoined.includes('data ayah') || topJoined.includes('data ibu') || topJoined.includes('data wali')) &&
        (nextJoined.includes('tahun lahir') || nextJoined.includes('jenjang pendidikan') || nextJoined.includes('pekerjaan'));

    const headers = [];
    const dataStartIdx = isGrouped ? headerIdx + 2 : headerIdx + 1;
    if (isGrouped) {
        const maxCols = Math.max(rowTop.length, rowNext.length);
        let activeGroup = '';
        for (let c = 0; c < maxCols; c++) {
            const topVal = String(rowTop[c] || '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
            const subVal = String(rowNext[c] || '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
            if (/^data\s+(ayah|ibu|wali)/i.test(topVal)) {
                activeGroup = topVal;
            } else if (topVal && !subVal) {
                activeGroup = '';
            }
            headers.push(activeGroup && subVal ? `${activeGroup} ${subVal}` : (topVal || subVal));
        }
    } else {
        rowTop.forEach((h) => headers.push(String(h || '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim()));
    }

    const normKey = (k) => String(k || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const keyIndexMap = {};
    headers.forEach((h, idx) => {
        const nk = normKey(h);
        if (nk && keyIndexMap[nk] === undefined) keyIndexMap[nk] = idx;
    });
    const getCell = (rowArr, patterns) => {
        for (const p of patterns) {
            if (keyIndexMap[p] !== undefined) {
                const v = rowArr[keyIndexMap[p]];
                if (v !== undefined && String(v).trim() !== '') return String(v);
            }
        }
        for (const p of patterns) {
            const foundKey = Object.keys(keyIndexMap).find((k) => k.includes(p));
            if (foundKey !== undefined) {
                const v = rowArr[keyIndexMap[foundKey]];
                if (v !== undefined && String(v).trim() !== '') return String(v);
            }
        }
        return '';
    };

    const records = [];
    for (let r = dataStartIdx; r < aoa.length; r++) {
        const arr = aoa[r];
        if (!Array.isArray(arr) || arr.every((v) => String(v || '').trim() === '')) continue;
        const nama = cleanDapoText(getCell(arr, ['namalengkap', 'namasiswa', 'nama']));
        const nisn = cleanDapoNik(getCell(arr, ['nisn']));
        const nipd = cleanDapoText(getCell(arr, ['nipd', 'nis']));
        if (!nama && !nisn && !nipd) continue;

        const anakKe = String(getCell(arr, ['anakkeberapa', 'anakke']) || '').replace(/\D/g, '');
        const rawJmlSaudara = String(getCell(arr, ['jmlsaudarakandung', 'jumlahsaudarakandung', 'jmlsaudara']) || '').replace(/\D/g, '');
        const jumlahSaudara = rawJmlSaudara && (Number(rawJmlSaudara) > 0 || anakKe === '1') ? rawJmlSaudara : '';
        const rawJarak = cleanDapoText(getCell(arr, ['jarakrumahkesekolahkm', 'jarakrumahkesekolah', 'jarakkm', 'jarak']));
        const jarakKm = rawJarak === '0' ? '< 1' : rawJarak;

        const penerimaKip = cleanDapoText(getCell(arr, ['penerimakip']));
        const penerimaKps = cleanDapoText(getCell(arr, ['penerimakps']));
        const layakPip = cleanDapoText(getCell(arr, ['layakpipusulandarisekolah', 'layakpip']));
        const alasanPip = cleanDapoText(getCell(arr, ['alasanlayakpip']));
        const isYa = (v) => /^(ya|1|true)$/i.test(String(v || '').trim());
        const isBantuan = isYa(penerimaKip) || isYa(penerimaKps) || isYa(layakPip);
        const cleanCardNo = (v) => {
            const t = cleanDapoText(v);
            return (!t || t === '0' || t === '1') ? '' : t;
        };
        const rawCardNo = cleanCardNo(getCell(arr, ['nomorkip', 'nokip'])) ||
            cleanCardNo(getCell(arr, ['nokps', 'nomorkps'])) ||
            cleanCardNo(getCell(arr, ['nomorkks', 'nokks']));
        let noKip = rawCardNo;
        if (!noKip && isYa(layakPip)) {
            noKip = (alasanPip && !/menolak/i.test(alasanPip)) ? `Layak PIP (${alasanPip})` : 'Layak PIP (Usulan Sekolah)';
        } else if (!noKip && isYa(penerimaKps)) {
            noKip = 'Penerima KPS/PKH';
        }

        const ayahNama = cleanDapoText(getCell(arr, ['dataayahnama', 'namaayah']));
        const ayahNik = cleanDapoNik(getCell(arr, ['dataayahnik', 'nikayah']));
        const ayahJobRaw = cleanDapoText(getCell(arr, ['dataayahpekerjaan', 'pekerjaanayah']));
        const ayahParsed = parseParentJobAndStatus(ayahJobRaw, '');
        const hasAyahIdentity = Boolean(ayahNama || ayahNik || ayahParsed.status === 'Meninggal');

        const ibuNama = cleanDapoText(getCell(arr, ['dataibunama', 'namaibu']));
        const ibuNik = cleanDapoNik(getCell(arr, ['dataibunik', 'nikibu']));
        const ibuJobRaw = cleanDapoText(getCell(arr, ['dataibupekerjaan', 'pekerjaanibu']));
        const ibuParsed = parseParentJobAndStatus(ibuJobRaw, '');
        const hasIbuIdentity = Boolean(ibuNama || ibuNik || ibuParsed.status === 'Meninggal');

        // PENTING: Dapodik mengisi default "Tidak sekolah" & "< Rp1.000.000" di kolom Data Wali walau Wali kosong.
        // Hanya isi data wali jika Nama Wali benar-benar terisi!
        const waliNama = cleanDapoText(getCell(arr, ['datawalinama', 'namawali']));
        const waliNik = waliNama ? cleanDapoNik(getCell(arr, ['datawalinik', 'nikwali'])) : '';
        const waliTtl = waliNama ? cleanParentBirthYear(getCell(arr, ['datawalitahunlahir', 'tahunlahirwali'])) : '';
        const waliPendidikan = waliNama ? cleanDapoText(getCell(arr, ['datawalijenjangpendidikan', 'pendidikanwali'])) : '';
        const waliPekerjaan = waliNama ? cleanDapoText(getCell(arr, ['datawalipekerjaan', 'pekerjaanwali'])) : '';
        const waliPenghasilan = waliNama ? cleanDapoText(getCell(arr, ['datawalipenghasilan', 'penghasilanwali'])) : '';

        const hp = cleanDapoText(getCell(arr, ['hp', 'nohp', 'telepon']));
        const rawKh = cleanDapoText(getCell(arr, ['kebutuhankhusus']));
        const kebutuhanKhusus = /^tidak\s*ada$/i.test(rawKh) ? 'Tidak Ada' : rawKh;

        const sekolahAsal = cleanDapoText(getCell(arr, ['sekolahasal', 'asalsekolah']));
        const rawBb = cleanDapoText(getCell(arr, ['beratbadan', 'berat']));
        const rawTb = cleanDapoText(getCell(arr, ['tinggibadan', 'tinggi']));

        records.push({
            name: nama,
            nis: nipd,
            nisn,
            gender: normalizeGender(getCell(arr, ['jk', 'jeniskelamin'])),
            birthPlace: cleanDapoText(getCell(arr, ['tempatlahir'])),
            birthDate: formatDapodikDateToIndo(getCell(arr, ['tanggallahir'])),
            rombelName: cleanDapoText(getCell(arr, ['rombelsaatini', 'rombel'])),
            heightCm: rawTb && rawTb !== '0' ? rawTb : '',
            weightKg: rawBb && rawBb !== '0' ? rawBb : '',
            nik: cleanDapoNik(getCell(arr, ['nik'])),
            noKk: cleanDapoNik(getCell(arr, ['nokk', 'nomorkk'])),
            noRegAkta: cleanDapoText(getCell(arr, ['noregistrasiaktalahir', 'noregaktalahir', 'akta'])),
            agama: cleanDapoText(getCell(arr, ['agama'])),
            alamatJalan: cleanDapoAlamat(
                getCell(arr, ['alamat']),
                getCell(arr, ['rt']),
                getCell(arr, ['rw']),
                getCell(arr, ['dusun'])
            ),
            kelurahan: cleanDapoText(getCell(arr, ['kelurahan', 'desa'])),
            kecamatan: cleanDapoText(getCell(arr, ['kecamatan'])),
            kodePos: cleanDapoText(getCell(arr, ['kodepos'])),
            tinggalBersama: cleanDapoText(getCell(arr, ['jenistinggal', 'tinggalbersama'])),
            transportasi: cleanDapoText(getCell(arr, ['alattransportasi', 'transportasi'])),
            noHp: hp,
            anakKe,
            jumlahSaudara,
            jarakKm,
            penerimaKip: isBantuan ? 'Ya' : 'Tidak',
            noKip,
            kebutuhanKhusus,
            sekolahAsal,
            noSeriIjazah: cleanDapoText(getCell(arr, ['noseriijazah', 'skhun'])),
            ayahNama,
            ayahNik,
            ayahTtl: hasAyahIdentity ? cleanParentBirthYear(getCell(arr, ['dataayahtahunlahir', 'tahunlahirayah'])) : '',
            ayahPendidikan: hasAyahIdentity ? cleanDapoText(getCell(arr, ['dataayahjenjangpendidikan', 'pendidikanayah'])) : '',
            ayahPekerjaan: hasAyahIdentity ? ayahParsed.pekerjaan : '',
            ayahPenghasilan: hasAyahIdentity ? cleanDapoText(getCell(arr, ['dataayahpenghasilan', 'penghasilanayah'])) : '',
            ayahStatus: hasAyahIdentity ? ayahParsed.status : 'Hidup',
            ibuNama,
            ibuNik,
            ibuTtl: hasIbuIdentity ? cleanParentBirthYear(getCell(arr, ['dataibutahunlahir', 'tahunlahiribu'])) : '',
            ibuPendidikan: hasIbuIdentity ? cleanDapoText(getCell(arr, ['dataibujenjangpendidikan', 'pendidikanibu'])) : '',
            ibuPekerjaan: hasIbuIdentity ? ibuParsed.pekerjaan : '',
            ibuPenghasilan: hasIbuIdentity ? cleanDapoText(getCell(arr, ['dataibupenghasilan', 'penghasilanibu'])) : '',
            ibuStatus: hasIbuIdentity ? ibuParsed.status : 'Hidup',
            waliNama,
            waliNik,
            waliTtl,
            waliPendidikan,
            waliPekerjaan,
            waliPenghasilan
        });
    }

    return {
        fileName: path.basename(filePath),
        filePath,
        totalRows: records.length,
        records
    };
}

function normalizeDapodikData(raw, fallbackNpsn, pdExport = null) {
    const sekolahRows = normalizeRows(raw.sekolah);
    const gtkRows = normalizeRows(raw.gtk);
    const rombelRows = normalizeRows(raw.rombel);
    const pdRows = normalizeRows(raw.pd);
    const penggunaRows = normalizeRows(raw.pengguna);

    // Peta data pengguna (email & HP/WA guru berdasarkan ptk_id)
    const penggunaByPtkId = {};
    penggunaRows.forEach((u) => {
        const pid = String(u.ptk_id || '').trim();
        if (!pid) return;
        const email = String(u.username || '').includes('@') ? String(u.username || '').trim() : '';
        const phone = String(u.no_hp || u.no_telepon || '').trim();
        const prev = penggunaByPtkId[pid] || {};
        penggunaByPtkId[pid] = {
            email: prev.email || email,
            phone: prev.phone || phone,
            alamat: prev.alamat || String(u.alamat || '').trim()
        };
    });

    const sch = sekolahRows[0] || {};
    const rombelClassMap = {};
    const rombelNameMap = {};
    const waliPtkClassMap = {};

    let detectedSemesterId = '';
    rombelRows.forEach((r) => {
        if (!detectedSemesterId && r.semester_id) detectedSemesterId = String(r.semester_id).trim();
        const rid = r.rombongan_belajar_id || r.id;
        const clsNum = extractClassNumber(r.tingkat_pendidikan_id, r.tingkat_pendidikan_id_str, r.nama);
        const jenis = String(r.jenis_rombel_str || r.jenis_rombel || '').toLowerCase();
        // Hanya rombel kelas REGULER (tingkat 1-6) yang boleh menentukan kelas siswa.
        // Rombel non-kelas (mis. Ekstrakurikuler "pramuka", tingkat 0/'-') DIABAIKAN,
        // agar tidak salah menempatkan kelas / kelas berbeda dari tingkatnya.
        const isRegulerOrKelas = !jenis || jenis.includes('kelas') || jenis.includes('reguler') || String(r.jenis_rombel) === '1';
        if (rid && clsNum && isRegulerOrKelas) {
            rombelClassMap[rid] = clsNum;
            rombelNameMap[rid] = r.nama || `Kelas ${clsNum}`;
        }
        if (r.ptk_id && clsNum && isRegulerOrKelas && !waliPtkClassMap[r.ptk_id]) {
            waliPtkClassMap[r.ptk_id] = clsNum;
        }
    });

    let principalFromGtk = null;
    const teachers = gtkRows.map((g) => {
        const roleText = `${g.jenis_ptk_id_str || ''} ${g.jabatan_ptk_id_str || ''} ${g.tugas_tambahan || ''}`.toLowerCase();
        const isPrincipal = roleText.includes('kepala sekolah');
        if (isPrincipal && !principalFromGtk) principalFromGtk = g;

        const waliCls = g.ptk_id ? (waliPtkClassMap[g.ptk_id] || '') : '';
        const isGuruKelas = Boolean(waliCls) || roleText.includes('guru kelas');
        const role = isPrincipal ? 'ADMIN' : (isGuruKelas && waliCls ? 'GURU_KELAS' : 'GURU_MAPEL');
        const assignedClass = role === 'GURU_KELAS' ? waliCls : 'ALL';

        const mapelMatch = String(g.jabatan_ptk_id_str || g.jenis_ptk_id_str || '').trim();
        const shortSubject = role === 'GURU_KELAS'
            ? `Guru Kelas ${assignedClass}`
            : (role === 'ADMIN' ? 'Kepala Sekolah' : (mapelMatch.toUpperCase().includes('PJOK') || mapelMatch.toLowerCase().includes('penjas') ? 'PJOK' : (mapelMatch || 'Guru Mapel')));

        const pInfo = g.ptk_id ? (penggunaByPtkId[String(g.ptk_id).trim()] || {}) : {};
        const pendStr = [g.pendidikan_terakhir, g.bidang_studi_terakhir].map(x => String(x || '').trim()).filter(Boolean).join(' - ');

        return {
            ptkId: g.ptk_id || '',
            name: String(g.nama || '').trim(),
            nip: String(g.nip || '').trim() || String(g.nuptk || '').trim() || '-',
            nuptk: String(g.nuptk || '').trim(),
            nik: String(g.nik || '').trim(),
            agama: String(g.agama_id_str || '').trim(),
            gender: normalizeGender(g.jenis_kelamin) || 'L',
            birthPlace: String(g.tempat_lahir || '').trim(),
            birthDate: formatDapodikDateToIndo(g.tanggal_lahir),
            empStatus: normalizeEmpStatus(g.status_kepegawaian_id_str || g.status_kepegawaian),
            pangkatGol: String(g.pangkat_golongan_terakhir || '-').trim() || '-',
            jabatanFungsional: String(g.jabatan_ptk_id_str || g.jenis_ptk_id_str || '').trim() || (isPrincipal ? 'Kepala Sekolah' : 'Guru'),
            education: pendStr || String(g.pendidikan_terakhir || '').trim(),
            role,
            assignedClass,
            shortSubject,
            emailBelajarId: String(g.email || pInfo.email || '').trim(),
            phoneWa: String(g.no_hp || g.nomor_telepon || pInfo.phone || '').trim(),
            extraTask: String(g.tugas_tambahan || '').trim() || (role === 'GURU_KELAS' ? `Wali Kelas ${assignedClass}` : '-')
        };
    }).filter((t) => t.name.length > 0);

    const rtRw = [
        sch.rt && !/rt\.?\s*\d/i.test(String(sch.alamat_jalan || '')) ? `RT ${String(sch.rt).padStart(3, '0')}` : '',
        sch.rw && !/rw\.?\s*\d/i.test(String(sch.alamat_jalan || '')) ? `RW ${String(sch.rw).padStart(3, '0')}` : ''
    ].filter(Boolean).join(' ');

    const defaultAlamatWilayah = [
        sch.desa_kelurahan ? formatWilayahPart('Desa', sch.desa_kelurahan) : '',
        sch.kecamatan ? formatWilayahPart('Kec.', sch.kecamatan) : '',
        sch.kabupaten_kota ? String(sch.kabupaten_kota).trim() : ''
    ].filter(Boolean).join(', ');

    const addressParts = [
        sch.alamat_jalan,
        rtRw,
        sch.desa_kelurahan ? formatWilayahPart('Desa', sch.desa_kelurahan) : '',
        sch.kecamatan ? formatWilayahPart('Kec.', sch.kecamatan) : '',
        sch.kabupaten_kota,
        sch.provinsi,
        sch.kode_pos ? String(sch.kode_pos).trim() : ''
    ].map((x) => String(x || '').trim()).filter(Boolean);

    const activeYearNum = detectedSemesterId && /^\d{5}$/.test(detectedSemesterId) ? Number(detectedSemesterId.slice(0, 4)) : 0;
    const school = {
        name: String(sch.nama || '').trim(),
        npsn: String(sch.npsn || fallbackNpsn || '').trim(),
        nss: String(sch.nss || '').trim(),
        address: addressParts.join(', '),
        defaultAlamatWilayah,
        desaKelurahan: String(sch.desa_kelurahan || '').trim(),
        kecamatan: String(sch.kecamatan || '').trim(),
        kabupatenKota: String(sch.kabupaten_kota || '').trim(),
        provinsi: String(sch.provinsi || '').trim(),
        kecamatanHeader: sch.kecamatan ? `KECAMATAN ${String(sch.kecamatan).replace(/^kec\.?\s*/i, '').trim().toUpperCase()}` : '',
        district: sch.kabupaten_kota ? `PEMERINTAH ${String(sch.kabupaten_kota).trim().toUpperCase()}` : '',
        postalCode: String(sch.kode_pos || '').trim(),
        phone: String(sch.nomor_telepon || '').trim(),
        email: String(sch.email || '').trim(),
        semesterId: detectedSemesterId,
        academicYear: activeYearNum ? `${activeYearNum}/${activeYearNum + 1}` : '',
        principalName: String(sch.nama_kepala_sekolah || sch.kepala_sekolah || (principalFromGtk ? principalFromGtk.nama : '') || '').trim(),
        principalNip: String(sch.nip_kepala_sekolah || (principalFromGtk ? (principalFromGtk.nip || principalFromGtk.nuptk) : '') || '').trim()
    };

    const studentsByClass = { '1': [], '2': [], '3': [], '4': [], '5': [], '6': [] };
    let skippedStudents = 0;
    const rombelMismatches = [];

    pdRows.forEach((pd) => {
        const name = String(pd.nama || '').trim();
        if (!name) return;
        // Kenali tiga sumber kelas secara terpisah:
        const rid = pd.rombongan_belajar_id;
        const rombelCls = rombelClassMap[rid] || '';                                   // kelas dari rombel TERDAFTAR (sumber utama)
        const nameCls = extractClassNumber(pd.nama_rombel, rombelNameMap[rid]);         // kelas dari nama rombel siswa
        const levelCls = extractClassNumber(pd.tingkat_pendidikan_id, pd.tingkat_pendidikan_id_str); // tingkat pendidikan siswa
        // PENTING (revisi anti "salah rombel"): KELAS SISWA = keanggotaan rombel NYATA,
        // bukan sekadar tingkat pendidikan. Urutan: rombel terdaftar -> nama rombel -> tingkat.
        const clsNum = rombelCls || nameCls || levelCls;
        if (!clsNum || !studentsByClass[clsNum]) {
            skippedStudents++;
            return;
        }
        // Catat bila TINGKAT pendidikan siswa berbeda dari KELAS rombel (mis. salah rombel / kelas != tingkat),
        // tapi tetap tempatkan mengikuti rombel nyata + beri tanda untuk dicek.
        if (levelCls && rombelCls && levelCls !== rombelCls) {
            rombelMismatches.push({
                name,
                nisn: String(pd.nisn || '').trim(),
                assignedClass: rombelCls,
                level: levelCls,
                namaRombel: String(pd.nama_rombel || rombelNameMap[rid] || '').trim(),
                tingkat: String(pd.tingkat_pendidikan_id_str || pd.tingkat_pendidikan_id || '').trim(),
                rombonganBelajarId: String(rid || '').trim()
            });
        }
        const jenisPendaftaran = String(pd.jenis_pendaftaran_id_str || '').trim();
        const isPindahan = /pindah/i.test(jenisPendaftaran) || String(pd.jenis_pendaftaran_id) === '2';
        const sekolahAsal = String(pd.sekolah_asal || '').trim();
        const asalJenis = isPindahan
            ? 'PINDAHAN'
            : (sekolahAsal ? (/\b(tk|ra|paud|kb|sps|tpa)\b|kelompok bermain|taman kanak|raudhatul/i.test(sekolahAsal) ? 'TK' : 'PINDAHAN') : 'RUMAH');
        const ayahParsed = parseParentJobAndStatus(pd.pekerjaan_ayah_id_str, pd.pekerjaan_ayah_id);
        const ibuParsed = parseParentJobAndStatus(pd.pekerjaan_ibu_id_str, pd.pekerjaan_ibu_id);
        const phonePrimary = String(pd.nomor_telepon_seluler || pd.nomor_telepon_rumah || pd.no_hp || '').trim();
        const pdWilayah = [
            pd.desa_kelurahan,
            pd.kecamatan,
            pd.kabupaten_kota
        ].map(v => String(v || '').trim()).filter(Boolean).join(', ');
        const pdTglMasuk = formatDapodikDateToIndo(pd.tanggal_masuk_sekolah);

        studentsByClass[clsNum].push({
            name,
            gender: normalizeGender(pd.jenis_kelamin),
            nis: String(pd.nipd || pd.nis || '').trim(),
            nisn: String(pd.nisn || '').trim(),
            birthPlace: String(pd.tempat_lahir || '').trim(),
            birthDate: formatDapodikDateToIndo(pd.tanggal_lahir),
            motherName: String(pd.nama_ibu || '').trim(),
            fatherName: String(pd.nama_ayah || '').trim(),
            heightCm: pd.tinggi_badan ? String(pd.tinggi_badan).trim() : '',
            weightKg: pd.berat_badan ? String(pd.berat_badan).trim() : '',
            rombelName: String(pd.nama_rombel || rombelNameMap[rid] || `Kelas ${clsNum}`).trim(),
            level: levelCls || clsNum,
            rombelMismatch: Boolean(levelCls && rombelCls && levelCls !== rombelCls),
            dapodikExtra: {
                noInduk: String(pd.nipd || pd.nis || '').trim(),
                tahunMasuk: deriveTahunMasukFromDate(pd.tanggal_masuk_sekolah),
                diterimaKelas: isPindahan ? `Kelas ${clsNum}` : 'Kelas 1',
                diterimaTgl: pdTglMasuk,
                jenisPendaftaran,
                namaPanggilan: deriveNickname(name),
                nik: String(pd.nik || '').trim(),
                noKk: String(pd.nomor_kk || pd.no_kk || '').trim(),
                noRegAkta: String(pd.no_registrasi_akta_lahir || '').trim(),
                agama: String(pd.agama_id_str || pd.agama || '').trim(),
                anakKe: String(pd.anak_keberapa || '').trim(),
                jumlahSaudara: String(pd.jumlah_saudara_kandung || '').trim(),
                alamatJalan: [
                    pd.alamat_jalan,
                    pd.rt ? `RT ${String(pd.rt).padStart(3, '0')}` : '',
                    pd.rw ? `RW ${String(pd.rw).padStart(3, '0')}` : '',
                    pd.dusun ? `Dusun ${pd.dusun}` : ''
                ].map(v => String(v || '').trim()).filter(Boolean).join(', '),
                alamatWilayah: pdWilayah || defaultAlamatWilayah,
                noHp: phonePrimary,
                tinggalBersama: String(pd.jenis_tinggal_id_str || '').trim(),
                jarakKm: String(pd.jarak_rumah_ke_sekolah_km || '').trim(),
                transportasi: String(pd.alat_transportasi_id_str || '').trim(),
                penerimaKip: String(pd.penerima_kip || '').trim(),
                noKip: String(pd.nomor_kip || pd.nomor_kps || '').trim(),
                kebutuhanKhusus: String(pd.kebutuhan_khusus || '').trim(),
                tanggalMasuk: pdTglMasuk,
                sekolahAsal,
                asalJenis,
                kurikulum: String(pd.kurikulum_id_str || '').trim(),
                semesterId: String(pd.semester_id || detectedSemesterId || '').trim(),
                ayahNik: String(pd.nik_ayah || '').trim(),
                ayahTtl: String(pd.tahun_lahir_ayah || '').trim(),
                ayahPendidikan: String(pd.pendidikan_ayah_id_str || '').trim(),
                ayahPekerjaan: ayahParsed.pekerjaan,
                ayahPenghasilan: String(pd.penghasilan_ayah_id_str || '').trim(),
                ayahStatus: ayahParsed.status,
                ayahHp: phonePrimary,
                ibuNik: String(pd.nik_ibu || '').trim(),
                ibuTtl: String(pd.tahun_lahir_ibu || '').trim(),
                ibuPendidikan: String(pd.pendidikan_ibu_id_str || '').trim(),
                ibuPekerjaan: ibuParsed.pekerjaan,
                ibuPenghasilan: String(pd.penghasilan_ibu_id_str || '').trim(),
                ibuStatus: ibuParsed.status,
                ibuHp: phonePrimary,
                waliNama: String(pd.nama_wali || '').trim(),
                waliNik: String(pd.nik_wali || '').trim(),
                waliTtl: String(pd.tahun_lahir_wali || '').trim(),
                waliPendidikan: String(pd.pendidikan_wali_id_str || '').trim(),
                waliPekerjaan: String(pd.pekerjaan_wali_id_str || '').trim(),
                waliPenghasilan: String(pd.penghasilan_wali_id_str || '').trim()
            }
        });
    });

    // Gabungkan data lengkap 66 kolom dari Ekspor Daftar Peserta Didik Dapodik (.xlsx / .csv) jika tersedia
    let pdExportMatched = 0;
    if (pdExport && Array.isArray(pdExport.records) && pdExport.records.length > 0) {
        const normNameKey = (v) => String(v || '').toLowerCase().replace(/\s+/g, ' ').trim();
        const byNisn = new Map();
        const byNis = new Map();
        const byName = new Map();
        pdExport.records.forEach((rec) => {
            if (rec.nisn) byNisn.set(rec.nisn, rec);
            if (rec.nis) byNis.set(rec.nis, rec);
            if (rec.name) byName.set(normNameKey(rec.name), rec);
        });

        const schKecNorm = String(school.kecamatan || '').replace(/^kec\.?\s*/i, '').trim().toLowerCase();
        const buildWilayahFromExport = (rec) => {
            const kelPart = rec.kelurahan ? formatWilayahPart('Desa', rec.kelurahan) : '';
            const kecPart = rec.kecamatan ? formatWilayahPart('Kec.', rec.kecamatan) : '';
            const recKecNorm = String(rec.kecamatan || '').replace(/^kec\.?\s*/i, '').trim().toLowerCase();
            const sameKec = !recKecNorm || !schKecNorm || recKecNorm === schKecNorm;
            const kabPart = sameKec && school.kabupatenKota ? school.kabupatenKota : '';
            const base = [kelPart, kecPart, kabPart].filter(Boolean).join(', ');
            if (!base) return defaultAlamatWilayah;
            return rec.kodePos ? `${base} ${rec.kodePos}` : base;
        };

        ['1', '2', '3', '4', '5', '6'].forEach((cls) => {
            studentsByClass[cls].forEach((stu) => {
                const rec =
                    (stu.nisn && byNisn.get(stu.nisn)) ||
                    (stu.nis && byNis.get(stu.nis)) ||
                    byName.get(normNameKey(stu.name)) ||
                    null;
                if (!rec) return;
                pdExportMatched++;

                if (!stu.gender && rec.gender) stu.gender = rec.gender;
                if (!stu.nis && rec.nis) stu.nis = rec.nis;
                if (!stu.nisn && rec.nisn) stu.nisn = rec.nisn;
                if (!stu.birthPlace && rec.birthPlace) stu.birthPlace = rec.birthPlace;
                if (!stu.birthDate && rec.birthDate) stu.birthDate = rec.birthDate;
                if (!stu.fatherName && rec.ayahNama) stu.fatherName = rec.ayahNama;
                if (!stu.motherName && rec.ibuNama) stu.motherName = rec.ibuNama;
                if (!stu.heightCm && rec.heightCm) stu.heightCm = rec.heightCm;
                if (!stu.weightKg && rec.weightKg) stu.weightKg = rec.weightKg;

                const ex = stu.dapodikExtra || {};
                const pick = (cur, next) => (String(next || '').trim() ? String(next).trim() : String(cur || '').trim());

                ex.nik = pick(ex.nik, rec.nik);
                ex.noKk = pick(ex.noKk, rec.noKk);
                ex.noRegAkta = pick(ex.noRegAkta, rec.noRegAkta);
                ex.agama = pick(ex.agama, rec.agama);
                ex.anakKe = pick(ex.anakKe, rec.anakKe);
                ex.jumlahSaudara = pick(ex.jumlahSaudara, rec.jumlahSaudara);
                ex.alamatJalan = pick(ex.alamatJalan, rec.alamatJalan);
                const expWil = buildWilayahFromExport(rec);
                if (expWil) ex.alamatWilayah = expWil;
                ex.noHp = pick(ex.noHp, rec.noHp);
                ex.tinggalBersama = pick(ex.tinggalBersama, rec.tinggalBersama);
                ex.jarakKm = pick(ex.jarakKm, rec.jarakKm);
                ex.transportasi = pick(ex.transportasi, rec.transportasi);
                ex.penerimaKip = rec.penerimaKip || ex.penerimaKip;
                ex.noKip = pick(ex.noKip, rec.noKip);
                if (rec.kebutuhanKhusus) ex.kebutuhanKhusus = rec.kebutuhanKhusus;
                if (rec.sekolahAsal && !ex.sekolahAsal) {
                    ex.sekolahAsal = rec.sekolahAsal;
                    if (!ex.asalJenis || ex.asalJenis === 'RUMAH') {
                        ex.asalJenis = /\b(tk|ra|paud|kb|sps|tpa)\b|kelompok bermain|taman kanak|raudhatul/i.test(rec.sekolahAsal) ? 'TK' : 'PINDAHAN';
                    }
                }
                if (rec.noSeriIjazah) ex.noTglIjazah = pick(ex.noTglIjazah, rec.noSeriIjazah);

                ex.ayahNik = pick(ex.ayahNik, rec.ayahNik);
                ex.ayahTtl = pick(ex.ayahTtl, rec.ayahTtl);
                ex.ayahPendidikan = pick(ex.ayahPendidikan, rec.ayahPendidikan);
                ex.ayahPekerjaan = pick(ex.ayahPekerjaan, rec.ayahPekerjaan);
                ex.ayahPenghasilan = pick(ex.ayahPenghasilan, rec.ayahPenghasilan);
                if (rec.ayahStatus === 'Meninggal') {
                    ex.ayahStatus = 'Meninggal';
                    ex.ayahPekerjaan = '-';
                }
                ex.ayahHp = pick(ex.ayahHp, rec.noHp);

                ex.ibuNik = pick(ex.ibuNik, rec.ibuNik);
                ex.ibuTtl = pick(ex.ibuTtl, rec.ibuTtl);
                ex.ibuPendidikan = pick(ex.ibuPendidikan, rec.ibuPendidikan);
                ex.ibuPekerjaan = pick(ex.ibuPekerjaan, rec.ibuPekerjaan);
                ex.ibuPenghasilan = pick(ex.ibuPenghasilan, rec.ibuPenghasilan);
                if (rec.ibuStatus === 'Meninggal') {
                    ex.ibuStatus = 'Meninggal';
                    ex.ibuPekerjaan = '-';
                }
                ex.ibuHp = pick(ex.ibuHp, rec.noHp);

                if (rec.waliNama) {
                    ex.waliNama = rec.waliNama;
                    ex.waliNik = pick(ex.waliNik, rec.waliNik);
                    ex.waliTtl = pick(ex.waliTtl, rec.waliTtl);
                    ex.waliPendidikan = pick(ex.waliPendidikan, rec.waliPendidikan);
                    ex.waliPekerjaan = pick(ex.waliPekerjaan, rec.waliPekerjaan);
                    ex.waliPenghasilan = pick(ex.waliPenghasilan, rec.waliPenghasilan);
                } else {
                    // Bersihkan default sampah wali bila nama wali kosong
                    ex.waliNama = '';
                    ex.waliNik = '';
                    ex.waliTtl = '';
                    ex.waliPendidikan = '';
                    ex.waliPekerjaan = '';
                    ex.waliPenghasilan = '';
                }
                stu.dapodikExtra = ex;
            });
        });
    }

    const allStudentsFlat = ['1', '2', '3', '4', '5', '6'].flatMap((c) => studentsByClass[c]);
    const bukuIndukCoverage = {
        total: allStudentsFlat.length,
        pdExportFile: pdExport ? pdExport.fileName : '',
        pdExportMatched,
        nik: allStudentsFlat.filter((s) => s.dapodikExtra?.nik).length,
        noKk: allStudentsFlat.filter((s) => s.dapodikExtra?.noKk).length,
        noRegAkta: allStudentsFlat.filter((s) => s.dapodikExtra?.noRegAkta).length,
        alamat: allStudentsFlat.filter((s) => s.dapodikExtra?.alamatJalan && s.dapodikExtra?.alamatWilayah).length,
        tinggalTransport: allStudentsFlat.filter((s) => s.dapodikExtra?.tinggalBersama && s.dapodikExtra?.transportasi).length,
        jarakKm: allStudentsFlat.filter((s) => s.dapodikExtra?.jarakKm).length,
        ayahLengkap: allStudentsFlat.filter((s) => s.fatherName && (s.dapodikExtra?.ayahNik || s.dapodikExtra?.ayahPendidikan)).length,
        ibuLengkap: allStudentsFlat.filter((s) => s.motherName && (s.dapodikExtra?.ibuNik || s.dapodikExtra?.ibuPendidikan)).length,
        waliAda: allStudentsFlat.filter((s) => s.dapodikExtra?.waliNama).length,
        kipPipYa: allStudentsFlat.filter((s) => s.dapodikExtra?.penerimaKip === 'Ya').length,
        tbBb: allStudentsFlat.filter((s) => s.heightCm && s.weightKg).length,
        sekolahAsal: allStudentsFlat.filter((s) => s.dapodikExtra?.sekolahAsal).length
    };

    const summary = {
        totalTeachers: teachers.length,
        totalStudents: allStudentsFlat.length,
        skippedStudents,
        mismatchCount: rombelMismatches.length,
        rombelMismatches,
        bukuIndukCoverage,
        perClass: {
            '1': studentsByClass['1'].length,
            '2': studentsByClass['2'].length,
            '3': studentsByClass['3'].length,
            '4': studentsByClass['4'].length,
            '5': studentsByClass['5'].length,
            '6': studentsByClass['6'].length
        }
    };

    return {
        format: 'SIGURU_DAPODIK_V1',
        fetchedAt: new Date().toISOString(),
        npsn: school.npsn,
        school,
        teachers,
        studentsByClass,
        summary
    };
}

function sanitizeBaseUrl(rawInput) {
    let cleaned = String(rawInput || '').trim();
    if (!cleaned) return '';
    while (/^(https?:\/\/)+(https?:\/\/)/i.test(cleaned)) {
        cleaned = cleaned.replace(/^https?:\/\//i, '');
    }
    if (!/^https?:\/\//i.test(cleaned)) {
        if (/^(localhost\b|\d{1,3}(?:\.\d{1,3}){3}\b)/i.test(cleaned) || /[.:]/.test(cleaned)) {
            cleaned = `http://${cleaned}`;
        } else {
            return '';
        }
    }
    cleaned = cleaned.replace(/\/+$/, '');
    try {
        const parsed = new URL(cleaned);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
        const host = String(parsed.hostname || '').toLowerCase();
        if (!host || host === 'http' || host === 'https') return '';
        const isValidHost = host === 'localhost' || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) || host.includes('.');
        if (!isValidHost) return '';
        const cleanPath = parsed.pathname.replace(/\/+$/, '');
        return `${parsed.origin}${cleanPath}`;
    } catch (e) {
        return '';
    }
}

async function pullDapodikPayload(options = {}) {
    const saved = loadLocalConfig();
    const rawUrl = options.baseUrl || saved.baseUrl || 'http://localhost:5774';
    const baseUrl = sanitizeBaseUrl(rawUrl);
    if (!baseUrl) {
        throw new Error(`Alamat Server Dapodik tidak valid ("${rawUrl}"). Contoh yang benar: http://localhost:5774`);
    }

    const npsn = String(options.npsn || saved.npsn || '').trim();
    if (!npsn) {
        throw new Error('NPSN sekolah wajib diisi.');
    }

    const token = String(options.token || saved.token || '').trim();
    if (!token) {
        throw new Error('Web Token Dapodik wajib diisi.');
    }

    const mode = String(options.mode || 'all').trim();
    const autoMergePd = options.autoMergePd !== false;
    const saveJson = options.saveJson !== false;
    const rememberConfig = Boolean(options.rememberConfig);

    if (rememberConfig) {
        saveLocalConfig({ baseUrl, npsn, token });
    }

    const q = encodeURIComponent(npsn);
    const raw = {};
    const needStudents = mode === 'all' || mode === 'students_merge' || mode === 'students_replace';

    // Kirim permintaan satu per satu (sekuensial) karena Web Service Dapodik lokal
    // tidak stabil menerima request paralel.
    if (mode === 'test') {
        raw.sekolah = await httpGetJsonWithRetry(`${baseUrl}/WebService/getSekolah?npsn=${q}`, token);
    } else if (mode === 'school') {
        raw.sekolah = await httpGetJsonWithRetry(`${baseUrl}/WebService/getSekolah?npsn=${q}`, token);
        raw.gtk = await httpGetJsonWithRetry(`${baseUrl}/WebService/getGtk?npsn=${q}`, token);
    } else if (mode === 'teachers') {
        raw.gtk = await httpGetJsonWithRetry(`${baseUrl}/WebService/getGtk?npsn=${q}`, token);
        try {
            raw.pengguna = await httpGetJsonWithRetry(`${baseUrl}/WebService/getPengguna?npsn=${q}`, token, 10000);
        } catch (eOpt) {}
        raw.rombel = await httpGetJsonWithRetry(`${baseUrl}/WebService/getRombonganBelajar?npsn=${q}`, token);
    } else if (mode === 'students_merge' || mode === 'students_replace') {
        try {
            raw.sekolah = await httpGetJsonWithRetry(`${baseUrl}/WebService/getSekolah?npsn=${q}`, token, 12000);
        } catch (eOpt) {}
        raw.rombel = await httpGetJsonWithRetry(`${baseUrl}/WebService/getRombonganBelajar?npsn=${q}`, token);
        raw.pd = await httpGetJsonWithRetry(`${baseUrl}/WebService/getPesertaDidik?npsn=${q}`, token);
    } else {
        raw.sekolah = await httpGetJsonWithRetry(`${baseUrl}/WebService/getSekolah?npsn=${q}`, token);
        raw.gtk = await httpGetJsonWithRetry(`${baseUrl}/WebService/getGtk?npsn=${q}`, token);
        try {
            raw.pengguna = await httpGetJsonWithRetry(`${baseUrl}/WebService/getPengguna?npsn=${q}`, token, 10000);
        } catch (eOpt) {}
        raw.rombel = await httpGetJsonWithRetry(`${baseUrl}/WebService/getRombonganBelajar?npsn=${q}`, token);
        raw.pd = await httpGetJsonWithRetry(`${baseUrl}/WebService/getPesertaDidik?npsn=${q}`, token);
    }

    let pdExport = null;
    if (autoMergePd && needStudents) {
        const localPdFile = findLocalDapodikPdExportFile(options.pdFile || '');
        if (localPdFile) {
            try {
                pdExport = parseLocalDapodikPdExport(localPdFile);
            } catch (ePd) {
                console.warn(`[PERINGATAN] Gagal membaca file pelengkap PD (${path.basename(localPdFile)}): ${ePd.message}`);
            }
        }
    }

    const payload = normalizeDapodikData(raw, npsn, pdExport);
    let savedJsonPath = '';
    if (saveJson && mode !== 'test') {
        fs.writeFileSync(OUTPUT_JSON_PATH, JSON.stringify(payload, null, 2), 'utf8');
        savedJsonPath = OUTPUT_JSON_PATH;
    }

    return {
        payload,
        meta: {
            mode,
            baseUrl,
            npsn,
            pdExportFile: pdExport ? pdExport.fileName : '',
            savedJsonPath
        }
    };
}

export {
    sanitizeBaseUrl,
    loadLocalConfig,
    saveLocalConfig,
    findLocalDapodikPdExportFile,
    pullDapodikPayload,
    LOCAL_CFG_PATH,
    OUTPUT_JSON_PATH,
    ROOT_DIR
};

async function main() {
    console.log('============================================================================');
    console.log('  SI-GURU AI — TARIK DATA DAPODIK (SEKOLAH, GURU/GTK, & SISWA KELAS 1-6)');
    console.log('============================================================================\n');

    const cli = parseCliArgs(process.argv.slice(2));
    const saved = loadLocalConfig();
    const prompt = createPromptHelper();

    try {
        const savedValidUrl = sanitizeBaseUrl(saved.baseUrl);
        const defUrl = sanitizeBaseUrl(cli.url) || savedValidUrl || 'http://localhost:5774';
        const baseUrlInput = cli.url || (cli.auto && defUrl) || (await prompt.ask(`Alamat Server Dapodik [${defUrl}] (tekan Enter jika sudah benar): `)) || defUrl;
        const baseUrl = sanitizeBaseUrl(baseUrlInput);
        if (!baseUrl) {
            throw new Error(`Alamat Server Dapodik tidak valid ("${baseUrlInput}"). Contoh yang benar: http://localhost:5774`);
        }
        if (baseUrlInput && baseUrl !== baseUrlInput.replace(/\/+$/, '')) {
            console.log(`[INFO] Alamat otomatis dirapikan menjadi: ${baseUrl}`);
        }

        const defNpsn = cli.npsn || saved.npsn || '';
        const npsn = cli.npsn || (cli.auto && defNpsn) || (await prompt.ask(`NPSN Sekolah${defNpsn ? ` [${defNpsn}]` : ''}: `)) || defNpsn;
        if (!npsn) {
            throw new Error('NPSN wajib diisi!');
        }

        const defToken = cli.token || saved.token || '';
        const tokenHint = defToken ? ` [sudah tersimpan, tekan Enter untuk pakai]` : '';
        const token = cli.token || (cli.auto && defToken) || (await prompt.ask(`Web Token Dapodik${tokenHint}: `)) || defToken;
        if (!token) {
            throw new Error('Web Token Dapodik wajib diisi!');
        }

        const wasCorruptedUrlRepaired = Boolean(saved.baseUrl && saved.baseUrl !== baseUrl && saved.token);
        if (wasCorruptedUrlRepaired && saved.npsn === npsn && saved.token === token) {
            fs.writeFileSync(LOCAL_CFG_PATH, JSON.stringify({ baseUrl, npsn, token }, null, 2), 'utf8');
            console.log('[INFO] Konfigurasi alamat di dapodik.local.json otomatis diperbaiki.');
        } else if (!cli.auto && !cli.token && (!saved.token || saved.npsn !== npsn || saved.baseUrl !== baseUrl)) {
            const saveAns = await prompt.ask('Simpan URL, NPSN & Token ke dapodik.local.json (khusus PC ini)? (y/N): ');
            if (saveAns.toLowerCase() === 'y' || saveAns.toLowerCase() === 'ya') {
                fs.writeFileSync(LOCAL_CFG_PATH, JSON.stringify({ baseUrl, npsn, token }, null, 2), 'utf8');
                console.log('Konfigurasi disimpan lokal ke dapodik.local.json (otomatis diabaikan Git).');
            }
        }

        console.log(`\nMenghubungi Web Service Dapodik di ${baseUrl} (NPSN: ${npsn})...`);
        const q = encodeURIComponent(npsn);

        // PENTING: kirim permintaan SATU PER SATU (sekuensial), JANGAN paralel (Promise.all).
        // Web Service Dapodik lokal tidak stabil menerima beberapa permintaan bersamaan dan
        // kerap membalas halaman error HTML "Whoops, looks like something went wrong." alih-alih JSON.
        const sekolah = await httpGetJson(`${baseUrl}/WebService/getSekolah?npsn=${q}`, token);
        const gtk = await httpGetJson(`${baseUrl}/WebService/getGtk?npsn=${q}`, token);
        let pengguna = null;
        try {
            pengguna = await httpGetJson(`${baseUrl}/WebService/getPengguna?npsn=${q}`, token, 10000);
        } catch (eOpt) {
            // Endpoint getPengguna opsional (untuk melengkapi email & HP guru)
        }
        const rombel = await httpGetJson(`${baseUrl}/WebService/getRombonganBelajar?npsn=${q}`, token);
        const pd = await httpGetJson(`${baseUrl}/WebService/getPesertaDidik?npsn=${q}`, token);

        const localPdFile = findLocalDapodikPdExportFile(cli.pdFile || '');
        let pdExport = null;
        if (localPdFile) {
            try {
                pdExport = parseLocalDapodikPdExport(localPdFile);
                if (pdExport) {
                    console.log(`[AUTO-GABUNG] Ditemukan ekspor Dapodik PD: ${pdExport.fileName} (${pdExport.totalRows} baris biodata lengkap 66 kolom).`);
                }
            } catch (ePd) {
                console.warn(`[PERINGATAN] Gagal membaca file pelengkap PD (${path.basename(localPdFile)}): ${ePd.message}`);
            }
        }

        const payload = normalizeDapodikData({ sekolah, gtk, pengguna, rombel, pd }, npsn, pdExport);
        fs.writeFileSync(OUTPUT_JSON_PATH, JSON.stringify(payload, null, 2), 'utf8');

        const cov = payload.summary.bukuIndukCoverage || {};
        console.log('\n[BERHASIL] Data Dapodik berhasil ditarik!');
        console.log('----------------------------------------------------------------------------');
        console.log(`Sekolah       : ${payload.school.name || '-'} (NPSN: ${payload.npsn})`);
        console.log(`Kepala Sekolah: ${payload.school.principalName || '-'}`);
        console.log(`Total Guru/GTK: ${payload.summary.totalTeachers} orang`);
        console.log(`Total Siswa   : ${payload.summary.totalStudents} siswa`);
        console.log(
            `Per Kelas     : K1=${payload.summary.perClass['1']} | K2=${payload.summary.perClass['2']} | K3=${payload.summary.perClass['3']} | K4=${payload.summary.perClass['4']} | K5=${payload.summary.perClass['5']} | K6=${payload.summary.perClass['6']}`
        );
        if (cov.total) {
            console.log('----------------------------------------------------------------------------');
            console.log(`KELENGKAPAN BUKU INDUK (${cov.pdExportFile ? `Gabung Web Service + ${cov.pdExportFile}` : 'Web Service Dapodik'}):`);
            console.log(`  • NIK: ${cov.nik}/${cov.total} | No. KK: ${cov.noKk}/${cov.total} | Akta Lahir: ${cov.noRegAkta}/${cov.total}`);
            console.log(`  • Alamat+Wilayah: ${cov.alamat}/${cov.total} | Tinggal+Transport: ${cov.tinggalTransport}/${cov.total} | Jarak: ${cov.jarakKm}/${cov.total}`);
            console.log(`  • Data Ayah Lengkap: ${cov.ayahLengkap}/${cov.total} | Data Ibu Lengkap: ${cov.ibuLengkap}/${cov.total} | Wali: ${cov.waliAda} siswa`);
            console.log(`  • Layak PIP/KPS/KIP: ${cov.kipPipYa}/${cov.total} | TB & BB: ${cov.tbBb}/${cov.total} | Sekolah Asal: ${cov.sekolahAsal}/${cov.total}`);
        }
        console.log('----------------------------------------------------------------------------');
        console.log(`File hasil    : ${OUTPUT_JSON_PATH}`);
        console.log('Langkah akhir : Buka SI-GURU AI (Login Admin) -> Menu "Ambil Data Dapodik" -> klik "Impor File DATA-DAPODIK-SIGURU.json" -> pilih file ini.\n');
    } catch (err) {
        console.error('\n[GAGAL]', err.message);
        console.error('Pastikan:');
        console.error('  1. Aplikasi Dapodik dalam kondisi aktif & Web Service tidak diblokir firewall.');
        console.error('  2. Nama aplikasi & Web Token di Pengaturan Web Service Dapodik sudah benar.');
        console.error('  3. Jika dijalankan dari komputer lain di jaringan sekolah, ganti localhost menjadi IP komputer Dapodik (mis. http://192.168.1.10:5774).\n');
        process.exitCode = 1;
    } finally {
        prompt.close();
    }
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]).toLowerCase() === path.resolve(__filename).toLowerCase();
if (isDirectRun) {
    main();
}
