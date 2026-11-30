---
name: K3Tools v2
description: Sistem desain K3Tools — instrumen command center HSE Indonesia. Mode Operate, dark-first, hijau K3 paten.
colors:
  canvas-dark: "#07090c"
  surface-dark: "#0e1116"
  elevated-dark: "#161a21"
  subtle-dark: "#1f242e"
  canvas-light: "#f3f5f3"
  surface-light: "#ffffff"
  elevated-light: "#ecefeb"
  subtle-light: "#e0e4e0"
  accent: "#10b981"
  accent-hover: "#34d399"
  accent-light-theme: "#059669"
  status-ok: "#10b981"
  status-warn: "#eab308"
  status-high: "#f97316"
  status-danger: "#ef4444"
  status-info: "#38bdf8"
  text-primary-dark: "#f2f4f7"
  text-secondary-dark: "#9ba4b0"
  text-muted-dark: "#677280"
typography:
  display:
    fontFamily: "Space Grotesk"
    usage: "Judul halaman, angka skor hero, wordmark"
  body:
    fontFamily: "Plus Jakarta Sans"
    usage: "Seluruh teks UI, tabel, formulir"
  data:
    fontFamily: "JetBrains Mono"
    usage: "Angka data, badge, label eyebrow, kode dokumen — selalu tabular-nums"
rounded:
  control: 8px
  panel: 16px
  pill: 9999px
spacing:
  panel-padding-mobile: 14px
  panel-padding-desktop: 20px
  section-gap: 24px
---

# K3Tools v2 — Design System

Dokumen ini adalah sistem desain terkunci untuk K3Tools v2. Agent atau developer mana pun yang mengerjakan repo ini mengikuti dokumen ini di atas selera pribadi. Diperbarui terakhir pada perombakan UI/UX 30 Nov 2026 (konsultasi Gemini + skill Impeccable & Hallmark).

## Identitas

- **Mode: Operate.** Pengguna adalah petugas HSE yang menyelesaikan tugas — memindai data, mengisi inspeksi, menutup temuan. Kecepatan pindai dan konsistensi mengalahkan ekspresi. Brand hidup di detail yang presisi, bukan dekorasi.
- **Hijau K3 adalah paten.** Keluarga warna aksen selalu emerald K3 (`#10b981` dark / `#059669` light). Tidak diganti, tidak dicampur gradien ungu-biru, tidak ditambah warna brand kedua. Biru `#38bdf8` hanya untuk status info dan aksen garis laser yang sudah ada.
- **Dark-first.** Tema gelap adalah mode operasi utama (kantor & malam); tema terang adalah mode lapangan/silau. Keduanya setara secara struktur — token yang sama, nilai berbeda.

## Warna & Permukaan

Semua warna lewat variabel token di `src/app/globals.css` (`--bg-*`, `--text-*`, `--accent-*`, `--status-*`). Dilarang menulis hex literal di komponen, kecuali warna status dinamis dari data (mis. warna cincin skor).

Tangga permukaan (gelap): canvas `#07090c` → surface `#0e1116` → elevated `#161a21` → subtle `#1f242e`. Setiap tingkat harus terasa sebagai pengangkatan fisik, bukan sekadar ganti abu.

## Kedalaman (Depth System)

Kedalaman datang dari token bayangan, bukan dari border yang dipertegas:

- `--shadow-card` — untuk Panel dan kartu: inset specular 1px di tepi atas (cahaya dari atas) + bayangan jatuh ber-offset lembut. Panel selalu memakai ini.
- `--shadow-elevated` — untuk modal, dropdown, kartu login, popover.
- `--glow-accent` — hanya untuk tombol primer, logo K3, dan elemen hero (cincin skor). Glow adalah aksen langka; kalau semua menyala, tidak ada yang menyala.
- `--ring-soft` — halo fokus untuk field input; `:focus-visible` global memakai outline aksen + halo `--accent-soft`.

## Tipografi

- Judul halaman: Space Grotesk 700, tracking `-0.02em`.
- Angka KPI & data: JetBrains Mono dengan `tabular-nums` agar kolom tidak bergeser.
- Badge & header tabel: mono/uppercase 11px, tracking lebar.
- Isi teks: Plus Jakarta Sans 13–14px, line-height 1.5. Ukuran input di HP minimal 16px (mencegah zoom iOS) — sudah diatur di globals.css.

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
