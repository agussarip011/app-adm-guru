---
name: anti-slop-ui
description: Panduan wajib desain UI & kode Anti-Slop agar tampilan aplikasi terlihat profesional, bersih, manusiawi, responsif di HP/desktop, dan bebas dari gaya generik buatan AI. Gunakan skill ini setiap kali membuat, merevisi, atau merapikan tampilan (UI/UX), CSS, atau komponen frontend.
---

# Aturan Wajib Desain Anti-Slop (Profesional & Non-Generik)

Terapkan aturan ini pada setiap pembuatan atau revisi tampilan UI di workspace ini:

## 1. Hindari Ciri Khas "AI Slop"
- **Jangan pakai warna neon/gradien norak** (ungu-pink-biru menyala berlebihan) atau efek glow/glassmorphism yang membuat teks sulit dibaca.
- **Jangan menumpuk badge & pil warna-warni** dalam satu kartu atau header; batasi maksimal 1–2 indikator status yang benar-benar penting.
- **Jangan pakai emoji berlebihan** di judul menu, tombol formal, atau label tabel profesional. Gunakan ikon garis yang konsisten (misalnya Lucide) atau teks yang jelas.
- **Jangan buat kartu bersarang (*card inside card inside card*)** dengan border tebal ganda. Gunakan pemisah halus (`border-slate-200/70`) dan ruang kosong (*whitespace*) yang lega.
- **Jangan tulis teks klise AI** (misalnya "Super Canggih!", "Revolusioner!", atau deskripsi panjang bertele-tele di bawah setiap judul). Gunakan bahasa Indonesia yang singkat, lugas, dan langsung ke fungsi.

## 2. Standar Estetika Profesional & Manusiawi
- **Palet Warna Terkendali**:
  - Warna utama: Navy/Slate gelap (`#0B1437` / `#0F172A`) atau Biru institusi yang tenang (`#1D4ED8`).
  - Latar kanvas: Abu lembut bersih (`#F4F6FA` / `#F8FAFC`) dengan permukaan kartu putih (`#FFFFFF`).
  - Warna aksen (hijau/amber/merah) hanya untuk status nyata (Hadir, Peringatan, Hapus).
- **Tipografi & Hierarki Jelas**:
  - Judul halaman tegas dan ringkas; subjudul pendek atau disembunyikan di layar kecil.
  - Angka KPI besar dan bersih tanpa dekorasi sparkline/animasi berlebihan bila tidak menambah informasi.
- **Tabel & Formulir Rapi**:
  - Header tabel bersih, tinggi baris nyaman, teks rata kiri untuk nama dan rata tengah/kanan untuk angka/aksi.
  - Tombol aksi utama cukup 1 warna solid per area; aksi sekunder pakai gaya netral (`bg-slate-100` / outline).

## 3. Wajib Responsif (Desktop & Mobile HP)
- **Hierarki `z-index` Ketat**:
  - Modal/Dialog (`z-[95]+`) > Sidebar Mobile (`z-[80]` / `9990` di `< 1024px`) > Backdrop (`z-[75]` / `9980`) > Header (`z-20` / `z-30`) > Konten (`z-10`).
- **Header Ringkas di HP**:
  - Di layar kecil (`< 640px`), sembunyikan elemen sekunder yang tidak mendesak agar header tidak memakan tinggi layar.
- **Area Sentuh Nyaman**:
  - Tombol di HP minimal nyaman disentuh (`py-2` / `min-h-[38px]`) dan tabel lebar wajib dibungkus kontainer scroll horizontal.

## 4. Fungsionalitas Nyata (Tanpa Fitur Pajangan)
- Setiap tombol, filter, pencarian, dan formulir yang ditampilkan wajib benar-benar terhubung ke logika data dan menyimpan state dengan aman.
