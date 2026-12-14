'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Compass,
  Copy,
  Factory,
  Flame,
  HardHat,
  HeartHandshake,
  Layers,
  MoreHorizontal,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Wrench,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  DAILY_GROUPS,
  INDUSTRY_PROFILES,
  SEV_LEVELS,
} from '@/lib/hse/constants';
import {
  addDaysIso,
  computeK3Score,
  dailyScore,
  dailyStreak,
  daysUntil,
  formatDateId,
  formatNumberId,
  statsForYear,
  todayIso,
} from '@/lib/hse/calculations';
import {
  buildShiftDigestText,
  getActiveShiftName,
} from '@/lib/hse/shift-handover';
import { useHse } from '@/lib/store/hse-store';
import { AnimatedNumber } from '@/components/ui/animated-number';
import {
  DueCountdownBadge,
  EmptyState,
  Panel,
  RiskBadge,
  StatusPill,
} from '@/components/ui/primitives';
import { RiskMatrixGrid } from '@/components/hse/risk-matrix-grid';
import {
  VeloraLollipopChart,
  VeloraPairedBarsChart,
  VeloraSegmentedGauge,
  type VeloraLollipopPoint,
  type VeloraPairedBucket,
} from '@/components/hse/velora-charts';
import { K3SealButton } from '@/components/ui/seal-button';
import type { FindingStatus, ModuleSlug } from '@/types/hse';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(useGSAP, ScrollTrigger);
}

interface DashboardViewProps {
  onNavigate: (slug: ModuleSlug) => void;
  onOpenHandover?: () => void;
}

type RangeTab = 'bulan' | 'triwulan' | 'tahun';
type FlowMode = 'arus' | 'piramida' | 'hotspot';

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'K3';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function DashboardView({
  onNavigate,
  onOpenHandover,
}: DashboardViewProps) {
  const { db, user } = useHse();
  const dashboardRef = useRef<HTMLDivElement>(null);

  const [selectedArea, setSelectedArea] = useState<string>('Semua Area');
  const [rangeTab, setRangeTab] = useState<RangeTab>('bulan');
  const [flowMode, setFlowMode] = useState<FlowMode>('arus');
  const [showSimDrawer, setShowSimDrawer] = useState(false);
  const [simulatedPenalties, setSimulatedPenalties] = useState<
    Record<string, boolean>
  >({});
  const [recentFilter, setRecentFilter] = useState<'Semua' | FindingStatus>(
    'Semua'
  );
  const [liveTimeLabel, setLiveTimeLabel] = useState<string>('');

  // Client-only clock so SSR and first paint stay hydration-clean
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const dateStr = now.toLocaleDateString('id-ID', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
      const timeStr = new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      })
        .format(now)
        .replace(/\./g, ':');
      setLiveTimeLabel(`${dateStr} · ${timeStr} WIB`);
    };
    updateClock();
    const timer = setInterval(updateClock, 30_000);
    return () => clearInterval(timer);
  }, []);

  const today = todayIso();
  const currentYear = new Date().getFullYear();
  const thisMonthPrefix = today.slice(0, 7);
  const lastMonthDate = new Date();
  lastMonthDate.setMonth(lastMonthDate.getMonth() - 1);
  const lastMonthPrefix = `${lastMonthDate.getFullYear()}-${String(lastMonthDate.getMonth() + 1).padStart(2, '0')}`;
  const activeShift = getActiveShiftName();

  // Sector profile
  const activeSector = useMemo(() => {
    const savedId = db.customOptions?.['__sector_profile__']?.[0];
    return (
      INDUSTRY_PROFILES.find((p) => p.id === savedId) ?? INDUSTRY_PROFILES[0]
    );
  }, [db.customOptions]);

  // Unique areas across modules
  const availableAreas = useMemo(() => {
    const set = new Set<string>();
    db.inspections.forEach((r) => r.area && set.add(r.area));
    db.daily.forEach((r) => r.area && set.add(r.area));
    db.findings.forEach((r) => r.location && set.add(r.location));
    db.apar.forEach((r) => r.lokasi && set.add(r.lokasi));
    db.permits.forEach((r) => r.lokasi && set.add(r.lokasi));
    db.tbm.forEach((r) => r.area && set.add(r.area));
    db.manpower.forEach((r) => r.area && set.add(r.area));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [db]);

  const effectiveArea =
    selectedArea !== 'Semua Area' && availableAreas.includes(selectedArea)
      ? selectedArea
      : 'Semua Area';
  const isAreaFiltered = effectiveArea !== 'Semua Area';

  // Scoped datasets
  const scopedFindings = useMemo(
    () =>
      isAreaFiltered
        ? db.findings.filter((f) => f.location === effectiveArea)
        : db.findings,
    [db.findings, effectiveArea, isAreaFiltered]
  );

  const scopedInspections = useMemo(
    () =>
      isAreaFiltered
        ? db.inspections.filter((i) => i.area === effectiveArea)
        : db.inspections,
    [db.inspections, effectiveArea, isAreaFiltered]
  );

  const scopedDaily = useMemo(
    () =>
      isAreaFiltered
        ? db.daily.filter((d) => d.area === effectiveArea)
        : db.daily,
    [db.daily, effectiveArea, isAreaFiltered]
  );

  const scopedApar = useMemo(
    () =>
      isAreaFiltered
        ? db.apar.filter((a) => a.lokasi === effectiveArea)
        : db.apar,
    [db.apar, effectiveArea, isAreaFiltered]
  );

  const scopedPermits = useMemo(
    () =>
      isAreaFiltered
        ? db.permits.filter((p) => p.lokasi === effectiveArea)
        : db.permits,
    [db.permits, effectiveArea, isAreaFiltered]
  );

  const scopedIncidents = useMemo(
    () =>
      isAreaFiltered
        ? db.incidents.filter((i) => i.loc === effectiveArea)
        : db.incidents,
    [db.incidents, effectiveArea, isAreaFiltered]
  );

  const scopedIbpr = useMemo(
    () =>
      isAreaFiltered
        ? db.ibpr.filter((r) => r.area === effectiveArea)
        : db.ibpr,
    [db.ibpr, effectiveArea, isAreaFiltered]
  );

  const scopedTbm = useMemo(
    () =>
      isAreaFiltered
        ? db.tbm.filter((t) => t.area === effectiveArea)
        : db.tbm,
    [db.tbm, effectiveArea, isAreaFiltered]
  );

  const scopedManpower = useMemo(
    () =>
      isAreaFiltered
        ? db.manpower.filter((m) => m.area === effectiveArea)
        : db.manpower,
    [db.manpower, effectiveArea, isAreaFiltered]
  );

  // Core scores & KPIs
  const scoreData = useMemo(() => computeK3Score(db), [db]);
  const streak = useMemo(() => dailyStreak(db), [db]);
  const yearStats = useMemo(
    () => statsForYear(db, currentYear),
    [db, currentYear]
  );

  const simRestoredPts = useMemo(() => {
    return scoreData.penalties.reduce((acc, p) => {
      return simulatedPenalties[p.label] ? acc + p.count * p.weight : acc;
    }, 0);
  }, [scoreData.penalties, simulatedPenalties]);

  const effectiveScore = Math.min(100, scoreData.score + simRestoredPts);
  const isSimulating = simRestoredPts > 0;
  const allPenaltiesSimulated =
    scoreData.penalties.length > 0 &&
    scoreData.penalties.every((p) => simulatedPenalties[p.label]);

  const toggleSimAll = () => {
    if (scoreData.penalties.length === 0) return;
    if (allPenaltiesSimulated) {
      setSimulatedPenalties({});
    } else {
      const next: Record<string, boolean> = {};
      scoreData.penalties.forEach((p) => {
        next[p.label] = true;
      });
      setSimulatedPenalties(next);
    }
  };

  // Safe workdays without LTI
  const safeWorkdays = useMemo(() => {
    const ltiIncidents = db.incidents
      .filter((i) => i.lti && i.date)
      .sort((a, b) => b.date.localeCompare(a.date));
    if (ltiIncidents.length > 0) {
      const daysSince = daysUntil(ltiIncidents[0].date);
      return daysSince !== null ? Math.max(0, Math.abs(daysSince)) : 0;
    }
    const allDates = [
      ...db.daily.map((d) => d.date),
      ...db.inspections.map((i) => i.date),
      ...db.tbm.map((t) => t.date),
    ]
      .filter(Boolean)
      .sort();
    if (allDates.length > 0) {
      const diff = daysUntil(allDates[0]);
      return Math.max(120, diff !== null ? Math.abs(diff) + 90 : 120);
    }
    return 180;
  }, [db.incidents, db.daily, db.inspections, db.tbm]);

  // Findings breakdowns
  const openFindings = useMemo(
    () => scopedFindings.filter((f) => f.status !== 'Close'),
    [scopedFindings]
  );
  const pureOpenFindings = useMemo(
    () => scopedFindings.filter((f) => f.status === 'Open'),
    [scopedFindings]
  );
  const prosesFindings = useMemo(
    () => scopedFindings.filter((f) => f.status === 'Proses'),
    [scopedFindings]
  );
  const closedFindings = useMemo(
    () => scopedFindings.filter((f) => f.status === 'Close'),
    [scopedFindings]
  );
  const overdueFindings = useMemo(
    () => openFindings.filter((f) => f.deadline && f.deadline < today),
    [openFindings, today]
  );
  const criticalActive = useMemo(
    () =>
      openFindings.filter(
        (f) => f.cat === 'Ekstrim' || f.cat === 'Tinggi'
      ),
    [openFindings]
  );
  const closeRate =
    scopedFindings.length > 0
      ? Math.round((closedFindings.length / scopedFindings.length) * 100)
      : 100;

  const inspThisMonth = useMemo(
    () =>
      scopedInspections.filter((i) => i.date.startsWith(thisMonthPrefix))
        .length,
    [scopedInspections, thisMonthPrefix]
  );
  const inspLastMonth = useMemo(
    () =>
      scopedInspections.filter((i) => i.date.startsWith(lastMonthPrefix))
        .length,
    [scopedInspections, lastMonthPrefix]
  );
  const inspDelta = inspThisMonth - inspLastMonth;

  const findingsThisMonth = useMemo(
    () =>
      scopedFindings.filter((f) => f.date.startsWith(thisMonthPrefix)).length,
    [scopedFindings, thisMonthPrefix]
  );
  const closedThisMonth = useMemo(
    () =>
      closedFindings.filter(
        (f) =>
          (f.closedAt || f.date).startsWith(thisMonthPrefix)
      ).length,
    [closedFindings, thisMonthPrefix]
  );

  // Operational readiness stats
  const activePermits = useMemo(
    () => scopedPermits.filter((p) => p.status === 'Aktif'),
    [scopedPermits]
  );
  const aparExpired = useMemo(
    () => scopedApar.filter((a) => a.exp && a.exp < today),
    [scopedApar, today]
  );
  const aparReadyPct =
    scopedApar.length > 0
      ? Math.round(
          ((scopedApar.length - aparExpired.length) / scopedApar.length) * 100
        )
      : 100;

  const dailyDoneToday = useMemo(
    () => scopedDaily.some((d) => d.date === today),
    [scopedDaily, today]
  );
  const dailyPassPct = useMemo(() => {
    const scores = scopedDaily
      .slice(0, 14)
      .map((r) => dailyScore(r))
      .filter((s): s is number => s !== null);
    if (scores.length === 0) return dailyDoneToday ? 100 : 88;
    return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  }, [scopedDaily, dailyDoneToday]);

  const tbmToday = useMemo(
    () => scopedTbm.filter((t) => t.date === today),
    [scopedTbm, today]
  );

  const complianceStats = useMemo(() => {
    const total = db.compliance.length;
    const done = db.compliance.filter((c) => c.status === 'Selesai').length;
    const overdue = db.compliance.filter(
      (c) => c.status === 'Terjadwal' && c.due && c.due < today
    ).length;
    return {
      total,
      done,
      overdue,
      pct: total > 0 ? Math.round((done / total) * 100) : 100,
    };
  }, [db.compliance, today]);

  const programStats = useMemo(() => {
    const total = db.programs.length;
    const active = db.programs.filter((p) => p.status === 'Berjalan').length;
    const done = db.programs.filter((p) => p.status === 'Selesai').length;
    return { total, active, done };
  }, [db.programs]);

  // Manpower & Active Crew Cluster
  const latestManpowerTotal = useMemo(() => {
    const sorted = [...scopedManpower].sort((a, b) =>
      b.date.localeCompare(a.date)
    );
    if (sorted.length > 0) return sorted[0].hadir;
    return yearStats.exposed > 0 ? yearStats.exposed : 42;
  }, [scopedManpower, yearStats.exposed]);

  const crewMembers = useMemo(() => {
    const pool: Array<{ name: string; role: string; tag: string; ok: boolean }> =
      [];
    const seen = new Set<string>();
    const addOfficer = (
      name: string | undefined,
      role: string,
      tag: string,
      ok: boolean
    ) => {
      const clean = (name || '').trim();
      if (!clean || seen.has(clean.toLowerCase())) return;
      seen.add(clean.toLowerCase());
      pool.push({ name: clean, role, tag, ok });
    };

    if (user?.name) {
      addOfficer(
        user.name,
        `Lead HSE · Shift ${activeShift}`,
        'Online',
        true
      );
    }
    scopedDaily.slice(0, 3).forEach((d) => {
      const sc = dailyScore(d);
      addOfficer(
        d.by,
        `Patrol ${d.area || 'Area Kerja'}`,
        sc !== null ? `Skor ${sc}%` : 'Tercatat',
        (sc ?? 100) >= 80
      );
    });
    scopedPermits
      .filter((p) => p.status === 'Aktif')
      .slice(0, 2)
      .forEach((p) =>
        addOfficer(p.pic, `PTW ${p.jenis} · ${p.lokasi}`, 'Aktif', true)
      );
    scopedTbm.slice(0, 2).forEach((t) =>
      addOfficer(t.speaker, `Pembicara TBM · ${t.area}`, 'TBM', true)
    );

    if (pool.length < 2) {
      addOfficer('Budi Santoso', 'Koordinator Lapangan K3', 'Siaga', true);
      addOfficer('Siti Aminah', 'Auditor Internal SMK3', 'Terjadwal', true);
    }
    return pool.slice(0, 5);
  }, [user, activeShift, scopedDaily, scopedPermits, scopedTbm]);

  // Chart 1: Velora Lollipop Data (Bulan / TW / Tahun)
  const lollipopData: VeloraLollipopPoint[] = useMemo(() => {
    if (rangeTab === 'bulan') {
      const points: VeloraLollipopPoint[] = [];
      for (let offset = -9; offset <= 0; offset++) {
        const dStr = addDaysIso(today, offset);
        const insp = scopedInspections.filter((i) => i.date === dStr).length;
        const obs =
          scopedTbm.filter((t) => t.date === dStr).length +
          scopedDaily.filter((d) => d.date === dStr).length;
        const fnd = scopedFindings.filter((f) => f.date === dStr).length;
        points.push({
          label: `${dStr.slice(8, 10)}/${dStr.slice(5, 7)}`,
          primary: insp,
          secondary: obs,
          tertiary: fnd,
        });
      }
      return points;
    }

    if (rangeTab === 'triwulan') {
      const points: VeloraLollipopPoint[] = [];
      for (let w = 7; w >= 0; w--) {
        const endIso = addDaysIso(today, -w * 7);
        const startIso = addDaysIso(endIso, -6);
        const insp = scopedInspections.filter(
          (i) => i.date >= startIso && i.date <= endIso
        ).length;
        const obs =
          scopedTbm.filter((t) => t.date >= startIso && t.date <= endIso)
            .length +
          scopedDaily.filter((d) => d.date >= startIso && d.date <= endIso)
            .length;
        const fnd = scopedFindings.filter(
          (f) => f.date >= startIso && f.date <= endIso
        ).length;
        points.push({
          label: w === 0 ? 'Kini' : `M-${w}`,
          primary: insp,
          secondary: obs,
          tertiary: fnd,
        });
      }
      return points;
    }

    // Tahun (12 bulan)
    return SHORT_MONTHS.map((mName, idx) => {
      const prefix = `${currentYear}-${String(idx + 1).padStart(2, '0')}`;
      return {
        label: mName,
        primary: scopedInspections.filter((i) => i.date.startsWith(prefix))
          .length,
        secondary:
          scopedTbm.filter((t) => t.date.startsWith(prefix)).length +
          scopedDaily.filter((d) => d.date.startsWith(prefix)).length,
        tertiary: scopedFindings.filter((f) => f.date.startsWith(prefix))
          .length,
      };
    });
  }, [
    rangeTab,
    today,
    currentYear,
    scopedInspections,
    scopedTbm,
    scopedDaily,
    scopedFindings,
  ]);

  const lollipopHeadlineCount = useMemo(
    () =>
      lollipopData.reduce(
        (acc, p) => acc + p.primary + p.secondary + p.tertiary,
        0
      ),
    [lollipopData]
  );

  // Chart 3: Paired Capsule Bars (6 bulan terakhir: Inspeksi/Patrol vs Close Temuan)
  const pairedBuckets: VeloraPairedBucket[] = useMemo(() => {
    const out: VeloraPairedBucket[] = [];
    for (let offset = -5; offset <= 0; offset++) {
      const dt = new Date();
      dt.setDate(1);
      dt.setMonth(dt.getMonth() + offset);
      const y = dt.getFullYear();
      const m = dt.getMonth();
      const prefix = `${y}-${String(m + 1).padStart(2, '0')}`;
      const proactive =
        scopedInspections.filter((i) => i.date.startsWith(prefix)).length +
        scopedDaily.filter((d) => d.date.startsWith(prefix)).length;
      const closed = closedFindings.filter((f) =>
        (f.closedAt || f.date).startsWith(prefix)
      ).length;
      out.push({
        label: SHORT_MONTHS[m],
        left: proactive,
        right: closed,
      });
    }
    return out;
  }, [scopedInspections, scopedDaily, closedFindings]);

  // Piramida Bird & Area Hotspots for Flow card alternate views
  const birdPyramid = useMemo(() => {
    const lti = scopedIncidents.filter((i) => i.lti).length;
    const minor = scopedIncidents.filter(
      (i) => i.jenis === 'Kecelakaan Kerja' && !i.lti
    ).length;
    const nearMiss = scopedIncidents.filter(
      (i) => i.jenis === 'Near Miss'
    ).length;
    const unsafe = scopedFindings.length;
    const maxVal = Math.max(1, unsafe, nearMiss, minor, lti);
    return [
      { label: 'LTI / Cedera Berat', count: lti, color: 'var(--status-danger)', pct: (lti / maxVal) * 100 },
      { label: 'Cedera Ringan / Medis', count: minor, color: 'var(--chart-tertiary)', pct: (minor / maxVal) * 100 },
      { label: 'Near Miss / Hampir Celaka', count: nearMiss, color: 'var(--chart-secondary)', pct: (nearMiss / maxVal) * 100 },
      { label: 'Kondisi & Tindakan KTA/TTA', count: unsafe, color: 'var(--chart-primary)', pct: (unsafe / maxVal) * 100 },
    ];
  }, [scopedIncidents, scopedFindings]);

  const areaHotspots = useMemo(() => {
    const counts: Record<string, { open: number; crit: number; total: number }> =
      {};
    db.findings.forEach((f) => {
      const loc = f.location || 'Umum';
      if (!counts[loc]) counts[loc] = { open: 0, crit: 0, total: 0 };
      counts[loc].total += 1;
      if (f.status !== 'Close') {
        counts[loc].open += 1;
        if (f.cat === 'Ekstrim' || f.cat === 'Tinggi') {
          counts[loc].crit += 1;
        }
      }
    });
    return Object.entries(counts)
      .map(([area, s]) => ({ area, ...s }))
      .sort((a, b) => b.open - a.open || b.crit - a.crit)
      .slice(0, 5);
  }, [db.findings]);

  // 14-day daily inspection matrix
  const last14Days = useMemo(() => {
    const out: Array<{
      iso: string;
      dayNum: string;
      weekday: string;
      score: number | null;
      hasRecord: boolean;
    }> = [];
    for (let offset = -13; offset <= 0; offset++) {
      const iso = addDaysIso(today, offset);
      const rec = scopedDaily.find((d) => d.date === iso);
      const dt = new Date(`${iso}T00:00:00`);
      out.push({
        iso,
        dayNum: iso.slice(8, 10),
        weekday: dt
          .toLocaleDateString('id-ID', { weekday: 'short' })
          .slice(0, 2),
        score: rec ? dailyScore(rec) : null,
        hasRecord: Boolean(rec),
      });
    }
    return out;
  }, [scopedDaily, today]);

  // IBPR Matrix counts
  const ibprMatrixCounts = useMemo(() => {
    const map: Record<string, number> = {};
    scopedIbpr.forEach((r) => {
      const key = `${r.frekuensi}::${r.keparahan}`;
      map[key] = (map[key] || 0) + 1;
    });
    return map;
  }, [scopedIbpr]);

  // Upcoming deadline radar
  const upcomingRadar = useMemo(() => {
    const items: Array<{
      id: string;
      title: string;
      subtitle: string;
      days: number | null;
      module: ModuleSlug;
    }> = [];

    openFindings.forEach((f) => {
      if (!f.deadline) return;
      items.push({
        id: `fnd-${f.id}`,
        title: f.desc,
        subtitle: `${f.location || 'Area Kerja'} · PIC ${f.pic || 'Tim K3'}`,
        days: daysUntil(f.deadline),
        module: 'temuan',
      });
    });

    scopedApar.forEach((a) => {
      if (!a.exp) return;
      const d = daysUntil(a.exp);
      if (d !== null && d <= 45) {
        items.push({
          id: `apar-${a.id}`,
          title: `APAR ${a.kode} (${a.jenis})`,
          subtitle: `${a.lokasi} · Isi Ulang`,
          days: d,
          module: 'apar',
        });
      }
    });

    db.compliance.forEach((c) => {
      if (c.status === 'Selesai' || !c.due) return;
      const d = daysUntil(c.due);
      if (d !== null && d <= 45) {
        items.push({
          id: `comp-${c.id}`,
          title: c.nama,
          subtitle: `${c.jenis} · ${c.objek}`,
          days: d,
          module: 'kepatuhan',
        });
      }
    });

    return items
      .sort((a, b) => (a.days ?? 999) - (b.days ?? 999))
      .slice(0, 5);
  }, [openFindings, scopedApar, db.compliance]);

  // Recent findings filtered
  const recentFindings = useMemo(() => {
    const base =
      recentFilter === 'Semua'
        ? scopedFindings
        : scopedFindings.filter((f) => f.status === recentFilter);
    return [...base]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 6);
  }, [scopedFindings, recentFilter]);

  // Recent activity timeline
  const activityFeed = useMemo(() => {
    const list: Array<{
      id: string;
      date: string;
      title: string;
      sub: string;
      tone: 'teal' | 'lavender' | 'peach' | 'danger';
      module: ModuleSlug;
    }> = [];

    scopedInspections.slice(0, 2).forEach((i) =>
      list.push({
        id: `i-${i.id}`,
        date: i.date,
        title: `Inspeksi ${i.type} · ${i.area}`,
        sub: `Oleh ${i.by || 'HSE'} · ${i.items.filter((x) => x.ok).length}/${i.items.length} OK`,
        tone: 'teal',
        module: 'inspeksi',
      })
    );
    scopedTbm.slice(0, 2).forEach((t) =>
      list.push({
        id: `t-${t.id}`,
        date: t.date,
        title: `TBM: ${t.topic}`,
        sub: `${t.area} · ${t.participants} peserta`,
        tone: 'lavender',
        module: 'tbm',
      })
    );
    scopedFindings.slice(0, 2).forEach((f) =>
      list.push({
        id: `f-${f.id}`,
        date: f.date,
        title: f.desc,
        sub: `${f.location || 'Lapangan'} · ${f.cat} · ${f.status}`,
        tone: f.status === 'Close' ? 'teal' : f.cat === 'Ekstrim' ? 'danger' : 'peach',
        module: 'temuan',
      })
    );

    return list.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  }, [scopedInspections, scopedTbm, scopedFindings]);

  // Coordinated GSAP Entrance + ScrollTrigger Batch
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.velora-hero-item', {
          y: 16,
          opacity: 0,
          duration: 0.52,
          stagger: 0.045,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });

        gsap.from('.velora-sparkbar', {
          scaleY: 0,
          transformOrigin: 'bottom center',
          duration: 0.45,
          stagger: 0.012,
          delay: 0.14,
          ease: 'power2.out',
          clearProps: 'transform',
        });

        gsap.from('.velora-bento-card', {
          y: 22,
          opacity: 0,
          duration: 0.58,
          stagger: 0.055,
          delay: 0.16,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });

        gsap.from('.velora-progress-fill', {
          scaleX: 0,
          transformOrigin: 'left center',
          duration: 0.72,
          stagger: 0.12,
          delay: 0.34,
          ease: 'power3.out',
          clearProps: 'transform',
        });

        ScrollTrigger.batch('.velora-scroll-card', {
          start: 'top 90%',
          once: true,
          onEnter: (batch) =>
            gsap.from(batch, {
              y: 22,
              opacity: 0,
              duration: 0.55,
              stagger: 0.08,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            }),
        });
      });

      return () => mm.revert();
    },
    { scope: dashboardRef }
  );

  const handleCopyDigest = async () => {
    try {
      const txt = buildShiftDigestText(db, activeShift, user?.name);
      await navigator.clipboard.writeText(txt);
      toast.success('Ringkasan shift K3 disalin untuk WhatsApp!');
    } catch {
      toast.error('Tidak dapat menyalin ringkasan ke clipboard');
    }
  };

  // Micro sparkline profiles per KPI
  const sparkProfiles = useMemo(
    () => ({
      insp: [35, 52, 46, 68, 60, 74, 65, 82, 76, 94],
      score: [72, 76, 74, 80, 82, 85, 84, 88, 91, effectiveScore],
      safe: [50, 58, 64, 70, 75, 81, 86, 91, 95, 100],
      open: [85, 76, 68, 72, 60, 54, 58, 48, 42, openFindings.length > 0 ? Math.max(25, Math.min(92, openFindings.length * 10)) : 20],
    }),
    [effectiveScore, openFindings.length]
  );

  const urgentBannerTotal =
    overdueFindings.length + criticalActive.length + aparExpired.length;

  const totalFindingsCount = Math.max(1, scopedFindings.length);
  const pctCloseSeg = (closedFindings.length / totalFindingsCount) * 100;
  const pctProsesSeg = (prosesFindings.length / totalFindingsCount) * 100;
  const pctOpenSeg = (pureOpenFindings.length / totalFindingsCount) * 100;

  return (
    <div ref={dashboardRef} className="space-y-6 pb-8">
      {/* ===================================================================== */}
      {/* BAND 1: ATMOSPHERIC COASTAL HOOD HERO + 4 FROSTED GLASS KPI TILES    */}
      {/* ===================================================================== */}
      <section className="space-y-5 pt-1 text-white">
        {/* Live Telemetry & Filter Strip */}
        <div className="velora-hero-item flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/12 px-3 py-1 text-[11.5px] font-medium text-white/95 backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-[#34D399] shadow-[0_0_8px_#34D399]" />
            <span>Live</span>
            <span className="opacity-65">·</span>
            <span className="tabular-nums">
              {liveTimeLabel || `${formatDateId(today)} · WIB`}
            </span>
          </span>

          {/* Frosted Area Filter */}
          <div className="relative inline-flex items-center">
            <Compass className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-white/75" />
            <select
              value={effectiveArea}
              onChange={(e) => setSelectedArea(e.target.value)}
              aria-label="Filter Area Operasi K3"
              className="appearance-none rounded-full border border-white/20 bg-white/10 hover:bg-white/16 py-1 pl-8 pr-7 text-[11.5px] font-medium text-white backdrop-blur-md transition-colors focus:outline-none focus:ring-2 focus:ring-white/40 cursor-pointer"
            >
              <option value="Semua Area" className="bg-[var(--hero-bg)] text-white">
                Semua Area ({availableAreas.length || 1})
              </option>
              {availableAreas.map((area) => (
                <option
                  key={area}
                  value={area}
                  className="bg-[var(--hero-bg)] text-white"
                >
                  {area}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('pengaturan')}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/18 bg-white/10 hover:bg-white/18 px-3 py-1 text-[11.5px] font-medium text-white/90 backdrop-blur-md transition-colors cursor-pointer"
            title="Ubah Sektor Industri Universal di Pengaturan"
          >
            <Factory className="h-3.5 w-3.5 text-[var(--hood-highlight)]" />
            <span>{activeSector.label}</span>
          </button>
        </div>

        {/* Greeting Header & Dual Action Pills */}
        <div className="velora-hero-item flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-1.5">
            <h1 className="font-heading text-[26px] sm:text-[32px] font-bold tracking-[-0.025em] text-white leading-tight">
              Ikhtisar Keselamatan K3
            </h1>
            <p className="max-w-2xl text-[13.5px] sm:text-[14px] text-white/80 leading-relaxed">
              Halo,{' '}
              <span className="font-semibold text-white">
                {user?.name || 'Tim HSE'}
              </span>{' '}
              — pantau{' '}
              <span className="font-semibold text-white">
                {openFindings.length} temuan aktif
              </span>
              ,{' '}
              <span className="font-semibold text-white">
                {activePermits.length} izin kerja berjalan
              </span>
              , dan kesiapan {scopedApar.length} unit APAR secara real-time.
            </p>
          </div>

          {/* Action Buttons matching Velora silhouette */}
          <div className="flex flex-wrap items-center gap-2.5">
            {onOpenHandover && (
              <button
                type="button"
                onClick={onOpenHandover}
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/12 hover:bg-white/20 px-4 py-2 text-[13px] font-semibold text-white backdrop-blur-md transition-all cursor-pointer active:scale-[0.98]"
              >
                <ClipboardCheck className="h-4 w-4 text-white/90" />
                <span>Handover Shift</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCopyDigest}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 hover:bg-white/18 px-3.5 py-2 text-[12.5px] font-medium text-white/90 backdrop-blur-md transition-all cursor-pointer active:scale-[0.98]"
              title="Salin ringkasan shift K3 ke WhatsApp"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>Salin WA</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('temuan')}
              className="inline-flex items-center gap-2.5 rounded-full bg-white hover:bg-white/95 pl-4 pr-1.5 py-1.5 text-[13px] font-semibold text-[var(--pill-active-ink)] shadow-md transition-all cursor-pointer active:scale-[0.98]"
            >
              <span>Catat Temuan</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--chart-primary)] text-white">
                <Plus className="h-4 w-4" />
              </span>
            </button>
          </div>
        </div>

        {/* 4 Translucent Frosted Glass KPI Tiles */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
          {/* KPI 1: Inspeksi Bulan Ini */}
          <button
            type="button"
            onClick={() => onNavigate('inspeksi')}
            className="velora-hero-item k3-glass-kpi group rounded-[20px] p-3 sm:p-4 text-left cursor-pointer overflow-hidden"
          >
            <div className="flex items-center justify-between gap-1.5 min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
                <span className="flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-lg bg-white/15 text-white">
                  <ClipboardCheck className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                </span>
                <span className="text-[11px] sm:text-[12px] font-medium text-white/90 truncate">
                  Inspeksi Bulan Ini
                </span>
              </div>
              <span
                className={`shrink-0 whitespace-nowrap inline-flex items-center rounded-full px-1.5 sm:px-2 py-0.5 text-[9.5px] sm:text-[10.5px] font-semibold leading-none tabular-nums ${
                  inspDelta >= 0
                    ? 'bg-[var(--chip-ok-bg)] text-[var(--chip-ok-ink)]'
                    : 'bg-[var(--chip-warn-bg)] text-[var(--chip-warn-ink)]'
                }`}
              >
                {inspDelta >= 0 ? `+${inspDelta}` : inspDelta}
              </span>
            </div>

            <div className="mt-3 flex items-end justify-between gap-2">
              <div className="min-w-0">
                <div className="font-heading text-[24px] sm:text-[30px] font-bold leading-none text-white tabular-nums">
                  <AnimatedNumber value={inspThisMonth} />
                </div>
                <span className="mt-1 block text-[10.5px] sm:text-[11px] text-white/75 truncate">
                  dari {scopedInspections.length} total
                </span>
              </div>

              <div
                className="flex items-end gap-[2px] sm:gap-[2.5px] h-8 sm:h-9 pb-0.5 shrink-0"
                aria-hidden="true"
              >
                {sparkProfiles.insp.map((h, i) => (
                  <span
                    key={i}
                    className={`velora-sparkbar w-[2.5px] sm:w-[3px] rounded-full ${
                      i >= 8 ? 'bg-white' : 'bg-white/40 group-hover:bg-white/65'
                    } transition-colors`}
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
            </div>
          </button>

          {/* KPI 2: Skor Kesiapan K3 */}
          <button
            type="button"
            onClick={() => setShowSimDrawer((v) => !v)}
            className="velora-hero-item k3-glass-kpi group rounded-[20px] p-3 sm:p-4 text-left cursor-pointer overflow-hidden"
          >
            <div className="flex items-center justify-between gap-1.5 min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
                <span className="flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-lg bg-white/15 text-white">
                  <ShieldCheck className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                </span>
                <span className="text-[11px] sm:text-[12px] font-medium text-white/90 truncate">
                  Kesiapan K3
                </span>
              </div>
              <span className="shrink-0 whitespace-nowrap inline-flex items-center rounded-full bg-[var(--chip-ok-bg)] px-1.5 sm:px-2 py-0.5 text-[9.5px] sm:text-[10.5px] font-semibold leading-none text-[var(--chip-ok-ink)] tabular-nums">
                {streak} hr
              </span>
            </div>

            <div className="mt-3 flex items-end justify-between gap-2">
              <div className="min-w-0">
                <div className="font-heading text-[24px] sm:text-[30px] font-bold leading-none text-white tabular-nums">
                  <AnimatedNumber value={effectiveScore} suffix="%" />
                </div>
                <span className="mt-1 block text-[10.5px] sm:text-[11px] text-white/75 truncate">
                  {scoreData.grade}
                </span>
              </div>

              <div
                className="flex items-end gap-[2px] sm:gap-[2.5px] h-8 sm:h-9 pb-0.5 shrink-0"
                aria-hidden="true"
              >
                {sparkProfiles.score.map((h, i) => (
                  <span
                    key={i}
                    className={`velora-sparkbar w-[2.5px] sm:w-[3px] rounded-full ${
                      i >= 7 ? 'bg-[var(--hood-highlight-strong)]' : 'bg-white/40 group-hover:bg-white/65'
                    } transition-colors`}
                    style={{ height: `${Math.max(25, Math.min(100, h))}%` }}
                  />
                ))}
              </div>
            </div>
          </button>

          {/* KPI 3: Hari Kerja Aman */}
          <button
            type="button"
            onClick={() => onNavigate('kecelakaan')}
            className="velora-hero-item k3-glass-kpi group rounded-[20px] p-3 sm:p-4 text-left cursor-pointer overflow-hidden"
          >
            <div className="flex items-center justify-between gap-1.5 min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
                <span className="flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-lg bg-white/15 text-white">
                  <HeartHandshake className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                </span>
                <span className="text-[11px] sm:text-[12px] font-medium text-white/90 truncate">
                  Hari Tanpa LTI
                </span>
              </div>
              <span className="shrink-0 whitespace-nowrap inline-flex items-center rounded-full bg-[var(--chip-ok-bg)] px-1.5 sm:px-2 py-0.5 text-[9.5px] sm:text-[10.5px] font-semibold leading-none text-[var(--chip-ok-ink)] tabular-nums">
                FR {formatNumberId(yearStats.fr, 1)}
              </span>
            </div>

            <div className="mt-3 flex items-end justify-between gap-2">
              <div className="min-w-0">
                <div className="font-heading text-[24px] sm:text-[30px] font-bold leading-none text-white tabular-nums">
                  <AnimatedNumber value={safeWorkdays} />
                </div>
                <span className="mt-1 block text-[10.5px] sm:text-[11px] text-white/75 truncate">
                  {latestManpowerTotal} personel aktif
                </span>
              </div>

              <div
                className="flex items-end gap-[2px] sm:gap-[2.5px] h-8 sm:h-9 pb-0.5 shrink-0"
                aria-hidden="true"
              >
                {sparkProfiles.safe.map((h, i) => (
                  <span
                    key={i}
                    className={`velora-sparkbar w-[2.5px] sm:w-[3px] rounded-full ${
                      i >= 8 ? 'bg-white' : 'bg-white/40 group-hover:bg-white/65'
                    } transition-colors`}
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
            </div>
          </button>

          {/* KPI 4: Temuan Terbuka */}
          <button
            type="button"
            onClick={() => onNavigate('temuan')}
            className="velora-hero-item k3-glass-kpi group rounded-[20px] p-3 sm:p-4 text-left cursor-pointer overflow-hidden"
          >
            <div className="flex items-center justify-between gap-1.5 min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
                <span className="flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-lg bg-white/15 text-white">
                  <AlertTriangle className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                </span>
                <span className="text-[11px] sm:text-[12px] font-medium text-white/90 truncate">
                  Temuan Terbuka
                </span>
              </div>
              <span
                className={`shrink-0 whitespace-nowrap inline-flex items-center rounded-full px-1.5 sm:px-2 py-0.5 text-[9.5px] sm:text-[10.5px] font-semibold leading-none tabular-nums ${
                  criticalActive.length > 0
                    ? 'bg-[var(--chip-danger-bg)] text-[var(--chip-danger-ink)]'
                    : 'bg-[var(--chip-ok-bg)] text-[var(--chip-ok-ink)]'
                }`}
              >
                {criticalActive.length > 0
                  ? `${criticalActive.length} kritis`
                  : 'Aman'}
              </span>
            </div>

            <div className="mt-3 flex items-end justify-between gap-2">
              <div className="min-w-0">
                <div className="font-heading text-[24px] sm:text-[30px] font-bold leading-none text-white tabular-nums">
                  <AnimatedNumber value={openFindings.length} />
                </div>
                <span className="mt-1 block text-[10.5px] sm:text-[11px] text-white/75 truncate">
                  {overdueFindings.length} lewat tenggat
                </span>
              </div>

              <div
                className="flex items-end gap-[2px] sm:gap-[2.5px] h-8 sm:h-9 pb-0.5 shrink-0"
                aria-hidden="true"
              >
                {sparkProfiles.open.map((h, i) => (
                  <span
                    key={i}
                    className={`velora-sparkbar w-[2.5px] sm:w-[3px] rounded-full ${
                      i >= 8 && criticalActive.length > 0
                        ? 'bg-[#FDA4AF]'
                        : 'bg-white/45 group-hover:bg-white/75'
                    } transition-colors`}
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* BAND 2: PRIMARY 3-COLUMN BENTO ROW (Lollipop + Gauge + Showcase Card)  */}
      {/* ===================================================================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Card A (5 cols): Aktivitas & Observasi K3 - Lollipop Chart */}
        <Panel className="velora-bento-card lg:col-span-5 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--accent)]">
                  <Activity className="h-4.5 w-4.5" />
                </span>
                <div>
                  <h2 className="font-heading text-[15.5px] font-semibold text-[var(--ink-primary)] leading-tight">
                    Aktivitas &amp; Observasi K3
                  </h2>
                  <p className="text-[12px] text-[var(--ink-muted)]">
                    Inspeksi · TBM &amp; Patroli · Temuan
                  </p>
                </div>
              </div>

              {/* Segmented Range Pills */}
              <div className="inline-flex items-center rounded-full bg-[var(--bg-subtle)] p-1 border border-[var(--border-subtle)]">
                {(
                  [
                    { id: 'bulan', label: 'Bulan' },
                    { id: 'triwulan', label: 'TW' },
                    { id: 'tahun', label: 'Tahun' },
                  ] as const
                ).map((tab) => {
                  const active = rangeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setRangeTab(tab.id)}
                      className={`relative rounded-full px-3 py-1 text-[11.5px] font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'text-white'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="dash-range-pill"
                          transition={{
                            type: 'spring',
                            stiffness: 420,
                            damping: 34,
                          }}
                          className="absolute inset-0 rounded-full bg-[var(--pill-active-ink)] dark:bg-[var(--accent)]"
                        />
                      )}
                      <span className={active ? 'relative z-10 dark:text-[var(--accent-fg)]' : 'relative z-10'}>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Big Metric Headline Row */}
            <div className="mt-4 flex flex-wrap items-baseline gap-2.5">
              <span className="font-heading text-[32px] font-bold tracking-tight text-[var(--ink-primary)] leading-none tabular-nums">
                <AnimatedNumber value={lollipopHeadlineCount} />
              </span>
              <span className="text-[12.5px] text-[var(--ink-secondary)]">
                aktivitas pada periode ini
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-ok-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--status-ok)] tabular-nums">
                <TrendingUp className="h-3 w-3" />
                Close {closeRate}%
              </span>
            </div>
          </div>

          <div className="mt-3">
            <VeloraLollipopChart
              data={lollipopData}
              seriesLabels={['Inspeksi', 'TBM & Harian', 'Temuan']}
              peakLabel="puncak"
              animationKey={`${rangeTab}-${effectiveArea}`}
            />
          </div>
        </Panel>

        {/* Card B (3 cols): Skor Kesiapan K3 - 26-Tick Arch Gauge + Sim All */}
        <Panel className="velora-bento-card lg:col-span-3 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--accent)]">
                <ShieldCheck className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <h2 className="font-heading text-[15.5px] font-semibold text-[var(--ink-primary)] truncate">
                  Skor Kesiapan K3
                </h2>
                <p className="text-[12px] text-[var(--ink-muted)] truncate">
                  Kepatuhan &amp; kontrol
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowSimDrawer((v) => !v)}
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                showSimDrawer || isSimulating
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
              title="Buka Simulator Penalti Skor K3"
              aria-label="Simulasi Skor K3"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </div>

          <div className="my-3 flex flex-col items-center justify-center">
            <VeloraSegmentedGauge
              score={effectiveScore}
              subtitle={
                isSimulating
                  ? 'simulasi target'
                  : scoreData.grade.toLowerCase()
              }
              isSimulating={isSimulating}
              simBonus={simRestoredPts}
            />
          </div>

          {/* Expandable Penalty Simulator inside Card B */}
          <AnimatePresence initial={false}>
            {showSimDrawer && scoreData.penalties.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden mb-3"
              >
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/80 p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--ink-primary)]">
                    <span className="flex items-center gap-1">
                      <Sparkles className="h-3 w-3 text-[var(--accent)]" />
                      Simulasi Penalti ({scoreData.penalties.length})
                    </span>
                    <button
                      type="button"
                      onClick={toggleSimAll}
                      className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent)] hover:border-[var(--accent)] cursor-pointer"
                    >
                      {allPenaltiesSimulated ? (
                        <>
                          <RotateCcw className="h-2.5 w-2.5" /> Reset
                        </>
                      ) : (
                        'Sim All'
                      )}
                    </button>
                  </div>
                  <div className="max-h-28 overflow-y-auto k3-scroll-contain space-y-1 pr-1">
                    {scoreData.penalties.map((p) => {
                      const active = Boolean(simulatedPenalties[p.label]);
                      return (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() =>
                            setSimulatedPenalties((prev) => ({
                              ...prev,
                              [p.label]: !prev[p.label],
                            }))
                          }
                          className={`flex w-full items-center justify-between gap-2 rounded-xl px-2 py-1 text-left text-[11px] transition-colors cursor-pointer ${
                            active
                              ? 'bg-[var(--accent-soft)] text-[var(--accent-strong)] font-medium'
                              : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                          }`}
                        >
                          <span className="truncate">{p.label}</span>
                          <span className="shrink-0 font-bold tabular-nums">
                            +{p.count * p.weight}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Clean 3-Column Footer matching Velora */}
          <div className="grid grid-cols-3 gap-2 border-t border-[var(--border-subtle)] pt-3">
            <div>
              <span className="flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--chart-primary)' }} />
                Patuh
              </span>
              <span className="mt-0.5 block font-heading text-[15px] font-bold text-[var(--ink-primary)] tabular-nums">
                {complianceStats.done}
              </span>
            </div>
            <div>
              <span className="flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--chart-secondary)' }} />
                Streak
              </span>
              <span className="mt-0.5 block font-heading text-[15px] font-bold text-[var(--ink-primary)] tabular-nums">
                {streak} hr
              </span>
            </div>
            <div>
              <span className="flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#D1384D]" />
                Penalti
              </span>
              <button
                type="button"
                onClick={toggleSimAll}
                className="mt-0.5 block font-heading text-[15px] font-bold text-[var(--ink-primary)] hover:text-[var(--accent)] tabular-nums cursor-pointer"
                title="Klik untuk aktifkan Sim All penalti"
              >
                {scoreData.penalties.length} item
              </button>
            </div>
          </div>
        </Panel>

        {/* Card C (4 cols): Signature Dark Frosted Showcase Card ("Critical Care" eq.) */}
        <div className="velora-bento-card k3-showcase-card relative rounded-[24px] p-5 sm:p-6 text-white lg:col-span-4 flex flex-col justify-between gap-4 overflow-hidden">
          <div className="relative z-10 flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/12 text-white">
                <ShieldAlert className="h-4.5 w-4.5" />
              </span>
              <div>
                <h2 className="font-heading text-[16px] font-semibold text-white leading-tight">
                  Siaga Kritis &amp; Sarana
                </h2>
                <p className="text-[12px] text-white/70">
                  Risiko tinggi, APAR &amp; izin kerja aktif
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/12 px-2.5 py-1 text-[11px] font-semibold text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-[#FB7185] animate-pulse" />
              Live
            </span>
          </div>

          {/* 2 Translucent Internal Stat Tiles */}
          <div className="relative z-10 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onNavigate('temuan')}
              className="rounded-2xl border border-white/14 bg-white/10 hover:bg-white/15 p-3.5 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between text-white/75">
                <span className="font-heading text-[24px] font-bold text-white leading-none tabular-nums">
                  {criticalActive.length}{' '}
                  <span className="text-[15px] font-semibold text-white/65">
                    / {openFindings.length}
                  </span>
                </span>
                <AlertTriangle className="h-4 w-4 text-[#FBBF24]" />
              </div>
              <p className="mt-2 text-[11.5px] font-medium text-white/75">
                Temuan tinggi &amp; ekstrim
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('apar')}
              className="rounded-2xl border border-white/14 bg-white/10 hover:bg-white/15 p-3.5 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between text-white/75">
                <span className="font-heading text-[24px] font-bold text-white leading-none tabular-nums">
                  {aparExpired.length}{' '}
                  <span className="text-[14px] font-medium text-white/70">
                    expired
                  </span>
                </span>
                <Flame className="h-4 w-4 text-[#FDA4AF]" />
              </div>
              <p className="mt-2 text-[11.5px] font-medium text-white/75">
                Dari {scopedApar.length} APAR aktif
              </p>
            </button>
          </div>

          {/* Glowing Capacity Progress Tracks */}
          <div className="relative z-10 space-y-3">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-[12px]">
                <span className="flex items-center gap-1.5 text-white/85 font-medium">
                  <Wrench className="h-3.5 w-3.5 text-[var(--hood-highlight)]" />
                  Skor Patroli Harian
                </span>
                <span className="font-semibold text-white tabular-nums">
                  {dailyPassPct}% ({scopedDaily.length} log)
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-white/14 overflow-hidden">
                <div
                  className="velora-progress-fill h-full rounded-full"
                  style={{
                    width: `${Math.max(8, dailyPassPct)}%`,
                    backgroundImage:
                      'linear-gradient(90deg, var(--showcase-bar-1-from), var(--showcase-bar-1-to))',
                  }}
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-[12px]">
                <span className="flex items-center gap-1.5 text-white/85 font-medium">
                  <Flame className="h-3.5 w-3.5 text-[var(--hood-highlight-strong)]" />
                  Kesiapan Unit APAR
                </span>
                <span className="font-semibold text-white tabular-nums">
                  {aparReadyPct}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-white/14 overflow-hidden">
                <div
                  className="velora-progress-fill h-full rounded-full"
                  style={{
                    width: `${Math.max(8, aparReadyPct)}%`,
                    backgroundImage:
                      'linear-gradient(90deg, var(--showcase-bar-2-from), var(--showcase-bar-2-to))',
                  }}
                />
              </div>
            </div>
          </div>

          {/* Crisp White High-Contrast Action Banner */}
          <div className="relative z-10 flex items-center justify-between gap-2.5 rounded-2xl bg-white px-3.5 py-2.5 text-[var(--pill-active-ink)] shadow-sm">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--status-danger-bg)] text-[var(--status-danger)]">
                <AlertTriangle className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[12.5px] font-bold text-[var(--pill-active-ink)] truncate">
                  {urgentBannerTotal > 0
                    ? `${urgentBannerTotal} item prioritas segera`
                    : 'Semua proteksi area optimal'}
                </p>
                <p className="text-[11px] text-[#5B7075] truncate tabular-nums">
                  {overdueFindings.length} overdue · {activePermits.length} PTW aktif
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onNavigate(overdueFindings.length > 0 || criticalActive.length > 0 ? 'temuan' : aparExpired.length > 0 ? 'apar' : 'izin')
              }
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--pill-active-ink)] hover:opacity-90 px-3.5 py-1.5 text-[11.5px] font-semibold text-white transition-opacity cursor-pointer"
            >
              <span>Tindak</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* BAND 3: SECONDARY 3-COLUMN BENTO ROW (Segment Bar + Team + Paired Bar) */}
      {/* ===================================================================== */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5">
        {/* Card D (4 cols): Distribusi Status Temuan */}
        <Panel className="velora-bento-card lg:col-span-4 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--accent)]">
                <Layers className="h-4.5 w-4.5" />
              </span>
              <div>
                <h2 className="font-heading text-[15.5px] font-semibold text-[var(--ink-primary)]">
                  Status Temuan K3
                </h2>
                <p className="text-[12px] text-[var(--ink-muted)]">
                  Monitor rasio penutupan temuan
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('temuan')}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
              title="Buka Modul Temuan K3"
              aria-label="Buka Modul Temuan K3"
            >
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>

          <div>
            <div className="flex items-baseline gap-2">
              <span className="font-heading text-[32px] font-bold text-[var(--ink-primary)] leading-none tabular-nums">
                <AnimatedNumber value={scopedFindings.length} />
              </span>
              <span className="text-[12.5px] text-[var(--ink-secondary)]">
                total temuan tercatat
              </span>
            </div>

            {/* Signature Thick Multi-Segment Capsule Bar */}
            <div className="mt-4 flex h-3 w-full items-center gap-1 overflow-hidden">
              {closedFindings.length > 0 && (
                <div
                  className="velora-progress-fill h-full rounded-full"
                  style={{
                    width: `${Math.max(8, pctCloseSeg)}%`,
                    backgroundColor: 'var(--chart-primary)',
                  }}
                  title={`Close: ${closedFindings.length}`}
                />
              )}
              {prosesFindings.length > 0 && (
                <div
                  className="velora-progress-fill h-full rounded-full"
                  style={{
                    width: `${Math.max(8, pctProsesSeg)}%`,
                    backgroundColor: 'var(--chart-tertiary)',
                  }}
                  title={`Proses: ${prosesFindings.length}`}
                />
              )}
              {pureOpenFindings.length > 0 && (
                <div
                  className="velora-progress-fill h-full rounded-full"
                  style={{
                    width: `${Math.max(8, pctOpenSeg)}%`,
                    backgroundColor: 'var(--status-danger)',
                  }}
                  title={`Open: ${pureOpenFindings.length}`}
                />
              )}
              {scopedFindings.length === 0 && (
                <div className="h-full w-full rounded-full bg-[var(--bg-subtle)]" />
              )}
            </div>

            <div className="mt-3.5 grid grid-cols-3 gap-2">
              <div>
                <span className="flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: 'var(--chart-primary)' }}
                  />
                  Close
                </span>
                <span className="mt-0.5 block font-heading text-[16px] font-bold text-[var(--ink-primary)] tabular-nums">
                  {closedFindings.length}
                </span>
              </div>
              <div>
                <span className="flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: 'var(--chart-tertiary)' }}
                  />
                  Proses
                </span>
                <span className="mt-0.5 block font-heading text-[16px] font-bold text-[var(--ink-primary)] tabular-nums">
                  {prosesFindings.length}
                </span>
              </div>
              <div>
                <span className="flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: 'var(--status-danger)' }}
                  />
                  Open
                </span>
                <span className="mt-0.5 block font-heading text-[16px] font-bold text-[var(--ink-primary)] tabular-nums">
                  {pureOpenFindings.length}
                </span>
              </div>
            </div>
          </div>

          {/* 3 Mini Metrics Strip */}
          <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[var(--bg-subtle)]/80 p-2.5">
            <div className="flex items-center gap-2">
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white text-[11px] font-bold tabular-nums"
                style={{ backgroundColor: 'var(--chart-primary)' }}
              >
                {findingsThisMonth}
              </span>
              <span className="text-[11px] font-medium text-[var(--ink-secondary)] leading-tight">
                Baru Bln Ini
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--bg-surface)] text-[var(--ink-primary)] text-[11px] font-bold border border-[var(--border-subtle)] tabular-nums">
                {closeRate}%
              </span>
              <span className="text-[11px] font-medium text-[var(--ink-secondary)] leading-tight">
                Close Rate
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--tint-mint)] text-[var(--tint-mint-ink)] text-[11px] font-bold tabular-nums">
                +{closedThisMonth}
              </span>
              <span className="text-[11px] font-medium text-[var(--ink-secondary)] leading-tight">
                Selesai
              </span>
            </div>
          </div>
        </Panel>

        {/* Card E (4 cols): Tim Lapangan & Shift Aktif */}
        <Panel className="velora-bento-card lg:col-span-4 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--accent)]">
                <HardHat className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <h2 className="font-heading text-[15.5px] font-semibold text-[var(--ink-primary)] truncate">
                  Tim Lapangan &amp; Shift
                </h2>
                <p className="text-[12px] text-[var(--ink-muted)] truncate">
                  {latestManpowerTotal} personel · Shift {activeShift}
                </p>
              </div>
            </div>

            {/* Avatar Cluster */}
            <div className="flex -space-x-2 shrink-0">
              {crewMembers.slice(0, 3).map((m, idx) => (
                <span
                  key={m.name}
                  className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[var(--bg-surface)] text-[10px] font-bold text-white shadow-sm"
                  style={{
                    backgroundColor:
                      idx === 0
                        ? 'var(--chart-primary)'
                        : idx === 1
                          ? 'var(--chart-secondary)'
                          : 'var(--chart-tertiary)',
                  }}
                  title={`${m.name} (${m.role})`}
                >
                  {getInitials(m.name)}
                </span>
              ))}
              <span className="flex h-7 items-center justify-center rounded-full border-2 border-[var(--bg-surface)] bg-[var(--pill-active-ink)] dark:bg-[var(--accent)] px-1.5 text-[10px] font-bold text-white dark:text-[var(--accent-fg)] tabular-nums">
                +{Math.max(1, latestManpowerTotal - 3)}
              </span>
            </div>
          </div>

          {/* 3 Velora Pastel Category Micro-Cards */}
          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('tbm')}
              className="rounded-2xl bg-[var(--tint-lavender)] p-3 text-left transition-transform hover:-translate-y-0.5 cursor-pointer"
            >
              <div className="flex items-center justify-between text-[var(--tint-lavender-ink)]">
                <span className="text-[11px] font-semibold">TBM / Audit</span>
                <Users className="h-3.5 w-3.5 opacity-80" />
              </div>
              <span className="mt-2 block font-heading text-[22px] font-bold text-[var(--ink-primary)] leading-none tabular-nums">
                {scopedTbm.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('manpower')}
              className="rounded-2xl bg-[var(--tint-mint)] p-3 text-left transition-transform hover:-translate-y-0.5 cursor-pointer"
            >
              <div className="flex items-center justify-between text-[var(--tint-mint-ink)]">
                <span className="text-[11px] font-semibold">Man Power</span>
                <HardHat className="h-3.5 w-3.5 opacity-80" />
              </div>
              <span className="mt-2 block font-heading text-[22px] font-bold text-[var(--ink-primary)] leading-none tabular-nums">
                {latestManpowerTotal}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('izin')}
              className="rounded-2xl bg-[var(--tint-peach)] p-3 text-left transition-transform hover:-translate-y-0.5 cursor-pointer"
            >
              <div className="flex items-center justify-between text-[var(--tint-peach-ink)]">
                <span className="text-[11px] font-semibold">Izin Kerja</span>
                <ShieldCheck className="h-3.5 w-3.5 opacity-80" />
              </div>
              <span className="mt-2 block font-heading text-[22px] font-bold text-[var(--ink-primary)] leading-none tabular-nums">
                {activePermits.length}
              </span>
            </button>
          </div>

          {/* 2 Nested Officer / Task Status Cards */}
          <div className="space-y-2">
            {crewMembers.slice(0, 2).map((member, idx) => (
              <div
                key={member.name}
                className="flex items-center justify-between gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/55 px-3 py-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                    style={{
                      backgroundColor:
                        idx === 0 ? 'var(--chart-primary)' : 'var(--chart-secondary)',
                    }}
                  >
                    {getInitials(member.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-semibold text-[var(--ink-primary)] truncate">
                      {member.name}
                    </p>
                    <p className="text-[11px] text-[var(--ink-muted)] truncate">
                      {member.role}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                      member.ok
                        ? 'bg-[var(--status-ok-bg)] text-[var(--status-ok)]'
                        : 'bg-[var(--status-warn-bg)] text-[var(--status-warn)]'
                    }`}
                  >
                    {member.tag}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate(idx === 0 ? 'harian' : 'kepatuhan')}
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--accent)] cursor-pointer"
                    title="Lihat Modul"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Panel>

        {/* Card F (4 cols): Arus Inspeksi vs Penyelesaian - Paired Capsule Bars */}
        <Panel className="velora-bento-card md:col-span-2 lg:col-span-4 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--accent)]">
                <TrendingUp className="h-4.5 w-4.5" />
              </span>
              <div>
                <h2 className="font-heading text-[15.5px] font-semibold text-[var(--ink-primary)]">
                  {flowMode === 'arus'
                    ? 'Arus Inspeksi & Tindak'
                    : flowMode === 'piramida'
                      ? 'Piramida Insiden Bird'
                      : 'Hotspot Area K3'}
                </h2>
                <p className="text-[12px] text-[var(--ink-muted)]">
                  {flowMode === 'arus'
                    ? 'Inspeksi proaktif vs temuan selesai'
                    : flowMode === 'piramida'
                      ? 'Rasio bahaya ke insiden'
                      : 'Area dengan temuan terbuka terbanyak'}
                </p>
              </div>
            </div>

            <div className="inline-flex items-center rounded-full bg-[var(--bg-subtle)] p-0.5 border border-[var(--border-subtle)]">
              {(
                [
                  { id: 'arus', label: 'Arus' },
                  { id: 'piramida', label: 'Bird' },
                  { id: 'hotspot', label: 'Area' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setFlowMode(m.id)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                    flowMode === m.id
                      ? 'bg-[var(--pill-active-ink)] dark:bg-[var(--accent)] text-white dark:text-[var(--accent-fg)]'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {flowMode === 'arus' ? (
            <motion.div
              key="flow-arus"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.14 }}
            >
              <VeloraPairedBarsChart
                data={pairedBuckets}
                leftLabel="Patroli & Inspeksi"
                rightLabel="Temuan Close"
                animationKey={`${effectiveArea}-arus`}
              />
            </motion.div>
          ) : flowMode === 'piramida' ? (
            <motion.div
              key="flow-bird"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.14 }}
              className="space-y-3 py-2"
            >
              {birdPyramid.map((tier) => (
                <div key={tier.label} className="space-y-1">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-medium text-[var(--ink-secondary)]">
                      {tier.label}
                    </span>
                    <span className="font-heading font-bold text-[var(--ink-primary)] tabular-nums">
                      {tier.count}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.max(4, tier.pct)}%`,
                        backgroundColor: tier.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </motion.div>
          ) : (
            <motion.div
              key="flow-hotspot"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.14 }}
              className="space-y-2.5 py-1"
            >
              {areaHotspots.length === 0 ? (
                <p className="py-8 text-center text-[12.5px] text-[var(--ink-muted)]">
                  Belum ada hotspot temuan terbuka.
                </p>
              ) : (
                areaHotspots.map((h) => (
                  <button
                    key={h.area}
                    type="button"
                    onClick={() => setSelectedArea(h.area)}
                    className="flex w-full items-center justify-between gap-2 rounded-2xl bg-[var(--bg-subtle)]/70 hover:bg-[var(--bg-subtle)] px-3 py-2 text-left transition-colors cursor-pointer"
                  >
                    <span className="truncate text-[12.5px] font-medium text-[var(--ink-primary)]">
                      {h.area}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {h.crit > 0 && (
                        <span className="rounded-full bg-[var(--status-danger-bg)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--status-danger)] tabular-nums">
                          {h.crit} kritis
                        </span>
                      )}
                      <span className="rounded-full bg-[var(--bg-surface)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--ink-secondary)] tabular-nums">
                        {h.open} open
                      </span>
                    </div>
                  </button>
                ))
              )}
            </motion.div>
          )}
        </Panel>
      </section>

      {/* ===================================================================== */}
      {/* BAND 4: SCROLL-TRIGGER OPERATIONAL DETAIL & GOVERNANCE ROW            */}
      {/* ===================================================================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Daily Patrol 14-Hari + Matriks IBPR 5x5 */}
        <div className="velora-scroll-card lg:col-span-5 space-y-5">
          <Panel>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="font-heading text-[15.5px] font-semibold text-[var(--ink-primary)]">
                  Matriks Patroli Harian (14 Hari)
                </h3>
                <p className="text-[12px] text-[var(--ink-muted)]">
                  {dailyDoneToday
                    ? 'Patroli hari ini sudah tervalidasi'
                    : 'Patroli harian hari ini belum dicatat'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('harian')}
                className="rounded-full bg-[var(--accent-soft)] hover:bg-[var(--accent)] hover:text-white px-3 py-1 text-[11.5px] font-semibold text-[var(--accent-strong)] transition-colors cursor-pointer"
              >
                Patroli ({DAILY_GROUPS.length} gr)
              </button>
            </div>

            <div className="grid grid-cols-7 gap-2">
              {last14Days.map((day) => {
                const bgClass = !day.hasRecord
                  ? 'bg-[var(--bg-subtle)] text-[var(--ink-muted)] border-[var(--border-subtle)]'
                  : (day.score ?? 100) >= 85
                    ? 'bg-[var(--tint-mint)] text-[var(--tint-mint-ink)] border-[var(--accent-border)]'
                    : 'bg-[var(--status-warn-bg)] text-[var(--status-warn)] border-[var(--status-warn)]/30';
                return (
                  <button
                    key={day.iso}
                    type="button"
                    onClick={() => onNavigate('harian')}
                    title={`${formatDateId(day.iso)}: ${day.hasRecord ? `Skor ${day.score ?? 100}%` : 'Belum tercatat'}`}
                    className={`flex flex-col items-center justify-center rounded-xl border py-2 text-center transition-transform hover:scale-105 cursor-pointer ${bgClass}`}
                  >
                    <span className="text-[9.5px] font-semibold uppercase opacity-75">
                      {day.weekday}
                    </span>
                    <span className="font-heading text-[13px] font-bold tabular-nums">
                      {day.dayNum}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3">
              <div className="text-[12px] text-[var(--ink-secondary)]">
                TBM hari ini:{' '}
                <strong className="text-[var(--ink-primary)]">
                  {tbmToday.length} sesi
                </strong>{' '}
                · Program berjalan:{' '}
                <strong className="text-[var(--ink-primary)]">
                  {programStats.active}/{programStats.total}
                </strong>
              </div>
              <K3SealButton
                label="Tahan Verifikasi Patroli"
                duration={550}
                onSeal={() => onNavigate('harian')}
              />
            </div>
          </Panel>

          <Panel>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="font-heading text-[15.5px] font-semibold text-[var(--ink-primary)]">
                  Matriks Risiko IBPR (5×{SEV_LEVELS.length})
                </h3>
                <p className="text-[12px] text-[var(--ink-muted)]">
                  {scopedIbpr.length} identifikasi bahaya aktif
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('ibpr')}
                className="text-[12px] font-semibold text-[var(--accent)] hover:underline cursor-pointer"
              >
                Kelola IBPR →
              </button>
            </div>
            <RiskMatrixGrid
              compact
              counts={ibprMatrixCounts}
              onSelectCell={() => onNavigate('ibpr')}
            />
          </Panel>
        </div>

        {/* Right: Radar Tenggat + Temuan Terbaru + Log Aktivitas */}
        <div className="velora-scroll-card lg:col-span-7 space-y-5">
          {/* Tabel Temuan Terbaru */}
          <Panel>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="font-heading text-[15.5px] font-semibold text-[var(--ink-primary)]">
                  Temuan K3 Terbaru
                </h3>
                <p className="text-[12px] text-[var(--ink-muted)]">
                  Monitoring tindak lanjut lintas area kerja
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1 rounded-full bg-[var(--bg-subtle)] p-1 border border-[var(--border-subtle)]">
                {(['Semua', 'Open', 'Proses', 'Close'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setRecentFilter(st)}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                      recentFilter === st
                        ? 'bg-[var(--pill-active-ink)] dark:bg-[var(--accent)] text-white dark:text-[var(--accent-fg)]'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {recentFindings.length === 0 ? (
              <EmptyState
                icon={CheckCircle2}
                title="Belum ada temuan pada filter ini"
                description="Semua temuan aman atau ubah filter status di atas."
              />
            ) : (
              <div className="space-y-2">
                {recentFindings.map((f) => {
                  const days =
                    f.status !== 'Close' && f.deadline
                      ? daysUntil(f.deadline)
                      : null;
                  return (
                    <div
                      key={f.id}
                      onClick={() => onNavigate('temuan')}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 hover:bg-[var(--bg-subtle)] px-3.5 py-2.5 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-[13px] font-semibold text-[var(--ink-primary)] truncate">
                          {f.desc}
                        </p>
                        <p className="text-[11.5px] text-[var(--ink-muted)] truncate">
                          {f.location || 'Umum'} · PIC {f.pic || 'HSE'} ·{' '}
                          {formatDateId(f.date)}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <RiskBadge category={f.cat} />
                        <StatusPill
                          label={f.status}
                          tone={
                            f.status === 'Close'
                              ? 'ok'
                              : f.status === 'Proses'
                                ? 'warn'
                                : 'danger'
                          }
                        />
                        {days !== null && <DueCountdownBadge days={days} />}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Panel>

          {/* Bottom Split: Radar Tenggat + PER.03 & Aktivitas */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Panel>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Clock3 className="h-4 w-4 text-[#E8965A]" />
                  <h3 className="font-heading text-[15px] font-semibold text-[var(--ink-primary)]">
                    Radar Tenggat
                  </h3>
                </div>
                <span className="rounded-full bg-[var(--tint-peach)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--tint-peach-ink)] tabular-nums">
                  {upcomingRadar.length} item
                </span>
              </div>

              {upcomingRadar.length === 0 ? (
                <p className="py-6 text-center text-[12px] text-[var(--ink-muted)]">
                  Tidak ada tenggat mendesak dalam 45 hari ke depan.
                </p>
              ) : (
                <div className="space-y-2">
                  {upcomingRadar.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onNavigate(item.module)}
                      className="flex w-full items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 hover:bg-[var(--bg-subtle)] px-3 py-2 text-left transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-semibold text-[var(--ink-primary)] truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-[var(--ink-muted)] truncate">
                          {item.subtitle}
                        </p>
                      </div>
                      <DueCountdownBadge days={item.days} />
                    </button>
                  ))}
                </div>
              )}
            </Panel>

            <Panel className="flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-heading text-[15px] font-semibold text-[var(--ink-primary)]">
                    Statistik PER.03 &amp; Log
                  </h3>
                  <button
                    type="button"
                    onClick={() => onNavigate('analitik')}
                    className="text-[11.5px] font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    Analitik →
                  </button>
                </div>

                {/* PER.03 Compact Metrics */}
                <div className="grid grid-cols-3 gap-2 mb-3">
                  <div className="rounded-xl bg-[var(--tint-mint)] p-2.5">
                    <span className="block text-[10.5px] font-semibold text-[var(--tint-mint-ink)]">
                      FR {currentYear}
                    </span>
                    <span className="font-heading text-[15px] font-bold text-[var(--ink-primary)] tabular-nums">
                      {formatNumberId(yearStats.fr, 2)}
                    </span>
                  </div>
                  <div className="rounded-xl bg-[var(--tint-lavender)] p-2.5">
                    <span className="block text-[10.5px] font-semibold text-[var(--tint-lavender-ink)]">
                      SR {currentYear}
                    </span>
                    <span className="font-heading text-[15px] font-bold text-[var(--ink-primary)] tabular-nums">
                      {formatNumberId(yearStats.sr, 2)}
                    </span>
                  </div>
                  <div className="rounded-xl bg-[var(--tint-peach)] p-2.5">
                    <span className="block text-[10.5px] font-semibold text-[var(--tint-peach-ink)]">
                      Insiden
                    </span>
                    <span className="font-heading text-[15px] font-bold text-[var(--ink-primary)] tabular-nums">
                      {yearStats.incCount}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                {activityFeed.slice(0, 3).map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => onNavigate(ev.module)}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                  >
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{
                        backgroundColor:
                          ev.tone === 'danger'
                            ? 'var(--status-danger)'
                            : ev.tone === 'peach'
                              ? 'var(--chart-tertiary)'
                              : ev.tone === 'lavender'
                                ? 'var(--chart-secondary)'
                                : 'var(--chart-primary)',
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[12px] font-medium text-[var(--ink-primary)] truncate">
                        {ev.title}
                      </p>
                      <p className="text-[10.5px] text-[var(--ink-muted)] truncate">
                        {ev.sub}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </Panel>
          </div>
        </div>
      </section>
    </div>
  );
}
