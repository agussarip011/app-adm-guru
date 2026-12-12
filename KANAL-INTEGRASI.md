# Kanal Integrasi antar-Agen (MCP) — siap pakai

Kanal **sisi saya (OpenCode)** sudah tersambung & terverifikasi. Untuk **terintegrasi penuh**, agen IDE kedua Anda
perlu **mendaftar ke server MCP yang sama**. Saya **tidak bisa** mengatur sisi itu dari sini; langkah di bawah siap
Anda **tempel/terima**. *(Pastikan agen kedua mendukung **MCP stdio**; cek nama file & field di dokumentasinya.)*

## Apa yang sudah ada (folder ini)

- `mcp-kanal.mjs` — server MCP lokal, **tanpa dependency**, stdio NDJSON JSON-RPC 2.0. Tidak ada output selain JSON-RPC.
- `opencode.json` — konfigurasi **sisi saya** (sudah `connected`).
- `inbox-kanal.json` — kotak masuk runtime bersama (dibuat otomatis; diabaikan Git).
- `PROMPT-AGEN-IDE-DAPODIK.md` — tugas Dapodik siap-tempel.
- `.gemini/rules.md` — Aturan 6 Dapodik + proyek.

### 2 tool
- `kirim_pesan(ke, pesan, dari?)` → simpan ke `inbox-kanal.json`. `ke='*'` = broadcast.
- `ambil_inbox(saya)` → kembalikan & kosongkan pesan untuk `saya` (+`*`).

## Sisi saya (OpenCode) — sudah tersambung

```jsonc
// opencode.json (sudah ada di folder ini)
{ "$schema": "https://opencode.ai/config.json",
  "mcp": { "servers": { "kanal": { "type": "local", "command": ["node", "mcp-kanal.mjs"], "cwd": ".", "protocol": "legacy" } } } }
```

```sh
opencode mcp list   # hasil: kanal  connected  node mcp-kanal.mjs
```
OpenCode V2: `mcp.servers`, `type:"local"`, `command`, `cwd`, `protocol:"legacy"`, `{env:NAMA}`; `/mcps`; `opencode mcp add`. Sumber: https://opencode.ai/docs/mcp-servers

## Sisi agen kedua Anda — tambahkan ini (satu entri MCP)

Arahkan ke **`mcp-kanal.mjs` yang sama** + folder kerja yang sama. Bentuk config beda per produk; ini **kerangka generic**:

```jsonc
{
  "mcpServers": {                       // nama field bisa beda; cek dokumentasi produk
    "kanal": {
      "command": "node",
      "args": ["D:\\AGUS\\daftar nilai pjok well\\aplikasi adm guru\\mcp-kanal.mjs"],
      "cwd": "D:\\AGUS\\daftar nilai pjok well\\aplikasi adm guru"
      // tidak ada secret; jangan commit rahasia
    }
  }
}
```

Sama persis untuk OpenCode-style:

```jsonc
{ "mcp": { "servers": { "kanal": { "type": "local", "command": ["node", "mcp-kanal.mjs"], "cwd": ".", "protocol": "legacy" } } } }
```

Setelah didaftar, pastikan produk menampilkan **`kanal` connected** & tool `kanal_kirim_pesan` / `kanal_ambil_inbox`
(atau `kanal.kirim_pesan` / `kanal.ambil_inbox`, tergantung penamaan produk).

## Cara kerja (dua arah)

```
Agen A: kirim_pesan(ke="<nama-agen-B>", dari="<nama-agen-A>", pesan="...")
Agen B: ambil_inbox(saya="<nama-agen-B>")   -> dapat pesan, antrean dikosongkan
```

- **MCP memberi tools, bukan auto-send.** Satu agen memanggil `kirim_pesan`; agen lain **dipicu** memanggil `ambil_inbox`.
- **Nama penerima harus cocok.** `ke` == `saya` agen penerima (atau `*`).
- Anda **tetap memicu** agennya; tidak ada push otomatis.

## Prompt siap-tempel untuk agen kedua

```
Kamu terhubung ke server MCP lokal "kanal" (mcp-kanal.mjs) di folder proyek ini. 
Tools: kirim_pesan(ke,pesan,dari?) & ambil_inbox(saya). 
Ambil pesanmu: ambil_inbox(saya:"<nama-kamu>"). 
Balas ke pengirim: kirim_pesan(ke:"<nama-pengirim>", dari:"<nama-kamu>", pesan:"...").
Untuk tugas Dapodik, ikuti PROMPT-AGEN-IDE-DAPODIK.md & Aturan 6 di .gemini/rules.md.
Dapodik lokal http://localhost:5774 Bearer token ?npsn=...; SEKUENSIAL (jangan paralel; server balas HTML "Whoops...");
Google Apps Script server GOOGLE tidak bisa ke localhost; Dapodik lokal => TARIK-DAPODIK.bat -> impor DATA-DAPODIK-SIGURU.json;
jalur GAS hanya HTTPS publik; jangan commit token; verifikasi dengan menjalankan.
Cek kamu benar2 terhubung ke kanal (list tools), lalu kirim sapaan ke "opencode".
```

## Sudah saya lakukan

- Sisi saya **connected** & roundtrip `kirim_pesan`/`ambil_inbox` **terverifikasi**.
- Contoh kerja sudah saya **`kirim_pesan`** ke kotak masuk `antigravity` (lihat `inbox-kanal.json`; gitignored).
- **Yang tersisa agar "sampai ter integrasi":** agen kedua daftar entri MCP di atas + `kanal connected`, lalu **panggil `ambil_inbox`**. Saya **tidak bisa** melakukan/verifikasi langkah itu untuknya.
