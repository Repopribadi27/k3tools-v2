'use client';

import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  ClipboardCheck,
  Filter,
  Flame,
  Megaphone,
  RotateCcw,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useHse } from '@/lib/store/hse-store';
import { cn } from '@/lib/utils';
import { AnimatedNumber } from '@/components/ui/animated-number';
import { PageHeader, Panel, PanelHeader } from '@/components/ui/primitives';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const QUARTERS: Array<{ id: 'all' | 'q1' | 'q2' | 'q3' | 'q4'; label: string; months: number[] }> = [
  { id: 'all', label: '1 Tahun', months: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
  { id: 'q1', label: 'TW 1', months: [0, 1, 2] },
  { id: 'q2', label: 'TW 2', months: [3, 4, 5] },
  { id: 'q3', label: 'TW 3', months: [6, 7, 8] },
  { id: 'q4', label: 'TW 4', months: [9, 10, 11] },
];

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--bg-elevated)',
  border: '1px solid var(--border-default)',
  borderRadius: 12,
  boxShadow: 'var(--shadow-elevated)',
  fontSize: 12,
  color: 'var(--text-primary)',
} as const;

const AXIS_TICK = { fill: 'var(--text-muted)', fontSize: 11 } as const;

const CAT_COLORS: Record<string, string> = {
  Rendah: 'var(--status-ok)',
  Sedang: 'var(--chart-tertiary)',
  Tinggi: 'var(--status-high)',
  Ekstrim: 'var(--status-danger)',
};

function StatCard({
  icon: Icon,
  tint,
  value,
  suffix = '',
  label,
  sub,
}: {
  icon: typeof Activity;
  tint: string;
  value: number;
  suffix?: string;
  label: string;
  sub: string;
}) {
  return (
    <div className="rounded-2xl border border-[var(--border-default)] bg-[image:var(--surface-grad)] p-4 shadow-[var(--shadow-card)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="font-display text-3xl font-bold tabular-nums text-[var(--text-primary)]">
            <AnimatedNumber value={value} suffix={suffix} />
          </div>
          <div className="mt-1 text-[12px] font-semibold text-[var(--text-secondary)]">{label}</div>
          <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">{sub}</div>
        </div>
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          style={{ backgroundColor: `${tint}1f`, color: tint }}
        >
          <Icon className="h-5 w-5" />
        </span>
      </div>
    </div>
  );
}

export function AnalitikView() {
  const { db } = useHse();
  const year = new Date().getFullYear();
  const today = new Date().toISOString().slice(0, 10);
  const [quarter, setQuarter] = useState<'all' | 'q1' | 'q2' | 'q3' | 'q4'>('all');
  const [selectedArea, setSelectedArea] = useState('Semua Area');

  const availableAreas = useMemo(() => {
    const set = new Set<string>();
    db.findings.forEach((f) => f.location?.trim() && set.add(f.location.trim()));
    db.inspections.forEach((i) => i.area?.trim() && set.add(i.area.trim()));
    db.tbm.forEach((t) => t.area?.trim() && set.add(t.area.trim()));
    db.incidents.forEach((x) => x.loc?.trim() && set.add(x.loc.trim()));
    db.apar.forEach((a) => a.lokasi?.trim() && set.add(a.lokasi.trim()));
    return ['Semua Area', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [db]);

  const activeArea = availableAreas.includes(selectedArea) ? selectedArea : 'Semua Area';
  const isAreaFiltered = activeArea !== 'Semua Area';
  const quarterMeta = QUARTERS.find((q) => q.id === quarter) || QUARTERS[0];

  const data = useMemo(() => {
    const monthIndices = quarterMeta.months;
    const monthPrefixes = new Set(
      monthIndices.map((m) => `${year}-${String(m + 1).padStart(2, '0')}`)
    );
    const inPeriod = (ds?: string) => {
      if (!ds) return false;
      if (quarter === 'all') return ds.startsWith(String(year));
      return monthPrefixes.has(ds.slice(0, 7));
    };

    const scopedIncidents = db.incidents.filter(
      (r) => (!isAreaFiltered || (r.loc || '').trim() === activeArea) && inPeriod(r.date)
    );
    const scopedInspections = db.inspections.filter(
      (r) => (!isAreaFiltered || (r.area || '').trim() === activeArea) && inPeriod(r.date)
    );
    const scopedTbm = db.tbm.filter(
      (r) => (!isAreaFiltered || (r.area || '').trim() === activeArea) && inPeriod(r.date)
    );
    const scopedFindings = db.findings.filter(
      (r) => (!isAreaFiltered || (r.location || '').trim() === activeArea) && (quarter === 'all' || inPeriod(r.date))
    );
    const scopedApar = isAreaFiltered
      ? db.apar.filter((a) => (a.lokasi || '').trim() === activeArea)
      : db.apar;

    const monthKey = (m: number) => `${year}-${String(m + 1).padStart(2, '0')}`;

    const trenInsiden = monthIndices.map((i) => {
      const mk = monthKey(i);
      const rows = scopedIncidents.filter((r) => (r.date || '').startsWith(mk));
      return { bulan: MONTHS[i], insiden: rows.length, lti: rows.filter((r) => r.lti).length };
    });

    const aktivitas = monthIndices.map((i) => {
      const mk = monthKey(i);
      return {
        bulan: MONTHS[i],
        inspeksi: scopedInspections.filter((r) => (r.date || '').startsWith(mk)).length,
        tbm: scopedTbm.filter((r) => (r.date || '').startsWith(mk)).length,
      };
    });

    const temuanCat = (['Rendah', 'Sedang', 'Tinggi', 'Ekstrim'] as const)
      .map((cat) => ({
        name: cat,
        value: scopedFindings.filter((f) => f.cat === cat).length,
        color: CAT_COLORS[cat],
      }))
      .filter((d) => d.value > 0);

    const statusCounts = (['Open', 'Proses', 'Close'] as const).map((st) => ({
      status: st,
      value: scopedFindings.filter((f) => f.status === st).length,
    }));

    const ltiCount = scopedIncidents.filter((r) => r.lti).length;
    const temuanSelesai = scopedFindings.filter((f) => f.status === 'Close').length;
    const temuanTerbuka = scopedFindings.length - temuanSelesai;
    const aparKedaluwarsa = scopedApar.filter((a) => a.exp && a.exp < today).length;
    const aparBaik = scopedApar.filter((a) => a.kondisi === 'Baik' && (!a.exp || a.exp >= today)).length;

    const bulanTersibuk = aktivitas.reduce(
      (best, cur, i) =>
        cur.inspeksi + cur.tbm > aktivitas[best].inspeksi + aktivitas[best].tbm ? i : best,
      0
    );
    const bulanInsidenMax = trenInsiden.reduce(
      (best, cur, i) => (cur.insiden > trenInsiden[best].insiden ? i : best),
      0
    );

    const proactiveCount = scopedInspections.length + scopedTbm.length;
    const reactiveCount = scopedIncidents.length + temuanTerbuka;
    const ratioTotal = proactiveCount + reactiveCount;
    const proactivePct = ratioTotal > 0 ? Math.round((proactiveCount / ratioTotal) * 100) : 100;

    return {
      trenInsiden,
      aktivitas,
      temuanCat,
      statusCounts,
      totalTemuan: scopedFindings.length,
      totalInsiden: scopedIncidents.length,
      totalTbm: scopedTbm.length,
      proactiveCount,
      reactiveCount,
      proactivePct,
      rasioLti: scopedIncidents.length
        ? Math.round((ltiCount / scopedIncidents.length) * 100)
        : 0,
      persenSelesai: scopedFindings.length
        ? Math.round((temuanSelesai / scopedFindings.length) * 100)
        : 0,
      totalApar: scopedApar.length,
      aparKedaluwarsa,
      persenAparSehat: scopedApar.length ? Math.round((aparBaik / scopedApar.length) * 100) : 0,
      bulanTersibuk: aktivitas[bulanTersibuk]?.bulan || MONTHS[0],
      bulanInsidenMax: trenInsiden[bulanInsidenMax]?.bulan || MONTHS[0],
      insidenMax: trenInsiden[bulanInsidenMax]?.insiden || 0,
    };
  }, [db, year, today, quarter, quarterMeta, activeArea, isAreaFiltered]);

  const insights: Array<{ icon: typeof Activity; tint: string; text: string }> = [
    {
      icon: TrendingUp,
      tint: 'var(--chart-primary)',
      text: `Aktivitas pencegahan paling padat terjadi di bulan ${data.bulanTersibuk} — gabungan inspeksi terjadwal dan toolbox meeting.`,
    },
    {
      icon: AlertTriangle,
      tint: 'var(--status-danger)',
      text:
        data.totalInsiden > 0
          ? `Insiden terbanyak tercatat di bulan ${data.bulanInsidenMax} (${data.insidenMax} kasus) dengan rasio LTI ${data.rasioLti}% dari total insiden tahun ini.`
          : 'Belum ada insiden tercatat tahun ini — pertahankan dan lengkapi pencatatan near-miss agar tren tetap terbaca.',
    },
    {
      icon: ClipboardCheck,
      tint: 'var(--chart-secondary)',
      text: `${data.persenSelesai}% temuan sudah berstatus Close dari total ${data.totalTemuan} temuan — ${
        data.persenSelesai >= 80
          ? 'tindak lanjut berjalan baik.'
          : 'masih perlu dorongan penyelesaian ke PIC terkait.'
      }`,
    },
    {
      icon: Flame,
      tint: 'var(--chart-tertiary)',
      text:
        data.aparKedaluwarsa > 0
          ? `${data.aparKedaluwarsa} unit APAR sudah melewati tanggal kedaluwarsa — jadwalkan pengisian ulang sebelum inspeksi berikutnya.`
          : `Seluruh ${data.totalApar} unit APAR belum kedaluwarsa; ${data.persenAparSehat}% dalam kondisi Baik.`,
    },
  ];

  return (
    <div className="space-y-6 k3-stagger">
      <PageHeader
        icon={TrendingUp}
        eyebrow="Modul 16 — Laporan & Sistem"
        title="Analitik & Tren"
        description={`Potret tren keselamatan ${year} (${quarterMeta.label}${isAreaFiltered ? ` · ${activeArea}` : ''}): insiden, aktivitas pencegahan, profil risiko temuan, dan rasio kendali proaktif.`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] p-0.5">
              {QUARTERS.map((q) => {
                const active = quarter === q.id;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setQuarter(q.id)}
                    className={cn(
                      'relative rounded-lg px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors cursor-pointer',
                      active
                        ? 'text-[var(--text-primary)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="analitik-quarter-pill"
                        transition={{ type: 'spring', duration: 0.3, bounce: 0 }}
                        className="absolute inset-0 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)]"
                      />
                    )}
                    <span className="relative z-10">{q.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1.5">
              <Filter className="h-3.5 w-3.5 text-[var(--accent)] shrink-0" />
              <select
                aria-label="Filter area analitik"
                value={activeArea}
                onChange={(e) => setSelectedArea(e.target.value)}
                className="cursor-pointer bg-transparent text-xs font-medium text-[var(--text-primary)] outline-none max-w-[160px]"
              >
                {availableAreas.map((ar) => (
                  <option key={ar} value={ar}>
                    {ar}
                  </option>
                ))}
              </select>
              {(quarter !== 'all' || isAreaFiltered) && (
                <button
                  type="button"
                  onClick={() => {
                    setQuarter('all');
                    setSelectedArea('Semua Area');
                  }}
                  title="Reset filter analitik"
                  className="ml-1 inline-flex cursor-pointer items-center text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <RotateCcw className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          icon={Activity}
          tint="var(--status-danger)"
          value={data.totalInsiden}
          label={`Insiden (${quarterMeta.label})`}
          sub={`Rasio LTI ${data.rasioLti}% dari total kasus`}
        />
        <StatCard
          icon={ClipboardCheck}
          tint="var(--chart-primary)"
          value={data.persenSelesai}
          suffix="%"
          label="Temuan Selesai"
          sub={`${data.totalTemuan} total temuan tercatat`}
        />
        <StatCard
          icon={Megaphone}
          tint="var(--chart-secondary)"
          value={data.totalTbm}
          label="Toolbox Meeting"
          sub={`Sesi TBM (${quarterMeta.label})`}
        />
        <StatCard
          icon={Flame}
          tint="var(--chart-tertiary)"
          value={data.persenAparSehat}
          suffix="%"
          label="APAR Sehat"
          sub={`${data.aparKedaluwarsa} kedaluwarsa dari ${data.totalApar}`}
        />
      </div>

      {/* Proaktif vs Reaktif Safety Ratio Meter */}
      <Panel>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="font-display text-sm font-bold text-[var(--text-primary)]">
              Indeks Kendali Proaktif vs Reaktif ({quarterMeta.label})
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Membandingkan aksi pencegahan ({data.proactiveCount} inspeksi &amp; TBM) terhadap beban korektif ({data.reactiveCount} insiden &amp; temuan terbuka).
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="font-mono text-xs font-semibold text-[var(--accent)] tabular-nums">
              {data.proactivePct}% Proaktif
            </span>
            <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
              {100 - data.proactivePct}% Reaktif
            </span>
          </div>
        </div>
        <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
          <div
            className="k3-fill k3-grad-accent h-full"
            style={{ width: `${data.proactivePct}%` }}
          />
          <div
            className="k3-fill k3-grad-danger h-full"
            style={{ width: `${100 - data.proactivePct}%` }}
          />
        </div>
      </Panel>

      <div className="grid gap-5 xl:grid-cols-2">
        <Panel>
          <PanelHeader
            icon={Activity}
            title="Tren Insiden & LTI"
            subtitle={`Jumlah kasus per bulan — ${year}`}
          />
          <div className="h-[260px] p-4 sm:p-5">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart barCategoryGap="28%" data={data.trenInsiden} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="var(--border-subtle)" vertical={false} />
                <XAxis dataKey="bulan" tick={AXIS_TICK} axisLine={false} tickLine={false} interval="preserveStartEnd" tickMargin={6} />
                <YAxis width={36} tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'var(--bg-subtle)' }} />
                <defs>
                <linearGradient id="gradInsidenAn" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F48B98" />
                  <stop offset="100%" stopColor="#D1384D" />
                </linearGradient>
              </defs>
              <Bar dataKey="insiden" name="Insiden" fill="url(#gradInsidenAn)" radius={[5, 5, 0, 0]} maxBarSize={26} background={{ fill: 'var(--bg-subtle)', radius: 5 }} animationDuration={900}>
                <LabelList
                  dataKey="insiden"
                  position="top"
                  formatter={(value) => (Number(value) > 0 ? Number(value) : '')}
                  style={{ fill: 'var(--text-muted)', fontSize: 10, fontFamily: 'var(--font-mono)' }}
                />
              </Bar>
                <Line type="linear" dataKey="lti" name="LTI" stroke="#E8965A" strokeWidth={2.5} dot={{ r: 3, stroke: 'var(--bg-surface)', strokeWidth: 1.5 }} activeDot={{ r: 4.5, stroke: 'var(--bg-surface)', strokeWidth: 1.5 }} animationDuration={900} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            icon={ClipboardCheck}
            title="Aktivitas Pencegahan per Bulan"
            subtitle="Inspeksi terjadwal dan toolbox meeting"
          />
          <div className="h-[260px] p-4 sm:p-5">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.aktivitas} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="var(--border-subtle)" vertical={false} />
                <XAxis dataKey="bulan" tick={AXIS_TICK} axisLine={false} tickLine={false} interval="preserveStartEnd" tickMargin={6} />
                <YAxis width={36} tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ stroke: 'var(--border-strong)' }} />
                <defs>
                <linearGradient id="gradAkt1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--chart-primary)" stopOpacity={0.34} />
                  <stop offset="95%" stopColor="var(--chart-primary)" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="gradAkt2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--chart-secondary)" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="var(--chart-secondary)" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <Area type="linear" dataKey="inspeksi" name="Inspeksi" stroke="var(--chart-primary)" fill="url(#gradAkt1)" strokeWidth={2.5} dot={{ r: 2.5, fill: 'var(--chart-primary)', stroke: 'var(--bg-surface)', strokeWidth: 1.5 }} activeDot={{ r: 4, stroke: 'var(--bg-surface)', strokeWidth: 1.5 }} animationDuration={900} />
                <Area type="linear" dataKey="tbm" name="TBM" stroke="var(--chart-secondary)" fill="url(#gradAkt2)" strokeWidth={2} dot={{ r: 2.5, fill: 'var(--chart-secondary)', stroke: 'var(--bg-surface)', strokeWidth: 1.5 }} activeDot={{ r: 4, stroke: 'var(--bg-surface)', strokeWidth: 1.5 }} animationDuration={900} animationBegin={90} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            icon={AlertTriangle}
            title="Temuan per Kategori Risiko"
            subtitle="Distribusi kategori IBPR pada seluruh temuan"
          />
          <div className="relative flex h-[260px] items-center justify-center p-4 sm:p-5">
            {data.totalTemuan === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">Belum ada data temuan.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Pie
                    data={data.temuanCat}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={62}
                    outerRadius={92}
                    paddingAngle={3}
                    strokeWidth={0}
                    animationDuration={900}
                  >
                    {data.temuanCat.map((d) => (
                      <Cell key={d.name} fill={d.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            )}
            {data.totalTemuan > 0 && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-[26px] font-bold leading-none text-[var(--text-primary)] tabular-nums">
                  {data.totalTemuan}
                </span>
                <span className="mt-1 font-mono text-[9.5px] uppercase tracking-wider text-[var(--text-muted)]">
                  Temuan
                </span>
              </div>
            )}
          </div>
          {data.totalTemuan > 0 && (
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 border-t border-[var(--border-subtle)] px-5 py-3">
              {data.temuanCat.map((d) => (
                <span key={d.name} className="flex items-center gap-1.5 text-[11.5px] text-[var(--text-secondary)]">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: d.color }} />
                  {d.name} · {d.value}
                </span>
              ))}
            </div>
          )}
        </Panel>

        <Panel>
          <PanelHeader
            icon={ShieldCheck}
            title="Status Penyelesaian Temuan"
            subtitle="Open, dalam proses, dan sudah ditutup"
          />
          <div className="space-y-4 p-4 sm:p-5">
            {data.statusCounts.map((row) => {
              const pct = data.totalTemuan ? Math.round((row.value / data.totalTemuan) * 100) : 0;
              const color =
                row.status === 'Close' ? 'var(--chart-primary)' : row.status === 'Proses' ? 'var(--chart-tertiary)' : 'var(--status-danger)';
              return (
                <div key={row.status}>
                  <div className="mb-1.5 flex items-baseline justify-between text-[12.5px]">
                    <span className="font-semibold text-[var(--text-primary)]">{row.status}</span>
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      {row.value} temuan · {pct}%
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                    <div
                      className="k3-fill h-full rounded-full"
                      style={{ width: `${pct}%`, backgroundColor: color }}
                    />
                  </div>
                </div>
              );
            })}
            <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/60 p-3.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
              <p className="text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
                Target tindak lanjut yang sehat: minimal 80% temuan berstatus Close dan nol temuan
                Ekstrim yang melewati tenggat. Pantau daftarnya di modul Temuan &amp; Tindak Lanjut.
              </p>
            </div>
          </div>
        </Panel>
      </div>

      <Panel>
        <PanelHeader
          icon={TrendingUp}
          title="Wawasan Otomatis"
          subtitle="Ringkasan yang dihasilkan dari pola data Anda"
        />
        <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
          {insights.map((ins, i) => {
            const Icon = ins.icon;
            return (
              <div
                key={i}
                className="flex items-start gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/50 p-4"
              >
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                  style={{ backgroundColor: `${ins.tint}1f`, color: ins.tint }}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">{ins.text}</p>
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}
