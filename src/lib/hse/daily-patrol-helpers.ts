import { dailyScore, formatDateId } from '@/lib/hse/calculations';
import type {
  DailyInspectionRecord,
  FrequencyLevel,
  RiskCategory,
  SeverityLevel,
} from '@/types/hse';

export interface DailyPatrolItemDraft {
  group: string;
  label: string;
  ok: 0 | 1 | 2 | null;
  ngNote?: string;
  ngCat?: RiskCategory;
  ngFoto?: string;
}

export interface DailyPatrolDraftState {
  savedAt: string;
  date: string;
  shift: string;
  area: string;
  inspector: string;
  note: string;
  items: DailyPatrolItemDraft[];
}

const DRAFT_PREFIX = 'k3_daily_draft_v1:';

function draftStorageKey(email?: string): string {
  return `${DRAFT_PREFIX}${(email || 'anon').toLowerCase()}`;
}

export function loadDailyDraft(email?: string): DailyPatrolDraftState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(draftStorageKey(email));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DailyPatrolDraftState;
    if (!parsed || !Array.isArray(parsed.items)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveDailyDraft(
  email: string | undefined,
  draft: DailyPatrolDraftState
): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(draftStorageKey(email), JSON.stringify(draft));
  } catch {
    // Fallback without per-item embedded photos if localStorage quota exceeded
    try {
      const compact: DailyPatrolDraftState = {
        ...draft,
        items: draft.items.map((it) => ({
          ...it,
          ngFoto: undefined,
        })),
      };
      localStorage.setItem(draftStorageKey(email), JSON.stringify(compact));
    } catch {
      // Ignore unrecoverable storage quota errors
    }
  }
}

export function clearDailyDraft(email?: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(draftStorageKey(email));
  } catch {
    // Ignore
  }
}

/**
 * Temukan daftar titik periksa yang berstatus NG pada inspeksi harian terakhir
 * untuk area yang sama, agar petugas mewaspadai perbaikan berulang.
 */
export function getPreviousNgHints(
  dailyRecords: DailyInspectionRecord[],
  targetArea: string
): {
  labels: Set<string>;
  lastDate?: string;
  lastShift?: string;
} {
  const cleanArea = targetArea.trim().toLowerCase();
  if (!cleanArea) {
    return { labels: new Set() };
  }
  const latestForArea = [...dailyRecords]
    .filter((r) => (r.area || '').trim().toLowerCase() === cleanArea)
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];

  if (!latestForArea) {
    return { labels: new Set() };
  }

  const ngSet = new Set<string>();
  latestForArea.items.forEach((it) => {
    if (it.ok === 0 && it.t) ngSet.add(it.t);
  });

  return {
    labels: ngSet,
    lastDate: latestForArea.date,
    lastShift: latestForArea.shift,
  };
}

export function riskPresetToMatrix(cat: RiskCategory): {
  freq: FrequencyLevel;
  sev: SeverityLevel;
  deadlineDays: number;
} {
  if (cat === 'Ekstrim') {
    return { freq: 'Sering', sev: 'Sangat Berat', deadlineDays: 1 };
  }
  if (cat === 'Tinggi') {
    return { freq: 'Sedang', sev: 'Berat', deadlineDays: 3 };
  }
  return { freq: 'Sedang', sev: 'Sedang', deadlineDays: 7 };
}

export function buildFieldPhotoStamp(
  area: string,
  shift: string,
  gpsLabel?: string | null
): { line1: string; line2?: string } {
  const now = new Date();
  const timeWib = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
    .format(now)
    .replace(/\./g, ':');

  const cleanArea = area.trim() || 'Area Kerja';
  return {
    line1: `${timeWib} WIB · Shift ${shift}`,
    line2: gpsLabel ? `${cleanArea} · ${gpsLabel}` : cleanArea,
  };
}

export function buildDailyPatrolWaSummary(
  record: DailyInspectionRecord,
  ngDetails?: Array<{ label: string; note?: string; cat?: RiskCategory }>
): string {
  const sc = dailyScore(record);
  const okCount = record.items.filter((i) => i.ok === 1).length;
  const ngCount = record.items.filter((i) => i.ok === 0).length;
  const naCount = record.items.filter((i) => i.ok === 2).length;

  const lines = [
    `*LAPORAN INSPEKSI HARIAN K3 — SHIFT ${record.shift.toUpperCase()}*`,
    `Tanggal: ${formatDateId(record.date)}`,
    `Area: *${record.area}*`,
    `Inspektur: ${record.by}`,
    `Skor Kesiapan: *${sc ?? 100}%* (OK: ${okCount} | NG: ${ngCount} | N/A: ${naCount})`,
  ];

  if (ngCount > 0) {
    lines.push('', '*Temuan Perlu Tindak Lanjut (NG):*');
    const source = ngDetails && ngDetails.length > 0
      ? ngDetails
      : record.items
          .filter((i) => i.ok === 0)
          .map((i) => ({ label: i.t, note: i.ngNote, cat: i.ngCat }));
    source.forEach((item, idx) => {
      const tag = item.cat ? `[${item.cat}] ` : '';
      const extra = item.note ? ` — _${item.note}_` : '';
      lines.push(`${idx + 1}. ${tag}${item.label}${extra}`);
    });
  } else {
    lines.push('', 'Status: *Aman & Lengkap (0 temuan NG)*');
  }

  if (record.note) {
    lines.push('', `Catatan: ${record.note}`);
  }

  return lines.join('\n');
}

export const FIELD_QUICK_NOTES = [
  'Butuh perbaikan teknisi segera',
  'Sudah dibereskan langsung di tempat',
  'Area dibarikade / diberi rambu sementara',
  'Butuh pengadaan / penggantian unit baru',
];
