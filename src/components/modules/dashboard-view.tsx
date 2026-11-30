'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  FileKey2,
  Filter,
  Flame,
  Grid3X3,
  ListChecks,
  Megaphone,
  Minus,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Triangle,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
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
import { useHse } from '@/lib/store/hse-store';
import { cn, useIsMounted } from '@/lib/utils';
import { AnimatedNumber } from '@/components/ui/animated-number';
import { BlurFade } from '@/components/ui/blur-fade';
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
import type { ModuleSlug } from '@/types/hse';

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
}: {
  onNavigate: (slug: ModuleSlug) => void;
}) {
  const { db, user, theme } = useHse();
  const mounted = useIsMounted();
  const [selectedArea, setSelectedArea] = useState<string>('Semua Area');
  const [chartTab, setChartTab] = useState<'ops' | 'incidents' | 'pyramid' | 'matrix'>('ops');
  const [hoveredTier, setHoveredTier] = useState<number | null>(null);
  const [hiddenSeries, setHiddenSeries] = useState<string[]>([]);
  const toggleSeries = (key: string) =>
    setHiddenSeries((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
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
        color: '#2fbf71',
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
        color: '#ef4444',
      },
      {
        name: 'Proses',
        value: scopedFindings.filter((f) => f.status === 'Proses').length,
        color: '#eab308',
      },
      {
        name: 'Close',
        value: scopedFindings.filter((f) => f.status === 'Close').length,
        color: '#2fbf71',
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
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
        .slice(0, 5),
    [scopedFindings]
  );

  const hour = new Date().getHours();
  const greeting =
    hour < 11
      ? 'Selamat pagi'
      : hour < 15
        ? 'Selamat siang'
        : hour < 19
          ? 'Selamat sore'
          : 'Selamat malam';

  const scoreGrad: [string, string] =
    scoreData.score >= 90
      ? ['#34d399', '#059669']
      : scoreData.score >= 75
        ? ['#a3e635', '#65a30d']
        : scoreData.score >= 60
          ? ['#fbbf24', '#d97706']
          : ['#f87171', '#dc2626'];
  const circumference = 2 * Math.PI * 52;
  const dashOffset = circumference * (1 - scoreData.score / 100);
  const gearCircumference = 2 * Math.PI * 57;
  const gearTeeth = Array.from({ length: 12 }, (_, i) => {
    const coveredDeg = scoreData.score * 3.6;
    return Math.min(1, Math.max(0, (coveredDeg - i * 30) / 30));
  });

  const spotlightStyle = {
    '--spotlight-card-surface': 'var(--bg-surface)',
    '--spotlight-card-border': 'var(--border-default)',
    '--spotlight-card-shadow': 'none',
  } as React.CSSProperties;

  return (
    <div className="space-y-6">
      {/* Command Center Top Banner with Animated Grid & Border Beam */}
      <BlurFade delay={0} direction="up">
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-12">
          {/* Tile salam — satu-satunya tile tinta */}
          <div className="k3-hero relative overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[image:var(--hero-grad)] k3-hero-pan k3-sheen p-5 shadow-[var(--shadow-card)] col-span-2 lg:col-span-8 sm:p-6">
            <span aria-hidden="true" className="k3-hazard-dash absolute inset-x-0 top-0 h-1.5" />
            <div className="flex flex-wrap items-start justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[var(--accent)]">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent)] opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--accent)]" />
                </span>
                Live Telemetry K3
              </span>
              <LiveClock />
            </div>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-[-0.02em] text-[var(--hero-fg)] sm:text-4xl">
              {greeting}, {user?.name}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-[var(--hero-dim)]">
              Pusat kendali operasional HSE terintegrasi. Pantau risiko aktif,
              tindak lanjut temuan, kesiapan APAR, dan kepatuhan regulasi secara
              real-time.
            </p>
          </div>

          {/* Tile status hari ini — kertas, berdekorasi roda gigi */}
          <div className="relative overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] col-span-2 lg:col-span-4">
            <svg
              aria-hidden="true"
              viewBox="0 0 144 144"
              className="k3-spin-slow absolute -bottom-10 -right-10 h-36 w-36"
            >
              {Array.from({ length: 12 }).map((_, i) => (
                <rect
                  key={i}
                  x="68.5"
                  y="4"
                  width="7"
                  height="11"
                  rx="2"
                  transform={`rotate(${i * 30} 72 72)`}
                  fill="var(--bg-subtle)"
                />
              ))}
              <circle
                cx="72"
                cy="72"
                r="57"
                fill="none"
                stroke="var(--bg-subtle)"
                strokeWidth="5"
              />
            </svg>
            <div className="relative">
              <div className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--text-muted)]">
                Hari Ini
              </div>
              <div
                className={cn(
                  'mt-1.5 font-display text-[22px] font-bold leading-tight',
                  dailyDoneToday
                    ? 'text-[var(--status-ok)]'
                    : 'text-[var(--status-warn)]'
                )}
              >
                {dailyDoneToday ? 'Sudah Inspeksi' : 'Belum Inspeksi'}
              </div>
              <div className="mt-1 text-xs text-[var(--text-secondary)]">
                Streak Inspeksi: <strong>{streak} hari</strong>
              </div>
            </div>
          </div>

          {/* Tile aksi cepat 2x2 */}
          <button
            type="button"
            onClick={() => onNavigate('harian')}
            className="flex cursor-pointer items-center gap-3 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 text-left shadow-[var(--shadow-card)] transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-elevated)] active:scale-[0.98] col-span-1 lg:col-span-3"
          >
            <span className="k3-diamond flex h-9 w-9 shrink-0 rotate-45 items-center justify-center rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-ink)]">
              <ListChecks className="h-4 w-4" />
            </span>
            <span className="text-[13px] font-semibold text-[var(--text-primary)]">
              Inspeksi Harian
            </span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('tbm')}
            className="flex cursor-pointer items-center gap-3 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 text-left shadow-[var(--shadow-card)] transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-elevated)] active:scale-[0.98] col-span-1 lg:col-span-3"
          >
            <span className="k3-diamond flex h-9 w-9 shrink-0 rotate-45 items-center justify-center rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-ink)]">
              <Megaphone className="h-4 w-4" />
            </span>
            <span className="text-[13px] font-semibold text-[var(--text-primary)]">
              TBM ({scopedTbm.length})
            </span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('temuan')}
            className="flex cursor-pointer items-center gap-3 rounded-2xl border border-[var(--border-default)] bg-[image:var(--hero-grad)] p-4 text-left shadow-[var(--shadow-card)] transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-elevated)] active:scale-[0.98] col-span-1 lg:col-span-3"
          >
            <span className="k3-diamond flex h-9 w-9 shrink-0 rotate-45 items-center justify-center rounded-lg border border-white/25 bg-white/10 text-[#FFF7ED]">
              <Plus className="h-4 w-4" />
            </span>
            <span className="text-[13px] font-semibold text-[#FFF7ED]">
              Catat Temuan
            </span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('izin')}
            className="flex cursor-pointer items-center gap-3 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 text-left shadow-[var(--shadow-card)] transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-elevated)] active:scale-[0.98] col-span-1 lg:col-span-3"
          >
            <span className="k3-diamond flex h-9 w-9 shrink-0 rotate-45 items-center justify-center rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-ink)]">
              <FileKey2 className="h-4 w-4" />
            </span>
            <span className="text-[13px] font-semibold text-[var(--text-primary)]">
              Izin Kerja
            </span>
          </button>

          {/* Tile filter area — bilah ramping */}
          <div className="flex items-center gap-2.5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-3 shadow-[var(--shadow-card)] col-span-2 lg:col-span-12">
            <Filter className="h-4 w-4 shrink-0 text-[var(--accent-ink)]" />
            <span className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--text-muted)]">
              Area:
            </span>
            <select
              aria-label="Filter Area Kerja Dashboard"
              value={activeArea}
              onChange={(e) => setSelectedArea(e.target.value)}
              className="min-w-0 flex-1 cursor-pointer bg-transparent text-sm font-semibold text-[var(--text-primary)] outline-none"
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
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-[var(--border-default)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <RotateCcw className="h-2.5 w-2.5" />
                Reset
              </button>
            )}
          </div>

          {/* Perlu perhatian — tanpa kotak, langsung di kanvas */}
          {alerts.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 px-1 col-span-2 lg:col-span-12">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] mr-1">
                Perlu Perhatian:
              </span>
              {alerts.map((al) => (
                <motion.button
                  key={al.label}
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ duration: 0.14 }}
                  onClick={() => onNavigate(al.target)}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium cursor-pointer',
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
        </section>
      </BlurFade>

      {/* Ticker aktivitas terakhir — berjalan terus, berhenti saat hover */}
      {activityFeed.length > 0 && (
        <BlurFade delay={0.01} direction="up">
          <div className="k3-marquee flex items-center gap-3 overflow-hidden rounded-full border border-[var(--border-default)] bg-[image:var(--surface-grad)] py-1.5 pl-3.5 pr-2 shadow-[var(--shadow-card)]">
            <span className="flex shrink-0 items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--accent-ink)]">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent)] opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
              </span>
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
        </BlurFade>
      )}

      {/* Fokus Hari Ini — misi harian yang bisa diketuk */}
      <BlurFade delay={0.02} direction="up">
        <Panel>
          <PanelHeader
            title="Fokus Hari Ini"
            subtitle="Empat hal yang menentukan skor kesiapan hari ini — ketuk untuk membuka modulnya"
          />
          <div className="k3-stagger grid grid-cols-2 gap-2.5 lg:grid-cols-4">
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
                label: 'Temuan Lewat Tenggat',
                status:
                  overdueFindings.length > 0
                    ? `${overdueFindings.length} perlu ditutup`
                    : 'Tidak ada',
                tone: overdueFindings.length > 0 ? 'danger' : 'ok',
                Icon: AlertTriangle,
                target: 'temuan',
              },
              {
                label: 'APAR Kedaluwarsa',
                status:
                  aparExpired > 0
                    ? `${aparExpired} unit lewat isi ulang`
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
                  className="group flex cursor-pointer items-center gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/60 p-3 text-left shadow-[var(--shadow-card)] transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-elevated)] active:scale-[0.98]"
                >
                  <span
                    className={cn(
                      'k3-diamond flex h-9 w-9 shrink-0 rotate-45 items-center justify-center rounded-lg border',
                      chipCls
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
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

      {/* Primary KPI Grid with Interactive SpotlightCards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <BlurFade delay={0.04} direction="up">
          <SpotlightCard title="Buka modul Inspeksi Rutin" onClick={() => onNavigate('inspeksi')}
            theme={theme}
            spotlightColor="#2fbf71"
            intensity={0.45}
            borderGlow={0}
            style={spotlightStyle}
            className="!rounded-2xl !p-5 h-full flex flex-col justify-between shadow-[var(--shadow-card)] transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-elevated)] cursor-pointer"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  Inspeksi Bulan Ini
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-lg rotate-45 k3-diamond border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
                  <ClipboardCheck className="h-[18px] w-[18px]" />
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <div className="font-display text-4xl font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                  <AnimatedNumber value={inspThisMonth} />
                </div>
                <span className="text-xs text-[var(--text-muted)]">
                  total {scopedInspections.length} riwayat
                </span>
                <DeltaChip delta={inspThisMonth - inspLastMonth} />
              </div>
            </div>
            <MiniSparkBars values={inspSparkline} color="var(--text-muted)" />
          </SpotlightCard>
        </BlurFade>

        <BlurFade delay={0.07} direction="up">
          <SpotlightCard title="Buka modul Temuan" onClick={() => onNavigate('temuan')}
            theme={theme}
            spotlightColor="#2fbf71"
            intensity={0.45}
            borderGlow={0}
            style={spotlightStyle}
            className="!rounded-2xl !p-5 h-full flex flex-col justify-between shadow-[var(--shadow-card)] transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-elevated)] cursor-pointer"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  Temuan Terbuka
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-lg rotate-45 k3-diamond border border-[var(--status-warn)]/30 bg-[var(--status-warn)]/10 text-[var(--status-warn)]">
                  <AlertTriangle className="h-[18px] w-[18px]" />
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <div className="font-display text-4xl font-bold tracking-[-0.02em] text-[var(--accent)]">
                  <AnimatedNumber value={openFindings.length} />
                </div>
                <span className="text-xs text-[var(--text-muted)]">
                  {closeRate}% close rate
                </span>
                <DeltaChip delta={findingsThisMonth - findingsLastMonth} neutral />
              </div>
            </div>
            <MiniSparkBars values={findingsSparkline} color="var(--accent)" />
          </SpotlightCard>
        </BlurFade>

        <BlurFade delay={0.1} direction="up">
          <SpotlightCard title="Buka modul Temuan" onClick={() => onNavigate('temuan')}
            theme={theme}
            spotlightColor={overdueFindings.length > 0 ? '#ef4444' : '#2fbf71'}
            intensity={0.45}
            borderGlow={0}
            style={{
              '--spotlight-card-surface':
                overdueFindings.length > 0
                  ? 'var(--bg-surface)'
                  : 'var(--bg-surface)',
              '--spotlight-card-border':
                overdueFindings.length > 0
                  ? 'rgba(239, 68, 68, 0.42)'
                  : 'var(--border-default)',
              '--spotlight-card-shadow': 'none',
            } as React.CSSProperties}
            className="!rounded-2xl !p-5 h-full flex flex-col justify-between shadow-[var(--shadow-card)] transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-elevated)] cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                Lewat Tenggat (Overdue)
              </span>
              <span
                className={cn(
                  'flex h-9 w-9 items-center justify-center rounded-lg rotate-45 k3-diamond border',
                  overdueFindings.length > 0
                    ? 'border-[var(--status-danger)]/30 bg-[var(--status-danger)]/10'
                    : 'border-[var(--border-default)] bg-[var(--bg-elevated)]'
                )}
              >
                <ShieldAlert
                  className={cn(
                    'h-[18px] w-[18px]',
                    overdueFindings.length > 0
                      ? 'text-[var(--status-danger)] animate-pulse'
                      : 'text-[var(--text-muted)]'
                  )}
                />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <div
                className={cn(
                  'font-display text-4xl font-bold tracking-[-0.02em]',
                  overdueFindings.length > 0
                    ? 'text-[var(--status-danger)]'
                    : 'text-[var(--text-primary)]'
                )}
              >
                <AnimatedNumber value={overdueFindings.length} />
              </div>
              <span className="text-xs text-[var(--text-muted)]">
                perlu penutupan segera
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)]">
              <span>Target nol overdue</span>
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
          <SpotlightCard title="Buka modul Kecelakaan & Statistik" onClick={() => onNavigate('kecelakaan')}
            theme={theme}
            spotlightColor="#4cc984"
            intensity={0.45}
            borderGlow={0}
            style={spotlightStyle}
            className="!rounded-2xl !p-5 h-full flex flex-col justify-between shadow-[var(--shadow-card)] transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-elevated)] cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                Frequency Rate {currentYear}
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-lg rotate-45 k3-diamond border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Activity className="h-[18px] w-[18px]" />
                </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <div className="font-display text-4xl font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                <AnimatedNumber value={yearStats.fr} decimals={2} />
              </div>
              <span className="text-xs text-[var(--text-muted)]">
                per 1 jt jam kerja
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)]">
              <span>SR: {formatNumberId(yearStats.sr)}</span>
              <span>IR: {formatNumberId(yearStats.ir)}%</span>
            </div>
          </SpotlightCard>
        </BlurFade>
      </div>

      {/* 6 Secondary Safety Pulse Indicators */}
      <BlurFade delay={0.14} direction="up">
        <div className="k3-stagger grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            {
              label: `Insiden ${currentYear}`,
              target: 'kecelakaan',
              val: String(yearStats.incCount),
              sub: `${yearStats.nearMissCount} near miss`,
              Icon: AlertOctagon,
              accent: 'border-l-[var(--status-danger)]',
            },
            {
              label: 'Close Rate',
              target: 'temuan',
              val: `${closeRate}%`,
              sub: `${scopedFindings.length - openFindings.length}/${scopedFindings.length} temuan`,
              Icon: CheckCircle2,
              accent: 'border-l-[var(--status-ok)]',
            },
            {
              label: 'Kritikal Aktif',
              target: 'temuan',
              val: String(criticalActive),
              sub: 'Ekstrim + Tinggi',
              Icon: ShieldAlert,
              accent: 'border-l-[var(--status-high)]',
            },
            {
              label: 'Man Power',
              target: 'kecelakaan',
              val: latestManpower ? String(latestManpower.total) : '–',
              sub: latestManpower ? formatDateId(latestManpower.date) : 'Belum tercatat',
              Icon: Users,
              accent: 'border-l-[var(--status-info)]',
            },
            {
              label: 'Hari Tanpa Insiden',
              target: 'kecelakaan',
              val: safeWorkdays === null ? 'Zero' : String(safeWorkdays),
              sub: safeWorkdays === null ? 'Belum ada insiden' : 'hari berturut-turut',
              Icon: ShieldCheck,
              accent: 'border-l-[var(--status-ok)]',
            },
            {
              label: 'Izin Kerja Aktif',
              target: 'izin',
              val: String(scopedPermits.filter((p) => p.status === 'Aktif').length),
              sub: `${scopedApar.length} APAR · ${scopedTbm.length} TBM`,
              Icon: Flame,
              accent: 'border-l-[var(--status-warn)]',
            },
          ].map((item) => {
            const Icon = item.Icon;
            return (
              <div
                key={item.label}
                role="button"
                tabIndex={0}
                onClick={() => onNavigate(item.target as ModuleSlug)}
                className={cn(
                  'cursor-pointer rounded-2xl border border-[var(--border-default)] border-l-[3px] bg-[var(--bg-surface)] px-3.5 py-3.5 shadow-[var(--shadow-card)] transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-elevated)]',
                  item.accent
                )}
              >
                <div className="flex items-center justify-between text-[var(--text-muted)]">
                  <span className="font-mono text-[10px] uppercase tracking-wider truncate">
                    {item.label}
                  </span>
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                </div>
                <div className="mt-1 font-display text-2xl font-bold text-[var(--text-primary)] tabular-nums">
                  {item.val}
                </div>
                <div className="text-[11px] text-[var(--text-muted)] truncate">
                  {item.sub}
                </div>
              </div>
            );
          })}
        </div>
      </BlurFade>

<BlurFade delay={0.16} direction="up">
        <Panel>
          <PanelHeader
            title="Skor Kesiapan K3 Hari Ini"
            subtitle="Kalkulasi otomatis dari kepatuhan, APAR & temuan"
          />
          <div className="flex flex-col items-center py-2 lg:flex-row lg:gap-10">
            <div className="relative h-44 w-44 shrink-0">
              <svg
                aria-hidden="true"
                viewBox="0 0 144 144"
                className="absolute left-1/2 top-1/2 h-52 w-52 -translate-x-1/2 -translate-y-1/2"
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
                    {frac > 0 && (
                      <rect
                        x="68.5"
                        y="4"
                        width="7"
                        height="11"
                        rx="2"
                        transform={`rotate(${i * 30} 72 72)`}
                        fill={scoreGrad[1]}
                        fillOpacity={frac}
                      />
                    )}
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
                        gearCircumference * (1 - scoreData.score / 100),
                    }}
                    transition={{ duration: 0.9, ease: [0.23, 1, 0.32, 1] }}
                  />
                </g>
              </svg>
              <svg viewBox="0 0 120 120" className="relative h-full w-full -rotate-90">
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
                <span className="font-display text-5xl font-bold text-[var(--text-primary)] tabular-nums">
                  <AnimatedNumber value={scoreData.score} />
                </span>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  {scoreData.grade}
                </span>
              </div>
            </div>

            {scoreData.penalties.length > 0 ? (
              <ul className="mt-4 w-full space-y-2 border-t border-[var(--border-default)] pt-4 lg:mt-0 lg:w-auto lg:min-w-[320px] lg:flex-1 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
                {scoreData.penalties.map((p) => (
                  <li key={p.label}>
                    <button
                      type="button"
                      onClick={() => onNavigate(penaltyTarget(p.label))}
                      className="group flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors hover:bg-[var(--bg-elevated)]"
                    >
                    <span className="text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]">
                      {p.label}
                      {p.count > 1 ? ` (${p.count})` : ''}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="font-mono font-semibold text-[var(--status-danger)] tabular-nums">
                        −{p.count * p.weight}
                      </span>
                      <ArrowUpRight className="h-3 w-3 shrink-0 text-[var(--text-muted)] opacity-0 transition-opacity group-hover:opacity-100" />
                    </span>
                    </button>
                  </li>
                ))}
                                    <li className="mt-3 flex w-full items-center justify-between gap-2 border-t border-[var(--border-default)] pt-3 text-xs">
                  <span className="text-[var(--text-muted)]">
                  Potensi pulih jika semua ditindak
                  </span>
                  <span className="font-mono font-semibold text-[var(--status-ok)] tabular-nums">
                  +
                  {scoreData.penalties.reduce(
                  (a, p) => a + p.count * p.weight,
                  0
                  )}{' '}
                  pts
                  </span>
                  </li>
              </ul>

            ) : (
              <p className="mt-3 text-center text-xs text-[var(--status-ok)]">
                Semua indikator patuh tanpa pengurang hari ini.
              </p>
            )}
          </div>
        </Panel>
      </BlurFade>

      {/* Main Bento Cockpit */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="space-y-6 lg:col-span-8 min-w-0">
          <BlurFade delay={0.16} direction="up">
            <Panel>
              <PanelHeader
                title={`Pusat Telemetri & Analitik K3 (${currentYear})`}
                subtitle={
                  isAreaFiltered
                    ? `Menampilkan data khusus area: ${activeArea}`
                    : 'Grafik proaktif inspeksi & temuan, tren insiden, piramida Bird, dan heatmap risiko 5×5'
                }
                right={
                  <div className="inline-flex flex-wrap rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] p-0.5">
                    {(
                      [
                        { id: 'ops', label: 'Inspeksi & Temuan', Icon: BarChart3 },
                        { id: 'incidents', label: 'Insiden', Icon: Activity },
                        { id: 'pyramid', label: 'Piramida', Icon: Triangle },
                        { id: 'matrix', label: 'Heatmap 5×5', Icon: Grid3X3 },
                      ] as const
                    ).map(({ id, label, Icon }) => {
                      const active = chartTab === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setChartTab(id)}
                          className={cn(
                            'relative inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer',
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
                          color: '#2fbf71',
                        },
                        {
                          key: 'temuan',
                          label: `Temuan Bahaya (${scopedFindings.length})`,
                          color: '#f59e0b',
                        },
                        {
                          key: 'tbm',
                          label: `Toolbox Meeting (${scopedTbm.length})`,
                          color: '#2dd4bf',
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
                                <stop offset="5%" stopColor="#2fbf71" stopOpacity={0.35} />
                                <stop offset="95%" stopColor="#2fbf71" stopOpacity={0.02} />
                              </linearGradient>
                              <linearGradient id="gradFind" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.32} />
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
                              stroke="#2fbf71"
                              strokeWidth={2.2}
                              fill="url(#gradInsp)"
                              dot={{ r: 2.5, fill: '#2fbf71', stroke: 'var(--bg-surface)', strokeWidth: 1.5 }}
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
                              stroke="#2dd4bf"
                              strokeWidth={1.8}
                              fill="#2dd4bf"
                              fillOpacity={0.08}
                              dot={{ r: 2, fill: '#2dd4bf', stroke: 'var(--bg-surface)', strokeWidth: 1.5 }}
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
                                  <stop offset="0%" stopColor="#f87171" />
                                  <stop offset="100%" stopColor="#dc2626" />
                                </linearGradient>
                                <linearGradient id="gradNearMissDash" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="0%" stopColor="#5eead4" />
                                  <stop offset="100%" stopColor="#14b8a6" />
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
                            color: '#2fbf71',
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
              </AnimatePresence>
            </Panel>
          </BlurFade>

          <BlurFade delay={0.18} direction="up" inView>
            <Panel>
              <PanelHeader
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

              <div className="k3-stagger mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {riskDist.map((item, idx) => {
                  const barColors: Record<string, string> = {
                    Ekstrim: 'k3-grad-danger',
                    Tinggi: 'k3-grad-high',
                    Sedang: 'k3-grad-warn',
                    Rendah: 'k3-grad-ok',
                  };
                  return (
                    <div
                      key={item.cat}
                      role="button"
                      tabIndex={0}
                      onClick={() => onNavigate('temuan')}
                      className="cursor-pointer rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/60 p-3 shadow-[var(--shadow-card)] transition-colors hover:border-[var(--border-strong)]"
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
                    </div>
                  );
                })}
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
                              <Cell key={entry.name} fill={entry.color} />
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
                  <div className="mt-2 space-y-2 border-t border-[var(--border-default)] pt-3">
                    {findingDonutData.map((item) => (
                      <div
                        key={item.name}
                        className="flex items-center justify-between text-xs"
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
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Panel>
          </BlurFade>

          <BlurFade delay={0.22} direction="up">
            <Panel>
              <PanelHeader
                title="Radar Tenggat Terdekat"
                subtitle="Kepatuhan regulasi, isi ulang APAR & masa izin kerja"
                right={
                  <CalendarClock className="h-4 w-4 text-[var(--text-muted)]" />
                }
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
