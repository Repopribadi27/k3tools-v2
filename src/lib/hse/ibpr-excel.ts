// Ekspor IBPR persis template resmi Form_IBPR__HIRA.xlsx (Fine-Kinney P×F×S).
// 3 sheet: 'Form IBPR', 'Risiko', 'Contoh Pengisian'.
import type ExcelJS from 'exceljs';
import type { IbprRecord } from '@/types/hse';

export const P_SCALE = [
  { v: 1, label: '1 — Hampir selalu terjadi' },
  { v: 0.6, label: '0,6 — Sangat mungkin' },
  { v: 0.3, label: '0,3 — Mungkin terjadi' },
  { v: 0.1, label: '0,1 — Kemungkinan kecil' },
  { v: 0.05, label: '0,05 — Jarang terjadi' },
];
export const F_SCALE = [
  { v: 10, label: '10 — Sangat sering (selalu di area kerja)' },
  { v: 6, label: '6 — > 3 kali/tahun' },
  { v: 3, label: '3 — 1–3 kali/tahun' },
  { v: 2, label: '2 — Satu kali/tahun (pernah di industri ini)' },
  { v: 1, label: '1 — Jarang sekali (tidak pernah terdengar)' },
];
export const S_SCALE = [
  { v: 20, label: '20 — Banyak kematian' },
  { v: 10, label: '10 — Satu kematian / cacat seumur hidup' },
  { v: 5, label: '5 — Cedera berat, istirahat > 1 hari' },
  { v: 2, label: '2 — Cedera ringan, perawatan medis' },
  { v: 1, label: '1 — Cukup P3K' },
];

export function fineKinneyLevel(r: number): string {
  if (r > 20) return 'AA – Very High';
  if (r >= 10) return 'A – Priority';
  if (r >= 3) return 'B – Moderate';
  return 'C – Acceptable';
}

// Petakan data lama (frekuensi/keparahan kualitatif) ke skala Fine-Kinney.
const FREQ_TO_F: Record<string, number> = {
  'Sangat Sering': 10, Sering: 6, Sedang: 3, Jarang: 2, 'Sangat Jarang': 1,
};
const SEV_TO_S: Record<string, number> = {
  'Sangat Berat': 20, Berat: 10, Sedang: 5, Ringan: 2, 'Sangat Ringan': 1,
};

export function ibprFineKinney(r: IbprRecord) {
  const fAwal = r.fAwal ?? FREQ_TO_F[r.frekuensi] ?? 3;
  const sAwal = r.sAwal ?? SEV_TO_S[r.keparahan] ?? 5;
  return {
    aktivitas: r.aktivitas || r.area || '',
    rutin: r.rutin || 'Rutin',
    pengendalianAda: r.pengendalianAda ?? r.pengendalian ?? '',
    pengendalianTambahan: r.pengendalianTambahan ?? '',
    pAwal: r.pAwal ?? 0.3,
    fAwal,
    sAwal,
    pSisa: r.pSisa,
    fSisa: r.fSisa,
    sSisa: r.sSisa,
  };
}

const thin = { style: 'thin' as const, color: { argb: 'FF000000' } };
const borderAll = { top: thin, left: thin, bottom: thin, right: thin };
const headerFill = { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FFF2F2F2' } };
const font = (size: number, bold = false, color = 'FF000000') => ({
  name: 'Arial', size, bold, color: { argb: color },
});
const center = { horizontal: 'center' as const, vertical: 'middle' as const, wrapText: true };
const leftTop = { horizontal: 'left' as const, vertical: 'top' as const, wrapText: true };

const COL_WIDTHS: Record<string, number> = {
  A: 5, B: 24, C: 11, D: 24, E: 26, F: 5.45, G: 5.45, H: 5.45, I: 10.09,
  J: 15, K: 30, L: 34, M: 5.45, N: 5.45, O: 5.45, P: 7, Q: 15,
};

interface FormRow {
  aktivitas: string; rutin: string; bahaya: string; risiko: string;
  pAwal?: number; fAwal?: number; sAwal?: number;
  pengendalianAda: string; pengendalianTambahan: string;
  pSisa?: number; fSisa?: number; sSisa?: number;
}

function buildFormSheet(
  wb: ExcelJS.Workbook,
  name: string,
  kop: { departemen?: string; lokasi?: string; tanggal?: string; disusun?: string },
  rows: FormRow[],
  minRows: number,
  rowHeight: number,
) {
  const ws = wb.addWorksheet(name);
  for (const [col, w] of Object.entries(COL_WIDTHS)) ws.getColumn(col).width = w;
  ws.pageSetup = {
    orientation: 'landscape', paperSize: 9, fitToPage: true,
    fitToWidth: 1, fitToHeight: 0,
  };
  ws.pageSetup.margins = { left: 0.75, right: 0.75, top: 1, bottom: 1, header: 0.3, footer: 0.3 };
  (ws as unknown as { printTitlesRow: string }).printTitlesRow = '7:8';

  ws.mergeCells('A1:Q1');
  const title = ws.getCell('A1');
  title.value = 'IDENTIFIKASI BAHAYA DAN PENILAIAN RISIKO (IBPR)';
  title.font = font(14, true);
  title.alignment = center;
  ws.getRow(1).height = 28;

  const kopRows: Array<[string, string, string]> = [
    ['Departemen / Bagian :', kop.departemen || '', `Lokasi : ${kop.lokasi || ''}`],
    ['Tanggal Penilaian :', kop.tanggal || '', `Disusun oleh : ${kop.disusun || ''}`],
    ['Diperiksa oleh :', '', 'Disetujui oleh :'],
  ];
  kopRows.forEach(([label, val, right], i) => {
    const r = 3 + i;
    ws.getRow(r).height = 18;
    ws.mergeCells(`A${r}:B${r}`);
    const a = ws.getCell(`A${r}`); a.value = label; a.font = font(10, true);
    if (val) { const c = ws.getCell(`C${r}`); c.value = val; c.font = font(10); }
    ws.mergeCells(`L${r}:Q${r}`);
    const k = ws.getCell(`K${r}`); k.value = right; k.font = font(10, true);
  });

  // Header 2 baris
  const headers: Array<[string, string]> = [
    ['A7', 'No'], ['B7', 'Aktivitas / Pekerjaan'], ['C7', 'Rutin / Non-rutin'],
    ['D7', 'Bahaya'], ['E7', 'Risiko / Dampak'], ['F7', 'Risiko Awal'],
    ['K7', 'Pengendalian yang Sudah Ada'], ['L7', 'Pengendalian Tambahan'],
    ['M7', 'Risiko Sisa'],
  ];
  ws.mergeCells('F7:J7'); ws.mergeCells('M7:Q7');
  for (const col of ['A', 'B', 'C', 'D', 'E', 'K', 'L']) ws.mergeCells(`${col}7:${col}8`);
  for (const [addr, text] of headers) {
    const c = ws.getCell(addr); c.value = text;
  }
  const sub = ['P', 'F', 'S', 'Nilai (R)', 'Tingkat'];
  sub.forEach((t, i) => {
    ws.getCell(`${'FGHIJ'[i]}8`).value = t;
    ws.getCell(`${'MNOPQ'[i]}8`).value = t;
  });
  for (const r of [7, 8]) {
    ws.getRow(r).height = 22;
    for (let c = 1; c <= 17; c++) {
      const cell = ws.getCell(r, c);
      cell.font = font(10, true); cell.fill = headerFill;
      cell.alignment = center; cell.border = borderAll;
    }
  }

  const n = Math.max(rows.length, minRows);
  for (let i = 0; i < n; i++) {
    const r = 9 + i;
    const row = rows[i];
    ws.getRow(r).height = rowHeight;
    const vals: Record<string, string | number | undefined> = row ? {
      A: i + 1, B: row.aktivitas, C: row.rutin, D: row.bahaya, E: row.risiko,
      F: row.pAwal, G: row.fAwal, H: row.sAwal,
      K: row.pengendalianAda, L: row.pengendalianTambahan,
      M: row.pSisa, N: row.fSisa, O: row.sSisa,
    } : { A: i + 1 };
    for (let c = 1; c <= 17; c++) {
      const cell = ws.getCell(r, c);
      cell.font = font(10); cell.border = borderAll;
      cell.alignment = [2, 4, 5, 11, 12].includes(c) ? leftTop : center;
    }
    for (const [col, v] of Object.entries(vals)) {
      if (v !== undefined && v !== '') ws.getCell(`${col}${r}`).value = v;
    }
    // Rumus hidup + hasil terhitung tersimpan (cached) agar nilai langsung
    // tampil di semua penampil Excel tanpa menunggu hitung ulang.
    const tingkat = (v?: number) => v === undefined ? '' : v > 20 ? 'AA – Very High' : v >= 10 ? 'A – Priority' : v >= 3 ? 'B – Moderate' : 'C – Acceptable';
    const rAwal = row && row.pAwal != null && row.fAwal != null && row.sAwal != null ? row.pAwal * row.fAwal * row.sAwal : undefined;
    const rSisa = row && row.pSisa != null && row.fSisa != null && row.sSisa != null ? row.pSisa * row.fSisa * row.sSisa : undefined;
    ws.getCell(`I${r}`).value = { formula: `IF(COUNT(F${r}:H${r})=3,F${r}*G${r}*H${r},"")`, result: rAwal ?? '' };
    ws.getCell(`J${r}`).value = { formula: `IF(I${r}="","",IF(I${r}>20,"AA – Very High",IF(I${r}>=10,"A – Priority",IF(I${r}>=3,"B – Moderate","C – Acceptable"))))`, result: tingkat(rAwal) };
    ws.getCell(`P${r}`).value = { formula: `IF(COUNT(M${r}:O${r})=3,M${r}*N${r}*O${r},"")`, result: rSisa ?? '' };
    ws.getCell(`Q${r}`).value = { formula: `IF(P${r}="","",IF(P${r}>20,"AA – Very High",IF(P${r}>=10,"A – Priority",IF(P${r}>=3,"B – Moderate","C – Acceptable"))))`, result: tingkat(rSisa) };
    for (const col of ['F', 'G', 'H', 'I', 'M', 'N', 'O', 'P']) {
      ws.getCell(`${col}${r}`).numFmt = '0.##';
    }
  }

  // Warna tingkat (conditional formatting persis template)
  const cfRules = [
    { formula: 'LEFT(%s,3)="AA "', bg: 'FFFF0000' },
    { formula: 'LEFT(%s,2)="A "', bg: 'FFFFC000' },
    { formula: 'LEFT(%s,2)="B "', bg: 'FFFFFF00' },
    { formula: 'LEFT(%s,2)="C "', bg: 'FF92D050' },
  ];
  for (const col of ['J', 'Q']) {
    ws.addConditionalFormatting({
      ref: `${col}9:${col}${8 + n}`,
      rules: cfRules.map((rule, i) => ({
        type: 'expression' as const,
        priority: i + 1,
        formulae: [rule.formula.replace('%s', `${col}9`)],
        style: { fill: { type: 'pattern' as const, pattern: 'solid' as const, bgColor: { argb: rule.bg } } },
      })),
    });
  }

  // Keterangan di bawah tabel
  let r = 9 + n + 1;
  const note = (text: string, bold = false, merge = true) => {
    if (merge) ws.mergeCells(`B${r}:Q${r}`);
    const c = ws.getCell(`B${r}`);
    c.value = text; c.font = font(10, bold);
    c.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
    ws.getRow(r).height = 18;
    r++;
  };
  note('Keterangan', true);
  note('P = Probability / Kemungkinan :  1 Hampir selalu terjadi  ·  0,6 Sangat mungkin  ·  0,3 Mungkin terjadi  ·  0,1 Kemungkinan kecil  ·  0,05 Jarang terjadi');
  note('F = Frequency / Keseringan :  10 Sangat sering (selalu terjadi di area kerja)  ·  6 > 3 kali/tahun  ·  3 1–3 kali/tahun  ·  2 Satu kali/tahun (pernah terjadi di industri ini)  ·  1 Jarang sekali (tidak pernah terdengar di industri ini)');
  note('S = Severity / Keparahan (keselamatan) :  20 Banyak kematian  ·  10 Satu kematian / cacat seumur hidup  ·  5 Cedera berat, istirahat > 1 hari  ·  2 Cedera ringan, perawatan medis  ·  1 Cukup P3K   (aspek finansial, lingkungan & eksternal: lihat sheet Skala P-F-S)');
  note('Nilai (R) = P × F × S   (dihitung otomatis; isi P, F, S sesuai skala di atas)');
  note('Tingkat risiko:', true);
  const levels: Array<[string, string, string, string]> = [
    ['AA – Very High', 'R > 20', 'FFFF0000', 'Ekstrim: kendalikan tanpa penundaan; seluruh kegiatan berhenti sampai perbaikan selesai'],
    ['A – Priority', '10 ≤ R ≤ 20', 'FFFFC000', 'Tinggi: kendalikan secepatnya; peringatan, sosialisasi JSA; APD sebagai pengendalian sementara'],
    ['B – Moderate', '3 ≤ R < 10', 'FFFFFF00', 'Sedang: perlu sedikit upaya pengendalian; manajemen mengawasi tindakan perbaikan'],
    ['C – Acceptable', 'R < 3', 'FF92D050', 'Rendah: risiko dapat diterima; monitoring rutin & cek kelengkapan APD'],
  ];
  for (const [label, range, bg, desc] of levels) {
    ws.getRow(r).height = 18;
    const d = ws.getCell(`D${r}`);
    d.value = label; d.font = font(10, true, label.startsWith('AA') ? 'FFFFFFFF' : 'FF000000');
    d.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
    d.alignment = center; d.border = borderAll;
    const e = ws.getCell(`E${r}`);
    e.value = range; e.font = font(10); e.alignment = center; e.border = borderAll;
    ws.mergeCells(`F${r}:Q${r}`);
    const f = ws.getCell(`F${r}`);
    f.value = desc; f.font = font(10);
    f.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true, indent: 1 };
    r++;
  }
  r++;
  note('Sumber skala: metode Fine-Kinney (Fine, W.T., 1971; Kinney, G.F. & Wiruth, A.D., 1976), disesuaikan dengan materi pelatihan HIRA-JSA-PTW.');
  return ws;
}

function buildRisikoSheet(wb: ExcelJS.Workbook) {
  const ws = wb.addWorksheet('Risiko');
  const widths: Record<string, number> = { A: 10, B: 42, C: 16, D: 40, E: 46 };
  for (const [col, w] of Object.entries(widths)) ws.getColumn(col).width = w;
  ws.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
  ws.pageSetup.margins = { left: 0.75, right: 0.75, top: 1, bottom: 1, header: 0.3, footer: 0.3 };

  ws.mergeCells('A1:E1');
  const t = ws.getCell('A1');
  t.value = 'SKALA PENILAIAN RISIKO P × F × S (FINE-KINNEY)';
  t.font = font(14, true); ws.getRow(1).height = 18;
  ws.mergeCells('A2:E2');
  const s = ws.getCell('A2');
  s.value = 'R (Risiko) = P (Probability / Kemungkinan) × F (Frequency / Keseringan) × S (Severity / Keparahan)';
  s.font = font(11);

  const section = (
    startRow: number,
    headers: string[],
    data: Array<Array<string | number>>,
    rowHeight?: number,
    merges: number[] = [],
  ) => {
    headers.forEach((h, i) => {
      const c = ws.getCell(startRow, i + 1);
      c.value = h; c.font = font(11, true); c.fill = headerFill;
      c.alignment = center; c.border = borderAll;
    });
    if (headers.length === 2) ws.mergeCells(`B${startRow}:E${startRow}`);
    data.forEach((row, ri) => {
      const r = startRow + 1 + ri;
      if (rowHeight) ws.getRow(r).height = rowHeight;
      row.forEach((v, ci) => {
        const c = ws.getCell(r, ci + 1);
        c.value = v; c.font = font(11); c.border = borderAll;
        c.alignment = ci === 0 ? center : { horizontal: 'left', vertical: 'middle', wrapText: true };
        if (ci === 0) c.numFmt = '0.##';
      });
      if (merges.includes(ri) || headers.length === 2) ws.mergeCells(`B${r}:E${r}`);
    });
    return startRow + 1 + data.length;
  };

  section(4, ['Nilai', 'Deskripsi – PROBABILITY (P)'], [
    [1, 'Hampir selalu terjadi (certainly); diperkirakan dapat terjadi kapan saja'],
    [0.6, 'Sangat mungkin (significant chance); dapat terjadi pada sebagian besar keadaan'],
    [0.3, 'Mungkin terjadi (possible); dapat terjadi pada beberapa keadaan tertentu'],
    [0.1, 'Kemungkinan kecil (unlikely); hanya terjadi pada waktu-waktu tertentu'],
    [0.05, 'Jarang terjadi (rare); terjadi hanya pada keadaan luar biasa'],
  ]);
  section(11, ['Nilai', 'Deskripsi – FREQUENCY (F)'], [
    [10, 'Sangat sering terjadi; selalu terjadi di area pekerjaan'],
    [6, '> 3 kali per tahun; sering terjadi di area pekerjaan'],
    [3, '1–3 kali per tahun; pernah terjadi di area pekerjaan'],
    [2, 'Satu kali per tahun; pernah terjadi di industri ini'],
    [1, 'Jarang sekali; tidak pernah terdengar di industri ini'],
  ]);
  section(18, ['Nilai', 'SEVERITY (S) – Keselamatan', 'Finansial (IDR)', 'Lingkungan Hidup', 'Faktor Eksternal'], [
    [20, 'Terjadi banyak kematian', '> 500 jt', 'Bahaya lingkungan jangka panjang di luar lokasi proyek; dampak signifikan pada biodiversitas', 'Seluruh operasional perusahaan terhenti (mis. protes masyarakat, kerusuhan, kabut asap, krisis ekonomi)'],
    [10, 'Satu kasus kematian / banyak cedera dengan cacat seumur hidup', '50 – 500 jt', 'Membahayakan lingkungan di luar lokasi proyek; bisa pulih dengan perbaikan intensif', 'Mempengaruhi seluruh karyawan & seluruh operasional terganggu (mis. aktivitas tambang berbenturan dengan tanah masyarakat)'],
    [5, 'Cedera berat, pekerja harus istirahat > 1 hari', '10 – 50 jt', 'Dampak di luar lokasi proyek terbatas; kerusakan jangka pendek yang dapat pulih sendiri', 'Mempengaruhi seluruh karyawan & sebagian operasional terganggu (mis. perubahan jam kerja akibat peraturan pemerintah / Pemda)'],
    [2, 'Cedera ringan dengan perawatan medis rutin (langsung bisa bekerja)', '1 – 10 jt', 'Bahaya ringan; area paparan masih di dalam lokasi proyek', 'Mempengaruhi seluruh karyawan tetapi tidak mengganggu operasional (mis. perubahan peraturan terkait sistem manajemen keselamatan)'],
    [1, 'Hanya perlu perawatan P3K', '< 1 jt', 'Tidak membahayakan lingkungan; paparan hanya di sekitar area kegiatan', 'Mempengaruhi sebagian karyawan, tidak mempengaruhi operasional (mis. perubahan standar APD operator HD)'],
  ], 48);

  const lvlStart = 25;
  ['Nilai R', 'Kode – Status', 'Tingkat', 'Evaluasi Risiko dan Langkah Pengendalian'].forEach((h, i) => {
    const c = ws.getCell(lvlStart, i + 1);
    c.value = h; c.font = font(11, true); c.fill = headerFill;
    c.alignment = center; c.border = borderAll;
  });
  ws.mergeCells(`D${lvlStart}:E${lvlStart}`);
  const levels: Array<[string, string, string, string, string]> = [
    ['R > 20', 'AA – Very High', 'Ekstrim', 'FFFF0000', 'Langkah pengendalian harus dilakukan tanpa penundaan (seluruh kegiatan berhenti sampai perbaikan selesai dilakukan)'],
    ['10 ≤ R ≤ 20', 'A – Priority', 'Tinggi', 'FFFFC000', 'Perlu langkah pengendalian secepatnya, pemberian peringatan, sosialisasi JSA, dll; APD sebagai upaya pengendalian sementara'],
    ['3 ≤ R < 10', 'B – Moderate', 'Sedang', 'FFFFFF00', 'Perlu sedikit upaya pengendalian; manajemen harus melakukan pengawasan tindakan perbaikan dan/atau pengendalian'],
    ['R < 3', 'C – Acceptable', 'Rendah', 'FF92D050', 'Tingkat risiko sudah dapat diterima/ditoleransi; monitoring rutin dan cek kelengkapan APD'],
  ];
  levels.forEach(([range, code, tingkat, bg, desc], i) => {
    const r = lvlStart + 1 + i;
    ws.getRow(r).height = 32;
    const vals = [range, code, tingkat, desc];
    vals.forEach((v, ci) => {
      const c = ws.getCell(r, ci + 1);
      c.value = v; c.font = font(11, ci === 1, ci === 1 && code.startsWith('AA') ? 'FFFFFFFF' : 'FF000000');
      c.border = borderAll;
      c.alignment = ci < 3 ? center : { horizontal: 'left', vertical: 'middle', wrapText: true };
    });
    ws.getCell(r, 2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
    ws.mergeCells(`D${r}:E${r}`);
  });
  return ws;
}

const CONTOH_ROWS: FormRow[] = [
  {
    aktivitas: 'Mengoperasikan forklift untuk memindahkan palet di gudang',
    rutin: 'Rutin',
    bahaya: '• Forklift bergerak\n• Pejalan kaki di lorong yang sama',
    risiko: 'Pekerja tertabrak forklift (patah tulang)',
    pAwal: 0.6, fAwal: 6, sAwal: 5,
    pengendalianAda: '• Operator memiliki SIO forklift\n• Batas kecepatan 10 km/jam\n• Inspeksi forklift sebelum digunakan',
    pengendalianTambahan: '• Pisahkan jalur pejalan kaki dengan garis cat & pembatas\n• Pasang alarm mundur dan lampu biru\n• Pasang cermin cembung di persimpangan lorong',
    pSisa: 0.1, fSisa: 6, sSisa: 5,
  },
  {
    aktivitas: 'Mengganti lampu gudang menggunakan tangga (tinggi ± 4 m)',
    rutin: 'Non-rutin',
    bahaya: '• Bekerja di ketinggian\n• Listrik pada fitting lampu',
    risiko: '• Pekerja terjatuh dari tangga (patah tulang / kematian)\n• Pekerja tersengat listrik (luka bakar)',
    pAwal: 0.6, fAwal: 3, sAwal: 10,
    pengendalianAda: '• Tangga lipat tersedia\n• Pekerjaan dilakukan oleh teknisi',
    pengendalianTambahan: '• Gunakan scissor lift / tangga platform berpagar\n• Izin kerja ketinggian (PTW) & full body harness\n• Matikan dan kunci MCB (LOTO) sebelum bekerja\n• Ada pendamping di bawah',
    pSisa: 0.1, fSisa: 3, sSisa: 10,
  },
];

export async function exportIbprExcel(
  records: IbprRecord[],
  kop: { departemen?: string; lokasi?: string; disusun?: string },
) {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  const tanggal = new Date().toLocaleDateString('id-ID', {
    day: 'numeric', month: 'long', year: 'numeric',
  });
  const rows: FormRow[] = records.map((r) => {
    const fk = ibprFineKinney(r);
    return { ...fk, bahaya: r.bahaya, risiko: r.risiko };
  });
  buildFormSheet(wb, 'Form IBPR', { ...kop, tanggal }, rows, 8, 40);
  buildRisikoSheet(wb);
  buildFormSheet(
    wb, 'Contoh Pengisian',
    { departemen: 'Gudang / Logistik', lokasi: 'Gudang barang jadi', tanggal: '….. / ….. / 20…..' },
    CONTOH_ROWS, 2, 92,
  );
  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Form-IBPR-${new Date().toISOString().slice(0, 10)}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}
