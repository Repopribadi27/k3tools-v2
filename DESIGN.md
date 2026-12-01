---
name: K3Tools v2
description: Sistem desain K3Tools — instrumen command center HSE Indonesia (18 modul). Mode Operate, Obsidian Telemetry (Gelap) & Mineral Frost Pine Ink (Terang), harmonis dengan Lambang K3 #2FBF71 paten.
colors:
  canvas-dark: "#080c10"
  surface-dark: "#0e141a"
  elevated-dark: "#151e27"
  subtle-dark: "#1e2935"
  canvas-light: "#f2f6f4"
  surface-light: "#ffffff"
  elevated-light: "#e8efec"
  subtle-light: "#dbe5e1"
  accent: "#2fbf71"
  accent-hover: "#4ade80"
  accent-light-theme: "#047857"
  hero-grad-dark: "linear-gradient(135deg, #0a3629 0%, #0b242c 54%, #0f1924 100%)"
  hero-grad-light: "linear-gradient(135deg, #064e3b 0%, #0a3a37 54%, #0d2b35 100%)"
  k3-patent-green: "#2fbf71"
  status-ok: "#2fbf71"
  status-warn: "#f59e0b"
  status-high: "#fb923c"
  status-danger: "#f43f5e"
  status-info: "#38bdf8"
  text-primary-dark: "#f1f6f4"
  text-secondary-dark: "#9fb0aa"
  text-muted-dark: "#6b7f79"
typography:
  display:
    fontFamily: "Bricolage Grotesque"
    usage: "Judul halaman, angka skor hero, wordmark"
  body:
    fontFamily: "Manrope"
    usage: "Seluruh teks UI, tabel, formulir"
  data:
    fontFamily: "JetBrains Mono"
    usage: "Angka data, badge, label eyebrow, kode dokumen — selalu tabular-nums"
rounded:
  control: 12px
  panel: 16px
  pill: 9999px
spacing:
  panel-padding-mobile: 14px
  panel-padding-desktop: 20px
  section-gap: 20px
---

# K3Tools v2 — Design System

Dokumen ini adalah sistem desain terkunci untuk K3Tools v2. Agent atau developer mana pun yang mengerjakan repo ini mengikuti dokumen ini di atas selera pribadi. Diperbarui terakhir pada perombakan Ronde 34 (30 Nov 2026 — Obsidian-Emerald Harmonization, Cockpit Redesign, Shift Handover & Mobile Native).

## Identitas

- **Mode: Operate.** Pengguna adalah petugas HSE yang menyelesaikan tugas — memindai data, mengisi inspeksi, menutup temuan. Kecepatan pindai dan konsistensi mengalahkan ekspresi. Brand hidup di detail yang presisi, bukan dekorasi.
- **Harmoni Obsidian-Emerald & Lambang K3 #2FBF71.** Seluruh warna kanvas gelap (`#080c10 → #1e2935`), kertas mineral terang (`#f2f6f4`), gradien hero (`#0a3629 → #0f1924`), dan CTA primer (`--btn-grad` emerald) diturunkan dari satu keluarga rona zamrud-slate agar menyatu mulus dengan **Lambang K3** paten `#2FBF71` tanpa tabrakan warna coklat-oranye. Biru langit (`#38bdf8`) khusus untuk info/telemetri, amber/oranye (`#f59e0b` / `#fb923c`) untuk eskalasi risiko, dan crimson-rose (`#f43f5e` / `#be123c`) untuk bahaya/overdue.
- **Dark-first + Outdoor High-Contrast (`.k3-outdoor`).** Tema gelap Obsidian adalah operasi utama; tema terang Mineral Frost untuk kenyamanan membaca dokumen; serta toggle `.k3-outdoor` untuk kontras tinggi di lapangan terik.

## Warna & Permukaan

Semua warna lewat variabel token di `src/app/globals.css` (`--bg-*`, `--text-*`, `--accent-*`, `--status-*`, `--surface-grad`, `--hero-grad`, `--btn-grad`). Dilarang menulis hex literal di komponen, kecuali warna status data pada grafik/cincin skor.

Tangga permukaan (gelap): canvas `#080c10` → surface `#0e141a` (`--surface-grad`) → elevated `#151e27` → subtle `#1e2935`. Setiap tingkat terasa sebagai pengangkatan presisi instrumen.

## Kedalaman (Depth System)

- `--shadow-card` — untuk Panel dan kartu datar editorial.
- `--shadow-elevated` — untuk modal, popover notifikasi, dropdown, kartu login.
- `--ring-soft` — halo fokus untuk field input; `:focus-visible` global memakai outline aksen + halo `--accent-soft`.

## Tipografi

- Judul halaman: Bricolage Grotesque 700, tracking `-0.02em`.
- Angka KPI & data: JetBrains Mono dengan `tabular-nums` agar kolom tidak bergeser.
- Badge & header tabel: mono/uppercase 11px, tracking lebar.
- Isi teks: Manrope 13–14px, line-height 1.5. Ukuran input di HP minimal 16px (mencegah zoom iOS).

## Gerak (Motion System)

- Kurva: `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` untuk mayoritas transisi; `--ease-snappy: cubic-bezier(0.16, 1, 0.3, 1)` untuk entrance; `--ease-drawer` untuk drawer.
- Durasi: hover/tekan 120–150ms (tombol memakai `active:scale-[0.97]`), tab & pill 180–280ms (spring layoutId), modal/palette 220ms, drawer 280ms, angka KPI count-up ±600–900ms.
- Entrance halaman: satu momen yang di-author — header halaman naik halus (`.k3-enter`, 480ms). Jangan memberi animasi masuk yang sama ke setiap kartu.
- `prefers-reduced-motion` mematikan semua animasi — sudah diatur global, jangan di-override per komponen.

## Aturan Anti-Slop (Hallmark)

- Tidak ada gradien teks, blob blur warna-warni, atau glassmorphism dekoratif. Blur hanya pada shell melayang & overlay yang memang di atas konten.
- Tidak ada emoji sebagai ikon. Ikon selalu Lucide, satu ketebalan garis.
- Tidak ada kartu di dalam kartu. Panel adalah wadah terluar; di dalamnya gunakan pemisah garis atau tanpa wadah.
- Tidak ada border satu sisi berwarna pada kotak rounded (mis. border-left tebal sebagai penanda status) — gunakan tint latar + titik/ikon status.
- Setiap warna & font lewat token. Literal hanya boleh di berkas token.

## Komponen Inti

- `Panel` — wadah standar: `rounded-2xl`, border `--border-default`, `--shadow-card`, padding 14/20px.
- `PageHeader` — eyebrow mono aksen (kode modul), judul display, deskripsi, aksi di kanan.
- `Button` — primer hijau + glow; sekunder elevated; ghost; danger tint. Semua `active:scale-[0.97]`.
- `RiskBadge` / `StatusPill` / `DueCountdownBadge` — satu-satunya cara menampilkan status; jangan membuat badge ad-hoc di modul.
- Field: `fieldInputClass` / `fieldLabelClass` dari primitives — jangan menulis ulang gaya input per modul.

## Anti-Slop — Aturan Dekorasi (Ronde 8, 30 Nov 2026)

- **Datar mengalahkan gradasi.** Permukaan memakai warna solid token; gradasi hanya untuk data (bar urgensi, skala panas skor, seri grafik).
- **Dilarang:** border beam animasi, pola grid animasi sebagai dekorasi, spotlight mengikuti kursor, orb/halo blur, glow di luar token `--glow-accent`, ambience radial di latar aplikasi. Semuanya sudah dicabut di ronde 8 — jangan dipasang lagi.
- **Dekorasi adalah data:** yang boleh tampil mencolok hanyalah informasi (skor, status, tenggat, tren). Momen signature aplikasi ini adalah K3SealButton dan Lambang K3 paten, bukan efek cahaya.
- Laser 2px di navbar DIPERTAHANKAN karena fungsional: indikator progres scroll, bukan ornamen.
- SpotlightCard tetap dipakai sebagai wadah kartu KPI dengan `intensity={0}` dan `borderGlow={0}` (efeknya mati).

## Tipografi (Ronde 9, 30 Nov 2026)

- Display (judul, angka besar): **Bricolage Grotesque** 500–800 — grotesque berkarakter, pengganti Space Grotesk.
- Sans UI (isi, label, form): **Manrope** 400–800 — pengganti Plus Jakarta Sans.
- Mono (data, kode, stempel waktu): **JetBrains Mono** — dipertahankan.
- Dimuat via `next/font/google` di `src/app/layout.tsx` sebagai `--font-bricolage` / `--font-manrope` / `--font-jetbrains`, dipetakan di `@theme inline` globals.css. Jangan kembali ke Space Grotesk/Plus Jakarta tanpa instruksi Rizki.

## Keluarga Hijau & Fitur (Ronde 11, 30 Nov 2026)

- **Semua hijau UI adalah turunan hijau Lambang K3 #2FBF71** — dark: accent #2FBF71 (persis paten), hover #4CC984; light: accent #1D9E57, hover #177A44. Emerald Tailwind (#10B981/#059669) DILARANG kembali: rona kebiruannya menabrak permukaan netral dan hijau paten. Band hero dashboard: #0A3A22.
- **Auto sinkron cloud** (hse-store): push debounce 900 ms tiap perubahan + pull otomatis tiap 60 detik dan saat tab kembali aktif, hanya bila tidak ada perubahan lokal yang belum terkirim (dirty guard + fingerprint kanonis).
- **Modul 16: Analitik & Tren** (`analitik-view.tsx`) — tren insiden/LTI, aktivitas pencegahan, distribusi risiko temuan, status penyelesaian, wawasan otomatis. Ikon grup sidebar dipetakan di `GROUP_ICONS` (app-shell).

## Ronde 12 — Skill jakubkrehel/better-* (30 Nov 2026)

Skill terpasang di `~/workspace/custom-skills/`: better-ui, better-colors, better-layout, better-typography, better-motion, better-interface, better-accessibility, better-writing, interface-review, build-design, explain-interface, variant. Aturan yang sudah diterapkan & jangan diurungkan:

- **Layout**: bingkai aplikasi `min-h-dvh` (bukan 100vh); `<main>` wajib `min-w-0` agar tabel lebar tidak meledakkan layout; `html { scroll-padding-top: 88px }` untuk navbar lengket; ritme akar semua modul `space-y-6`.
- **Gerak**: TIDAK ada `transition-all` baru — selalu sebut properti persisnya (`transition-colors`, `transition-[transform,box-shadow]`, `transition-[width]`). Skala tekan tombol = `0.96` persis. Supresi transisi saat ganti tema sudah ada di `toggleTheme` (jangan dihapus).
- **Tipografi**: `h1–h3 { text-wrap: balance }`, `p { text-wrap: pretty }` global; input di layar <640px berukuran 16px (anti-zoom iOS Safari).
- **Permukaan**: semua `<img>` memakai outline netral murni `oklch(1 0 0 / 0.1)` di dark & `oklch(0 0 0 / 0.1)` di light, offset −1px — jangan diganti warna bertinta.
- **Warna terukur** (better-colors: ukur, jangan kira-kira): teks muted dark #7E887F = 5.12:1 di permukaan; aksen light #17854A = 4.68:1 dengan teks putih di atasnya (hover #157347). Mengubah kontras = ubah lightness saja, hue tetap.

## Ronde 13 — Graphite & Signal: aksen monokrom (30 Nov 2026, keputusan atas komplain hijau ke-4 Rizki)

- **Aksen UI BUKAN hijau lagi.** Aksen = tinta monokrom: dark `#EEF2EF` (fg `#0B0E0C`), light `#1A241E` (hover `#232E28`, fg putih). Soft/border/glow/ring diturunkan dari tinta yang sama (alfa putih di dark, alfa tinta di light). Ini MENGGANTIKAN aturan keluarga hijau ronde 11 untuk token `--accent*`.
- **Hijau hanya bermakna** (satu warna, satu arti — better-colors): (1) Lambang K3 paten #2FBF71 — tidak berubah, bukan token aksen; (2) `--status-ok` (dark #2FBF71, light #157347 terukur 5.87:1); (3) seri data positif di grafik (hex keluarga paten di komponen grafik).
- **Band hero** memakai `--hero-bg` (dark #14171A, light #121A15) + kelas `k3-hero` yang menimpa aksen menjadi putih di dalam hero, agar tombol utama hero terbaca di kedua tema.
- Mengembalikan aksen hijau = ubah blok `--accent*` dua tema di globals.css; jangan setengah-setengah.

## Ronde 14 — better-motion & better-accessibility (30 Nov 2026)

- Spring indikator (pill sidebar, kapsul dock) memakai bentuk durasi `{ type: 'spring', duration: 0.4, bounce: 0 }`; swap ikon kecil 0.3. `bounce` selalu 0 — jangan kembali ke stiffness/damping untuk indikator.
- Transisi antar-modul: masuk y 8px, keluar y −12px, 150 ms ease-out, TANPA blur (filter yang dianimasikan lolos dari pagar MotionConfig).
- `MotionConfig reducedMotion="user"` di layout WAJIB dipertahankan; palet perintah memang tanpa animasi buka (menu frekuensi tinggi) — jangan ditambah.
- Aksesibilitas: tautan "Lewati ke konten utama" adalah elemen fokus pertama (muncul saat fokus), target `<main id="k3-main" tabIndex={-1}>`.

## Ronde 15 — Safety Orange di atas stone hangat (30 Nov 2026, MENGGANTIKAN aksen monokrom ronde 13)

- Sumber palet: UI UX Pro Max `colors.csv` baris Construction/Architecture ("Industrial grey + safety orange"), diadaptasi & diukur. Rizki masih kecewa dengan pewarnaan monokrom → aksen kini **oranye keselamatan**: dark `#F97316` (fg `#200E02`), light `#9A3412` (hover `#7C2D12`, fg putih). Netral dihangatkan ke keluarga stone di KEDUA tema (dark #0B0A08/#14120F/#1B1915/#24211C; light kanvas #F7F5F2, teks #1C1917/#57534E/#78716C) — satu suhu warna untuk seluruh aplikasi.
- Tangga panas dipisah rona+terang agar tak tertukar dengan aksen: warn emas (#FACC15 dark / #A16207 light), high amber-oranye (#F59E0B dark / #C2410C light), danger merah, ok hijau paten, info teal — semua tetap semantik & berlabel teks.
- Hero: `--hero-bg` tinta hangat (#16120E dark / #1C1410 light); di dalam `.k3-hero` aksen = oranye terang #F97316 sebagai momen brand di kedua tema.
- Semua pasangan teks terukur ≥ 4.5:1 (aksen light 7.31:1, aksen dark 7.06:1, muted light 4.80:1, muted dark 6.36:1). Hijau tetap hanya bermakna: lambang, status-ok, seri data positif.

## Ronde 16 — Dua tema, dua identitas + gradasi (30 Nov 2026, perintah Rizki: tema beda = warna beda)

- **Dark = Ember**: grafit hangat + oranye keselamatan #F97316 (tetap dari ronde 15).
- **Light = Deep Pine**: seluruh keluarga netral & aksen diganti pinus — kanvas #F5F7F4, tinta #12211A, aksen `#14532D` (9.11:1), hover #1A6B38, muted #5F7267 (5.14:1). Status light tidak berubah (ok #157347 dibedakan dari aksen lewat terang; high #C2410C kini tanpa tabrakan sama sekali).
- **Hero per tema**: `--hero-grad` (dark: ember #2B1D0F→#110D07; light: pinus #143D27→#071C11) + `html.light .k3-hero` menimpa aksen hero menjadi hijau paten #2FBF71. Kelas hero memakai `bg-[image:var(--hero-grad)]`.
- **Gradasi halus**: kelas `.k3-sheen` (cahaya 24% di atas → bayang 14% di bawah) pada tombol utama (primitives) & tombol tengah dock — menempel di warna aksen tema apa pun. Gradasi hanya tonal sekeluarga, tidak pernah dua rona asing.
- Aturan ronde 15 soal aksen oranye kini hanya berlaku untuk tema gelap.

## Ronde 17 — Sidebar hidup + auto-sync yang terasa (30 Nov 2026)

- **Grup modul aktif selalu terbuka** (efek pada `activeModule`) — sidebar/drawer tidak pernah tampil sebagai kekosongan hitam.
- **Header merek = band hero mini**: gradasi `--hero-grad` + cakupan `.k3-hero`, lambang paten di dalamnya, tombol tutup drawer menyatu di dalam band.
- **Header grup ber-chip**: ikon grup dalam chip (grup aktif = chip aksen solid + `.k3-sheen`), label, lencana jumlah modul, chevron.
- **Kartu Auto Sync Supabase** menggantikan pil sinkron: ikon berputar saat antre, titik denyut hidup saat tersinkron, label status + jam sinkron terakhir dari `lastSavedAt`; ketuk = sinkron paksa.
- **Mesin auto-sync**: tarik otomatis tiap 20 detik + saat tab fokus/aktif + saat koneksi pulih (sebelumnya 60 detik + visibility saja); dorong tetap debounce 900 ms + penjaga data kotor. Spring pill nav `bounce: 0` (better-motion).

## Ronde 18 — Bug keyboard mobile + pilihan custom universal (30 Nov 2026)

- **Bug keyboard tertutup setelah 1 huruf — AKAR MASALAH**: `SlideDrawer` memanggil `closeBtnRef.focus()` di efek berdependensi `[open, onClose]`; semua view meneruskan `onClose` inline sehingga efek berjalan di SETIAP render ulang induk (tiap ketikan menulis ke store) dan mencuri fokus dari input. Perbaikan: fokus hanya saat drawer BARU terbuka (penjaga ref). Jangan kembalikan fokus tanpa penjaga ini.
- **Pilihan custom (universal, bukan satu industri)**: field `customOptions: Record<string, string[]>` di `HseDatabase` + helper store `addCustomOption`/`removeCustomOption` (tersimpan lokal & tersinkron Supabase). Komponen `ManagedSelect` (ui/managed-select.tsx): pilihan bawaan + custom, opsi "＋ Tambah pilihan sendiri…" (editor inline) dan "Kelola pilihan sendiri…" (hapus via chip ×); pilihan bawaan tidak bisa dihapus. Terpasang di: jenis inspeksi, jenis laporan insiden, jenis kewajiban, jenis izin kerja, media/jenis APAR.
- Daftar berbasis standar TIDAK dibuat custom: level frekuensi/keparahan, kategori risiko, status alur kerja, kelas dampak Ringan–Fatal.

## Ronde 19 — Gaya "Cake" dari referensi Rizki (30 Nov 2026)

- Rizki mengirim tangkapan layar AgentCake dan memerintahkan bahasa visualnya diterapkan: **neo-brutalisme hangat**. Kanvas cream `#FAF3E3` (terang) / espresso `#17120E` (gelap); SEMUA border menjadi warna tinta solid (`--border-default` = `#1E1B16` terang / `#E9DCC3` gelap) dan komponen utama memakai border **2px**; bayangan menjadi **keras offset** (`--shadow-card` 4px 4px 0, `--shadow-elevated` 8px 8px 0, warna `--shadow-ink`); radius besar (Panel 22px, hero/login 24px, tombol pill penuh); permukaan datar (`.k3-sheen` dinetralkan).
- Aksen terang = oranye agen `#EA5A24` dengan fg tinta `#221305` (seperti referensi: teks gelap di atas oranye); teks aksen kecil memakai `--accent-ink` `#B23E0C`. Aksen gelap tetap ember `#F97316`. Panel hero = peach tonal terang (`#FCE3C2→#F7CD9C`) / espresso-peach gelap, teks via `--hero-fg`/`--hero-dim`. Item nav aktif = pil tinta solid. **Lambang K3 paten tidak berubah.**
- Kontras dihitung: 15 pasangan — semua teks ≥ 4,5:1; oranye sebagai ikon/teks besar 3,17:1 (ambang 3:1; kompromi yang sama seperti referensi).
- Aturan lama disesuaikan: "datar mengalahkan gradasi" kini berarti datar + border tinta + bayangan keras; gradasi hanya tonal di panel hero.

## Ronde 20 — Harmoni warna diperbaiki + lapisan gerak (30 Nov 2026)

- **Dark theme**: border cream terang di semua elemen terbukti terlalu berisik — `--border-default` gelap kini **kuningan kalem `#B49B72`** (strong `#D9BE8C`), muted diangkat ke `#B39F7E` (7,24:1); hero gelap diperkaya sorotan radial oranye tonal. Keluarga warna gelap kini satu rumpun hangat: espresso–kuningan–oranye.
- **Light theme**: cream diperdalam (`#FAF0DA`, subtle `#F2E2BC`), hero peach dapat sorotan radial putih lembut, dan aksen kedua referensi ditambahkan: **pink pop** `--pop` (`#EF6AA5` terang / `#F278A9` gelap, fg tinta 6,25–6,91:1) — dipakai pada tombol tengah dock mobile (tab Temuan).
- **Lapisan gerak** (semua di balik `@media (prefers-reduced-motion: no-preference)`): Panel masuk dengan rise 480ms (`k3-panel-in`), kontainer `k3-stagger` memberi jeda 55ms/anak (terpasang di Analitik), panel hero bergeser gradien sangat halus 16s (`k3-hero-pan`), dock mobile masuk mengambang (`k3-dock-in`), item nav bergeser 2px saat hover, tombol utama bayangan kerasnya menyusut saat ditekan (4px→2px). Angka dashboard memang sudah beranimasi (`AnimatedNumber` + cincin skor motion).

## Ronde 21 — "Cake Lembut": gaya yang sama, intensitas nyaman (30 Nov 2026)

- Rizki: tampilan ronde 19–20 **"bikin sakit mata"**. Diagnosis: border tinta solid 2px + bayangan keras offset di SEMUA elemen menciptakan garis ganda bergetar di layar kecil; cream jenuh + kartu putih murni menambah silau. Eksekusi neo-brutalis penuh cocok untuk tangkapan layar, tidak untuk dipakai seharian.
- **Yang dipertahankan**: palet hangatnya (cream/espresso, oranye agen, peach hero, pink pop, radius besar, tombol pill, animasi ronde 20).
- **Yang dilembutkan**: `--border-default` kembali alpha hangat tipis (terang rgba tinta 0,14; gelap rgba kuningan 0,26; strong 0,28/0,42), ketebalan border komponen utama kembali **1px**, `--shadow-card`/`--shadow-elevated` kembali bayangan lembut bertint hangat, `--glow-accent` jadi cahaya oranye halus, kanvas terang dilunakkan ke `#F8F2E7` dan kartu ke putih hangat `#FFFDF8`, pil nav aktif kembali soft (accent-soft + border aksen, tanpa bayangan keras/blok tinta).

## Ronde 22 — Editorial Datar: eksperimen Cake DITUTUP (30 Nov 2026)

- Rizki: hasil ronde 21 **"malah terlihat seperti AI slop"**. Pelajaran: yang membuat tampilan terasa slop bukan sekadar intensitas — palet pastel multi-aksen (cream + oranye candy + peach + pink), gradasi dekoratif, dan permukaan serba-lembut adalah pakem template AI generik. Selera Rizki yang terbukti sejak dokumen: **editorial** — datar, hemat warna, tipografi kuat, garis rambut.
- **Sistem sekarang**: terang = kertas hangat `#FAF9F6` + kartu putih + tinta `#1C1917`; gelap = arang hangat `#131110`/`#1A1714` + teks kertas `#F5F0E8`. Border hairline alpha (0,10/0,18). Kartu **datar** (bayangan kartu ≈ nol; bayangan hanya untuk elemen melayang). SATU aksen hemat: oranye bakar `#C2410C` (terang) / `#FB923C` (gelap), hanya untuk teks aksen, chip ikon aktif, dan keadaan aktif — bukan isian besar.
- Tombol utama = **tinta** (teks warna kanvas), radius kembali wajar (kartu 16px, tombol/input 12px). Hero = **band tinta datar** di kedua tema (teks `--hero-fg`/`--hero-dim`), band sidebar mengikuti. Pink pop & peach & animasi pan hero DICABUT. Animasi masuk fungsional ronde 20 dipertahankan.
- Kontras: 7 pasangan baru dihitung, semua ≥ 4,5:1. **Jangan hidupkan lagi gaya Cake/neo-brutalis atau pastel multi-aksen tanpa persetujuan eksplisit Rizki.**

## Ronde 23 — Sistem bentuk "Safety Tag" (30 Nov 2026)

- Rizki: ronde-ronde warna saja **"cuma ganti warna doang, tambah jelek"** — yang diminta adalah **bentuk/pola yang tidak biasa** pada elemen. Palet ronde 22 SENGAJA tidak diubah; yang ditambah adalah bahasa geometri khas dunia K3:
- **Garis hazard diagonal** (`.k3-hazard`: repeating-linear-gradient −45° aksen↔tinta, strip 4–6px) di tepi atas hero dashboard, band merek sidebar, dan kartu login.
- **Ring skor menjadi roda gigi**: 12 gigi SVG (rect diputar 30°) + cincin di belakang ring progres skor dashboard — menggemakan lambang tanpa menyentuh lambang paten itu sendiri.
- **Chip ikon KPI menjadi belah ketupat** (`rotate-45` + ikon diputar balik via `.k3-diamond > svg`) di 4 kartu KPI dashboard.
- **Badge risiko menjadi tag berlubang**: titik lubang (warna kanvas) di sisi kiri `RiskBadge` — seperti tag lockout/inspeksi.
- **Pola titik teknis** (`.k3-dotgrid`: radial-gradient 0,75px, spasi 22px, warna border-strong) di latar area konten utama.

## Ronde 24 — Hero dipecah jadi mosaik + disiplin warna (30 Nov 2026)

- Rizki (dari tangkapan layar HP-nya): hero satu kotak tinta besar **"warnanya nabrak dan kurang keren… jangan jadikan 1 kotak besar, coba pisah dan membentuk pola unik"** + "warnanya perbaiki dan buatlah lebih rapi lagi". Temuan nyata dari tangkapan layar: tombol utama tinta-di-atas-tinta tak terlihat di dalam hero; hijau status muram di atas tinta; strip hazard oranye penuh terlalu berisik; merah/amber/oranye/hijau bertumpuk dalam satu kotak.
- **Hero sekarang mosaik tile terpisah** (grid 2 kolom HP / 12 kolom desktop, gap memperlihatkan kanvas): (1) tile salam = SATU-SATUNYA tile tinta, berisi pill Live + sapaan + deskripsi; (2) tile status kertas putih berdekorasi roda gigi samar di pojok — "Sudah/Belum Inspeksi" besar berwarna status tema halaman (kontras benar) + streak; (3) empat tile aksi cepat 2×2 (putih, ikon belah ketupat; **Catat Temuan = tile tinta** sebagai satu-satunya aksi gelap); (4) tile filter area = bilah ramping lebar penuh; (5) chip "Perlu Perhatian" TANPA kotak, langsung di kanvas dengan warna status tema halaman.
- **Strip hazard di permukaan tinta diganti versi dash** (`.k3-hazard-dash`: garis oranye putus-putus di atas tinta, jauh lebih kalem) — hero + band sidebar; versi penuh hanya tersisa di kartu login (di atas putih).
- Aturan: jangan satukan kembali hero menjadi satu kotak besar; maksimal satu tile tinta di komposisi hero.

## Ronde 25 — Tile gelap bukan hitam: terracotta pekat (30 Nov 2026)

- Rizki (tangkapan layar mosaik): **"Jangan warna hitam gelap, itu nabrak warnanya dengan background-nya — teliti search warna yang cocok."** Balok nyaris-hitam #1C1917 di atas kanvas kertas hangat memang berbenturan suhu: hitam netral vs latar hangat.
- Riset: basis data warna UI UX Pro Max memasangkan aksen persis kita `#C2410C` dengan **terracotta `#9A3412` di atas krem** (baris "Recipe & Cooking App": #9A3412 + #C2410C + #FFFBEB). Terracotta = keluarga hue yang sama dengan aksen oranye bakar — harmonis, bukan nabrak.
- Ukuran kontras: teks kertas #FFF7ED di atas gradasi #9A3412→#7C2D12 = **6,9–8,8:1**; keterpisahan dari kanvas terang 6,9–8,9:1 (jelas terbaca sebagai tile, tetap satu keluarga hangat); dash oranye terang #FB923C di atasnya 3,2–4,1:1 (tone-on-tone, kalem).
- Terapan: `--hero-grad` kedua tema = `linear-gradient(135deg, #9A3412, #7C2D12)`, `--hero-fg` = #FFF7ED, `--hero-dim` = rgba(255,247,237,0.74). Berlaku untuk tile salam, band sidebar, dan tile aksi **Catat Temuan** (sebelumnya tinta). ATURAN: permukaan besar jangan pakai hitam/nyaris-hitam netral di atas kanvas hangat — pakai keluarga terracotta; tinta hanya untuk teks & elemen kecil.

## Ronde 26 — Presisi grafik: bar & kurva lurus akurat (30 Nov 2026)

- Rizki: **"Untuk bar dan curve-nya buatlah lebih akurat lagi, jangan penceng dan tidak sejajar."** Tiga sumber ketidakpresisian ditemukan & diperbaiki:
- **Kurva `monotone` → `linear`** (7 tempat: Analitik Line + 2 Area, dashboard Line tren + 3 kurva lain): interpolasi monotone membengkokkan garis di antara titik data sehingga kurva tidak melewati nilai sebenarnya; linear menghubungkan titik data persis.
- **Margin kiri negatif dicabut** (Analitik −18, dashboard −24 → 0) dan **sumbu Y diberi lebar tetap `width={36}`**: geometri plot kini deterministik dan kedua grafik berdampingan mulai dari garis sumbu yang sejajar; label bulan dikunci `interval="preserveStartEnd"` + `tickMargin={6}`, celah kategori bar diseragamkan `barCategoryGap="28%"`.
- **Piramida Bird dihitung ulang dari satu pasang garis lurus** apeks (160,8) → sudut alas (6,218)/(314,218): koordinat lama membuat sisi piramida patah-patah (setiap tingkat kemiringannya beda); semua tingkat sekarang berbagi dua sisi lurus yang sama, teks tingkat 1 dikembalikan ke tengah geometrisnya.

## Ronde 27 — Dashboard interaktif (30 Nov 2026) — SELESAI

Permintaan Rizki: dashboard = tampilan depan, buat **lebih menarik & interaktif**, dikerjakan **teliti dan tidak asal**. Hasil audit penuh `dashboard-view.tsx` (1.954 baris): mosaik hero ✓ interaktif; panel telemetri 4 tab ✓; daftar penalti skor = daftar mati; 4 kartu KPI = tampil saja; 6 tile denyut = tampil saja; legenda grafik ops = label statis; kartu sebaran risiko = statis; tidak ada jam hidup padahal labelnya "Live Telemetry".

Rencana (semua dari data yang sudah dihitung store, tanpa data karangan):
1. **Jam hidup** di tile salam (detik berjalan + tanggal) — label "Live Telemetry" jadi jujur.
2. **Strip "Fokus Hari Ini"** baru di bawah mosaik: 4 misi harian yang bisa diketuk (Inspeksi Harian sudah/belum, TBM hari ini, Temuan Lewat Tenggat, APAR Kedaluwarsa) — chip belah ketupat berwarna status, ketuk → modul terkait.
3. **Kartu KPI bisa diketuk** → modulnya, + **chip delta vs bulan lalu** (inspeksi & temuan baru, ikon tren, warna semantik; delta temuan netral karena naiknya laporan bukan sinyal buruk).
4. **Baris penalti skor → tombol aksi**: setiap pengurang skor menavigasi ke modul sumber masalahnya (temuan/kepatuhan/APAR/harian) dengan panah saat hover — skor berubah dari laporan menjadi daftar tindakan.
5. **Legenda grafik ops → sakelar seri**: ketuk chip legenda untuk menyembunyikan/menampilkan seri Inspeksi/Temuan/TBM (prop `hide` Recharts), chip redup saat nonaktif + `aria-pressed`.
6. **Tile denyut & kartu sebaran risiko bisa diketuk** → modul terkait, affordance hover yang jelas.
Yang SENGAJA tidak dikerjakan: efek dekoratif baru (melanggar aturan anti-slop ronde 8) & interaksi legenda donut (nilai kecil, risiko tinggi).

## Ronde 28 — Bar & kurva lebih bagus (30 Nov 2026)

- Rizki: **"Untuk bar bar dan curve-nya buatlah lebih keren dan bagus lagi."** Bahasa visual grafik diseragamkan di dashboard + Analitik (tanpa efek dekoratif — semua peningkatan bersifat data-led):
- **Bar bergradasi tonal satu hue** (gradasi vertikal terang→pekat: insiden #F87171→#DC2626, near miss #5EEAD4→#14B8A6, Analitik #FCA5A5→#EF4444) menggantikan isian datar.
- **Rel latar bar** (`background` var(--bg-subtle) radius mengikuti bar): skala maksimum selalu terbaca, bar terasa "duduk" di jalurnya.
- **Label nilai** di atas bar insiden Analitik (mono 10px, nol disembunyikan).
- **Titik data berbingkai permukaan** (stroke var(--bg-surface) 1.5px) di semua garis/area + `activeDot` membesar saat hover — titik tegas di atas garis, tidak menyatu.
- **Area Analitik** kini isian gradasi (sebelumnya flat opacity), selaras grafik ops dashboard.
- **Sparkbar KPI**: bar bulan terakhir disorot penuh, bulan lain redup 42% — mata langsung membaca "sekarang"; bentuk kapsul (rounded-full).
- **Label tengah donut** (total temuan) di donut status dashboard & donut kategori Analitik.

## Ronde 29 — Gradasi tonal di seluruh UI (30 Nov 2026)

- Rizki: **"Tambahkan gradasi biar keren dan bagus di UI UX-nya."** Gradasi ditambahkan sebagai SISTEM (token + komponen bersama), bukan hiasan per halaman — semua tonal satu keluarga warna, mematuhi aturan anti-slop ronde 8/16:
- **Permukaan panel** (`--surface-grad`): semua `Panel` di semua modul kini bergradasi vertikal sangat halus (putih → kertas / arang terang → arang) — kedalaman tanpa bayangan baru.
- **Tombol utama** (`--btn-grad`): gradasi vertikal tinta (terang di atas) di tema terang; gradasi kertas di tema gelap. Berlaku global termasuk tombol login & submit drawer, dan **tombol dock tengah Temuan** di HP.
- **Ring skor bergradasi** mengikuti pita nilai: zamrud (≥90), limau (≥75), amber (≥60), merah (<60) — terang→pekat diagonal, menggantikan stroke warna datar.
- **Bar status bergradasi horizontal** (`.k3-grad-ok/warn/high/danger`: 55% tint → warna penuh): bar sebaran risiko dashboard + `UrgencyBar` radar tenggat.

## Ronde 30 — Lapisan hidup: animasi & transisi menyeluruh (30 Nov 2026)

- Rizki: **"Tambahkan animasi secara brutal supaya websitenya kelihatan live, beneran hidup"** + "dan transisi dan animasi". Gerak ditambah di semua lapisan (semua ambient di balik `prefers-reduced-motion: no-preference`; tidak ada animasi yang menghalangi baca data):
- **Ambient**: roda gigi tile status berputar lambat 48 dtk (`.k3-spin-slow`); roda gigi di belakang ring skor berputar 64 dtk sambil tetap tepat di tengah (keyframe `k3-spin-center` membawa translasi -50%,-50% di dalam animasinya); gradasi tile salam **bergerak** (`.k3-hero-pan`, background 170% bergeser 16 dtk alternate); **ticker aktivitas terakhir** berjalan terus di bawah mosaik (`.k3-marquee`, berhenti saat hover, itemnya bisa diketuk ke modul sumber).
- **Transisi modul** diganti pegas (spring 0,38 dtk, y 18 + scale 0,995) dari fade 0,15 dtk yang kaku.
- **Stagger masuk** diperluas ke grid Fokus Hari Ini, tile denyut, sebaran risiko, dan umpan aktivitas; fill mode stagger diubah `both` → `backwards` agar efek hover angkat tidak mati setelah animasi masuk selesai.
- **Sheen hidup lagi**: `.k3-sheen` kini sapuan cahaya 105° yang melintasi tombol utama (dan pill nav aktif) saat hover — menggantikan definisi mati sejak ronde 19.
- **Kartu KPI**: spotlight penjejak pointer diaktifkan lagi (intensity 0,45); **badge** jumlah temuan di nav berdenyut (`animate-pulse`).

## Ronde 31 — Roda skor presisi: terisi sesuai bar (30 Nov 2026)

- Rizki (tangkapan layar skor 80): **"buat lebih presisi lagi, pastikan rodanya juga terisi hijau sesuai dengan bar-nya."**
- **Gigi roda kini terisi warna pita skor secara proporsional**: setiap gigi mewakili segmen 30°; fraksi terisi = clamp((skor×3,6° − i×30°)/30°) digambar sebagai lapisan warna di atas gigi abu dengan opacity = fraksi — gigi yang baru terlewati sebagian tampil setengah terisi, persis di ujung busur progres. Contoh skor 80: 9 gigi penuh + 1 gigi 60% + 2 abu.
- **Cincin badan roda ikut progres** dengan matematika dash yang sama persis dengan ring utama (r=57, durasi animasi 0,9 dtk yang sama, gradasi yang sama) di atas rel abu penuh.
- **Konsekuensi yang disengaja**: putaran lambat roda skor (ronde 30) DICABUT — roda yang berputar tidak mungkin tetap sejajar dengan busur progresnya. Roda kini diam dan terkunci segaris dengan bar (keduanya mulai dari atas, searah jarum jam). Roda gigi dekoratif di tile status tetap berputar (tidak punya fungsi gauge).

## Ronde 32 — Sistem napas seragam di semua modul (30 Nov 2026)

- Rizki: **"tetapkan ke semuanya tentang napas-napasnya"** — prinsip roda skor ronde 31 (gerak selaras data, satu tempo) kini jadi sistem di seluruh aplikasi:
- **Satu tempo gauge**: semua isian data — bar status Analitik, bar audit Kepatuhan, UrgencyBar radar, bar sebaran risiko, angka berjalan (AnimatedNumber 550→900ms), dan SEMUA seri grafik Recharts di dashboard/Analitik/Kecelakaan — bergerak **900ms dengan easing cubic-bezier(0.23,1,0.32,1) yang sama** seperti ring skor (`.k3-fill` untuk bar lebar; `animationDuration={900}` untuk seri; seri kedua/ketiga dalam satu grafik mulai +90/+180ms via `animationBegin`, bukan durasi berbeda).
- **Satu denyut hidup 2,8 detik** (`.k3-breathe` / `.k3-cell-pulse`): sel matriks risiko **Ekstrim yang terisi kini berdenyut** (brightness pulse) di matriks dashboard & IBPR — bahaya tertinggi memanggil mata tanpa teks tambahan.
- **Piramida Bird masuk berjenjang** per tingkat (`.k3-tier-in`, jeda 90ms antar tingkat), sinkron dengan daftar di sampingnya yang sudah lebih dulu interaktif.
- Sisa ketidakseragaman dari ronde 26 yang baru ketahuan ikut dibereskan: grafik Kecelakaan masih `monotone` → `linear` (2 garis FR/SR) dan margin kirinya masih −18 → 0 + tempo 900.

## Lambang K3 — PATEN, TIDAK BOLEH DIUBAH

- Logo website satu-satunya adalah **Lambang K3 resmi**: roda gigi **11 gerigi** berwarna hijau paten **#2FBF71**, cakram putih di tengah, dan palang (salib) hijau #2FBF71 di atasnya.
- Diimplementasikan sebagai komponen `K3Logo` di `src/components/ui/primitives.tsx` dan favicon `src/app/icon.svg` + `src/app/favicon.ico` — ketiganya memakai geometri & warna yang sama persis.
- Lambang **tidak mengikuti tema** (tetap #2FBF71 di tema gelap maupun terang), tidak diberi efek (glow, bayangan, gradasi, kotak latar), tidak diganti ikon generik (perisai, topi proyek, segienam), dan jumlah geriginya tidak diubah (11 = bab UU No. 1 Tahun 1970).
- Hijau aksen tema (#10b981 gelap / #059669 terang) adalah warna UI, BUKAN warna lambang — jangan dicampur.

## Ronde 2 — Standar Lanjutan (konsultasi Gemini 4 Hydrogen, 30 Nov 2026)

- **Skeleton:** gunakan `SkeletonBlock` / `KpiSkeleton` / `TableSkeleton` dari primitives (shimmer arah `.k3-shimmer` 1600ms, dimensi sama dengan layout asli). Dilarang `animate-pulse` pada kotak besar.
- **Empty state:** `EmptyState` primitives dengan latar dot-matrix; varian `tone="positive"` (ShieldCheck hijau) untuk keadaan nol-masalah, mis. tidak ada temuan aktif / tidak ada tenggat.
- **Radar tenggat:** setiap item memakai `UrgencyBar` (trek 3px; hijau > 7 hari, kuning 2–7 hari, merah < 2 hari/lewat tempo; lebar = urgensi terhadap cakrawala 90 hari) di bawah `DueCountdownBadge`.
- **Penalti skor:** daftar penalti ditutup ringkasan "Potensi pulih" — total poin yang kembali bila semua penalti ditindak.
- **Tooltip grafik:** permukaan `--bg-elevated`, radius 12px, `--shadow-elevated`.
- **Signature — K3SealButton** (`src/components/ui/seal-button.tsx`): aksi berisiko tinggi (mengesahkan inspeksi, menutup temuan kritis, mengirim laporan insiden, memicu protokol darurat) memakai tekan-tahan 650ms, bukan dialog konfirmasi generik. Fill mengisi linear, lepas sebelum penuh = memantul 180ms, selesai = getar 14ms + kilat cincin + stempel waktu WIB.
- **Standar tabel (untuk refactor modul berikutnya):** baris 40px (toggle kepadatan 34/40/48), header sticky 11px uppercase tracking 0.06em, pemisah baris `--bg-elevated`, hover `#161a21` 80ms, angka & kode aset mono 12px tabular, badge status dot + tint.
- **Standar formulir (untuk refactor modul berikutnya):** section card bernomor mono, validasi onBlur + scroll ke error pertama saat submit gagal, autosave draf debounce 800ms dengan indikator status mono, sticky bottom action bar.
- **Mobile lapangan:** target sentuh minimum 44px (kontrol lapangan 48px, gap ≥ 8px); tidak ada aksi hover-only di < 768px. Mode kontras luar ruang (`.k3-outdoor`) adalah pekerjaan lanjutan yang belum diimplementasikan.

## Ronde 33 — Interlock Segel, Simulasi Pemulihan, Notifikasi Shift & Zero-Slop (30 Nov 2026)

- **Quick Dock desktop non-intrusif (`app-shell.tsx`)**: Quick Dock kini ringkas di posisi awal (`dockVisible = false`) sebagai tombol pill `Dock (D)` di sudut kanan bawah agar kartu KPI baris atas di viewport `1440×900` tidak pernah tertutup. Menekan tombol `Dock` atau tombol pintas `D` membentangkan dock magnetik penuh.
- **Lapor Temuan Cepat Global (`quick-capture-drawer.tsx`, pintasan `N`)**: Petugas HSE dapat mencatat temuan bahaya baru beserta perhitungan otomatis kategori matriks IBPR 5×5 dari modul mana pun lewat tombol `+ Lapor` di navbar, Quick Dock, maupun Command Palette `⌘K`.
- **Pusat Peringatan Shift Live (`app-shell.tsx`)**: Ikon lonceng dengan penghitung aktif di header menampilkan daftar prioritas langsung dari store (Temuan Overdue, Risiko Ekstrim, APAR kedaluwarsa/≤30 hari, Kepatuhan, Inspeksi Harian & TBM hari ini) dengan navigasi satu ketuk ke modul terkait.
- **Pembersihan anti-slop (`dashboard-view.tsx`, `login-screen.tsx`)**: Border satu sisi (`border-l-[3px]`) pada 6 tile denyut sekunder diganti titik status + ikon semantik bersih; aksen spotlight KPI diselaraskan (`#fb923c` oranye temuan, `#2dd4bf` teal telemetri); Login diperbarui menjadi **18 Modul Terintegrasi** dengan latar `.k3-dotgrid` & `.k3-hazard-dash`.
- **Simulasi Pemulihan Skor K3 (`dashboard-view.tsx`, `animated-number.tsx`)**: Setiap item penalti di panel *Skor Kesiapan K3 Hari Ini* kini memiliki tombol *Simulasi* yang menghitung ulang proyeksi skor + warna gradien + keaktifan 12 gigi roda secara langsung (`AnimatedNumber` kini berinterpolasi mulus dari nilai sebelumnya tanpa kembali ke nol).
- **K3SealButton aktif + Slider Before/After (`temuan-view.tsx`, `harian-view.tsx`, `sarana-views.tsx`)**: Penutupan temuan berstatus `Close` pada CAPA, pengesahan checklist harian shift yang lengkap, dan penutupan izin kerja PTW kini memakai interlock tekan-tahan 650ms `K3SealButton` dengan stempel WIB. Panel CAPA juga menampilkan slider perbandingan interaktif Before/After ketika kedua bukti foto tersedia.
- **Analitik Multi-Triwulan & Rasio Proaktif (`analitik-view.tsx`)**: Penambahan filter rentang waktu (`1 Tahun`, `TW 1–4`) beranimasi `layoutId`, filter area kerja, penghitung angka animasi, dan bilah indeks *Proaktif vs Reaktif*.

## Ronde 34 — Palet Harmonis Obsidian-Emerald, Kokpit Eksekutif, Shift Handover & Mobile Native (30 Nov 2026)

- **Sinkronisasi palet warna penuh (`globals.css`, `layout.tsx`, `primitives.tsx`)**: Menggantikan benturan warna coklat-terakota + oranye + tombol krem dengan satu sistem harmonis bertumpu pada **Lambang K3 `#2FBF71`**:
  - Gelap: kanvas slate-obsidian (`#080c10 → #1e2935`), hero pine-emerald (`#0a3629 → #0f1924`), tombol primer luminous emerald (`#34d399 → #10b981`), teks primer `#f1f6f4`.
  - Terang: kanvas mineral frost (`#f2f6f4`), hero pine-slate pekat (`#064e3b → #0d2b35`), aksen emerald kontras AA `#047857`, teks tinta slate-pine `#0c1a16`.
  - Penjaga Lambang K3 di sidebar memakai wadah bersih agar silang/gerigi hijau paten tidak bertabrakan dengan warna latar.
- **Kokpit Dashboard Eksekutif (`dashboard-view.tsx`)**: Filter area disematkan di header hero, bar aksi cepat horisontal (*swipeable* di HP), serta panel **Skor Kesiapan K3 (Roda 12 Gerigi Presisi + Simulasi Pemulihan)** diangkat langsung ke *above-the-fold* sejajar banner salam; misi *Fokus Hari Ini* menjadi *segmented rail* bebas card-in-card.
- **Fitur Krusial HSE (`shift-handover.ts`, `shift-handover-drawer.tsx`, pintasan `H`)**: Penambahan logbook **Serah Terima Shift** ber-interlock `K3SealButton` (lengkap dengan verifikasi PTW/LOTO/APAR & kondisi area) dan tombol 1-klik **Salin Laporan WA** untuk laporan harian grup lapangan.
- **Optimalisasi Mobile Native (`slide-drawer.tsx`, `app-shell.tsx`, `globals.css`)**: Seluruh drawer otomatis menjadi **Bottom Sheet** (`rounded-t-3xl`) di layar `< 640px`, header mobile dipadatkan agar judul modul penuh terbaca, KPI mobile menjadi grid 2×2 ringkas, efek `.k3-hover-lift` dikunci ke `@media (hover: hover) and (pointer: fine)` agar bebas sticky hover, dan **Mode Kontras Lapangan (`.k3-outdoor`)** kini aktif di navbar & menu mobile.

## Ronde 35 — Estetika Terbuka, Universalitas Multi-Industri & Kustomisasi Penuh (30 Nov 2026)

- **Identitas Sidebar & Hero Light-Mode Selaras (`app-shell.tsx`, `globals.css`, `dashboard-view.tsx`, `shift-handover-drawer.tsx`, `login-screen.tsx`)**:
  - Menghapus kotak gelap/putih berlapis serta `.k3-hazard-dash` di header sidebar (termasuk mode mini `compact`) sehingga `K3Logo` `#2FBF71` tampil bersih langsung di atas `--bg-surface`.
  - Tema Terang kini menggunakan kanvas hero mineral-dew lembut (`linear-gradient(135deg, #e7f6ee 0%, #eaf4fa 55%, #ffffff 100%)`), teks `--hero-fg: #0c1a16`, dan tombol aksi frosted `bg-[var(--bg-surface)]/80` yang menyatu mulus dengan seluruh kartu di sekitarnya.
- **Ikonografi Terstruktur (`primitives.tsx`, seluruh modul)**: Menambahkan emblem badge berbingkai pada `PageHeader` dan `PanelHeader` dengan ikon Lucide kontekstual di seluruh modul agar ritme visual cepat dipindai tanpa ornamentasi berlebih.
- **Kustomisasi & Penghapusan Universal Semua Sektor (`managed-select.tsx`, `constants.ts`, modul K3)**:
  - `ManagedSelect` mendukung penambahan opsi kustom maupun penyembunyian/penghapusan opsi bawaan (`__hidden__*`) serta tombol *Pulihkan bawaan*.
  - `HarianView` mendukung *Kustomisasi Item* (tambah/hapus kategori & poin periksa, pulihkan bawaan); `InspeksiView` mendukung hapus poin & simpan template per jenis inspeksi; `TbmView` mendukung tambah/hapus preset topik; `IzinView` mendukung tambah/hapus syarat PTW; `TemuanView` mendukung sumber temuan kustom & tombol hapus CAPA; `KecelakaanView` & `AuditView` memperluas jenis laporan/cedera/audit; `IbprView` menyediakan pembersihan cepat data contoh (`Bersihkan Contoh`).
  - `PengaturanView` menghadirkan **5 Profil Sektor Industri Universal** (`Umum & Manufaktur`, `Konstruksi & Proyek Sipil`, `Energi, Migas & Laboratorium B3`, `Gudang, Ritel & Logistik`, `Perkantoran, Klinik & Fasilitas`) untuk mengganti template Inspeksi Harian, TBM, PTW, dan starter IBPR dalam satu klik.

## Ronde 36 — Sistem Palet Baby Blue (`#EEF6FF → #172554`) (01 Des 2026)

- **Primitif Skala 10-Tingkat (`globals.css`, `layout.tsx`, `hse-store.tsx`)**: Mengadopsi penuh skala **Baby Blue** (`50: #EEF6FF`, `100: #DBEAFE`, `200: #BFDBFE`, `300: #93C5FD`, `400: #60A5FA`, `500: #3B82F6`, `600: #2563EB`, `700: #1D4ED8`, `800: #1E40AF`, `900: #172554`) dengan penjagaan kontras AAA/AA.
- **Gelap (Midnight Sapphire & Baby Blue)**: Kanvas `#060B16`, kartu `#0B1426`, elevasi `#13203D`, subtle `#172554`, teks `#EEF6FF`, serta tombol utama gradasi `#BFDBFE → #93C5FD` dengan teks `#172554` (**12.9:1 AAA**).
- **Terang (Silk-Frost & Sapphire Navy)**: Kanvas `#F4F8FF` dengan atmosfer cahaya `#93C5FD`, hero gradasi `#DBEAFE → #EEF6FF → #FFFFFF`, teks `#172554`, soft pill berbasis `#93C5FD`, serta aksen teks/CTA `#1D4ED8` / `#2563EB` agar bebas gagal kontras putih-di-atas-biru-muda.
- **Harmonisasi Visual Penuh (`dashboard-view.tsx`, `analitik-view.tsx`, `kecelakaan-view.tsx`, `border-beam.tsx`, `SpotlightCard.tsx`, `temuan-view.tsx`, `app-shell.tsx`)**: Menyelaraskan grafik, roda kesiapan 12 gerigi, border-beam, spotlight KPI, serta semantik status agar tidak ada warna hijau/teal berlebih yang bertabrakan — sementara **Lambang K3 resmi Kepmenaker `#2FBF71`** tetap dijaga autentik berdiri bersih di atas permukaan tema.

## Ronde 37 — Kokpit Dashboard Interaktif, Bento Dinamis & Harmoni Semantik Halus (01 Des 2026)

- **Harmoni Kenyamanan Mata (`globals.css`)**: Memperhalus saturasi semantik tema Terang (`--status-ok: #0d9469`, `--status-warn: #b7791f`, `--status-danger: #c53052`) dan menambahkan animasi ambient orb `.k3-hero-orb` (`prefers-reduced-motion` aman).
- **Hero Eksekutif Dinamis (`dashboard-view.tsx`)**: Dilengkapi `BorderBeam` lembut di tepi hero, pil **Sektor Industri Aktif** menuju Pengaturan, seluruh 6 tombol aksi cepat tersusun dalam satu baris rapi di desktop `1440px`, dan tombol **Sim All** pada Roda Kesiapan K3.
- **Keragaman Widget Bento Operasional**: Mengganti 6 kartu seragam dengan 3 mikro-widget interaktif berbeda — **Patroli 14-Hari Matrix Dots + Tanpa Insiden**, **Tim Lapangan & Ketersediaan APD**, serta **Progress Kepatuhan Regulasi & Program Kerja K3**.
- **Telemetri 5 Tab + Filter Langsung (`dashboard-view.tsx`)**: Menambahkan tab **Area Hotspot** untuk memfilter seluruh Dashboard dari grafik area, filter status (`Semua`, `Open`, `Proses`, `Close`) beranimasi `layoutId` & filter kategori risiko klik-langsung di tabel temuan, serta sinkronisasi sorotan hover pada Donut `Status Penyelesaian Temuan`.

## Ronde 38 — Optimalisasi Mobile-Native Penuh (`mobile-native`, 01 Des 2026)

- **Gestur Sentuh 1:1 (`slide-drawer.tsx`, `app-shell.tsx`)**: Menambahkan *swipe-down-to-dismiss* dengan pelacakan jari langsung (`touch-pan-x` pada handle & header bottom sheet) di semua `SlideDrawer`, serta *swipe-left-to-close* pada drawer navigasi mobile tanpa mengganggu *scroll* vertikal konten.
- **Rel Horizontal Halus Bebas Scrollbar (`globals.css`, `dashboard-view.tsx`, `primitives.tsx`)**: `.k3-touch-pan-x` menggunakan `touch-action: pan-x pan-y`, `scroll-snap-type: x proximity`, `-webkit-overflow-scrolling: touch`, dan menyembunyikan track scrollbar bawaan agar rel aksi cepat hero, prioritas, dan 5 tab telemetri tergulir bersih dalam 1 baris di layar 360–390px.
- **Presisi Target Sentuh & Safe-Area (`app-shell.tsx`, `risk-matrix-grid.tsx`, `dashboard-view.tsx`)**: Menyematkan `env(safe-area-inset-left/right/top/bottom)` untuk mode portrait & landscape ber-notch, memperbesar tombol navigasi header & sel Matriks Risiko (`min-h-[44px]`) serta pil **Sektor Industri Aktif** agar tampil nyaman di perangkat seluler.

## Ronde 39 — Transformasi Velora Coastal Petrol, Top-Capsule Navigation & Orkestrasi GSAP + Motion + Lenis (01 Des 2026)

- **Sistem Permukaan Coastal Petrol & Porcelain Mist (`globals.css`, `layout.tsx`, `hse-store.tsx`)**: Mengadopsi arsitektur visual Velora dengan gradasi top hood **Coastal Petrol Teal** (`#16444D → #245B63`) yang memudar halus ke kanvas **Porcelain Off-White Mist** (`#F3F6F7`) di mode Terang (default), disertai aksen komplementer **Iris Lavender** (`#8A7CE0` / `#F0EDFC`), **Warm Peach** (`#E8965A` / `#FDF0E6`), **Mint Emerald** (`#128C68` / `#E3F5F2`), **Dark Frosted Showcase Card** (`--showcase-grad`), serta paritas mode Gelap (`#071316`). **Lambang K3 resmi `#2FBF71`** dipertahankan utuh dalam lencana putih melingkar.
- **Navigasi Kapsul Mengambang Bebas Sidebar Desktop (`navigation.ts`, `app-shell.tsx`, `primitives.tsx`)**: Menggantikan sidebar kiri permanen di desktop dengan bar kapsul kaca frosted atas berisikan 5 domain inti (`Beranda`, `Operasional`, `Sarana`, `Kepatuhan`, `Sistem`), dropdown sub-modul cepat, serta pita sub-navigasi translusen dengan `layoutId` spring pill; mempertahankan Dock & Bottom Sheet swipeable di mobile `< 1024px`.
- **Orkestrasi Animasi GSAP + Motion + Lenis (`smooth-scroll-provider.tsx`, `velora-charts.tsx`, `dashboard-view.tsx`)**:
  - **Lenis** smooth scrolling terikat ke `gsap.ticker` dengan proteksi `.k3-scroll-contain` / drawer agar modal & select tidak terkunci, serta menghormati `prefers-reduced-motion`.
  - **GSAP (`useGSAP` + `ScrollTrigger.batch`)** menggerakkan entrance Hero & Bento bertahap, 4 kartu KPI kaca frosted ber-sparkbar, batang **VeloraLollipopChart**, **26-Tick VeloraSegmentedGauge**, **VeloraPairedBarsChart**, dan progress card showcase.
  - **Harmonisasi Menyeluruh (`border-beam.tsx`, `SpotlightCard.tsx`, `analitik-view.tsx`, `kecelakaan-view.tsx`, `login-screen.tsx`)**: Menyelaraskan grafik sekunder, border beam, spotlight, serta layar login ke palet Coastal Petrol & Iris Lavender.





