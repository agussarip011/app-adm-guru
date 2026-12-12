import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ICONS_DIR = path.resolve(__dirname, '..', '..', 'icons');

/**
 * Hitung CRC32 standar untuk chunk PNG.
 */
const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) {
            c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
        }
        table[n] = c >>> 0;
    }
    return table;
})();

function crc32(buf) {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
        c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
}

function makePngChunk(type, data) {
    const typeBuf = Buffer.from(type, 'ascii');
    const lenBuf = Buffer.alloc(4);
    lenBuf.writeUInt32BE(data.length, 0);
    const crcBuf = Buffer.alloc(4);
    const combined = Buffer.concat([typeBuf, data]);
    crcBuf.writeUInt32BE(crc32(combined), 0);
    return Buffer.concat([lenBuf, combined, crcBuf]);
}

function encodeRgbaToPng(width, height, rgba) {
    const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(width, 0);
    ihdr.writeUInt32BE(height, 4);
    ihdr[8] = 8; // bit depth
    ihdr[9] = 6; // RGBA
    ihdr[10] = 0; // compression
    ihdr[11] = 0; // filter
    ihdr[12] = 0; // interlace

    const stride = width * 4 + 1;
    const raw = Buffer.alloc(stride * height);
    for (let y = 0; y < height; y++) {
        const rowStart = y * stride;
        raw[rowStart] = 0; // filter None
        rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
    }

    const compressed = zlib.deflateSync(raw, { level: 9 });
    return Buffer.concat([
        signature,
        makePngChunk('IHDR', ihdr),
        makePngChunk('IDAT', compressed),
        makePngChunk('IEND', Buffer.alloc(0))
    ]);
}

function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
}

function mixChannel(a, b, t) {
    return a + (b - a) * t;
}

function blendPixel(buf, idx, r, g, b, alpha) {
    if (alpha <= 0) return;
    const a = clamp(alpha, 0, 1);
    const inv = 1 - a;
    const prevA = buf[idx + 3] / 255;
    const outA = a + prevA * inv;
    if (outA <= 0) return;
    buf[idx] = Math.round((r * a + buf[idx] * prevA * inv) / outA);
    buf[idx + 1] = Math.round((g * a + buf[idx + 1] * prevA * inv) / outA);
    buf[idx + 2] = Math.round((b * a + buf[idx + 2] * prevA * inv) / outA);
    buf[idx + 3] = Math.round(outA * 255);
}

function sdRoundedBox(px, py, cx, cy, halfW, halfH, radius) {
    const dx = Math.abs(px - cx) - (halfW - radius);
    const dy = Math.abs(py - cy) - (halfH - radius);
    const ox = Math.max(dx, 0);
    const oy = Math.max(dy, 0);
    return Math.hypot(ox, oy) + Math.min(Math.max(dx, dy), 0) - radius;
}

function pointInTriangle(px, py, ax, ay, bx, by, cx, cy) {
    const v0x = cx - ax;
    const v0y = cy - ay;
    const v1x = bx - ax;
    const v1y = by - ay;
    const v2x = px - ax;
    const v2y = py - ay;

    const dot00 = v0x * v0x + v0y * v0y;
    const dot01 = v0x * v1x + v0y * v1y;
    const dot02 = v0x * v2x + v0y * v2y;
    const dot11 = v1x * v1x + v1y * v1y;
    const dot12 = v1x * v2x + v1y * v2y;

    const invDenom = 1 / (dot00 * dot11 - dot01 * dot01);
    const u = (dot11 * dot02 - dot01 * dot12) * invDenom;
    const v = (dot00 * dot12 - dot01 * dot02) * invDenom;
    return u >= 0 && v >= 0 && u + v <= 1;
}

function pointInDiamond(nx, ny, cx, cy, halfW, halfH) {
    return (Math.abs(nx - cx) / halfW + Math.abs(ny - cy) / halfH) <= 1;
}

/**
 * Render ikon SI-GURU AI ke buffer RGBA menggunakan supersampling 2x agar tepian halus.
 */
function renderIconRgba(size, options = {}) {
    const { maskable = false, opaqueBackground = false } = options;
    const rgba = Buffer.alloc(size * size * 4);
    const scale = maskable ? 0.72 : 0.92;
    const samples = [0.25, 0.75];

    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            let accR = 0;
            let accG = 0;
            let accB = 0;
            let accA = 0;

            for (let sy = 0; sy < 2; sy++) {
                for (let sx = 0; sx < 2; sx++) {
                    const u = (x + samples[sx]) / size;
                    const v = (y + samples[sy]) / size;

                    // Background gradient: #1D4ED8 -> #0F172A
                    const tBg = clamp((u * 0.55 + v * 0.45), 0, 1);
                    let r = mixChannel(29, 15, tBg);
                    let g = mixChannel(78, 23, tBg);
                    let b = mixChannel(216, 42, tBg);
                    let a = 1;

                    if (!opaqueBackground && !maskable) {
                        const dCard = sdRoundedBox(u, v, 0.5, 0.5, 0.455, 0.455, 0.11);
                        if (dCard > 0.004) {
                            a = 0;
                        } else if (dCard > -0.004) {
                            a = clamp((0.004 - dCard) / 0.008, 0, 1);
                        }
                    }

                    if (a > 0) {
                        // Koordinat ternormalisasi di dalam lambang
                        const nu = (u - 0.5) / scale + 0.5;
                        const nv = (v - 0.5) / scale + 0.5;

                        // Buku kiri (putih)
                        const dLeftBook = sdRoundedBox(nu, nv, 0.365, 0.59, 0.12, 0.145, 0.03);
                        if (dLeftBook <= 0) {
                            r = 255;
                            g = 255;
                            b = 255;
                        }

                        // Buku kanan (abu terang #E2E8F0)
                        const dRightBook = sdRoundedBox(nu, nv, 0.635, 0.59, 0.12, 0.145, 0.03);
                        if (dRightBook <= 0) {
                            r = 226;
                            g = 232;
                            b = 240;
                        }

                        // Punggung buku (#CBD5E1)
                        const dSpine = sdRoundedBox(nu, nv, 0.5, 0.59, 0.022, 0.145, 0.008);
                        if (dSpine <= 0) {
                            r = 203;
                            g = 213;
                            b = 225;
                        }

                        // Badan topi toga bagian bawah
                        if (pointInTriangle(nu, nv, 0.36, 0.38, 0.64, 0.38, 0.5, 0.48) ||
                            sdRoundedBox(nu, nv, 0.5, 0.41, 0.135, 0.045, 0.015) <= 0) {
                            r = 248;
                            g = 250;
                            b = 252;
                        }

                        // Papan toga belah ketupat (#38BDF8 -> #60A5FA)
                        if (pointInDiamond(nu, nv, 0.5, 0.33, 0.23, 0.098)) {
                            const tCap = clamp((nu - 0.27) / 0.46, 0, 1);
                            r = mixChannel(56, 96, tCap);
                            g = mixChannel(189, 165, tCap);
                            b = mixChannel(248, 250, tCap);
                        }

                        // Tali rumbai toga kanan
                        const dTassel = sdRoundedBox(nu, nv, 0.70, 0.395, 0.012, 0.06, 0.006);
                        const distBall = Math.hypot(nu - 0.70, nv - 0.465);
                        if (dTassel <= 0 || distBall <= 0.02) {
                            r = 125;
                            g = 211;
                            b = 252;
                        }
                    }

                    accR += r * a;
                    accG += g * a;
                    accB += b * a;
                    accA += a;
                }
            }

            const avgA = accA / 4;
            const idx = (y * size + x) * 4;
            if (avgA > 0) {
                rgba[idx] = Math.round(clamp(accR / accA, 0, 255));
                rgba[idx + 1] = Math.round(clamp(accG / accA, 0, 255));
                rgba[idx + 2] = Math.round(clamp(accB / accA, 0, 255));
                rgba[idx + 3] = Math.round(clamp(avgA * 255, 0, 255));
            } else {
                blendPixel(rgba, idx, 0, 0, 0, 0);
            }
        }
    }

    return rgba;
}

export function generateMobileIcons(targetIconsDir = DEFAULT_ICONS_DIR) {
    fs.mkdirSync(targetIconsDir, { recursive: true });
    const specs = [
        { file: 'icon-192.png', size: 192, maskable: false, opaqueBackground: false },
        { file: 'icon-512.png', size: 512, maskable: false, opaqueBackground: false },
        { file: 'icon-maskable-512.png', size: 512, maskable: true, opaqueBackground: true },
        { file: 'apple-touch-icon-180.png', size: 180, maskable: false, opaqueBackground: true }
    ];

    const generated = [];
    for (const spec of specs) {
        const rgba = renderIconRgba(spec.size, spec);
        const pngBuffer = encodeRgbaToPng(spec.size, spec.size, rgba);
        const outPath = path.join(targetIconsDir, spec.file);
        fs.writeFileSync(outPath, pngBuffer);
        generated.push(outPath);
    }
    return generated;
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isDirectRun) {
    const outFiles = generateMobileIcons();
    console.log('[SI-GURU AI] Berhasil membuat ikon PNG mobile:');
    outFiles.forEach((f) => console.log(' - ' + f));
}
