'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Building2,
  CalendarCheck2,
  CalendarClock,
  Check,
  ClipboardCheck,
  ClipboardCopy,
  FileKey2,
  Filter,
  Flame,
  Grid3X3,
  HardHat,
  ListChecks,
  MapPin,
  Megaphone,
  Minus,
  Plus,
  RotateCcw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Triangle,
  TrendingDown,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  computeK3Score,
  dailyScore,
  dailyStreak,
  daysUntil,
  formatDateId,
  formatNumberId,
  statsForYear,
  todayIso,
} from '@/lib/hse/calculations';
import { INDUSTRY_PROFILES } from '@/lib/hse/constants';
import { buildShiftDigestText, getActiveShiftName } from '@/lib/hse/shift-handover';
import { useHse } from '@/lib/store/hse-store';
import { cn, useIsMounted } from '@/lib/utils';
import { AnimatedNumber } from '@/components/ui/animated-number';
import { BlurFade } from '@/components/ui/blur-fade';
import { BorderBeam } from '@/components/ui/border-beam';
import { RiskMatrixGrid } from '@/components/hse/risk-matrix-grid';
import SpotlightCard from '@/components/react-bits/SpotlightCard/SpotlightCard';
import {
  Button,
  DueCountdownBadge,
  EmptyState,
  Panel,
  PanelHeader,
  RiskBadge,
  StatusPill,
  UrgencyBar,
} from '@/components/ui/primitives';
import type { FindingStatus, ModuleSlug, RiskCategory } from '@/types/hse';

const MONTHS_SHORT = [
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

function MiniSparkBars({
  values,
  color,
}: {
  values: number[];
  color: string;
}) {
  const max = Math.max(1, ...values);
  return (
    <div
      className="mt-3 flex h-5 items-end gap-1"
      aria-hidden="true"
    >
      {values.map((v, i) => {
        const hPct = Math.max(14, Math.round((v / max) * 100));
        return (
          <motion.span
            key={i}
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{
              delay: 0.12 + i * 0.02,
              duration: 0.35,
              ease: [0.23, 1, 0.32, 1],
            }}
            style={{
              height: `${hPct}%`,
              backgroundColor: color,
              opacity: i === values.length - 1 ? 1 : v > 0 ? 0.42 : 0.16,
              transformOrigin: 'bottom',
            }}
            className="flex-1 rounded-full"
          />
        );
      })}
    </div>
  );
}

function LiveClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const time = now
    .toLocaleTimeString('id-ID', { hour12: false })
    .replace(/\./g, ':');
  return (
    <div className="text-right">
      <div className="font-mono text-sm font-bold tabular-nums text-[var(--hero-fg)]">
        {time}
      </div>
      <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--hero-dim)]">
        {formatDateId(todayIso())}
      </div>
    </div>
  );
}

function DeltaChip({
  delta,
  neutral = false,
}: {
  delta: number;
  neutral?: boolean;
}) {
  if (delta === 0)
    return (
      <span className="inline-flex items-center gap-1 font-mono text-[10.5px] font-semibold text-[var(--text-muted)]">
        <Minus className="h-3 w-3" />0 vs bln lalu
      </span>
    );
  const up = delta > 0;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 font-mono text-[10.5px] font-semibold',
        neutral
          ? 'text-[var(--text-muted)]'
          : up
            ? 'text-[var(--status-ok)]'
            : 'text-[var(--status-warn)]'
      )}
    >
      <Icon className="h-3 w-3" />
      {up ? '+' : ''}
      {delta} vs bln lalu
    </span>
  );
}

export function DashboardView({
  onNavigate,
  onOpenHandover,
}: {
  onNavigate: (slug: ModuleSlug) => void;
  onOpenHandover?: () => void;
}) {
  const { db, user, theme } = useHse();
  const mounted = useIsMounted();
  const [selectedArea, setSelectedArea] = useState<string>('Semua Area');
  const [chartTab, setChartTab] = useState<'ops' | 'incidents' | 'pyramid' | 'matrix' | 'areas'>('ops');
  const [hoveredTier, setHoveredTier] = useState<number | null>(null);
  const [hoveredDay, setHoveredDay] = useState<{ date: string; label: string; score: number | null } | null>(null);
  const [hoveredDonut, setHoveredDonut] = useState<string | null>(null);
  const [findingTabStatus, setFindingTabStatus] = useState<'Semua' | FindingStatus>('Semua');
  const [findingTabRisk, setFindingTabRisk] = useState<RiskCategory | null>(null);
  const [hiddenSeries, setHiddenSeries] = useState<string[]>([]);
  const [simResolved, setSimResolved] = useState<string[]>([]);
  const [digestCopied, setDigestCopied] = useState(false);

  const activeSector = useMemo(() => {
    const id = db.customOptions?.['__k3_industry_profile__']?.[0];
    return INDUSTRY_PROFILES.find((p) => p.id === id) || INDUSTRY_PROFILES[0];
  }, [db.customOptions]);

  const handleCopyDigest = async () => {
    const text = buildShiftDigestText(
      db,
      `Shift ${getActiveShiftName()}`,
      user?.name
    );
    try {
      await navigator.clipboard.writeText(text);
      setDigestCopied(true);
      toast.success('Ringkasan shift K3 disalin — siap tempel ke WhatsApp');
      setTimeout(() => setDigestCopied(false), 2200);
    } catch {
      toast.error('Tidak dapat mengakses clipboard browser');
    }
  };
  const toggleSeries = (key: string) =>
    setHiddenSeries((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  const toggleSimPenalty = (label: string) =>
    setSimResolved((prev) =>
      prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label]
    );

  const currentYear = new Date().getFullYear();
  const today = todayIso();
  const monthPrefix = today.slice(0, 7);

  const availableAreas = useMemo(() => {
    const set = new Set<string>();
    const add = (val?: string) => {
      const clean = (val || '').trim();
      if (clean) set.add(clean);
    };
    db.findings.forEach((f) => add(f.location));
    db.inspections.forEach((i) => add(i.area));
    db.daily.forEach((d) => add(d.area));
    db.apar.forEach((a) => add(a.lokasi));
    db.permits.forEach((p) => add(p.lokasi));
    db.ibpr.forEach((r) => add(r.area));
    db.tbm.forEach((t) => add(t.area));
    db.incidents.forEach((x) => add(x.loc));
    return ['Semua Area', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [db]);

  const activeArea = availableAreas.includes(selectedArea) ? selectedArea : 'Semua Area';
  const isAreaFiltered = activeArea !== 'Semua Area';

  const scopedFindings = useMemo(
    () =>
      isAreaFiltered
        ? db.findings.filter((f) => (f.location || '').trim() === activeArea)
        : db.findings,
    [db.findings, activeArea, isAreaFiltered]
  );
  const scopedInspections = useMemo(
    () =>
      isAreaFiltered
        ? db.inspections.filter((i) => (i.area || '').trim() === activeArea)
        : db.inspections,
    [db.inspections, activeArea, isAreaFiltered]
  );
  const scopedDaily = useMemo(
    () =>
      isAreaFiltered
        ? db.daily.filter((d) => (d.area || '').trim() === activeArea)
        : db.daily,
    [db.daily, activeArea, isAreaFiltered]
  );
  const scopedApar = useMemo(
    () =>
      isAreaFiltered
        ? db.apar.filter((a) => (a.lokasi || '').trim() === activeArea)
        : db.apar,
    [db.apar, activeArea, isAreaFiltered]
  );
  const scopedPermits = useMemo(
    () =>
      isAreaFiltered
        ? db.permits.filter((p) => (p.lokasi || '').trim() === activeArea)
        : db.permits,
    [db.permits, activeArea, isAreaFiltered]
  );
  const scopedIncidents = useMemo(
    () =>
      isAreaFiltered
        ? db.incidents.filter((i) => (i.loc || '').trim() === activeArea)
        : db.incidents,
    [db.incidents, activeArea, isAreaFiltered]
  );
  const scopedIbpr = useMemo(
    () =>
      isAreaFiltered
        ? db.ibpr.filter((r) => (r.area || '').trim() === activeArea)
        : db.ibpr,
    [db.ibpr, activeArea, isAreaFiltered]
  );
  const scopedTbm = useMemo(
    () =>
      isAreaFiltered
        ? db.tbm.filter((t) => (t.area || '').trim() === activeArea)
        : db.tbm,
    [db.tbm, activeArea, isAreaFiltered]
  );

  const yearStats = useMemo(
    () => statsForYear(db, currentYear),
    [db, currentYear]
  );
  const scoreData = useMemo(() => computeK3Score(db), [db]);
  const streak = useMemo(() => dailyStreak(db), [db]);
  const penaltyTarget = (label: string): ModuleSlug =>
    label.startsWith('Temuan')
      ? 'temuan'
      : label.startsWith('Kepatuhan')
        ? 'kepatuhan'
        : label.startsWith('APAR')
          ? 'apar'
          : 'harian';

  const openFindings = useMemo(
    () => scopedFindings.filter((f) => f.status !== 'Close'),
    [scopedFindings]
  );
  const overdueFindings = useMemo(
    () => openFindings.filter((f) => f.deadline && f.deadline < today),
    [openFindings, today]
  );
  const criticalActive = useMemo(
    () =>
      openFindings.filter((f) => f.cat === 'Ekstrim' || f.cat === 'Tinggi').length,
    [openFindings]
  );
  const closeRate = useMemo(() => {
    if (scopedFindings.length === 0) return 100;
    const closed = scopedFindings.filter((f) => f.status === 'Close').length;
    return Math.round((closed / scopedFindings.length) * 100);
  }, [scopedFindings]);

  const inspThisMonth = useMemo(
    () => scopedInspections.filter((i) => (i.date || '').startsWith(monthPrefix)).length,
    [scopedInspections, monthPrefix]
  );

  const prevMonthPrefix = useMemo(() => {
    const [y, m] = monthPrefix.split('-').map(Number);
    const d = new Date(y, m - 2, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }, [monthPrefix]);
  const inspLastMonth = useMemo(
    () =>
      scopedInspections.filter((i) => (i.date || '').startsWith(prevMonthPrefix)).length +
      scopedDaily.filter((d) => (d.date || '').startsWith(prevMonthPrefix)).length,
    [scopedInspections, scopedDaily, prevMonthPrefix]
  );
  const findingsThisMonth = useMemo(
    () => scopedFindings.filter((f) => (f.date || '').startsWith(monthPrefix)).length,
    [scopedFindings, monthPrefix]
  );
  const findingsLastMonth = useMemo(
    () => scopedFindings.filter((f) => (f.date || '').startsWith(prevMonthPrefix)).length,
    [scopedFindings, prevMonthPrefix]
  );
  const tbmToday = useMemo(
    () => scopedTbm.filter((t) => t.date === today).length,
    [scopedTbm, today]
  );
  const aparExpired = useMemo(
    () => scopedApar.filter((a) => a.exp && a.exp < today).length,
    [scopedApar, today]
  );

  const dailyDoneToday = useMemo(
    () => db.daily.some((r) => r.date === today),
    [db.daily, today]
  );

  const inspSparkline = useMemo(
    () =>
      MONTHS_SHORT.map((_, idx) => {
        const ym = `${currentYear}-${String(idx + 1).padStart(2, '0')}`;
        return (
          scopedInspections.filter((i) => (i.date || '').startsWith(ym)).length +
          scopedDaily.filter((d) => (d.date || '').startsWith(ym)).length
        );
      }),
    [scopedInspections, scopedDaily, currentYear]
  );

  const findingsSparkline = useMemo(
    () =>
      MONTHS_SHORT.map((_, idx) => {
        const ym = `${currentYear}-${String(idx + 1).padStart(2, '0')}`;
        return scopedFindings.filter((f) => (f.date || '').startsWith(ym)).length;
      }),
    [scopedFindings, currentYear]
  );

  const safeWorkdays = useMemo(() => {
    const accDates = scopedIncidents
      .filter((i) => (i.jenis || 'Kecelakaan Kerja') === 'Kecelakaan Kerja')
      .map((i) => i.date)
      .filter(Boolean)
      .sort();
    if (accDates.length === 0) return null;
    const last = new Date(`${accDates[accDates.length - 1]}T00:00:00`).getTime();
    const now = new Date(`${today}T00:00:00`).getTime();
    return Math.max(0, Math.floor((now - last) / 86400000));
  }, [scopedIncidents, today]);

  const latestManpower = useMemo(() => {
    if (db.manpower.length === 0) return null;
    const dates = db.manpower.map((m) => m.date).filter(Boolean).sort();
    const latestDate = dates[dates.length - 1];
    const total = db.manpower
      .filter((m) => m.date === latestDate)
      .reduce((acc, m) => acc + (Number(m.hadir) || 0), 0);
    return { total, date: latestDate };
  }, [db.manpower]);

  const opsChartData = useMemo(() => {
    return MONTHS_SHORT.map((m, idx) => {
      const ym = `${currentYear}-${String(idx + 1).padStart(2, '0')}`;
      const inspeksi =
        scopedInspections.filter((i) => (i.date || '').startsWith(ym)).length +
        scopedDaily.filter((d) => (d.date || '').startsWith(ym)).length;
      const temuan = scopedFindings.filter((f) => (f.date || '').startsWith(ym)).length;
      const tbm = scopedTbm.filter((t) => (t.date || '').startsWith(ym)).length;
      return {
        month: m,
        inspeksi,
        temuan,
        tbm,
      };
    });
  }, [scopedInspections, scopedDaily, scopedFindings, scopedTbm, currentYear]);

  const monthlyChartData = useMemo(() => {
    return MONTHS_SHORT.map((m, idx) => {
      const ym = `${currentYear}-${String(idx + 1).padStart(2, '0')}`;
      const insiden = scopedIncidents.filter(
        (i) =>
          (i.date || '').startsWith(ym) &&
          (i.jenis || 'Kecelakaan Kerja') === 'Kecelakaan Kerja'
      ).length;
      const nearMiss = scopedIncidents.filter(
        (i) => (i.date || '').startsWith(ym) && i.jenis === 'Near Miss'
      ).length;
      const unsafe = scopedIncidents.filter(
        (i) =>
          (i.date || '').startsWith(ym) &&
          (i.jenis === 'Kondisi Tidak Aman' || i.jenis === 'Tindakan Tidak Aman')
      ).length;
      return {
        month: m,
        insiden,
        nearMiss,
        total: insiden + nearMiss + unsafe,
      };
    });
  }, [scopedIncidents, currentYear]);

  const hasMonthlyData = monthlyChartData.some((d) => d.total > 0);

  const pyramidTiers = useMemo(() => {
    const severe = scopedIncidents.filter(
      (i) =>
        (i.jenis || 'Kecelakaan Kerja') === 'Kecelakaan Kerja' &&
        (i.lti || i.cat === 'Berat' || i.cat === 'Fatal')
    ).length;
    const minor = scopedIncidents.filter(
      (i) =>
        (i.jenis || 'Kecelakaan Kerja') === 'Kecelakaan Kerja' &&
        !(i.lti || i.cat === 'Berat' || i.cat === 'Fatal')
    ).length;
    const nearMiss = scopedIncidents.filter((i) => i.jenis === 'Near Miss').length;
    const unsafeEvents =
      scopedIncidents.filter(
        (i) => i.jenis === 'Kondisi Tidak Aman' || i.jenis === 'Tindakan Tidak Aman'
      ).length + scopedFindings.length;

    return [
      {
        tier: 1,
        label: 'LTI / Cedera Berat',
        benchmark: 'Rasio Bird: 1',
        count: severe,
        desc: 'Kecelakaan kerja berakibat hari hilang (LTI), cacat, atau fatal.',
        color: '#ef4444',
        target: 'kecelakaan' as ModuleSlug,
      },
      {
        tier: 2,
        label: 'Cedera Ringan / P3K',
        benchmark: 'Rasio Bird: 10',
        count: minor,
        desc: 'Penanganan medis / P3K tanpa hari kerja hilang.',
        color: '#f97316',
        target: 'kecelakaan' as ModuleSlug,
      },
      {
        tier: 3,
        label: 'Near Miss (Hampir Celaka)',
        benchmark: 'Rasio Bird: 30',
        count: nearMiss,
        desc: 'Insiden berpotensi cedera atau kerusakan yang berhasil terhindar.',
        color: '#eab308',
        target: 'kecelakaan' as ModuleSlug,
      },
      {
        tier: 4,
        label: 'Unsafe Act / Condition & Temuan',
        benchmark: 'Rasio Bird: 600',
        count: unsafeEvents,
        desc: 'Akar masalah proaktif: perilaku & kondisi tidak aman serta temuan K3.',
        color: '#3b82f6',
        target: 'temuan' as ModuleSlug,
      },
    ];
  }, [scopedIncidents, scopedFindings]);

  const ibprMatrixCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    scopedIbpr.forEach((r) => {
      const k = `${r.frekuensi}::${r.keparahan}`;
      counts[k] = (counts[k] || 0) + 1;
    });
    return counts;
  }, [scopedIbpr]);

  const findingDonutData = useMemo(
    () => [
      {
        name: 'Open',
        value: scopedFindings.filter((f) => f.status === 'Open').length,
        color: '#f43f5e',
      },
      {
        name: 'Proses',
        value: scopedFindings.filter((f) => f.status === 'Proses').length,
        color: '#fbbf24',
      },
      {
        name: 'Close',
        value: scopedFindings.filter((f) => f.status === 'Close').length,
        color: '#3b82f6',
      },
    ],
    [scopedFindings]
  );

  const riskDist = useMemo(() => {
    const total = Math.max(1, scopedFindings.length);
    return (['Ekstrim', 'Tinggi', 'Sedang', 'Rendah'] as const).map((cat) => {
      const count = scopedFindings.filter((f) => f.cat === cat).length;
      return {
        cat,
        count,
        pct: Math.round((count / total) * 100),
      };
    });
  }, [scopedFindings]);

  const alerts = useMemo(() => {
    const list: Array<{
      label: string;
      count: string | number;
      tone: 'danger' | 'warn';
      target: ModuleSlug;
    }> = [];

    if (!dailyDoneToday) {
      list.push({
        count: '!',
        label: 'Inspeksi harian hari ini belum dilakukan',
        tone: 'warn',
        target: 'harian',
      });
    }
    if (overdueFindings.length > 0) {
      list.push({
        count: overdueFindings.length,
        label: 'Temuan lewat tenggat',
        tone: 'danger',
        target: 'temuan',
      });
    }
    const compOver = db.compliance.filter(
      (c) => c.status === 'Terjadwal' && c.due && c.due < today
    ).length;
    if (compOver > 0) {
      list.push({
        count: compOver,
        label: 'Kepatuhan lewat jadwal',
        tone: 'danger',
        target: 'kepatuhan',
      });
    }
    const aparExp = db.apar.filter((a) => a.exp && a.exp < today).length;
    if (aparExp > 0) {
      list.push({
        count: aparExp,
        label: 'APAR kedaluwarsa isi ulang',
        tone: 'danger',
        target: 'apar',
      });
    }
    const compSoon = db.compliance.filter((c) => {
      const d = daysUntil(c.due);
      return c.status === 'Terjadwal' && d !== null && d >= 0 && d <= 30;
    }).length;
    if (compSoon > 0) {
      list.push({
        count: compSoon,
        label: 'Kepatuhan jatuh tempo <=30 hari',
        tone: 'warn',
        target: 'kepatuhan',
      });
    }
    return list;
  }, [dailyDoneToday, overdueFindings.length, db.compliance, db.apar, today]);

  const upcomingRadar = useMemo(() => {
    const items: Array<{
      id: string;
      date: string;
      title: string;
      tag: string;
      target: ModuleSlug;
    }> = [];

    db.compliance
      .filter((c) => c.status === 'Terjadwal' && c.due)
      .forEach((c) =>
        items.push({
          id: `cp-${c.id}`,
          date: c.due,
          title: c.nama,
          tag: c.jenis,
          target: 'kepatuhan',
        })
      );

    scopedApar
      .filter((a) => a.exp)
      .forEach((a) =>
        items.push({
          id: `ap-${a.id}`,
          date: a.exp,
          title: `Isi ulang ${a.kode} (${a.lokasi})`,
          tag: 'APAR',
          target: 'apar',
        })
      );

    scopedPermits
      .filter((p) => p.status === 'Aktif' && p.expiry)
      .forEach((p) =>
        items.push({
          id: `pt-${p.id}`,
          date: p.expiry,
          title: `Izin ${p.no} — ${p.lokasi}`,
          tag: 'PTW',
          target: 'izin',
        })
      );

    return items.sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6);
  }, [db.compliance, scopedApar, scopedPermits]);

  const activityFeed = useMemo(() => {
    const feed: Array<{
      id: string;
      date: string;
      title: string;
      tone: string;
      target: ModuleSlug;
    }> = [];

    scopedInspections.forEach((i) =>
      feed.push({
        id: `in-${i.id}`,
        date: i.date,
        title: `Inspeksi ${i.type} — ${i.area}`,
        tone: 'bg-[var(--status-ok)]',
        target: 'inspeksi',
      })
    );
    scopedDaily.forEach((r) =>
      feed.push({
        id: `dy-${r.id}`,
        date: r.date,
        title: `Inspeksi harian shift ${r.shift} — ${r.area} (${dailyScore(r) ?? 100}%)`,
        tone: 'bg-[var(--status-ok)]',
        target: 'harian',
      })
    );
    scopedFindings.forEach((f) =>
      feed.push({
        id: `fd-${f.id}`,
        date: f.date,
        title: `Temuan (${f.cat}): ${f.desc}`,
        tone:
          f.cat === 'Ekstrim' || f.cat === 'Tinggi'
            ? 'bg-[var(--status-danger)]'
            : 'bg-[var(--status-warn)]',
        target: 'temuan',
      })
    );
    scopedIncidents.forEach((x) =>
      feed.push({
        id: `kc-${x.id}`,
        date: x.date,
        title: `${x.jenis}: ${x.victim}`,
        tone:
          x.jenis === 'Near Miss'
            ? 'bg-[var(--status-info)]'
            : 'bg-[var(--status-danger)]',
        target: 'kecelakaan',
      })
    );
    scopedPermits.forEach((p) =>
      feed.push({
        id: `pt-${p.id}`,
        date: p.date,
        title: `Izin kerja ${p.no} — ${p.lokasi}`,
        tone: 'bg-[var(--status-high)]',
        target: 'izin',
      })
    );
    scopedTbm.forEach((t) =>
      feed.push({
        id: `tb-${t.id}`,
        date: t.date,
        title: `Toolbox Meeting (${t.participants} peserta): ${t.topic}`,
        tone: 'bg-[var(--accent)]',
        target: 'tbm',
      })
    );

    return feed.sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 7);
  }, [scopedInspections, scopedDaily, scopedFindings, scopedIncidents, scopedPermits, scopedTbm]);

  const recentFindings = useMemo(
    () =>
      [...scopedFindings]
        .filter((f) => {
          if (findingTabStatus !== 'Semua' && f.status !== findingTabStatus) return false;
          if (findingTabRisk && f.cat !== findingTabRisk) return false;
          return true;
        })
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
        .slice(0, 6),
    [scopedFindings, findingTabStatus, findingTabRisk]
  );

  const last14Days = useMemo(() => {
    const base = new Date(`${today}T00:00:00`);
    const list: Array<{ date: string; label: string; score: number | null }> = [];
    for (let offset = 13; offset >= 0; offset--) {
      const d = new Date(base);
      d.setDate(base.getDate() - offset);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const recs = scopedDaily.filter((r) => r.date === iso);
      const avg =
        recs.length > 0
          ? Math.round(
              recs.reduce((acc, r) => acc + (dailyScore(r) ?? 100), 0) / recs.length
            )
          : null;
      list.push({ date: iso, label: formatDateId(iso), score: avg });
    }
    return list;
  }, [scopedDaily, today]);

  const complianceStats = useMemo(() => {
    const total = db.compliance.length;
    const done = db.compliance.filter((c) => c.status === 'Selesai').length;
    return {
      total,
      done,
      pct: total > 0 ? Math.round((done / total) * 100) : 100,
    };
  }, [db.compliance]);

  const programStats = useMemo(() => {
    const total = db.programs.length;
    const done = db.programs.filter((p) => p.status === 'Selesai').length;
    const active = db.programs.filter((p) => p.status === 'Berjalan').length;
    return {
      total,
      done,
      active,
      pct: total > 0 ? Math.round(((done + active * 0.5) / total) * 100) : 100,
    };
  }, [db.programs]);

  const apdTotalStock = useMemo(
    () => db.apd.reduce((s, a) => s + (Number(a.stock) || 0), 0),
    [db.apd]
  );

  const areaHotspots = useMemo(() => {
    const map = new Map<
      string,
      { area: string; open: number; closed: number; insp: number; apar: number }
    >();
    const touch = (areaName?: string) => {
      const clean = (areaName || '').trim();
      if (!clean) return null;
      let cur = map.get(clean);
      if (!cur) {
        cur = { area: clean, open: 0, closed: 0, insp: 0, apar: 0 };
        map.set(clean, cur);
      }
      return cur;
    };
    db.findings.forEach((f) => {
      const entry = touch(f.location);
      if (!entry) return;
      if (f.status === 'Close') entry.closed += 1;
      else entry.open += 1;
    });
    db.inspections.forEach((i) => {
      const entry = touch(i.area);
      if (entry) entry.insp += 1;
    });
    db.daily.forEach((d) => {
      const entry = touch(d.area);
      if (entry) entry.insp += 1;
    });
    db.apar.forEach((a) => {
      const entry = touch(a.lokasi);
      if (entry) entry.apar += 1;
    });
    return Array.from(map.values())
      .map((r) => ({ ...r, totalFindings: r.open + r.closed }))
      .sort((a, b) => b.open - a.open || b.totalFindings - a.totalFindings || b.insp - a.insp)
      .slice(0, 6);
  }, [db.findings, db.inspections, db.daily, db.apar]);

  const hour = new Date().getHours();
  const greeting =
    hour < 11
      ? 'Selamat pagi'
      : hour < 15
        ? 'Selamat siang'
        : hour < 19
          ? 'Selamat sore'
          : 'Selamat malam';

  const activeSimItems = simResolved.filter((l) =>
    scoreData.penalties.some((p) => p.label === l)
  );
  const simRestoredPts = scoreData.penalties
    .filter((p) => activeSimItems.includes(p.label))
    .reduce((sum, p) => sum + p.count * p.weight, 0);
  const effectiveScore = Math.min(100, scoreData.score + simRestoredPts);
  const effectiveGrade =
    effectiveScore >= 90
      ? 'Sangat Baik'
      : effectiveScore >= 75
        ? 'Baik'
        : effectiveScore >= 60
          ? 'Perlu Perhatian'
          : 'Kritis';
  const isSimulating = activeSimItems.length > 0;

  const scoreGrad: [string, string] =
    effectiveScore >= 90
      ? ['#93c5fd', '#2563eb']
      : effectiveScore >= 75
        ? ['#60a5fa', '#1d4ed8']
        : effectiveScore >= 60
          ? ['#fbbf24', '#d97706']
          : ['#fb7185', '#e11d48'];
  const circumference = 2 * Math.PI * 52;
  const dashOffset = circumference * (1 - effectiveScore / 100);
  const gearCircumference = 2 * Math.PI * 57;
  const gearTeeth = Array.from({ length: 12 }, (_, i) => {
    const coveredDeg = effectiveScore * 3.6;
    return Math.min(1, Math.max(0, (coveredDeg - i * 30) / 30));
  });

  const spotlightStyle = {
    '--spotlight-card-surface': 'var(--bg-surface)',
    '--spotlight-card-border': 'var(--border-default)',
    '--spotlight-card-shadow': 'none',
  } as React.CSSProperties;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Row 1: Unified Executive Command Cockpit + Live 12-Tooth K3 Readiness Instrument */}
      <BlurFade delay={0} direction="up">
        <section className="grid grid-cols-1 gap-3.5 lg:grid-cols-12 lg:items-stretch">
          {/* Left Hero Command Card */}
          <div className="k3-hero relative overflow-hidden rounded-2xl border border-[var(--accent-border)]/70 bg-[image:var(--hero-grad)] p-4 sm:p-6 shadow-[var(--shadow-card)] lg:col-span-8 flex flex-col justify-between">
            <BorderBeam
              size={115}
              duration={11}
              borderWidth={1.2}
              colorFrom={theme === 'light' ? '#93c5fd' : '#bfdbfe'}
              colorTo={theme === 'light' ? '#2563eb' : '#60a5fa'}
            />
            <span aria-hidden="true" className="k3-hero-orb pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[var(--accent)]/15 blur-3xl" />
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[var(--accent)] to-transparent opacity-70" />
            <span aria-hidden="true" className="k3-dot-matrix pointer-events-none absolute inset-0 opacity-20 [mask-image:radial-gradient(ellipse_50%_60%_at_90%_15%,black,transparent)]" />

            <div className="relative z-10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[var(--accent)]">
                    <span className="k3-breathe h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                    <span>Live Telemetry K3</span>
                  </span>

                  {/* Area Filter pill embedded directly into Hero Header */}
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)]/80 px-2.5 py-0.5 text-[11px] text-[var(--hero-fg)] backdrop-blur-sm">
                    <Filter className="h-3 w-3 text-[var(--accent)] shrink-0" />
                    <select
                      aria-label="Filter Area Kerja Dashboard"
                      value={activeArea}
                      onChange={(e) => setSelectedArea(e.target.value)}
                      className="cursor-pointer bg-transparent font-medium text-[var(--hero-fg)] outline-none max-w-[130px] sm:max-w-[180px] [&>option]:bg-[var(--bg-surface)] [&>option]:text-[var(--text-primary)]"
                    >
                      {availableAreas.map((area) => (
                        <option key={area} value={area}>
                          {area}
                        </option>
                      ))}
                    </select>
                    {isAreaFiltered && (
                      <button
                        type="button"
                        onClick={() => setSelectedArea('Semua Area')}
                        title="Reset filter area"
                        className="ml-0.5 inline-flex cursor-pointer items-center text-[var(--accent)] hover:underline"
                      >
                        <RotateCcw className="h-2.5 w-2.5" />
                      </button>
                    )}
                  </div>

                  {/* Active Universal Sector Profile Pill */}
                  <button
                    type="button"
                    onClick={() => onNavigate('pengaturan')}
                    title="Ganti profil sektor industri universal di Pengaturan"
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)]/75 px-2 sm:px-2.5 py-0.5 text-[10.5px] font-medium text-[var(--hero-dim)] hover:border-[var(--accent-border)] hover:text-[var(--hero-fg)] transition-colors cursor-pointer"
                  >
                    <Building2 className="h-3 w-3 text-[var(--accent)] shrink-0" />
                    <span className="max-w-[125px] sm:max-w-[160px] truncate">{activeSector.label}</span>
                  </button>
                </div>

                <LiveClock />
              </div>

              <h1 className="mt-3.5 font-display text-2xl font-bold tracking-[-0.02em] text-[var(--hero-fg)] sm:text-[34px] sm:leading-[1.12]">
                {greeting}, {user?.name}
              </h1>
              <p className="mt-1.5 max-w-2xl text-xs sm:text-sm text-[var(--hero-dim)] leading-relaxed">
                Ringkasan aktif: <strong className="text-[var(--hero-fg)]">{openFindings.length} temuan terbuka</strong> ({overdueFindings.length} melewati tenggat) ·{' '}
                <strong className="text-[var(--hero-fg)]">{scopedPermits.filter((p) => p.status === 'Aktif').length} Izin Kerja berjalan</strong> ·{' '}
                {aparExpired > 0 ? `${aparExpired} APAR perlu isi ulang.` : 'Seluruh APAR layak pakai.'}
              </p>
            </div>

            {/* Integrated Single-Line Action Bar (Swipeable horizontally on mobile) */}
            <div className="relative z-10 mt-4 pt-3.5 border-t border-[var(--border-subtle)]">
              <div className="k3-touch-pan-x flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
                <button
                  type="button"
                  onClick={() => onNavigate('temuan')}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[image:var(--btn-grad)] px-3 py-2 min-h-[36px] text-xs font-bold text-[var(--accent-fg)] shadow-sm k3-sheen transition-[filter,transform] hover:brightness-105 active:scale-[0.97]"
                >
                  <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                  <span>Catat Temuan</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('harian')}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)]/80 px-2.5 py-2 min-h-[36px] text-xs font-semibold text-[var(--hero-fg)] transition-colors hover:border-[var(--accent-border)] hover:bg-[var(--bg-surface)] active:scale-[0.97]"
                >
                  <ListChecks className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>Inspeksi Harian</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('tbm')}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)]/80 px-2.5 py-2 min-h-[36px] text-xs font-semibold text-[var(--hero-fg)] transition-colors hover:border-[var(--accent-border)] hover:bg-[var(--bg-surface)] active:scale-[0.97]"
                >
                  <Megaphone className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>TBM ({scopedTbm.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('izin')}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)]/80 px-2.5 py-2 min-h-[36px] text-xs font-semibold text-[var(--hero-fg)] transition-colors hover:border-[var(--accent-border)] hover:bg-[var(--bg-surface)] active:scale-[0.97]"
                >
                  <FileKey2 className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>Izin Kerja</span>
                </button>
                {onOpenHandover && (
                  <button
                    type="button"
                    onClick={onOpenHandover}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-2 min-h-[36px] text-xs font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent)]/20 active:scale-[0.97]"
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    <span>Handover</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleCopyDigest()}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)]/75 px-2.5 py-2 min-h-[36px] text-xs font-medium text-[var(--hero-dim)] transition-colors hover:text-[var(--hero-fg)] hover:border-[var(--border-strong)] active:scale-[0.97]"
                  title="Salin ringkasan K3 harian ke clipboard untuk laporan WhatsApp"
                >
                  {digestCopied ? (
                    <Check className="h-3.5 w-3.5 text-[var(--accent)]" />
                  ) : (
                    <ClipboardCopy className="h-3.5 w-3.5" />
                  )}
                  <span>{digestCopied ? 'Tersalin!' : 'Salin WA'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Hero Card: Precision 12-Tooth K3 Readiness Gauge & Interactive Penalty Simulator */}
          <div className="rounded-2xl border border-[var(--border-default)] bg-[image:var(--surface-grad)] p-4 sm:p-5 shadow-[var(--shadow-card)] lg:col-span-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Skor Kesiapan K3
                </div>
                <div className="mt-0.5 flex items-center gap-2 text-xs">
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 font-semibold',
                      dailyDoneToday ? 'text-[var(--status-ok)]' : 'text-[var(--status-warn)]'
                    )}
                  >
                    <span
                      className={cn(
                        'h-1.5 w-1.5 rounded-full',
                        dailyDoneToday ? 'bg-[var(--status-ok)]' : 'bg-[var(--status-warn)]'
                      )}
                    />
                    {dailyDoneToday ? 'Patrol OK' : 'Belum Patrol'}
                  </span>
                  <span className="text-[var(--border-strong)]">·</span>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    Streak {streak}h
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {isSimulating ? (
                  <button
                    type="button"
                    onClick={() => setSimResolved([])}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-1 font-mono text-[10px] font-semibold text-[var(--accent)] hover:brightness-110 cursor-pointer"
                  >
                    <RotateCcw className="h-2.5 w-2.5" />
                    <span>SIM +{simRestoredPts}</span>
                  </button>
                ) : (
                  <>
                    {scoreData.penalties.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setSimResolved(scoreData.penalties.map((p) => p.label))
                        }
                        title="Simulasikan pemulihan seluruh penalti menjadi skor 100"
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent-ink)] hover:brightness-105 cursor-pointer transition-colors"
                      >
                        <Sparkles className="h-2.5 w-2.5" />
                        <span>Sim All</span>
                      </button>
                    )}
                    <StatusPill label={effectiveGrade} tone={effectiveScore >= 90 ? 'ok' : effectiveScore >= 75 ? 'info' : effectiveScore >= 60 ? 'warn' : 'danger'} />
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-col min-[380px]:flex-row items-center gap-3.5 sm:gap-4">
              {/* Precision 12-Tooth Gear + Ring Dial */}
              <div className="relative h-28 w-28 sm:h-32 sm:w-32 shrink-0">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 144 144"
                  className="absolute inset-0 h-full w-full"
                >
                  {gearTeeth.map((frac, i) => (
                    <g key={i}>
                      <rect
                        x="68.5"
                        y="4"
                        width="7"
                        height="11"
                        rx="2"
                        transform={`rotate(${i * 30} 72 72)`}
                        fill="var(--bg-subtle)"
                      />
                      <rect
                        x="68.5"
                        y="4"
                        width="7"
                        height="11"
                        rx="2"
                        transform={`rotate(${i * 30} 72 72)`}
                        fill={theme === 'light' ? scoreGrad[1] : scoreGrad[0]}
                        fillOpacity={frac}
                        className="transition-[fill-opacity,fill] duration-700 ease-out"
                      />
                    </g>
                  ))}
                  <defs>
                    <linearGradient id="gradScoreGear" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor={scoreGrad[0]} />
                      <stop offset="100%" stopColor={scoreGrad[1]} />
                    </linearGradient>
                  </defs>
                  <circle
                    cx="72"
                    cy="72"
                    r="57"
                    fill="none"
                    stroke="var(--bg-subtle)"
                    strokeWidth="5"
                  />
                  <g transform="rotate(-90 72 72)">
                    <motion.circle
                      cx="72"
                      cy="72"
                      r="57"
                      fill="none"
                      stroke="url(#gradScoreGear)"
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeDasharray={gearCircumference}
                      initial={{ strokeDashoffset: gearCircumference }}
                      animate={{
                        strokeDashoffset:
                          gearCircumference * (1 - effectiveScore / 100),
                      }}
                      transition={{ duration: 0.9, ease: [0.23, 1, 0.32, 1] }}
                    />
                  </g>
                </svg>
                <svg viewBox="0 0 120 120" className="relative h-full w-full -rotate-90 p-3">
                  <defs>
                    <linearGradient id="gradScore" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor={scoreGrad[0]} />
                      <stop offset="100%" stopColor={scoreGrad[1]} />
                    </linearGradient>
                  </defs>
                  <circle
                    cx="60"
                    cy="60"
                    r="52"
                    fill="none"
                    stroke="var(--bg-subtle)"
                    strokeWidth="9"
                  />
                  <motion.circle
                    cx="60"
                    cy="60"
                    r="52"
                    fill="none"
                    stroke="url(#gradScore)"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    initial={{ strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset: dashOffset }}
                    transition={{ duration: 0.9, ease: [0.23, 1, 0.32, 1] }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-display text-3xl font-bold text-[var(--text-primary)] tabular-nums leading-none">
                    <AnimatedNumber value={effectiveScore} />
                  </span>
                  <span className="mt-0.5 font-mono text-[9px] uppercase tracking-wider text-[var(--text-muted)]">
                    / 100 PTS
                  </span>
                </div>
              </div>

              {/* Compact Interactive Penalty Recovery Controls */}
              <div className="min-w-0 flex-1 space-y-1.5">
                {scoreData.penalties.length > 0 ? (
                  <>
                    <div className="font-mono text-[9.5px] uppercase tracking-wider text-[var(--text-muted)]">
                      Simulasi Pemulihan (+{scoreData.penalties.reduce((a, p) => a + p.count * p.weight, 0)} pts)
                    </div>
                    <ul className="space-y-1 max-h-[112px] overflow-y-auto k3-scroll-contain pr-0.5">
                      {scoreData.penalties.map((p) => {
                        const pts = p.count * p.weight;
                        const simulated = activeSimItems.includes(p.label);
                        return (
                          <li key={p.label} className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => toggleSimPenalty(p.label)}
                              aria-pressed={simulated}
                              title={`Simulasi pulih +${pts} pts`}
                              className={cn(
                                'shrink-0 rounded-md border px-2 py-1 sm:px-1.5 sm:py-0.5 font-mono text-[10px] sm:text-[9.5px] font-semibold transition-colors cursor-pointer',
                                simulated
                                  ? 'border-[var(--status-ok)]/40 bg-[var(--status-ok-bg)] text-[var(--status-ok)]'
                                  : 'border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:border-[var(--accent-border)] hover:text-[var(--text-primary)]'
                              )}
                            >
                              {simulated ? `+${pts}` : 'Sim'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onNavigate(penaltyTarget(p.label))}
                              className="flex-1 min-w-0 truncate text-left text-[11px] text-[var(--text-secondary)] hover:text-[var(--accent-ink)] cursor-pointer"
                            >
                              <span className={simulated ? 'line-through opacity-60' : ''}>
                                {p.label}{p.count > 1 ? ` (${p.count})` : ''}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </>
                ) : (
                  <p className="text-xs font-medium text-[var(--status-ok)] leading-relaxed">
                    Semua indikator patuh tanpa pengurang hari ini.
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>
      </BlurFade>

      {/* Row 2: Unified Perlu Perhatian & Live Marquee Ticker Ribbon */}
      {(alerts.length > 0 || activityFeed.length > 0) && (
        <BlurFade delay={0.02} direction="up">
          <div className="space-y-2">
            {alerts.length > 0 && (
              <div className="k3-touch-pan-x flex items-center gap-2 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
                <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Prioritas:
                </span>
                {alerts.map((al) => (
                  <motion.button
                    key={al.label}
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => onNavigate(al.target)}
                    className={cn(
                      'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium cursor-pointer k3-hover-lift',
                      al.tone === 'danger'
                        ? 'border-[var(--status-danger)]/35 bg-[var(--status-danger-bg)] text-[var(--status-danger)]'
                        : 'border-[var(--status-warn)]/35 bg-[var(--status-warn-bg)] text-[var(--status-warn)]'
                    )}
                  >
                    <span className="font-mono font-bold">{al.count}</span>
                    <span>{al.label}</span>
                    <ArrowUpRight className="h-3 w-3 opacity-80" />
                  </motion.button>
                ))}
              </div>
            )}

            {activityFeed.length > 0 && (
              <div className="k3-marquee flex items-center gap-3 overflow-hidden rounded-full border border-[var(--border-default)] bg-[image:var(--surface-grad)] py-1.5 pl-3.5 pr-2 shadow-[var(--shadow-card)]">
                <span className="flex shrink-0 items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--accent-ink)]">
                  <span className="k3-breathe h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                  Terkini
                </span>
                <div className="relative flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_5%,black_95%,transparent)]">
                  <div className="k3-marquee-track flex w-max items-center gap-7 whitespace-nowrap">
                    {[...activityFeed.slice(0, 8), ...activityFeed.slice(0, 8)].map(
                      (ev, i) => (
                        <button
                          key={`${ev.id}-${i}`}
                          type="button"
                          onClick={() => onNavigate(ev.target)}
                          className="inline-flex cursor-pointer items-center gap-2 text-[11px] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                        >
                          <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', ev.tone)} />
                          {ev.title}
                          <span className="font-mono text-[10px] text-[var(--text-muted)]">
                            {formatDateId(ev.date)}
                          </span>
                        </button>
                      )
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </BlurFade>
      )}

      {/* Row 3: 4 Core KPI Instruments (2x2 on Mobile, 4x1 on Desktop XL) */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-4">
        <BlurFade delay={0.04} direction="up">
          <SpotlightCard
            title="Buka modul Inspeksi Rutin"
            onClick={() => onNavigate('inspeksi')}
            theme={theme}
            spotlightColor={theme === 'light' ? '#3b82f6' : '#93c5fd'}
            intensity={0.4}
            borderGlow={0}
            style={spotlightStyle}
            className="!rounded-2xl !p-3.5 sm:!p-5 h-full flex flex-col justify-between shadow-[var(--shadow-card)] k3-hover-lift cursor-pointer"
          >
            <div>
              <div className="flex items-center justify-between gap-1.5">
                <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-wider text-[var(--text-muted)] truncate">
                  Inspeksi Bln Ini
                </span>
                <span className="flex h-7 w-7 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg rotate-45 k3-diamond border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]">
                  <ClipboardCheck className="h-3.5 w-3.5 sm:h-[18px] sm:w-[18px]" />
                </span>
              </div>
              <div className="mt-2 sm:mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <div className="font-display text-2xl sm:text-4xl font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                  <AnimatedNumber value={inspThisMonth} />
                </div>
                <span className="text-[11px] text-[var(--text-muted)]">
                  total {scopedInspections.length}
                </span>
                <span className="hidden sm:inline">
                  <DeltaChip delta={inspThisMonth - inspLastMonth} />
                </span>
              </div>
            </div>
            <MiniSparkBars values={inspSparkline} color="var(--accent)" />
          </SpotlightCard>
        </BlurFade>

        <BlurFade delay={0.07} direction="up">
          <SpotlightCard
            title="Buka modul Temuan"
            onClick={() => onNavigate('temuan')}
            theme={theme}
            spotlightColor="#f59e0b"
            intensity={0.4}
            borderGlow={0}
            style={spotlightStyle}
            className="!rounded-2xl !p-3.5 sm:!p-5 h-full flex flex-col justify-between shadow-[var(--shadow-card)] k3-hover-lift cursor-pointer"
          >
            <div>
              <div className="flex items-center justify-between gap-1.5">
                <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-wider text-[var(--text-muted)] truncate">
                  Temuan Terbuka
                </span>
                <span className="flex h-7 w-7 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg rotate-45 k3-diamond border border-[var(--status-warn)]/30 bg-[var(--status-warn-bg)] text-[var(--status-warn)]">
                  <AlertTriangle className="h-3.5 w-3.5 sm:h-[18px] sm:w-[18px]" />
                </span>
              </div>
              <div className="mt-2 sm:mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <div className="font-display text-2xl sm:text-4xl font-bold tracking-[-0.02em] text-[var(--status-warn)]">
                  <AnimatedNumber value={openFindings.length} />
                </div>
                <span className="text-[11px] text-[var(--text-muted)]">
                  {closeRate}% selesai
                </span>
                <span className="hidden sm:inline">
                  <DeltaChip delta={findingsThisMonth - findingsLastMonth} neutral />
                </span>
              </div>
            </div>
            <MiniSparkBars values={findingsSparkline} color="var(--status-warn)" />
          </SpotlightCard>
        </BlurFade>

        <BlurFade delay={0.1} direction="up">
          <SpotlightCard
            title="Buka modul Temuan"
            onClick={() => onNavigate('temuan')}
            theme={theme}
            spotlightColor={
              overdueFindings.length > 0
                ? '#f43f5e'
                : theme === 'light'
                  ? '#3b82f6'
                  : '#93c5fd'
            }
            intensity={0.4}
            borderGlow={0}
            style={{
              '--spotlight-card-surface': 'var(--bg-surface)',
              '--spotlight-card-border':
                overdueFindings.length > 0
                  ? 'rgba(244, 63, 94, 0.42)'
                  : 'var(--border-default)',
              '--spotlight-card-shadow': 'none',
            } as React.CSSProperties}
            className="!rounded-2xl !p-3.5 sm:!p-5 h-full flex flex-col justify-between shadow-[var(--shadow-card)] k3-hover-lift cursor-pointer"
          >
            <div className="flex items-center justify-between gap-1.5">
              <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-wider text-[var(--text-muted)] truncate">
                Overdue CAPA
              </span>
              <span
                className={cn(
                  'flex h-7 w-7 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg rotate-45 k3-diamond border',
                  overdueFindings.length > 0
                    ? 'border-[var(--status-danger)]/30 bg-[var(--status-danger-bg)]'
                    : 'border-[var(--border-default)] bg-[var(--bg-elevated)]'
                )}
              >
                <ShieldAlert
                  className={cn(
                    'h-3.5 w-3.5 sm:h-[18px] sm:w-[18px]',
                    overdueFindings.length > 0
                      ? 'text-[var(--status-danger)] k3-breathe'
                      : 'text-[var(--status-ok)]'
                  )}
                />
              </span>
            </div>
            <div className="mt-2 sm:mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <div
                className={cn(
                  'font-display text-2xl sm:text-4xl font-bold tracking-[-0.02em]',
                  overdueFindings.length > 0
                    ? 'text-[var(--status-danger)]'
                    : 'text-[var(--text-primary)]'
                )}
              >
                <AnimatedNumber value={overdueFindings.length} />
              </div>
              <span className="text-[11px] text-[var(--text-muted)]">
                tenggat lewat
              </span>
            </div>
            <div className="mt-2.5 flex items-center justify-between text-[10.5px] font-mono text-[var(--text-muted)]">
              <span className="hidden sm:inline">Target nol overdue</span>
              <span
                className={
                  overdueFindings.length > 0
                    ? 'text-[var(--status-danger)] font-semibold'
                    : 'text-[var(--status-ok)]'
                }
              >
                {overdueFindings.length > 0 ? 'KRITIS' : 'TERKENDALI'}
              </span>
            </div>
          </SpotlightCard>
        </BlurFade>

        <BlurFade delay={0.13} direction="up">
          <SpotlightCard
            title="Buka modul Kecelakaan & Statistik"
            onClick={() => onNavigate('kecelakaan')}
            theme={theme}
            spotlightColor={theme === 'light' ? '#2563eb' : '#93c5fd'}
            intensity={0.4}
            borderGlow={0}
            style={spotlightStyle}
            className="!rounded-2xl !p-3.5 sm:!p-5 h-full flex flex-col justify-between shadow-[var(--shadow-card)] k3-hover-lift cursor-pointer"
          >
            <div className="flex items-center justify-between gap-1.5">
              <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-wider text-[var(--text-muted)] truncate">
                Freq. Rate {currentYear}
              </span>
              <span className="flex h-7 w-7 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg rotate-45 k3-diamond border border-[var(--status-info)]/30 bg-[var(--status-info-bg)] text-[var(--status-info)]">
                <Activity className="h-3.5 w-3.5 sm:h-[18px] sm:w-[18px]" />
              </span>
            </div>
            <div className="mt-2 sm:mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <div className="font-display text-2xl sm:text-4xl font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                <AnimatedNumber value={yearStats.fr} decimals={2} />
              </div>
              <span className="text-[11px] text-[var(--text-muted)]">
                / 1 jt jam
              </span>
            </div>
            <div className="mt-2.5 flex items-center justify-between text-[10.5px] font-mono text-[var(--text-muted)]">
              <span>SR {formatNumberId(yearStats.sr)}</span>
              <span>IR {formatNumberId(yearStats.ir)}%</span>
            </div>
          </SpotlightCard>
        </BlurFade>
      </div>

      {/* Row 4: Unified Operational Segmented Rail ("Fokus Hari Ini") & 6 Safety Pulse Metrics */}
      <BlurFade delay={0.14} direction="up">
        <Panel padding={false} className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-2.5 sm:px-5">
            <span className="inline-flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[var(--accent-ink)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
              Misi Kendali Harian
            </span>
            <span className="font-mono text-[10px] text-[var(--text-muted)] hidden sm:inline">
              Ketuk segmen untuk membuka modul terkait
            </span>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-[var(--border-subtle)]">
            {[
              {
                label: 'Inspeksi Harian',
                status: dailyDoneToday ? 'Sudah dilakukan' : 'Belum dilakukan',
                tone: dailyDoneToday ? 'ok' : 'warn',
                Icon: ListChecks,
                target: 'harian',
              },
              {
                label: 'Toolbox Meeting',
                status: tbmToday > 0 ? `${tbmToday} sesi hari ini` : 'Belum ada sesi',
                tone: tbmToday > 0 ? 'ok' : 'warn',
                Icon: Megaphone,
                target: 'tbm',
              },
              {
                label: 'Temuan Overdue',
                status:
                  overdueFindings.length > 0
                    ? `${overdueFindings.length} perlu ditutup`
                    : 'Tidak ada',
                tone: overdueFindings.length > 0 ? 'danger' : 'ok',
                Icon: AlertTriangle,
                target: 'temuan',
              },
              {
                label: 'Kesiapan APAR',
                status:
                  aparExpired > 0
                    ? `${aparExpired} unit kedaluwarsa`
                    : 'Semua unit layak',
                tone: aparExpired > 0 ? 'danger' : 'ok',
                Icon: Flame,
                target: 'apar',
              },
            ].map((item) => {
              const Icon = item.Icon;
              const chipCls =
                item.tone === 'danger'
                  ? 'border-[var(--status-danger)]/30 bg-[var(--status-danger-bg)] text-[var(--status-danger)]'
                  : item.tone === 'ok'
                    ? 'border-[var(--status-ok)]/30 bg-[var(--status-ok-bg)] text-[var(--status-ok)]'
                    : 'border-[var(--status-warn)]/30 bg-[var(--status-warn-bg)] text-[var(--status-warn)]';
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => onNavigate(item.target as ModuleSlug)}
                  className="group flex cursor-pointer items-center gap-3 p-3.5 sm:px-4 text-left transition-colors hover:bg-[var(--bg-elevated)]/60 active:bg-[var(--bg-elevated)]"
                >
                  <span
                    className={cn(
                      'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border',
                      chipCls
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-[var(--text-primary)]">
                      {item.label}
                    </span>
                    <span className="block truncate text-[11px] text-[var(--text-muted)]">
                      {item.status}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </Panel>
      </BlurFade>

      {/* Row 5: Diverse Interactive Operations Pulse Bento (14-Day Patrol Matrix · Team/APD · Compliance/Programs) */}
      <BlurFade delay={0.14} direction="up">
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-12">
          {/* Widget A: 14-Hari Daily Patrol Matrix & Zero-Incident Streak */}
          <div className="rounded-2xl border border-[var(--border-default)] bg-[image:var(--surface-grad)] p-4 shadow-[var(--shadow-card)] md:col-span-4 flex flex-col justify-between gap-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--status-ok)]" />
                  Tanpa Insiden · Patroli 14H
                </span>
                <div className="mt-1 flex items-baseline gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('kecelakaan')}
                    className="font-display text-2xl font-bold text-[var(--text-primary)] hover:text-[var(--accent-ink)] cursor-pointer transition-colors tabular-nums"
                  >
                    {safeWorkdays === null ? 'Zero' : `${safeWorkdays} Hari`}
                  </button>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    {yearStats.incCount} LTI · {yearStats.nearMissCount} NM
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('izin')}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-1 font-mono text-[10px] font-semibold text-[var(--accent-ink)] hover:brightness-105 cursor-pointer transition-all"
              >
                <FileKey2 className="h-3 w-3" />
                <span>{scopedPermits.filter((p) => p.status === 'Aktif').length} PTW</span>
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10.5px] font-mono text-[var(--text-muted)]">
                <span>
                  {hoveredDay
                    ? `${hoveredDay.label}: ${hoveredDay.score === null ? 'Belum ada patrol' : `${hoveredDay.score}% OK`}`
                    : 'Ketuk kotak untuk patroli harian'}
                </span>
                <span className="text-[var(--accent-ink)]">Streak {streak}h</span>
              </div>
              <div className="grid grid-cols-7 sm:grid-cols-[repeat(14,minmax(0,1fr))] gap-1.5 sm:gap-1">
                {last14Days.map((day) => {
                  const toneCls =
                    day.score === null
                      ? 'bg-[var(--bg-subtle)]/75 border-[var(--border-subtle)]'
                      : day.score >= 90
                        ? 'bg-[var(--accent)] border-[var(--accent)] shadow-xs'
                        : 'bg-[var(--status-warn)] border-[var(--status-warn)]';
                  return (
                    <motion.button
                      key={day.date}
                      type="button"
                      whileHover={{ scale: 1.24, y: -2 }}
                      whileTap={{ scale: 0.94 }}
                      transition={{ duration: 0.14 }}
                      onMouseEnter={() => setHoveredDay(day)}
                      onMouseLeave={() => setHoveredDay(null)}
                      onClick={() => onNavigate('harian')}
                      title={`${day.label}: ${day.score === null ? 'Belum ada patroli' : `${day.score}%`}`}
                      aria-label={`Patrol ${day.label}`}
                      className={cn(
                        'h-5 w-full rounded-[5px] border cursor-pointer transition-colors',
                        toneCls
                      )}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Widget B: Tim Lapangan (Man Power) & Kesiapan APD */}
          <div className="rounded-2xl border border-[var(--border-default)] bg-[image:var(--surface-grad)] p-4 shadow-[var(--shadow-card)] md:col-span-4 flex flex-col justify-between gap-3">
            <div className="flex items-start justify-between gap-2">
              <button
                type="button"
                onClick={() => onNavigate('manpower')}
                className="text-left group cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] group-hover:text-[var(--accent-ink)]">
                  <Users className="h-3 w-3 text-[var(--accent)]" />
                  Tim &amp; Proteksi APD
                </span>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-display text-2xl font-bold text-[var(--text-primary)] tabular-nums">
                    {latestManpower ? <AnimatedNumber value={latestManpower.total} /> : '–'}
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    pekerja ({latestManpower ? formatDateId(latestManpower.date) : 'belum dicatat'})
                  </span>
                </div>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('apd')}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2.5 py-1 font-mono text-[10px] font-semibold text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-ink)] cursor-pointer transition-colors"
              >
                <HardHat className="h-3 w-3 text-[var(--accent)]" />
                <span>{apdTotalStock} APD</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onNavigate('temuan')}
                className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/65 px-2.5 py-2 text-left hover:border-[var(--accent-border)] transition-colors cursor-pointer"
              >
                <div className="font-mono text-[9.5px] uppercase text-[var(--text-muted)]">
                  Close Rate
                </div>
                <div className="mt-0.5 font-display text-sm font-bold text-[var(--accent-ink)] tabular-nums">
                  {closeRate}%
                </div>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('temuan')}
                className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/65 px-2.5 py-2 text-left hover:border-[var(--status-high)]/45 transition-colors cursor-pointer"
              >
                <div className="font-mono text-[9.5px] uppercase text-[var(--text-muted)]">
                  Kritikal
                </div>
                <div
                  className={cn(
                    'mt-0.5 font-display text-sm font-bold tabular-nums',
                    criticalActive > 0 ? 'text-[var(--status-high)]' : 'text-[var(--status-ok)]'
                  )}
                >
                  {criticalActive} aktif
                </div>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('apd')}
                className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/65 px-2.5 py-2 text-left hover:border-[var(--accent-border)] transition-colors cursor-pointer"
              >
                <div className="font-mono text-[9.5px] uppercase text-[var(--text-muted)]">
                  Bagi APD
                </div>
                <div className="mt-0.5 font-display text-sm font-bold text-[var(--text-primary)] tabular-nums">
                  {db.apdLog.length} log
                </div>
              </button>
            </div>
          </div>

          {/* Widget C: Progress Kepatuhan Regulasi, Program Kerja & Audit */}
          <div className="rounded-2xl border border-[var(--border-default)] bg-[image:var(--surface-grad)] p-4 shadow-[var(--shadow-card)] md:col-span-4 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                <Scale className="h-3 w-3 text-[var(--accent)]" />
                Kepatuhan &amp; Program K3
              </span>
              <button
                type="button"
                onClick={() => onNavigate('audit')}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-ink)] cursor-pointer transition-colors"
              >
                <CalendarCheck2 className="h-2.5 w-2.5 text-[var(--accent)]" />
                <span>{db.audits.length} Audit</span>
              </button>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => onNavigate('kepatuhan')}
                className="block w-full text-left group cursor-pointer"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]">
                    Kepatuhan Regulasi ({complianceStats.done}/{complianceStats.total})
                  </span>
                  <span className="font-mono font-bold text-[var(--accent-ink)] tabular-nums">
                    {complianceStats.pct}%
                  </span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div
                    className="k3-fill k3-grad-accent h-full rounded-full"
                    style={{ width: `${complianceStats.pct}%` }}
                  />
                </div>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('program')}
                className="block w-full text-left group cursor-pointer"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]">
                    Program Kerja Tahunan ({programStats.done} selesai · {programStats.active} jalan)
                  </span>
                  <span className="font-mono font-bold text-[var(--status-ok)] tabular-nums">
                    {programStats.pct}%
                  </span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div
                    className="k3-fill k3-grad-ok h-full rounded-full"
                    style={{ width: `${programStats.pct}%` }}
                  />
                </div>
              </button>
            </div>
          </div>
        </div>
      </BlurFade>

      {/* Main Bento Cockpit */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="space-y-6 lg:col-span-8 min-w-0">
          <BlurFade delay={0.16} direction="up">
            <Panel>
              <PanelHeader
                icon={BarChart3}
                title={`Pusat Telemetri & Analitik K3 (${currentYear})`}
                subtitle={
                  isAreaFiltered
                    ? `Menampilkan data khusus area: ${activeArea}`
                    : 'Grafik proaktif inspeksi & temuan, tren insiden, piramida Bird, dan heatmap risiko 5×5'
                }
                right={
                  <div className="k3-touch-pan-x flex max-w-full overflow-x-auto flex-nowrap sm:inline-flex sm:flex-wrap rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] p-0.5 gap-0.5">
                    {(
                      [
                        { id: 'ops', label: 'Inspeksi & Temuan', Icon: BarChart3 },
                        { id: 'incidents', label: 'Insiden', Icon: Activity },
                        { id: 'pyramid', label: 'Piramida', Icon: Triangle },
                        { id: 'matrix', label: 'Heatmap 5×5', Icon: Grid3X3 },
                        { id: 'areas', label: 'Area Hotspot', Icon: MapPin },
                      ] as const
                    ).map(({ id, label, Icon }) => {
                      const active = chartTab === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setChartTab(id)}
                          className={cn(
                            'relative shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 sm:py-1 text-[11px] font-medium transition-colors cursor-pointer',
                            active
                              ? 'text-[var(--text-primary)]'
                              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          )}
                        >
                          {active && (
                            <motion.span
                              layoutId="dash-chart-tab"
                              transition={{ type: 'spring', duration: 0.3, bounce: 0.12 }}
                              className="absolute inset-0 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-strong)]"
                            />
                          )}
                          <Icon className="relative z-10 h-3 w-3" />
                          <span className="relative z-10">{label}</span>
                        </button>
                      );
                    })}
                  </div>
                }
              />

              <AnimatePresence mode="wait" initial={false}>
                {chartTab === 'ops' && (
                  <motion.div
                    key="tab-ops"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                  >
                    <div className="mb-3 flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                      {[
                        {
                          key: 'inspeksi',
                          label: `Inspeksi (${scopedInspections.length + scopedDaily.length})`,
                          color: '#3b82f6',
                        },
                        {
                          key: 'temuan',
                          label: `Temuan Bahaya (${scopedFindings.length})`,
                          color: '#f59e0b',
                        },
                        {
                          key: 'tbm',
                          label: `Toolbox Meeting (${scopedTbm.length})`,
                          color: '#93c5fd',
                        },
                      ].map((sItem) => (
                        <button
                          key={sItem.key}
                          type="button"
                          aria-pressed={!hiddenSeries.includes(sItem.key)}
                          onClick={() => toggleSeries(sItem.key)}
                          className={cn(
                            'inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-default)] px-2.5 py-1 transition-[opacity,border-color] duration-150 hover:border-[var(--border-strong)]',
                            hiddenSeries.includes(sItem.key) && 'opacity-40'
                          )}
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-sm"
                            style={{ backgroundColor: sItem.color }}
                          />
                          {sItem.label}
                        </button>
                      ))}
                    </div>
                    <div className="h-[215px] sm:h-[250px] w-full min-w-0">
                      {mounted ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart
                            data={opsChartData}
                            margin={{ top: 10, right: 8, left: 0, bottom: 0 }}
                          >
                            <defs>
                              <linearGradient id="gradInsp" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.34} />
                                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.02} />
                              </linearGradient>
                              <linearGradient id="gradFind" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.28} />
                                <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.02} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid
                              strokeDasharray="3 3"
                              stroke="var(--border-default)"
                              vertical={false}
                            />
                            <XAxis
                              dataKey="month"
                              tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                              axisLine={{ stroke: 'var(--border-default)' }}
                              tickLine={false}
                            />
                            <YAxis
                              allowDecimals={false}
                              tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                              axisLine={false}
                              tickLine={false}
                            />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: 'var(--bg-elevated)',
                                borderColor: 'var(--border-strong)',
                                borderRadius: '12px',
                                boxShadow: 'var(--shadow-elevated)',
                                fontSize: '12px',
                                color: 'var(--text-primary)',
                              }}
                            />
                            <Area
                              type="linear"
                              dataKey="inspeksi"
                              name="Inspeksi (Harian + Rutin)"
                              hide={hiddenSeries.includes('inspeksi')}
                              stroke="#3b82f6"
                              strokeWidth={2.2}
                              fill="url(#gradInsp)"
                              dot={{ r: 2.5, fill: '#3b82f6', stroke: 'var(--bg-surface)', strokeWidth: 1.5 }}
                              activeDot={{ r: 4, stroke: 'var(--bg-surface)', strokeWidth: 1.5 }}
                              animationDuration={900} animationBegin={90}
                            />
                            <Area
                              type="linear"
                              dataKey="temuan"
                              name="Temuan Bahaya"
                              hide={hiddenSeries.includes('temuan')}
                              stroke="#f59e0b"
                              strokeWidth={2}
                              fill="url(#gradFind)"
                              dot={{ r: 2.5, fill: '#f59e0b', stroke: 'var(--bg-surface)', strokeWidth: 1.5 }}
                              activeDot={{ r: 4, stroke: 'var(--bg-surface)', strokeWidth: 1.5 }}
                              animationDuration={900}
                            />
                            <Area
                              type="linear"
                              dataKey="tbm"
                              name="Toolbox Meeting"
                              hide={hiddenSeries.includes('tbm')}
                              stroke="#93c5fd"
                              strokeWidth={1.8}
                              fill="#93c5fd"
                              fillOpacity={0.14}
                              dot={{ r: 2, fill: '#93c5fd', stroke: 'var(--bg-surface)', strokeWidth: 1.5 }}
                              activeDot={{ r: 3.5, stroke: 'var(--bg-surface)', strokeWidth: 1.5 }}
                              animationDuration={900} animationBegin={180}
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="k3-shimmer h-full w-full rounded-xl bg-[var(--bg-elevated)]" />
                      )}
                    </div>
                  </motion.div>
                )}

                {chartTab === 'incidents' && (
                  <motion.div
                    key="tab-incidents"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                  >
                    {!hasMonthlyData ? (
                      <EmptyState
                        icon={Activity}
                        title={`Belum ada laporan insiden atau near miss di ${currentYear}`}
                        description="Zero accident sejauh ini. Catat kejadian near miss atau kondisi tidak aman di modul Kecelakaan & Statistik jika terjadi."
                        action={
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => onNavigate('kecelakaan')}
                          >
                            Buka Modul Kecelakaan
                          </Button>
                        }
                      />
                    ) : (
                      <div className="h-[215px] sm:h-[250px] w-full min-w-0">
                        {mounted ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <ComposedChart
                              barCategoryGap="28%"
                              data={monthlyChartData}
                              margin={{ top: 10, right: 8, left: 0, bottom: 0 }}
                            >
                              <CartesianGrid
                                strokeDasharray="3 3"
                                stroke="var(--border-default)"
                                vertical={false}
                              />
                              <XAxis
                                interval="preserveStartEnd"
                                tickMargin={6}
                                dataKey="month"
                                tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                                axisLine={{ stroke: 'var(--border-default)' }}
                                tickLine={false}
                              />
                              <YAxis
                                width={36}
                                allowDecimals={false}
                                tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                                axisLine={false}
                                tickLine={false}
                              />
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: 'var(--bg-elevated)',
                                  borderColor: 'var(--border-strong)',
                                  borderRadius: '12px',
                                  boxShadow: 'var(--shadow-elevated)',
                                  fontSize: '12px',
                                  color: 'var(--text-primary)',
                                }}
                              />
                              <defs>
                                <linearGradient id="gradInsidenDash" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="0%" stopColor="#fb7185" />
                                  <stop offset="100%" stopColor="#e11d48" />
                                </linearGradient>
                                <linearGradient id="gradNearMissDash" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="0%" stopColor="#93c5fd" />
                                  <stop offset="100%" stopColor="#2563eb" />
                                </linearGradient>
                              </defs>
                              <Bar
                                dataKey="insiden"
                                name="Kecelakaan Kerja"
                                fill="url(#gradInsidenDash)"
                                background={{ fill: 'var(--bg-subtle)', radius: 4 }}
                                radius={[4, 4, 0, 0]}
                                maxBarSize={20}
                                animationDuration={900} animationBegin={90}
                              />
                              <Bar
                                dataKey="nearMiss"
                                name="Near Miss"
                                fill="url(#gradNearMissDash)"
                                background={{ fill: 'var(--bg-subtle)', radius: 4 }}
                                radius={[4, 4, 0, 0]}
                                maxBarSize={20}
                                animationDuration={900}
                              />
                              <Line
                                type="linear"
                                dataKey="total"
                                name="Total Laporan"
                                stroke="var(--accent)"
                                strokeWidth={2}
                                strokeDasharray="4 4"
                                dot={{ r: 3, fill: 'var(--accent)', stroke: 'var(--bg-surface)', strokeWidth: 1.5 }}
                                activeDot={{ r: 4.5, stroke: 'var(--bg-surface)', strokeWidth: 1.5 }}
                                animationDuration={900}
                              />
                            </ComposedChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="k3-shimmer h-full w-full rounded-xl bg-[var(--bg-elevated)]" />
                        )}
                      </div>
                    )}
                  </motion.div>
                )}

                {chartTab === 'pyramid' && (
                  <motion.div
                    key="tab-pyramid"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="grid grid-cols-1 gap-5 md:grid-cols-12 items-center"
                  >
                    <div className="md:col-span-5 flex flex-col items-center">
                      <svg
                        viewBox="0 0 320 228"
                        className="w-full max-w-[290px]"
                        role="img"
                        aria-label="Piramida Keselamatan Kerja Frank Bird"
                      >
                        {[
                          {
                            tier: 1,
                            points: '160,8 195,56 125,56',
                            textY: 37,
                            color: '#ef4444',
                          },
                          {
                            tier: 2,
                            points: '120,62 200,62 235,110 85,110',
                            textY: 91,
                            color: '#f97316',
                          },
                          {
                            tier: 3,
                            points: '81,116 239,116 274,164 46,164',
                            textY: 145,
                            color: '#eab308',
                          },
                          {
                            tier: 4,
                            points: '41,170 279,170 314,218 6,218',
                            textY: 199,
                            color: '#3b82f6',
                          },
                        ].map((shape) => {
                          const data = pyramidTiers[shape.tier - 1];
                          const isHovered = hoveredTier === shape.tier;
                          return (
                            <g
                              key={shape.tier}
                              onMouseEnter={() => setHoveredTier(shape.tier)}
                              onMouseLeave={() => setHoveredTier(null)}
                              onClick={() => onNavigate(data.target)}
                              className="k3-tier-in cursor-pointer transition-opacity"
                              style={{
                                opacity:
                                  hoveredTier === null || isHovered ? 1 : 0.45,
                                animationDelay: `${(shape.tier - 1) * 90}ms`,
                              }}
                            >
                              <polygon
                                points={shape.points}
                                fill={shape.color}
                                fillOpacity={isHovered ? 0.34 : 0.2}
                                stroke={shape.color}
                                strokeWidth={isHovered ? 2.2 : 1.3}
                              />
                              <text
                                x="160"
                                y={shape.textY}
                                textAnchor="middle"
                                fill="currentColor"
                                className="font-display text-sm font-bold fill-[var(--text-primary)]"
                              >
                                {data.count}
                              </text>
                            </g>
                          );
                        })}
                      </svg>
                      <span className="mt-1 font-mono text-[10px] text-[var(--text-muted)]">
                        Teori Frank Bird (1 : 10 : 30 : 600) — Klik lapisan untuk detail
                      </span>
                    </div>

                    <div className="md:col-span-7 space-y-2">
                      {pyramidTiers.map((t) => {
                        const active = hoveredTier === t.tier;
                        return (
                          <button
                            key={t.tier}
                            type="button"
                            onMouseEnter={() => setHoveredTier(t.tier)}
                            onMouseLeave={() => setHoveredTier(null)}
                            onClick={() => onNavigate(t.target)}
                            className={cn(
                              'w-full rounded-xl border p-2.5 text-left transition-colors cursor-pointer',
                              active
                                ? 'border-[var(--border-strong)] bg-[var(--bg-elevated)]'
                                : 'border-[var(--border-default)] bg-[var(--bg-canvas)]/60 hover:bg-[var(--bg-elevated)]/60'
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className="h-2.5 w-2.5 rounded-full shrink-0"
                                  style={{ backgroundColor: t.color }}
                                />
                                <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                                  {t.label}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                                  {t.benchmark}
                                </span>
                                <span className="font-display text-sm font-bold text-[var(--text-primary)] tabular-nums">
                                  {t.count}
                                </span>
                              </div>
                            </div>
                            <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                              {t.desc}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}

                {chartTab === 'matrix' && (
                  <motion.div
                    key="tab-matrix"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-3"
                  >
                    <RiskMatrixGrid
                      compact
                      counts={ibprMatrixCounts}
                      onSelectCell={() => onNavigate('ibpr')}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                      <span>
                        Total {scopedIbpr.length} baris bahaya IBPR terpetakan di area{' '}
                        <strong className="text-[var(--text-primary)]">{activeArea}</strong>.
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onNavigate('ibpr')}
                      >
                        Buka Register IBPR
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </motion.div>
                )}

                {chartTab === 'areas' && (
                  <motion.div
                    key="tab-areas"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
                    className="space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                      <span>
                        Klik salah satu area untuk memfilter seluruh Dashboard ke area tersebut.
                      </span>
                      {isAreaFiltered && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setSelectedArea('Semua Area')}
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Reset Filter ({activeArea})</span>
                        </Button>
                      )}
                    </div>
                    {areaHotspots.length === 0 ? (
                      <EmptyState
                        title="Belum ada sebaran area"
                        description="Catat inspeksi atau temuan di berbagai unit kerja untuk membandingkan hotspot."
                      />
                    ) : (
                      <div className="space-y-2.5">
                        {areaHotspots.map((row, idx) => {
                          const selected = activeArea === row.area;
                          const maxTotal = Math.max(1, areaHotspots[0].open + areaHotspots[0].closed + areaHotspots[0].insp);
                          const openPct = Math.round((row.open / maxTotal) * 100);
                          const closedPct = Math.round((row.closed / maxTotal) * 100);
                          return (
                            <motion.button
                              key={row.area}
                              type="button"
                              whileTap={{ scale: 0.99 }}
                              onClick={() =>
                                setSelectedArea((prev) =>
                                  prev === row.area ? 'Semua Area' : row.area
                                )
                              }
                              className={cn(
                                'block w-full rounded-xl border p-3 text-left transition-all cursor-pointer',
                                selected
                                  ? 'border-[var(--accent)] bg-[var(--accent-soft)]/70 shadow-sm'
                                  : 'border-[var(--border-default)] bg-[var(--bg-canvas)]/60 hover:border-[var(--accent-border)] hover:bg-[var(--bg-elevated)]/65'
                              )}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                                  <MapPin className="h-3.5 w-3.5 text-[var(--accent)]" />
                                  <span>{row.area}</span>
                                  {selected && (
                                    <span className="rounded-full bg-[var(--accent)] px-1.5 py-0.5 font-mono text-[9.5px] text-[var(--accent-fg)]">
                                      Aktif
                                    </span>
                                  )}
                                </span>
                                <span className="font-mono text-[10.5px] text-[var(--text-muted)]">
                                  {row.open} Open · {row.closed} Close · {row.insp} Inspeksi · {row.apar} APAR
                                </span>
                              </div>
                              <div className="mt-2 flex h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                                {row.open > 0 && (
                                  <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${Math.max(6, openPct)}%` }}
                                    transition={{ duration: 0.7, delay: idx * 0.04, ease: [0.23, 1, 0.32, 1] }}
                                    className="h-full bg-[var(--status-warn)]"
                                  />
                                )}
                                {row.closed > 0 && (
                                  <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${Math.max(4, closedPct)}%` }}
                                    transition={{ duration: 0.7, delay: 0.08 + idx * 0.04, ease: [0.23, 1, 0.32, 1] }}
                                    className="h-full bg-[var(--accent)]"
                                  />
                                )}
                              </div>
                            </motion.button>
                          );
                        })}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </Panel>
          </BlurFade>

          <BlurFade delay={0.18} direction="up" inView>
            <Panel>
              <PanelHeader
                icon={AlertTriangle}
                title="Temuan Terbaru & Sebaran Risiko"
                subtitle="Pemantauan temuan lapangan terkini berdasarkan matriks IBPR"
                right={
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onNavigate('temuan')}
                  >
                    Kelola Semua ({scopedFindings.length})
                  </Button>
                }
              />

              <div className="k3-stagger mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {riskDist.map((item, idx) => {
                  const barColors: Record<string, string> = {
                    Ekstrim: 'k3-grad-danger',
                    Tinggi: 'k3-grad-high',
                    Sedang: 'k3-grad-warn',
                    Rendah: 'k3-grad-accent',
                  };
                  const activeRisk = findingTabRisk === item.cat;
                  return (
                    <button
                      key={item.cat}
                      type="button"
                      onClick={() =>
                        setFindingTabRisk((prev) =>
                          prev === item.cat ? null : item.cat
                        )
                      }
                      className={cn(
                        'cursor-pointer rounded-xl border p-3 text-left shadow-[var(--shadow-card)] transition-all',
                        activeRisk
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]/50 ring-1 ring-[var(--accent)]'
                          : 'border-[var(--border-default)] bg-[var(--bg-canvas)]/60 hover:border-[var(--border-strong)]'
                      )}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[var(--text-secondary)]">
                          {item.cat}
                        </span>
                        <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                          {item.count}
                        </span>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${item.pct}%` }}
                          transition={{
                            delay: 0.1 + idx * 0.05,
                            duration: 0.9,
                            ease: [0.23, 1, 0.32, 1],
                          }}
                          className={cn('h-full rounded-full', barColors[item.cat])}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="k3-touch-pan-x inline-flex max-w-full overflow-x-auto rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] p-0.5">
                  {(['Semua', 'Open', 'Proses', 'Close'] as const).map((st) => {
                    const active = findingTabStatus === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setFindingTabStatus(st)}
                        className={cn(
                          'relative rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer',
                          active
                            ? 'text-[var(--text-primary)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        )}
                      >
                        {active && (
                          <motion.span
                            layoutId="dash-finding-status"
                            transition={{ type: 'spring', duration: 0.28, bounce: 0.12 }}
                            className="absolute inset-0 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-strong)]"
                          />
                        )}
                        <span className="relative z-10">{st}</span>
                      </button>
                    );
                  })}
                </div>
                {findingTabRisk && (
                  <button
                    type="button"
                    onClick={() => setFindingTabRisk(null)}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent-ink)] cursor-pointer"
                  >
                    <RotateCcw className="h-2.5 w-2.5" />
                    <span>Risiko: {findingTabRisk}</span>
                  </button>
                )}
              </div>

              {recentFindings.length === 0 ? (
                <EmptyState
                  icon={AlertTriangle}
                  title="Belum ada temuan tercatat"
                  description="Mulai inspeksi rutin atau catat temuan bahaya baru untuk dipantau di sini."
                />
              ) : (
                <>
                  {/* Mobile Recent Findings Cards */}
                  <div className="space-y-2.5 md:hidden">
                    {recentFindings.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => onNavigate('temuan')}
                        className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 p-3 text-left space-y-1.5 active:scale-[0.99] transition-transform cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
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
                        </div>
                        <div className="text-sm font-medium text-[var(--text-primary)] line-clamp-2">
                          {f.desc}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          {formatDateId(f.date)} · {f.location || '–'} · PIC:{' '}
                          {f.pic || 'Belum ditunjuk'}
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[var(--border-default)] font-mono text-[10.5px] uppercase tracking-wider text-[var(--text-muted)]">
                          <th className="py-2.5 pr-3 font-medium">Tanggal</th>
                          <th className="py-2.5 pr-3 font-medium">Temuan &amp; Lokasi</th>
                          <th className="py-2.5 pr-3 font-medium">Risiko</th>
                          <th className="py-2.5 text-right font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-default)]">
                        {recentFindings.map((f) => (
                          <tr
                            key={f.id}
                            onClick={() => onNavigate('temuan')}
                            className="cursor-pointer hover:bg-[var(--bg-elevated)]/60 transition-colors"
                          >
                            <td className="py-3 pr-3 font-mono text-xs text-[var(--text-muted)] whitespace-nowrap">
                              {formatDateId(f.date)}
                            </td>
                            <td className="py-3 pr-3">
                              <div className="font-medium text-[var(--text-primary)] line-clamp-1">
                                {f.desc}
                              </div>
                              <div className="text-xs text-[var(--text-muted)]">
                                {f.location || '–'} · PIC: {f.pic || 'Belum ditunjuk'}
                              </div>
                            </td>
                            <td className="py-3 pr-3">
                              <RiskBadge category={f.cat} />
                            </td>
                            <td className="py-3 text-right">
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
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </Panel>
          </BlurFade>

          <BlurFade delay={0.2} direction="up" inView>
            <Panel>
              <PanelHeader
                icon={Activity}
                title="Aktivitas Operasional Terkini"
                subtitle="Log otomatis dari inspeksi, temuan, izin kerja, dan insiden"
              />
              {activityFeed.length === 0 ? (
                <EmptyState
                  title="Belum ada aktivitas tercatat"
                  description="Semua aktivitas yang Anda simpan akan tampil kronologis di sini."
                />
              ) : (
                <div className="k3-stagger space-y-1.5">
                  {activityFeed.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => onNavigate(ev.target)}
                      className="group flex w-full items-start gap-3 rounded-lg p-2.5 text-left hover:bg-[var(--bg-elevated)]/75 transition-colors cursor-pointer"
                    >
                      <span
                        className={cn('mt-1.5 h-2 w-2 rounded-full shrink-0', ev.tone)}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                          {ev.title}
                        </div>
                        <div className="font-mono text-[10.5px] text-[var(--text-muted)]">
                          {formatDateId(ev.date)}
                        </div>
                      </div>
                      <ArrowUpRight className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0 mt-0.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent)]" />
                    </button>
                  ))}
                </div>
              )}
            </Panel>
          </BlurFade>
        </div>

        {/* Right Sticky Rail */}
        <div className="space-y-6 lg:col-span-4 lg:sticky lg:top-20">
          

          <BlurFade delay={0.19} direction="up">
            <Panel>
              <PanelHeader
                icon={ShieldCheck}
                title="Status Penyelesaian Temuan"
                subtitle={`Total ${db.findings.length} temuan tercatat`}
              />
              {db.findings.length === 0 ? (
                <EmptyState
                  title="Belum ada temuan"
                  description="Status Open, Proses, dan Close akan tampil di sini."
                />
              ) : (
                <div>
                  <div className="relative h-[175px] w-full">
                    {mounted && (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={findingDonutData}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={48}
                            outerRadius={70}
                            paddingAngle={3}
                            stroke="none"
                            animationDuration={900}
                          >
                            {findingDonutData.map((entry) => (
                              <Cell
                                key={entry.name}
                                fill={entry.color}
                                fillOpacity={
                                  hoveredDonut === null || hoveredDonut === entry.name
                                    ? 1
                                    : 0.3
                                }
                              />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              backgroundColor: 'var(--bg-elevated)',
                              borderColor: 'var(--border-strong)',
                              borderRadius: '12px',
                              boxShadow: 'var(--shadow-elevated)',
                              fontSize: '12px',
                              color: 'var(--text-primary)',
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    )}
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="font-display text-[26px] font-bold leading-none text-[var(--text-primary)] tabular-nums">
                        {db.findings.length}
                      </span>
                      <span className="mt-1 font-mono text-[9.5px] uppercase tracking-wider text-[var(--text-muted)]">
                        Total Temuan
                      </span>
                    </div>
                  </div>
                  <div className="mt-2 space-y-1 border-t border-[var(--border-default)] pt-2.5">
                    {findingDonutData.map((item) => (
                      <button
                        key={item.name}
                        type="button"
                        onMouseEnter={() => setHoveredDonut(item.name)}
                        onMouseLeave={() => setHoveredDonut(null)}
                        onClick={() => onNavigate('temuan')}
                        className={cn(
                          'flex w-full items-center justify-between rounded-lg px-2 py-1 text-xs transition-colors cursor-pointer',
                          hoveredDonut === item.name
                            ? 'bg-[var(--bg-elevated)]'
                            : 'hover:bg-[var(--bg-elevated)]/60'
                        )}
                      >
                        <span className="flex items-center gap-2 text-[var(--text-secondary)]">
                          <span
                            className="h-2.5 w-2.5 rounded-sm"
                            style={{ backgroundColor: item.color }}
                          />
                          {item.name}
                        </span>
                        <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                          {item.value}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </Panel>
          </BlurFade>

          <BlurFade delay={0.22} direction="up">
            <Panel>
              <PanelHeader
                icon={CalendarClock}
                title="Radar Tenggat Terdekat"
                subtitle="Kepatuhan regulasi, isi ulang APAR & masa izin kerja"
              />
              {upcomingRadar.length === 0 ? (
                <EmptyState
                  title="Tidak ada tenggat aktif"
                  description="Tambahkan jadwal riksa uji, MCU, atau APAR untuk dipantau."
                />
              ) : (
                <div className="space-y-2.5">
                  {upcomingRadar.map((item) => (
                    <motion.button
                      key={item.id}
                      type="button"
                      whileHover={{ x: 2 }}
                      whileTap={{ scale: 0.99 }}
                      transition={{ duration: 0.14 }}
                      onClick={() => onNavigate(item.target)}
                      className="block w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/50 p-3 text-left shadow-[var(--shadow-card)] transition-[transform,box-shadow] duration-200 hover:-translate-y-px hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
                          {item.title}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[10.5px] text-[var(--text-muted)]">
                          <span className="truncate">{item.tag}</span>
                          <span className="shrink-0">·</span>
                          <span className="shrink-0 whitespace-nowrap">
                            {formatDateId(item.date)}
                          </span>
                        </div>
                      </div>
                      <DueCountdownBadge days={daysUntil(item.date)} />
                      </div>
                      <UrgencyBar days={daysUntil(item.date)} />
                    </motion.button>
                  ))}
                </div>
              )}
            </Panel>
          </BlurFade>

          <BlurFade delay={0.24} direction="up">
            <Panel>
              <PanelHeader
                icon={ClipboardCheck}
                title={`Ringkasan PER.03/MEN/1998 (${currentYear})`}
                right={
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onNavigate('kecelakaan')}
                  >
                    Ubah Basis
                  </Button>
                }
              />
              <div className="grid grid-cols-2 gap-2.5 font-mono text-xs">
                {[
                  { k: 'FR', v: formatNumberId(yearStats.fr) },
                  { k: 'SR', v: formatNumberId(yearStats.sr) },
                  { k: 'ALTR', v: formatNumberId(yearStats.altr) },
                  { k: 'IR (%)', v: formatNumberId(yearStats.ir) },
                ].map((m) => (
                  <div
                    key={m.k}
                    className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/60 p-3 shadow-[var(--shadow-card)]"
                  >
                    <div className="text-[10px] text-[var(--text-muted)]">{m.k}</div>
                    <div className="mt-0.5 font-display text-lg font-bold text-[var(--text-primary)] tabular-nums">
                      {m.v}
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          </BlurFade>
        </div>
      </div>
    </div>
  );
}
