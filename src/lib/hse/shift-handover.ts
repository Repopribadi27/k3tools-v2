import {
  computeK3Score,
  formatDateId,
  formatNumberId,
  statsForYear,
  todayIso,
} from '@/lib/hse/calculations';
import type { HseDatabase } from '@/types/hse';

export const SHIFT_HANDOVER_KEY = '__k3_shift_handovers__';

export interface ShiftHandoverEntry {
  id: string;
  createdAt: string;
  date: string;
  shift: 'Pagi' | 'Siang' | 'Malam';
  handoverFrom: string;
  handoverTo: string;
  siteWeather: 'Cerah' | 'Hujan / Licin' | 'Berangin' | 'Shutdown / TA';
  ptwVerified: boolean;
  lotoVerified: boolean;
  aparReady: boolean;
  notes: string;
  k3ScoreSnapshot: number;
  openFindingsSnapshot: number;
  overdueSnapshot: number;
  activePermitsSnapshot: number;
}

export function parseShiftHandovers(db: HseDatabase): ShiftHandoverEntry[] {
  const raw = db.customOptions?.[SHIFT_HANDOVER_KEY];
  if (!Array.isArray(raw)) return [];
  const list: ShiftHandoverEntry[] = [];
  for (const item of raw) {
    try {
      const parsed = JSON.parse(item) as ShiftHandoverEntry;
      if (parsed && parsed.id && parsed.date) {
        list.push(parsed);
      }
    } catch {
      // Ignore malformed entry
    }
  }
  return list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export function serializeShiftHandovers(entries: ShiftHandoverEntry[]): string[] {
  return entries.slice(0, 40).map((e) => JSON.stringify(e));
}

export function getActiveShiftName(): 'Pagi' | 'Siang' | 'Malam' {
  const h = new Date().getHours();
  if (h >= 6 && h < 14) return 'Pagi';
  if (h >= 14 && h < 22) return 'Siang';
  return 'Malam';
}

export function buildShiftDigestText(
  db: HseDatabase,
  shiftName: string,
  officerName?: string
): string {
  const today = todayIso();
  const year = new Date().getFullYear();
  const score = computeK3Score(db);
  const yearStats = statsForYear(db, year);
  const openFindings = db.findings.filter((f) => f.status !== 'Close');
  const overdue = openFindings.filter((f) => f.deadline && f.deadline < today);
  const critical = openFindings.filter(
    (f) => f.cat === 'Ekstrim' || f.cat === 'Tinggi'
  );
  const activePermits = db.permits.filter((p) => p.status === 'Aktif');
  const aparExpired = db.apar.filter((a) => a.exp && a.exp < today);
  const tbmToday = db.tbm.filter((t) => t.date === today);
  const dailyDone = db.daily.some((d) => d.date === today);

  const timeWib = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
    .format(new Date())
    .replace(/\./g, ':');

  const lines = [
    `*LAPORAN STATUS K3 HARIAN (${shiftName})*`,
    `Tanggal: ${formatDateId(today)} · Pukul ${timeWib} WIB`,
    `Petugas HSE: ${officerName || 'Tim K3'}`,
    '',
    `• Skor Kesiapan K3: *${score.score}/100* (${score.grade})`,
    `• Inspeksi Harian: ${dailyDone ? 'Sudah dilakukan' : 'Belum tercatat'}`,
    `• Toolbox Meeting Hari Ini: ${tbmToday.length} sesi`,
    `• Temuan Terbuka: ${openFindings.length} (${critical.length} Tinggi/Ekstrim, ${overdue.length} Overdue)`,
    `• Izin Kerja Aktif (PTW): ${activePermits.length} izin berjalan`,
    `• Status APAR: ${db.apar.length - aparExpired.length}/${db.apar.length} layak pakai`,
    `• Statistik ${year}: FR ${formatNumberId(yearStats.fr)} | SR ${formatNumberId(yearStats.sr)} | Insiden: ${yearStats.incCount}`,
  ];

  if (score.penalties.length > 0) {
    lines.push(
      '',
      'Fokus Tindak Lanjut:',
      ...score.penalties.map(
        (p) => `- ${p.label}${p.count > 1 ? ` (${p.count})` : ''} (−${p.count * p.weight} pts)`
      )
    );
  }

  return lines.join('\n');
}
