# K3Tools v2 — Platform Manajemen & Telemetry HSE Indonesia

Aplikasi web manajemen K3 (Keselamatan dan Kesehatan Kerja) modern berbasis **Next.js App Router (v16)**, **Tailwind CSS v4**, dan **Supabase** (Auth, PostgreSQL + RLS, Storage), dioptimalkan untuk desktop & mobile-native serta siap deploy ke **Vercel**.

## Fitur Utama (17 Modul Terintegrasi + Command Shell)
1. **Dashboard Command Center** — Skor kesiapan K3 real-time, filter area global, 4 tab telemetri interaktif (**Inspeksi & Temuan**, **Insiden**, **Piramida Frank Bird**, **Heatmap IBPR 5×5**), radar tenggat terdekat, dan feed aktivitas.
2. **Inspeksi K3** — Checklist baku (Umum, APAR, APD, Mesin & Peralatan, Ketinggian) + item kustom; temuan otomatis masuk ke daftar Temuan.
3. **Inspeksi Harian (Shift Check)** — 17 titik periksa dalam 5 kelompok, heatmap konsistensi 14 hari, streak counter, serta unggah foto bukti lapangan ke Supabase Storage (`hse-evidence`).
4. **Temuan & Tindak Lanjut (CAPA)** — Tampilan **Tabel**, **Kanban Board**, & kartu mobile, laci detail & verifikasi CAPA lengkap dengan catatan perbaikan dan bukti foto **Before / After**, matriks risiko otomatis, deteksi overdue, serta Import/Template CSV & Ekspor Excel.
5. **Kecelakaan & Statistik (PER.03/MEN/1998)** — Kalkulasi otomatis **FR**, **SR**, **ALTR**, **IR%**, dan **Safe-T Score**, kurva tren multi-tahun, serta grafik kategori cedera.
6. **Register IBPR / HIRADC** — **Matriks Risiko 5×5 interaktif** (klik sel untuk memfilter daftar bahaya), filter area, edit baris, serta indikator Hirarki Pengendalian (PP 50/2012).
7. **Toolbox Meeting (TBM) & Safety Talk** — Dokumentasi briefing harian sebelum shift, preset topik keselamatan, daftar bahaya utama, jumlah peserta, dan ekspor CSV.
8. **APD — Stok & Distribusi** — Inventaris APD, indikator stok menipis, validasi distribusi ke pekerja (mengacu UU 1/1970 Pasal 14c).
9. **Izin Kerja (Permit to Work)** — Pengelolaan izin kerja panas, ketinggian, ruang terbatas, listrik, dan penggalian lengkap dengan checklist persyaratan K3, deteksi kedaluwarsa otomatis, dan **Slip PTW siap cetak**.
10. **Register APAR** — Acuan PER.04/MEN/1980 dan hitung mundur tanggal isi ulang.
11. **Man Power** — Rekap kehadiran pekerja harian per area/proyek.
12. **Kepatuhan Regulasi** — Kalender kewajiban berkala (riksa uji, MCU, pengukuran lingkungan kerja, SKP/SIO, rapat P2K3).
13. **Audit Internal & Eksternal** — Jadwal dan hasil audit SMK3.
14. **Program Kerja K3** — Pelacakan progres realisasi program tahunan.
15. **Perpustakaan Regulasi K3** — 27 regulasi inti dengan tautan JDIH Kemnaker.
16. **Laporan K3 Siap Cetak** — Laporan formal putih-bersih untuk simpan PDF (`window.print()`) dan ekspor ringkasan Excel.
17. **Pengaturan & Backup** — Sinkronisasi cloud Supabase + cache offline lapangan, ekspor/impor JSON (kompatibel dengan K3Tools v1), dan ekspor Excel semua modul.

### Pengalaman Shell & Mobile-Native
- **Floating Command Navbar** (pemilih cepat 17 modul, live K3 readiness badge, tab spring-gliding, indikator shift & jam, serta pencarian cepat `Ctrl/⌘ + K`).
- **Panel Tanggap Darurat & P3K (`E`)** berisi kontak darurat internal/eksternal (bisa `tel:` langsung), kelas APAR A–D + P.A.S.S., dan protokol P3K.
- **Floating Island Mobile Bottom Nav** & tata letak kartu responsif (`md:hidden`) di seluruh modul operasional dengan safe area & proteksi anti-autozoom iOS.

## Setup Lokal & Supabase

1. Salin `.env.example` menjadi `.env.local` dan isi kredensial Supabase:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```
2. Buka **Supabase Dashboard → SQL Editor**, lalu jalankan isi file `supabase/migrations/001_k3tools_schema.sql` untuk membuat tabel ternormalisasi, kebijakan Row Level Security (RLS), dan bucket Storage `hse-evidence`.
3. Jalankan server lokal:
   ```bash
   npm install
   npm run dev
   ```

## Deploy ke Vercel

1. Push repositori ini ke GitHub.
2. Impor proyek di [Vercel Dashboard](https://vercel.com/new).
3. Tambahkan Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Klik **Deploy**.
