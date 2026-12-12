#!/usr/bin/env node
/**
 * mcp-kanal.mjs — Server MCP lokal minimal (tanpa dependency) = "kanal integrasi" antar-agen.
 *
 * Transport MCP stdio = NDJSON (satu pesan JSON-RPC 2.0 per baris). Tidak ada output lain ke stdout.
 *
 * Tools:
 *   kirim_pesan(ke, pesan, dari?) -> simpan pesan ke kotak masuk bersama (inbox-kanal.json)
 *   ambil_inbox(saya)             -> kembalikan & kosongkan pesan untuk `saya` (atau `*`)
 *
 * Daftarkan di BEBERAPA agen (OpenCode + agen IDE lain) dengan command yang sama:
 *   command: ["node", "mcp-kanal.mjs"]
 * supaya keduanya memakai kotak masuk yang sama di folder ini.
 *
 * Catatan: MCP memberi TOOLS, bukan auto-send. Satu agen harus memanggil kirim_pesan,
 * agen lain harus memanggil ambil_inbox; Anda tetap memicu agennya.
 */

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const INBOX_PATH = path.join(__dirname, 'inbox-kanal.json');

const SERVER_INFO = { name: 'kanal', version: '1.0.0' };

const TOOLS = [
    {
        name: 'kirim_pesan',
        description: 'Kirim pesan ke agen lain lewat kotak masuk bersama.',
        inputSchema: {
            type: 'object',
            properties: {
                ke: { type: 'string', description: "Nama/id penerima agen, atau '*' untuk semua." },
                pesan: { type: 'string', description: 'Isi pesan / tugas.' },
                dari: { type: 'string', description: 'Nama/id pengirim (opsional).' }
            },
            required: ['ke', 'pesan']
        }
    },
    {
        name: 'ambil_inbox',
        description: 'Ambil & kosongkan pesan masuk untuk `saya` (plus pesan broadcast *).',
        inputSchema: {
            type: 'object',
            properties: {
                saya: { type: 'string', description: 'Nama/id agen penerima.' }
            },
            required: ['saya']
        }
    }
];

function readInbox() {
    try {
        if (fs.existsSync(INBOX_PATH)) {
            const parsed = JSON.parse(fs.readFileSync(INBOX_PATH, 'utf8'));
            if (Array.isArray(parsed)) return parsed;
        }
    } catch (e) {}
    return [];
}

function writeInbox(items) {
    try {
        fs.writeFileSync(INBOX_PATH, JSON.stringify(items, null, 2), 'utf8');
    } catch (e) {}
}

function send(msg) {
    process.stdout.write(JSON.stringify(msg) + '\n');
}

function ok(id, result) { send({ jsonrpc: '2.0', id, result }); }
function err(id, code, message) { send({ jsonrpc: '2.0', id, error: { code, message } }); }

function callTool(name, args) {
    args = args || {};
    if (name === 'kirim_pesan') {
        const ke = String(args.ke || '').trim();
        const pesan = String(args.pesan || '');
        if (!ke || !pesan) return { content: [{ type: 'text', text: 'ke & pesan wajib diisi' }], isError: true };
        const inbox = readInbox();
        inbox.push({ ke, dari: String(args.dari || '').trim(), pesan, waktu: new Date().toISOString() });
        writeInbox(inbox);
        return { content: [{ type: 'text', text: `Pesan tersimpan untuk "${ke}". (antrean: ${inbox.length})` }] };
    }
    if (name === 'ambil_inbox') {
        const saya = String(args.saya || '').trim();
        if (!saya) return { content: [{ type: 'text', text: 'saya wajib diisi' }], isError: true };
        const inbox = readInbox();
        const mine = inbox.filter((m) => m.ke === saya || m.ke === '*');
        const rest = inbox.filter((m) => !(m.ke === saya || m.ke === '*'));
        writeInbox(rest);
        return { content: [{ type: 'text', text: JSON.stringify(mine, null, 2) }] };
    }
    return { content: [{ type: 'text', text: `Tool tidak dikenal: ${name}` }], isError: true };
}

function handle(msg) {
    if (!msg || typeof msg !== 'object') return;
    const { id, method, params } = msg;
    const isNotification = id === undefined || id === null;

    // Notifikasi: tidak membalas.
    if (method === 'notifications/initialized' || method === 'initialized') return;
    if (isNotification) return;

    if (method === 'initialize') {
        const reqVer = params && params.protocolVersion ? params.protocolVersion : '2025-11-25';
        return ok(id, { protocolVersion: reqVer, capabilities: { tools: {} }, serverInfo: SERVER_INFO });
    }
    if (method === 'ping') return ok(id, {});
    if (method === 'tools/list') return ok(id, { tools: TOOLS });
    if (method === 'tools/call') {
        try {
            return ok(id, callTool(params && params.name, params && params.arguments));
        } catch (e) {
            return ok(id, { content: [{ type: 'text', text: 'Error: ' + e.message }], isError: true });
        }
    }
    if (method === 'resources/list') return ok(id, { resources: [] });
    if (method === 'prompts/list') return ok(id, { prompts: [] });

    return err(id, -32601, 'Method not found: ' + method);
}

const rl = readline.createInterface({ input: process.stdin });
rl.on('line', (line) => {
    const s = String(line || '').trim();
    if (!s) return;
    let msg;
    try { msg = JSON.parse(s); } catch (e) { return err(null, -32700, 'Parse error'); }
    try { handle(msg); } catch (e) { err(msg && msg.id != null ? msg.id : null, -32603, 'Internal error: ' + e.message); }
});
