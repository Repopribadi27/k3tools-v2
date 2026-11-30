import {
  FREQ_LEVELS,
  RISK_MATRIX,
  SEV_LEVELS,
} from '@/lib/hse/constants';
import type {
  DailyInspectionRecord,
  FindingRecord,
  FindingStatus,
  FrequencyLevel,
  HseDatabase,
  RiskCategory,
  SeverityLevel,
} from '@/types/hse';
import { createUid } from '@/lib/hse/constants';

export function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function addDaysIso(dateStr: string, offset: number): string {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function formatDateId(dateStr?: string): string {
  if (!dateStr) return '–';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatNumberId(val: number | null | undefined, decimals = 2): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return '–';
  return val.toLocaleString('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function daysUntil(dateStr?: string): number | null {
  if (!dateStr) return null;
  const target = new Date(`${dateStr}T00:00:00`).getTime();
  const base = new Date(`${todayIso()}T00:00:00`).getTime();
  if (Number.isNaN(target) || Number.isNaN(base)) return null;
  return Math.round((target - base) / 86400000);
}

export function calcRiskCategory(
  freq: FrequencyLevel,
  sev: SeverityLevel
): RiskCategory {
  return RISK_MATRIX[freq]?.[sev] ?? 'Sedang';
}

export interface YearStats {
  incCount: number;
  nearMissCount: number;
  ltiCount: number;
  lostDays: number;
  hours: number;
  exposed: number;
  fr: number | null;
  sr: number | null;
  altr: number | null;
  ir: number | null;
  safeT: number | null;
}

export function statsForYear(db: HseDatabase, year: number): YearStats {
  const yearPrefix = String(year);
  const allInc = db.incidents.filter((i) => (i.date || '').startsWith(yearPrefix));
  const workInc = allInc.filter(
    (i) => (i.jenis || 'Kecelakaan Kerja') === 'Kecelakaan Kerja'
  );
  const nearMissCount = allInc.filter((i) => i.jenis === 'Near Miss').length;
  const yh = db.yearHours[yearPrefix] ?? { hours: 0, exposed: 0 };
  const ltiCount = workInc.filter((i) => i.lti).length;
  const lostDays = workInc.reduce((sum, i) => sum + (Number(i.ltDays) || 0), 0);

  const fr = yh.hours > 0 ? (ltiCount * 1_000_000) / yh.hours : null;
  const sr = yh.hours > 0 ? (lostDays * 1_000_000) / yh.hours : null;
  const altr = fr && sr !== null ? sr / fr : null;
  const ir = yh.exposed > 0 ? (workInc.length * 100) / yh.exposed : null;

  // Safe-T Score vs previous year
  const prevPrefix = String(year - 1);
  const prevInc = db.incidents.filter(
    (i) =>
      (i.date || '').startsWith(prevPrefix) &&
      (i.jenis || 'Kecelakaan Kerja') === 'Kecelakaan Kerja'
  );
  const prevYh = db.yearHours[prevPrefix] ?? { hours: 0, exposed: 0 };
  const prevLti = prevInc.filter((i) => i.lti).length;
  const prevFr = prevYh.hours > 0 ? (prevLti * 1_000_000) / prevYh.hours : null;

  let safeT: number | null = null;
  if (fr !== null && prevFr && prevFr > 0 && yh.hours > 0) {
    const denom = Math.sqrt(prevFr / (yh.hours / 1_000_000));
    if (denom > 0) {
      safeT = (fr - prevFr) / denom;
    }
  }

  return {
    incCount: workInc.length,
    nearMissCount,
    ltiCount,
    lostDays,
    hours: yh.hours,
    exposed: yh.exposed,
    fr,
    sr,
    altr,
    ir,
    safeT,
  };
}

export function dailyScore(record: DailyInspectionRecord): number | null {
  const ok = record.items.filter((i) => i.ok === 1).length;
  const ng = record.items.filter((i) => i.ok === 0).length;
  if (ok + ng === 0) return null;
  return Math.round((ok / (ok + ng)) * 100);
}

export function dailyStreak(db: HseDatabase): number {
  const hasDate = (ds: string) => db.daily.some((r) => r.date === ds);
  const d = new Date();
  const iso = (dt: Date) =>
    `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;

  if (!hasDate(iso(d))) {
    d.setDate(d.getDate() - 1);
  }
  let streak = 0;
  while (hasDate(iso(d))) {
    streak += 1;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

export interface K3ScoreResult {
  score: number;
  grade: 'Sangat Baik' | 'Baik' | 'Perlu Perhatian' | 'Kritis';
  penalties: Array<{ label: string; count: number; weight: number }>;
}

export function computeK3Score(db: HseDatabase): K3ScoreResult {
  const today = todayIso();
  const open = db.findings.filter((f) => f.status !== 'Close');
  const rawParts = [
    {
      label: 'Temuan lewat tenggat',
      count: open.filter((f) => f.deadline && f.deadline < today).length,
      weight: 6,
    },
    {
      label: 'Temuan Ekstrim terbuka',
      count: open.filter((f) => f.cat === 'Ekstrim').length,
      weight: 8,
    },
    {
      label: 'Temuan Tinggi terbuka',
      count: open.filter((f) => f.cat === 'Tinggi').length,
      weight: 4,
    },
    {
      label: 'Kepatuhan lewat jadwal',
      count: db.compliance.filter(
        (c) => c.status === 'Terjadwal' && c.due && c.due < today
      ).length,
      weight: 6,
    },
    {
      label: 'APAR lewat isi ulang',
      count: db.apar.filter((a) => a.exp && a.exp < today).length,
      weight: 6,
    },
    {
      label: 'Inspeksi harian hari ini belum dilakukan',
      count: db.daily.some((r) => r.date === today) ? 0 : 1,
      weight: 5,
    },
  ];
  const penalty = rawParts.reduce((s, p) => s + p.count * p.weight, 0);
  const score = Math.max(0, Math.min(100, 100 - penalty));
  const grade =
    score >= 90
      ? 'Sangat Baik'
      : score >= 75
        ? 'Baik'
        : score >= 60
          ? 'Perlu Perhatian'
          : 'Kritis';
  return {
    score,
    grade,
    penalties: rawParts.filter((p) => p.count > 0),
  };
}

export function exportCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>
): void {
  const quote = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv =
    '\ufeff' +
    [headers, ...rows].map((row) => row.map(quote).join(';')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function parseCsvRows(text: string): string[][] {
  const clean = (text || '').replace(/^\ufeff/, '');
  const firstLine = clean.split(/\r?\n/)[0] || '';
  const delim = firstLine.includes(';') ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQ = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQ) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQ = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQ = true;
    } else if (ch === delim) {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && clean[i + 1] === '\n') i++;
      row.push(field);
      field = '';
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  row.push(field);
  if (row.some((c) => c.trim() !== '')) rows.push(row);
  return rows;
}

export function parseFindingsCsv(text: string): FindingRecord[] {
  const rows = parseCsvRows(text);
  if (rows.length < 2) return [];
  const hdr = rows[0].map((h) => h.toLowerCase().trim());
  const col = (names: string[]) => {
    for (const n of names) {
      const idx = hdr.indexOf(n);
      if (idx >= 0) return idx;
    }
    return -1;
  };

  const ci = {
    date: col(['tanggal', 'date']),
    desc: col(['temuan', 'deskripsi', 'desc', 'uraian']),
    loc: col(['lokasi', 'location', 'area']),
    cat: col(['kategori', 'cat']),
    freq: col(['frekuensi', 'freq']),
    sev: col(['keparahan', 'sev']),
    pic: col(['pic', 'penanggung jawab']),
    dl: col(['tenggat', 'deadline']),
    status: col(['status']),
  };
  if (ci.desc < 0) return [];

  const CATS: RiskCategory[] = ['Rendah', 'Sedang', 'Tinggi', 'Ekstrim'];
  const STS: FindingStatus[] = ['Open', 'Proses', 'Close'];
  const normDate = (v: string) => {
    const s = v.trim();
    const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : todayIso();
  };

  const imported: FindingRecord[] = [];
  for (const r of rows.slice(1)) {
    const desc = (r[ci.desc] || '').trim();
    if (!desc) continue;
    const rawFreq = ci.freq >= 0 ? (r[ci.freq] || '').trim() : '';
    const freq: FrequencyLevel = FREQ_LEVELS.includes(rawFreq as FrequencyLevel)
      ? (rawFreq as FrequencyLevel)
      : 'Sedang';
    const rawSev = ci.sev >= 0 ? (r[ci.sev] || '').trim() : '';
    const sev: SeverityLevel = SEV_LEVELS.includes(rawSev as SeverityLevel)
      ? (rawSev as SeverityLevel)
      : 'Sedang';
    const rawCat = ci.cat >= 0 ? (r[ci.cat] || '').trim() : '';
    const cat: RiskCategory = CATS.includes(rawCat as RiskCategory)
      ? (rawCat as RiskCategory)
      : calcRiskCategory(freq, sev);
    const rawStatus = ci.status >= 0 ? (r[ci.status] || '').trim() : '';
    const status: FindingStatus = STS.includes(rawStatus as FindingStatus)
      ? (rawStatus as FindingStatus)
      : 'Open';

    imported.push({
      id: createUid(),
      date: ci.date >= 0 ? normDate(r[ci.date] || '') : todayIso(),
      location: ci.loc >= 0 ? (r[ci.loc] || '').trim() : '',
      desc,
      freq,
      sev,
      cat,
      pic: ci.pic >= 0 ? (r[ci.pic] || '').trim() : '',
      deadline: ci.dl >= 0 && (r[ci.dl] || '').trim() ? normDate(r[ci.dl] || '') : '',
      status,
      source: 'Import CSV',
    });
  }
  return imported;
}
