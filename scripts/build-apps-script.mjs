/**
 * ============================================================================
 * SI-GURU AI — BUILD & VALIDASI APPS SCRIPT ANTI-BLANK (build-apps-script.mjs)
 * ============================================================================
 * Menyiapkan apps-script/index.html dari index.html utama:
 * 1. Menghapus referensi file lokal relatif (./env.config.js, ./manifest.json)
 *    yang menyebabkan 404/error di iframe Google Apps Script.
 * 2. Memadatkan spasi indentasi & komentar HTML/CSS/JS di luar string/template
 *    literal secara aman agar ukuran file tetap jauh di bawah ambang batas
 *    HtmlService Google Apps Script (< 1.1 MB) sehingga tidak pernah blank putih.
 * 3. Memvalidasi syntax seluruh <script> dengan `node --check` sebelum disimpan.
 * ============================================================================
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

function compactHtmlAndCss(htmlPart) {
    // Pisahkan blok <style> agar komentar CSS bisa dibersihkan terpisah
    const stylePlaceholders = [];
    let work = htmlPart.replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, (full, cssBody) => {
        const cleanCss = cssBody
            .replace(/\/\*[\s\S]*?\*\//g, '')
            .split('\n')
            .map(l => l.trim())
            .filter(Boolean)
            .join('\n');
        const idx = stylePlaceholders.length;
        stylePlaceholders.push(`<style>\n${cleanCss}\n</style>`);
        return `__SIGURU_STYLE_BLOCK_${idx}__`;
    });

    // Hapus komentar HTML (kecuali conditional comments IE/MSO jika ada)
    work = work.replace(/<!--(?!\[if\b)[\s\S]*?-->/g, '');

    // Padatkan spasi awal/akhir per baris di luar <textarea> / <pre>
    const outLines = [];
    let inPreOrTextarea = false;
    for (const line of work.split('\n')) {
        if (/<(textarea|pre)\b/i.test(line) && !/<\/(textarea|pre)>/i.test(line)) {
            inPreOrTextarea = true;
            outLines.push(line.trimStart());
            continue;
        }
        if (inPreOrTextarea) {
            outLines.push(line);
            if (/<\/(textarea|pre)>/i.test(line)) {
                inPreOrTextarea = false;
            }
            continue;
        }
        const t = line.trim();
        if (t) outLines.push(t);
    }

    let result = outLines.join('\n');
    stylePlaceholders.forEach((blk, idx) => {
        result = result.replace(`__SIGURU_STYLE_BLOCK_${idx}__`, blk);
    });
    return result;
}

/**
 * Memadatkan JavaScript secara aman:
 * - Menghapus spasi indentasi awal baris & baris kosong HANYA di luar string/template literal.
 * - Menghapus komentar satu baris (//...) dan blok (/*...*\/) HANYA di luar string/template/regex.
 * - Pada template literal yang jelas berisi markup HTML (bukan plain text/Code.gs/.bat),
 *   menghapus spasi indentasi awal baris agar hemat ukuran tanpa mengubah render HTML.
 */
function compactJsSafely(jsCode) {
    const len = jsCode.length;
    const out = [];
    let i = 0;

    // Stack mode: 'code' | 'template'
    const modeStack = ['code'];
    const braceDepthStack = [0];
    let lastSigToken = '';
    let atLineStart = true;

    const canPrecededRegex = (tok) => {
        if (!tok) return true;
        return '=([{,:;!?&|+-*%^~<>'.includes(tok) ||
            tok === 'return' || tok === 'case' || tok === 'throw' ||
            tok === 'in' || tok === 'of' || tok === 'typeof' || tok === 'void' || tok === 'delete' || tok === 'else';
    };

    const readWordBack = () => {
        // Baca kata terakhir di out untuk deteksi keyword sebelum regex
        let k = out.length - 1;
        while (k >= 0 && /\s/.test(out[k])) k--;
        if (k < 0) return '';
        if (/[A-Za-z0-9_$]/.test(out[k])) {
            let w = '';
            while (k >= 0 && /[A-Za-z0-9_$]/.test(out[k])) {
                w = out[k] + w;
                k--;
            }
            return w;
        }
        return out[k];
    };

    // Untuk template literal: cek apakah di dekat pembuka mengandung tag HTML dan bukan script/bat
    const isHtmlTemplateAt = (startIdx) => {
        const sample = jsCode.slice(startIdx + 1, startIdx + 360);
        if (/@echo off|function doGet\(|const DB_DRIVE_FILENAME|SIGURU_DAPODIK_V1/.test(sample)) return false;
        return /<(div|table|tr|td|th|span|button|section|header|footer|p|h[1-6]|ul|li|option|select|input|svg|img|colgroup|thead|tbody)\b/i.test(sample);
    };
    const templateIsHtmlStack = [false];

    while (i < len) {
        const mode = modeStack[modeStack.length - 1];
        const ch = jsCode[i];
        const next = i + 1 < len ? jsCode[i + 1] : '';

        if (mode === 'template') {
            const isHtmlTpl = templateIsHtmlStack[templateIsHtmlStack.length - 1];
            if (ch === '\\') {
                out.push(ch, next);
                i += 2;
                atLineStart = false;
                continue;
            }
            if (ch === '`') {
                out.push(ch);
                modeStack.pop();
                templateIsHtmlStack.pop();
                lastSigToken = '`';
                i++;
                atLineStart = false;
                continue;
            }
            if (ch === '$' && next === '{') {
                out.push('${');
                modeStack.push('code');
                braceDepthStack.push(0);
                lastSigToken = '{';
                i += 2;
                atLineStart = false;
                continue;
            }
            if (ch === '\n') {
                out.push('\n');
                i++;
                if (isHtmlTpl) {
                    while (i < len && (jsCode[i] === ' ' || jsCode[i] === '\t')) i++;
                }
                continue;
            }
            out.push(ch);
            i++;
            continue;
        }

        // Mode === 'code'
        if (atLineStart && (ch === ' ' || ch === '\t')) {
            i++;
            continue;
        }
        if (ch === '\r') {
            i++;
            continue;
        }
        if (ch === '\n') {
            if (out.length > 0 && out[out.length - 1] !== '\n') {
                out.push('\n');
            }
            atLineStart = true;
            i++;
            continue;
        }

        // Single-line comment
        if (ch === '/' && next === '/') {
            while (i < len && jsCode[i] !== '\n') i++;
            continue;
        }
        // Block comment
        if (ch === '/' && next === '*') {
            i += 2;
            while (i < len && !(jsCode[i] === '*' && jsCode[i + 1] === '/')) i++;
            i += 2;
            continue;
        }

        // String literal (' atau ")
        if (ch === "'" || ch === '"') {
            const quote = ch;
            out.push(ch);
            i++;
            while (i < len) {
                const c = jsCode[i];
                out.push(c);
                i++;
                if (c === '\\' && i < len) {
                    out.push(jsCode[i]);
                    i++;
                } else if (c === quote) {
                    break;
                }
            }
            lastSigToken = quote;
            atLineStart = false;
            continue;
        }

        // Template literal
        if (ch === '`') {
            const htmlFlag = isHtmlTemplateAt(i);
            out.push(ch);
            modeStack.push('template');
            templateIsHtmlStack.push(htmlFlag);
            i++;
            atLineStart = false;
            continue;
        }

        // Regex literal
        if (ch === '/' && canPrecededRegex(readWordBack())) {
            out.push(ch);
            i++;
            let inCharClass = false;
            while (i < len) {
                const c = jsCode[i];
                out.push(c);
                i++;
                if (c === '\\' && i < len) {
                    out.push(jsCode[i]);
                    i++;
                } else if (c === '[') {
                    inCharClass = true;
                } else if (c === ']') {
                    inCharClass = false;
                } else if (c === '/' && !inCharClass) {
                    break;
                } else if (c === '\n') {
                    break;
                }
            }
            // Regex flags
            while (i < len && /[a-z]/i.test(jsCode[i])) {
                out.push(jsCode[i]);
                i++;
            }
            lastSigToken = '/';
            atLineStart = false;
            continue;
        }

        // Track braces inside ${ ... }
        if (ch === '{') {
            braceDepthStack[braceDepthStack.length - 1]++;
            out.push(ch);
            lastSigToken = '{';
            atLineStart = false;
            i++;
            continue;
        }
        if (ch === '}') {
            if (modeStack.length > 1 && braceDepthStack[braceDepthStack.length - 1] === 0) {
                modeStack.pop();
                braceDepthStack.pop();
                out.push('}');
                i++;
                atLineStart = false;
                continue;
            }
            braceDepthStack[braceDepthStack.length - 1]--;
            out.push(ch);
            lastSigToken = '}';
            atLineStart = false;
            i++;
            continue;
        }

        out.push(ch);
        if (!/\s/.test(ch)) {
            lastSigToken = ch;
            atLineStart = false;
        }
        i++;
    }

    return out.join('').trim();
}

export function buildAppsScriptHtml(rootDir) {
    const srcPath = path.join(rootDir, 'index.html');
    const outPath = path.join(rootDir, 'apps-script', 'index.html');

    if (!fs.existsSync(srcPath)) {
        throw new Error(`File sumber tidak ditemukan: ${srcPath}`);
    }

    const raw = fs.readFileSync(srcPath, 'utf8').replace(/\r\n/g, '\n');
    const origBytes = Buffer.byteLength(raw, 'utf8');

    // Temukan blok <script> utama (terakhir sebelum </body>)
    const mainScriptOpenIdx = raw.lastIndexOf('\n<script>\n');
    const mainScriptCloseIdx = raw.lastIndexOf('</script>');
    if (mainScriptOpenIdx === -1 || mainScriptCloseIdx === -1 || mainScriptCloseIdx <= mainScriptOpenIdx) {
        throw new Error('Blok <script> utama di index.html tidak ditemukan.');
    }

    let headAndBody = raw.slice(0, mainScriptOpenIdx);
    const mainJsRaw = raw.slice(mainScriptOpenIdx + '\n<script>\n'.length, mainScriptCloseIdx);
    const tailHtml = raw.slice(mainScriptCloseIdx + '</script>'.length).trim();

    // 1. Bersihkan referensi file lokal relatif agar tidak 404/error di iframe Google Apps Script
    headAndBody = headAndBody
        .replace(/<link\s+rel=["']manifest["']\s+href=["']\.\/manifest\.json["']\s*>\s*/gi, '')
        .replace(
            /<script\s+src=["']\.\/env\.config\.js["'][^>]*><\/script>/gi,
            '<script>window.SIGURU_ENV=window.SIGURU_ENV||{};</script>'
        );

    // 2. Padatkan HTML/CSS & JS secara aman
    const compactHeadBody = compactHtmlAndCss(headAndBody);
    const compactJs = compactJsSafely(mainJsRaw);

    // 3. Validasi pelindung khusus Google Apps Script HtmlService (mencegah blank putih)
    const gasHazards = [];
    const jsLines = compactJs.split('\n');
    jsLines.forEach((line, idx) => {
        const lineNo = idx + 1;
        // Pola 1: Literal </script> di dalam JS menutup blok script lebih awal
        if (/<\/script\b/i.test(line)) {
            gasHazards.push(`Baris JS ${lineNo}: terdeteksi literal "</script>" di dalam JS (gunakan "\\x3c/script>").`);
        }
        // Pola 2: Baris kutip tunggal/ganda yang menggabungkan '<' (tag HTML) DAN 'http://' / 'https://' pada baris yang sama
        //         (Sanitizer Caja Google Apps Script memotong baris mulai dari '//' sehingga menimbulkan SyntaxError di server GAS!)
        const isTemplateLine = line.includes('`');
        if (!isTemplateLine && /['"][^'"]*<[^'"]*['"]/.test(line) && /https?:\/\//i.test(line)) {
            gasHazards.push(`Baris JS ${lineNo}: terdeteksi kombinasi "<" dan "http(s)://" dalam string kutip non-template yang dapat dipotong sanitizer Google Apps Script. Gunakan "\\x3c" dan "['http:', '', ...].join('/')".`);
        }
    });
    if (gasHazards.length > 0) {
        throw new Error(`Terdeteksi pola berbahaya bagi Google Apps Script HtmlService:\n- ${gasHazards.join('\n- ')}`);
    }

    // 4. Validasi syntax JS hasil build memakai `node --check`
    const tmpJs = path.join(os.tmpdir(), `siguru_gas_check_${Date.now()}.js`);
    try {
        fs.writeFileSync(tmpJs, compactJs, 'utf8');
        execFileSync(process.execPath, ['--check', tmpJs], { stdio: 'pipe' });
    } catch (err) {
        const stderr = err.stderr ? err.stderr.toString('utf8') : err.message;
        throw new Error(`Validasi syntax JS apps-script gagal:\n${stderr}`);
    } finally {
        try { fs.unlinkSync(tmpJs); } catch (e) {}
    }

    const finalHtml = `${compactHeadBody}\n<script>\n${compactJs}\n</script>\n${tailHtml}\n`;

    // 5. Validasi anti-scriptlet GAS (<? / ?>) & typo tag penutup ganda (</script>>)
    if (finalHtml.includes('<?') || finalHtml.includes('?>')) {
        throw new Error('Terdeteksi karakter scriptlet "<?" atau "?>" yang dapat merusak Google Apps Script HtmlService.');
    }
    if (/<\/script>>/i.test(finalHtml)) {
        throw new Error('Terdeteksi typo "</script>>" di HTML yang dapat merusak struktur <head>.');
    }

    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, finalHtml, 'utf8');

    const outBytes = Buffer.byteLength(finalHtml, 'utf8');
    const savedPct = ((1 - outBytes / origBytes) * 100).toFixed(1);
    console.log(`[BUILD GAS] Berhasil membangun apps-script/index.html (node --check LULUS).`);
    console.log(`[BUILD GAS] Ukuran: ${(origBytes / 1024).toFixed(1)} KB -> ${(outBytes / 1024).toFixed(1)} KB (hemat ${savedPct}%).`);
    if (outBytes > 1150000) {
        console.warn(`[BUILD GAS] PERINGATAN: Ukuran hasil (${(outBytes / 1024).toFixed(1)} KB) mendekati batas 1.15 MB HtmlService!`);
    }
    return { origBytes, outBytes, outPath };
}

const isCliRun = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isCliRun) {
    const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
    try {
        buildAppsScriptHtml(rootDir);
    } catch (err) {
        console.error('[BUILD GAS ERROR]', err.message);
        process.exit(1);
    }
}
