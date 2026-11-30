'use client';

import React, { useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  ClipboardCheck,
  Flame,
  Megaphone,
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
import { PageHeader, Panel, PanelHeader } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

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
  Rendah: '#2fbf71',
  Sedang: '#facc15',
  Tinggi: '#fb923c',
  Ekstrim: '#f87171',
};

function StatCard({
  icon: Icon,
  tint,
  value,
  label,
  sub,
}: {
  icon: typeof Activity;
  tint: string;
  value: string;
  label: string;
  sub: string;
}) {
  return (
    <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="font-display text-3xl font-bold tabular-nums text-[var(--text-primary)]">
            {value}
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

  const data = useMemo(() => {
    const monthKey = (m: number) => `${year}-${String(m + 1).padStart(2, '0')}`;

    const trenInsiden = MONTHS.map((bulan, i) => {
      const rows = db.incidents.filter((r) => (r.date || '').startsWith(monthKey(i)));
      return { bulan, insiden: rows.length, lti: rows.filter((r) => r.lti).length };
    });

    const aktivitas = MONTHS.map((bulan, i) => ({
      bulan,
      inspeksi: db.inspections.filter((r) => (r.date || '').startsWith(monthKey(i))).length,
      tbm: db.tbm.filter((r) => (r.date || '').startsWith(monthKey(i))).length,
    }));

    const temuanCat = (['Rendah', 'Sedang', 'Tinggi', 'Ekstrim'] as const)
      .map((cat) => ({
        name: cat,
        value: db.findings.filter((f) => f.cat === cat).length,
        color: CAT_COLORS[cat],
      }))
      .filter((d) => d.value > 0);

    const statusCounts = (['Open', 'Proses', 'Close'] as const).map((st) => ({
      status: st,
      value: db.findings.filter((f) => f.status === st).length,
    }));

    const insidenTahunIni = db.incidents.filter((r) => (r.date || '').startsWith(String(year)));
    const ltiCount = insidenTahunIni.filter((r) => r.lti).length;
    const temuanSelesai = db.findings.filter((f) => f.status === 'Close').length;
    const aparKedaluwarsa = db.apar.filter((a) => a.exp && a.exp < today).length;
    const aparBaik = db.apar.filter((a) => a.kondisi === 'Baik' && (!a.exp || a.exp >= today)).length;

    const bulanTersibuk = aktivitas.reduce(
      (best, cur, i) =>
        cur.inspeksi + cur.tbm > aktivitas[best].inspeksi + aktivitas[best].tbm ? i : best,
      0
    );
    const bulanInsidenMax = trenInsiden.reduce(
      (best, cur, i) => (cur.insiden > trenInsiden[best].insiden ? i : best),
      0
    );

    return {
      trenInsiden,
      aktivitas,
      temuanCat,
      statusCounts,
      totalTemuan: db.findings.length,
      totalInsiden: insidenTahunIni.length,
      rasioLti: insidenTahunIni.length
        ? Math.round((ltiCount / insidenTahunIni.length) * 100)
        : 0,
      persenSelesai: db.findings.length
        ? Math.round((temuanSelesai / db.findings.length) * 100)
        : 0,
      totalApar: db.apar.length,
      aparKedaluwarsa,
      persenAparSehat: db.apar.length ? Math.round((aparBaik / db.apar.length) * 100) : 0,
      bulanTersibuk: MONTHS[bulanTersibuk],
      bulanInsidenMax: MONTHS[bulanInsidenMax],
      insidenMax: trenInsiden[bulanInsidenMax].insiden,
    };
  }, [db, year, today]);

  const insights: Array<{ icon: typeof Activity; tint: string; text: string }> = [
    {
      icon: TrendingUp,
      tint: '#2fbf71',
      text: `Aktivitas pencegahan paling padat terjadi di bulan ${data.bulanTersibuk} — gabungan inspeksi terjadwal dan toolbox meeting.`,
    },
    {
      icon: AlertTriangle,
      tint: '#f87171',
      text:
        data.totalInsiden > 0
          ? `Insiden terbanyak tercatat di bulan ${data.bulanInsidenMax} (${data.insidenMax} kasus) dengan rasio LTI ${data.rasioLti}% dari total insiden tahun ini.`
          : 'Belum ada insiden tercatat tahun ini — pertahankan dan lengkapi pencatatan near-miss agar tren tetap terbaca.',
    },
    {
      icon: ClipboardCheck,
      tint: '#4cc984',
      text: `${data.persenSelesai}% temuan sudah berstatus Close dari total ${data.totalTemuan} temuan — ${
        data.persenSelesai >= 80
          ? 'tindak lanjut berjalan baik.'
          : 'masih perlu dorongan penyelesaian ke PIC terkait.'
      }`,
    },
    {
      icon: Flame,
      tint: '#fb923c',
      text:
        data.aparKedaluwarsa > 0
          ? `${data.aparKedaluwarsa} unit APAR sudah melewati tanggal kedaluwarsa — jadwalkan pengisian ulang sebelum inspeksi berikutnya.`
          : `Seluruh ${data.totalApar} unit APAR belum kedaluwarsa; ${data.persenAparSehat}% dalam kondisi Baik.`,
    },
  ];

  return (
    <div className="space-y-6 k3-stagger">
      <PageHeader
        eyebrow="Modul 16 — Laporan & Sistem"
        title="Analitik & Tren"
        description={`Potret tren keselamatan ${year}: insiden, aktivitas pencegahan, profil risiko temuan, dan kesehatan sarana — dihitung langsung dari data operasional Anda.`}
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          icon={Activity}
          tint="#f87171"
          value={String(data.totalInsiden)}
          label={`Insiden ${year}`}
          sub={`Rasio LTI ${data.rasioLti}% dari total kasus`}
        />
        <StatCard
          icon={ClipboardCheck}
          tint="#2fbf71"
          value={`${data.persenSelesai}%`}
          label="Temuan Selesai"
          sub={`${data.totalTemuan} total temuan tercatat`}
        />
        <StatCard
          icon={Megaphone}
          tint="#4cc984"
          value={String(db.tbm.length)}
          label="Toolbox Meeting"
          sub="Total sesi TBM tercatat"
        />
        <StatCard
          icon={Flame}
          tint="#fb923c"
          value={`${data.persenAparSehat}%`}
          label="APAR Sehat"
          sub={`${data.aparKedaluwarsa} unit kedaluwarsa dari ${data.totalApar}`}
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Panel>
          <PanelHeader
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
                  <stop offset="0%" stopColor="#fca5a5" />
                  <stop offset="100%" stopColor="#ef4444" />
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
                <Line type="linear" dataKey="lti" name="LTI" stroke="#fb923c" strokeWidth={2.5} dot={{ r: 3, stroke: 'var(--bg-surface)', strokeWidth: 1.5 }} activeDot={{ r: 4.5, stroke: 'var(--bg-surface)', strokeWidth: 1.5 }} animationDuration={900} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel>
          <PanelHeader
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
                  <stop offset="5%" stopColor="#2fbf71" stopOpacity={0.32} />
                  <stop offset="95%" stopColor="#2fbf71" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="gradAkt2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4cc984" stopOpacity={0.24} />
                  <stop offset="95%" stopColor="#4cc984" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <Area type="linear" dataKey="inspeksi" name="Inspeksi" stroke="#2fbf71" fill="url(#gradAkt1)" strokeWidth={2.5} dot={{ r: 2.5, fill: '#2fbf71', stroke: 'var(--bg-surface)', strokeWidth: 1.5 }} activeDot={{ r: 4, stroke: 'var(--bg-surface)', strokeWidth: 1.5 }} animationDuration={900} />
                <Area type="linear" dataKey="tbm" name="TBM" stroke="#4cc984" fill="url(#gradAkt2)" strokeWidth={2} dot={{ r: 2.5, fill: '#4cc984', stroke: 'var(--bg-surface)', strokeWidth: 1.5 }} activeDot={{ r: 4, stroke: 'var(--bg-surface)', strokeWidth: 1.5 }} animationDuration={900} animationBegin={90} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel>
          <PanelHeader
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
            title="Status Penyelesaian Temuan"
            subtitle="Open, dalam proses, dan sudah ditutup"
          />
          <div className="space-y-4 p-4 sm:p-5">
            {data.statusCounts.map((row) => {
              const pct = data.totalTemuan ? Math.round((row.value / data.totalTemuan) * 100) : 0;
              const color =
                row.status === 'Close' ? '#2fbf71' : row.status === 'Proses' ? '#facc15' : '#f87171';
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
