'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  Download,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import { createUid } from '@/lib/hse/constants';
import {
  exportCsv,
  formatDateId,
  formatNumberId,
  statsForYear,
  todayIso,
} from '@/lib/hse/calculations';
import { useHse } from '@/lib/store/hse-store';
import { useIsMounted } from '@/lib/utils';
import {
  Button,
  EmptyState,
  PageHeader,
  Panel,
  PanelHeader,
  StatusPill,
  fieldInputClass,
  fieldLabelClass,
} from '@/components/ui/primitives';
import { ManagedSelect } from '@/components/ui/managed-select';
import { SlideDrawer } from '@/components/ui/slide-drawer';
import type { IncidentRecord, IncidentType, InjuryCategory } from '@/types/hse';

export function KecelakaanView() {
  const { db, updateDb } = useHse();
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const mounted = useIsMounted();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const years = useMemo(() => {
    const set = new Set<string>([
      String(new Date().getFullYear()),
      ...Object.keys(db.yearHours),
      ...db.incidents.map((i) => (i.date || '').slice(0, 4)).filter(Boolean),
    ]);
    return [...set].sort().reverse();
  }, [db.yearHours, db.incidents]);

  const currentBasis = db.yearHours[String(selectedYear)] || {
    hours: 0,
    exposed: 0,
  };
  const [hoursInput, setHoursInput] = useState(
    currentBasis.hours ? String(currentBasis.hours) : ''
  );
  const [exposedInput, setExposedInput] = useState(
    currentBasis.exposed ? String(currentBasis.exposed) : ''
  );

  const handleYearSelect = (nextYear: number) => {
    setSelectedYear(nextYear);
    const b = db.yearHours[String(nextYear)] || { hours: 0, exposed: 0 };
    setHoursInput(b.hours ? String(b.hours) : '');
    setExposedInput(b.exposed ? String(b.exposed) : '');
  };

  // Incident drawer form state
  const [incDate, setIncDate] = useState(todayIso());
  const [jenis, setJenis] = useState<IncidentType>('Kecelakaan Kerja');
  const [victim, setVictim] = useState('');
  const [cat, setCat] = useState<InjuryCategory>('Ringan');
  const [ltDays, setLtDays] = useState('0');
  const [lti, setLti] = useState<'1' | '0'>('0');
  const [loc, setLoc] = useState('');
  const [desc, setDesc] = useState('');

  const stats = useMemo(
    () => statsForYear(db, selectedYear),
    [db, selectedYear]
  );

  const multiYearTrend = useMemo(() => {
    const ascYears = [...years].sort();
    return ascYears.map((y) => {
      const s = statsForYear(db, Number(y));
      return {
        year: y,
        FR: s.fr !== null ? Number(s.fr.toFixed(2)) : null,
        SR: s.sr !== null ? Number(s.sr.toFixed(2)) : null,
      };
    });
  }, [years, db]);

  const injuryBreakdown = useMemo(() => {
    const workInc = db.incidents.filter(
      (i) =>
        (i.date || '').startsWith(String(selectedYear)) &&
        (i.jenis || 'Kecelakaan Kerja') === 'Kecelakaan Kerja'
    );
    const colors: Record<InjuryCategory, string> = {
      Ringan: 'var(--chart-primary)',
      Sedang: 'var(--chart-secondary)',
      Berat: 'var(--chart-tertiary)',
      Fatal: 'var(--status-danger)',
    };
    return (['Ringan', 'Sedang', 'Berat', 'Fatal'] as InjuryCategory[]).map(
      (c) => ({
        kategori: c,
        jumlah: workInc.filter((i) => i.cat === c).length,
        color: colors[c],
      })
    );
  }, [db.incidents, selectedYear]);

  const yearRows = useMemo(
    () =>
      db.incidents
        .filter((i) => (i.date || '').startsWith(String(selectedYear)))
        .sort((a, b) => (b.date || '').localeCompare(a.date || '')),
    [db.incidents, selectedYear]
  );

  const handleSaveBasis = () => {
    updateDb((prev) => ({
      ...prev,
      yearHours: {
        ...prev.yearHours,
        [String(selectedYear)]: {
          hours: Number(hoursInput) || 0,
          exposed: Number(exposedInput) || 0,
        },
      },
    }));
    toast.success(`Basis jam kerja tahun ${selectedYear} diperbarui`);
  };

  const handleSaveIncident = (e: React.FormEvent) => {
    e.preventDefault();
    if (!victim.trim() && jenis === 'Kecelakaan Kerja') {
      toast.error('Isi nama korban terlebih dahulu.');
      return;
    }

    const isWorkAccident = jenis === 'Kecelakaan Kerja';
    const rec: IncidentRecord = {
      id: createUid(),
      date: incDate || todayIso(),
      jenis,
      victim: victim.trim() || jenis,
      cat,
      ltDays: isWorkAccident ? Number(ltDays) || 0 : 0,
      lti: isWorkAccident && lti === '1',
      loc: loc.trim(),
      desc: desc.trim(),
    };

    updateDb((prev) => ({
      ...prev,
      incidents: [rec, ...prev.incidents],
    }));

    toast.success(`${jenis} berhasil dicatat`);
    setVictim('');
    setLoc('');
    setDesc('');
    setLtDays('0');
    setDrawerOpen(false);
  };

  const handleExport = () => {
    exportCsv(
      `kecelakaan-${selectedYear}`,
      [
        'Tanggal',
        'Jenis',
        'Korban/Pelapor',
        'Kategori',
        'LTI',
        'Hari Hilang',
        'Lokasi',
        'Keterangan',
      ],
      yearRows.map((r) => [
        r.date,
        r.jenis,
        r.victim,
        r.cat,
        r.lti ? 'Ya' : 'Tidak',
        r.ltDays,
        r.loc,
        r.desc,
      ])
    );
    toast.success(`File Excel kecelakaan ${selectedYear} diunduh`);
  };

  const jenisTone = (j: IncidentType) =>
    j === 'Kecelakaan Kerja'
      ? 'danger'
      : j === 'Near Miss'
        ? 'info'
        : j === 'Kondisi Tidak Aman'
          ? 'high'
          : 'warn';

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Activity}
        eyebrow="Modul 05 — Kecelakaan & Statistik"
        title="Statistik Kecelakaan (PER.03/MEN/1998)"
        description="Kalkulasi otomatis Frequency Rate (FR), Severity Rate (SR), ALTR, Incidence Rate, dan Safe-T Score dibandingkan tahun sebelumnya."
        actions={
          <>
            <Button variant="ghost" size="sm" onClick={handleExport}>
              <Download className="h-4 w-4" />
              <span>Ekspor Excel</span>
            </Button>
            <Button size="md" onClick={() => setDrawerOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>Catat Laporan / Insiden</span>
            </Button>
          </>
        }
      />

      {/* Basis Configuration */}
      <Panel>
        <PanelHeader
          title={`Basis Perhitungan Tahun ${selectedYear}`}
          subtitle="Diperlukan untuk menghitung FR, SR, IR, dan Safe-T Score"
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 items-end">
          <div>
            <label htmlFor="kc-year" className={fieldLabelClass}>
              Pilih Tahun
            </label>
            <select
              id="kc-year"
              value={String(selectedYear)}
              onChange={(e) => handleYearSelect(Number(e.target.value))}
              className={fieldInputClass}
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="kc-hours" className={fieldLabelClass}>
              Total Jam Kerja Orang ({selectedYear})
            </label>
            <input
              id="kc-hours"
              type="number"
              min={0}
              value={hoursInput}
              onChange={(e) => setHoursInput(e.target.value)}
              placeholder="mis. 480000"
              className={fieldInputClass}
            />
          </div>
          <div>
            <label htmlFor="kc-exposed" className={fieldLabelClass}>
              Pekerja Terpapar ({selectedYear})
            </label>
            <div className="flex gap-2">
              <input
                id="kc-exposed"
                type="number"
                min={0}
                value={exposedInput}
                onChange={(e) => setExposedInput(e.target.value)}
                placeholder="mis. 120"
                className={fieldInputClass}
              />
              <Button type="button" variant="secondary" onClick={handleSaveBasis}>
                <Save className="h-4 w-4" />
                <span>Simpan</span>
              </Button>
            </div>
          </div>
        </div>
      </Panel>

      {/* 5 Statutory Metrics */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {[
          { label: 'Frequency Rate (FR)', value: formatNumberId(stats.fr) },
          { label: 'Severity Rate (SR)', value: formatNumberId(stats.sr) },
          { label: 'ALTR (SR / FR)', value: formatNumberId(stats.altr) },
          { label: 'Incidence Rate (%)', value: formatNumberId(stats.ir) },
          {
            label: `Safe-T Score (vs ${selectedYear - 1})`,
            value: formatNumberId(stats.safeT),
          },
        ].map((m) => (
          <Panel key={m.label} className="p-4">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              {m.label}
            </div>
            <div className="mt-2 font-display text-2xl font-bold text-[var(--accent)] tabular-nums">
              {m.value}
            </div>
          </Panel>
        ))}
      </div>

      {stats.safeT !== null && (
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-3 text-xs text-[var(--text-secondary)]">
          Interpretasi Safe-T Score:{' '}
          <strong className="text-[var(--text-primary)]">
            {stats.safeT > 2
              ? 'Di atas +2,00 — Frequency Rate naik signifikan (memburuk).'
              : stats.safeT < -2
                ? 'Di bawah −2,00 — Frequency Rate turun signifikan (membaik).'
                : 'Antara −2,00 s.d. +2,00 — perubahan FR belum signifikan secara statistik.'}
          </strong>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel>
          <PanelHeader
            title="Kurva Tren FR & SR Antar Tahun"
            subtitle="Tren performa keselamatan kerja multi-tahun"
          />
          {!multiYearTrend.some((d) => d.FR !== null || d.SR !== null) ? (
            <EmptyState
              icon={Activity}
              title="Data basis jam kerja belum tersedia"
              description="Isi Total Jam Kerja Orang per tahun di atas untuk melihat kurva FR & SR."
            />
          ) : (
            <div className="h-[220px] w-full">
              {mounted && (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={multiYearTrend}
                    margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="var(--border-default)"
                    />
                    <XAxis
                      dataKey="year"
                      tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                    />
                    <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--bg-elevated)',
                        borderColor: 'var(--border-strong)',
                        borderRadius: '10px',
                        fontSize: '12px',
                        color: 'var(--text-primary)',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Line
                      type="linear"
                      dataKey="FR"
                      stroke="var(--chart-primary)"
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                      connectNulls
                      animationDuration={900}
                    />
                    <Line
                      type="linear"
                      dataKey="SR"
                      stroke="#f97316"
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                      connectNulls
                      animationDuration={900}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          )}
        </Panel>

        <Panel>
          <PanelHeader
            title={`Kasus Cedera per Kategori (${selectedYear})`}
            subtitle={`Total ${stats.incCount} kecelakaan kerja (${stats.ltiCount} LTI, ${stats.lostDays} hari hilang)`}
          />
          {stats.incCount === 0 ? (
            <EmptyState
              title={`Nihil kecelakaan kerja pada ${selectedYear}`}
              description="Pertahankan kondisi Zero Accident dengan inspeksi harian dan pengendalian bahaya."
            />
          ) : (
            <div className="h-[220px] w-full">
              {mounted && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={injuryBreakdown}
                    margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="var(--border-default)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="kategori"
                      tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--bg-elevated)',
                        borderColor: 'var(--border-strong)',
                        borderRadius: '10px',
                        fontSize: '12px',
                        color: 'var(--text-primary)',
                      }}
                    />
                    <Bar dataKey="jumlah" name="Jumlah Kasus" radius={[6, 6, 0, 0]} animationDuration={900}>
                      {injuryBreakdown.map((item) => (
                        <Cell key={item.kategori} fill={item.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          )}
        </Panel>
      </div>

      {/* Incident Log Table */}
      <Panel>
        <PanelHeader
          title={`Riwayat Kejadian Tahun ${selectedYear}`}
          subtitle={`${yearRows.length} laporan tercatat`}
        />
        {yearRows.length === 0 ? (
          <EmptyState
            title={`Belum ada laporan tercatat di ${selectedYear}`}
            description="Klik 'Catat Laporan / Insiden' untuk menambahkan kecelakaan kerja, near miss, atau unsafe condition."
          />
        ) : (
          <>
            {/* Mobile Incident Cards */}
            <div className="space-y-3 md:hidden">
              {yearRows.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 p-3.5 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StatusPill label={r.jenis} tone={jenisTone(r.jenis)} />
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      {formatDateId(r.date)}
                    </span>
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-[var(--text-primary)]">
                      {r.victim}
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">
                      Lokasi: {r.loc || '–'} · LTI:{' '}
                      {r.lti ? `Ya (${r.ltDays} hr)` : `Tidak (${r.ltDays} hr)`}
                    </div>
                  </div>
                  {r.desc && (
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {r.desc}
                    </p>
                  )}
                  <div className="flex items-center justify-between border-t border-[var(--border-default)] pt-2">
                    <StatusPill
                      label={`Keparahan: ${r.cat}`}
                      tone={
                        r.cat === 'Fatal'
                          ? 'danger'
                          : r.cat === 'Berat'
                            ? 'high'
                            : r.cat === 'Sedang'
                              ? 'warn'
                              : 'ok'
                      }
                    />
                    <button
                      type="button"
                      onClick={() => {
                        updateDb((prev) => ({
                          ...prev,
                          incidents: prev.incidents.filter((x) => x.id !== r.id),
                        }));
                        toast.success('Catatan kejadian dihapus');
                      }}
                      aria-label="Hapus kejadian"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-default)] text-[var(--text-muted)]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border-default)] font-mono text-[10.5px] uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-2.5 pr-3">Tanggal</th>
                  <th className="py-2.5 pr-3">Jenis</th>
                  <th className="py-2.5 pr-3">Korban / Pelapor</th>
                  <th className="py-2.5 pr-3">Kategori</th>
                  <th className="py-2.5 pr-3">LTI / Hari</th>
                  <th className="py-2.5 pr-3">Keterangan</th>
                  <th className="py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-default)]">
                {yearRows.map((r) => (
                  <tr
                    key={r.id}
                    className="hover:bg-[var(--bg-elevated)]/50 transition-colors"
                  >
                    <td className="py-3 pr-3 font-mono text-xs text-[var(--text-muted)] whitespace-nowrap">
                      {formatDateId(r.date)}
                    </td>
                    <td className="py-3 pr-3">
                      <StatusPill label={r.jenis} tone={jenisTone(r.jenis)} />
                    </td>
                    <td className="py-3 pr-3">
                      <div className="font-medium text-[var(--text-primary)]">
                        {r.victim}
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">
                        {r.loc || '–'}
                      </div>
                    </td>
                    <td className="py-3 pr-3">
                      <StatusPill
                        label={r.cat}
                        tone={
                          r.cat === 'Fatal'
                            ? 'danger'
                            : r.cat === 'Berat'
                              ? 'high'
                              : r.cat === 'Sedang'
                                ? 'warn'
                                : 'ok'
                        }
                      />
                    </td>
                    <td className="py-3 pr-3 font-mono text-xs text-[var(--text-secondary)]">
                      {r.lti ? `Ya (${r.ltDays} hr)` : `Tidak (${r.ltDays} hr)`}
                    </td>
                    <td className="py-3 pr-3 text-xs text-[var(--text-secondary)] max-w-xs">
                      {r.desc || '–'}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          updateDb((prev) => ({
                            ...prev,
                            incidents: prev.incidents.filter((x) => x.id !== r.id),
                          }));
                          toast.success('Catatan kejadian dihapus');
                        }}
                        aria-label="Hapus kejadian"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-default)] text-[var(--text-muted)] hover:border-[var(--status-danger)] hover:text-[var(--status-danger)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </>
        )}
      </Panel>

      <SlideDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Catat Kecelakaan / Near Miss"
        description="Kecelakaan kerja dengan LTI otomatis memperbarui statistik FR, SR, dan Safe-T Score."
      >
        <form onSubmit={handleSaveIncident} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="kc-date" className={fieldLabelClass}>
                Tanggal Kejadian
              </label>
              <input
                id="kc-date"
                type="date"
                value={incDate}
                onChange={(e) => setIncDate(e.target.value)}
                className={fieldInputClass}
              />
            </div>
            <div>
              <label htmlFor="kc-jenis" className={fieldLabelClass}>
                Jenis Laporan
              </label>
              <ManagedSelect
                id="kc-jenis"
                value={jenis}
                onChange={(v) => setJenis(v as IncidentType)}
                optionsKey="jenis-laporan-insiden"
                defaults={[
                  'Kecelakaan Kerja',
                  'Near Miss',
                  'Kondisi Tidak Aman',
                  'Tindakan Tidak Aman',
                ]}
                className={fieldInputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="kc-victim" className={fieldLabelClass}>
              Nama Korban / Pelapor {jenis === 'Kecelakaan Kerja' ? '*' : ''}
            </label>
            <input
              id="kc-victim"
              type="text"
              value={victim}
              onChange={(e) => setVictim(e.target.value)}
              placeholder="Nama pekerja atau pelapor"
              className={fieldInputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="kc-cat" className={fieldLabelClass}>
                Kategori Cedera
              </label>
              <ManagedSelect
                id="kc-cat"
                value={cat}
                onChange={(v) => setCat(v as InjuryCategory)}
                optionsKey="kategori-cedera"
                defaults={[
                  'Ringan',
                  'Sedang',
                  'Berat',
                  'Fatal',
                  'First Aid (P3K)',
                  'Perawatan Medis (MTC)',
                ]}
                className={fieldInputClass}
              />
            </div>
            <div>
              <label htmlFor="kc-lti" className={fieldLabelClass}>
                LTI?
              </label>
              <select
                id="kc-lti"
                value={lti}
                onChange={(e) => setLti(e.target.value as '1' | '0')}
                disabled={jenis !== 'Kecelakaan Kerja'}
                className={fieldInputClass}
              >
                <option value="0">Tidak</option>
                <option value="1">Ya (Hilang Hari Kerja)</option>
              </select>
            </div>
            <div>
              <label htmlFor="kc-days" className={fieldLabelClass}>
                Hari Hilang
              </label>
              <input
                id="kc-days"
                type="number"
                min={0}
                value={ltDays}
                onChange={(e) => setLtDays(e.target.value)}
                disabled={jenis !== 'Kecelakaan Kerja'}
                className={fieldInputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="kc-loc" className={fieldLabelClass}>
              Lokasi Kejadian
            </label>
            <input
              id="kc-loc"
              type="text"
              value={loc}
              onChange={(e) => setLoc(e.target.value)}
              placeholder="mis. Loading Dock Gudang"
              className={fieldInputClass}
            />
          </div>

          <div>
            <label htmlFor="kc-desc" className={fieldLabelClass}>
              Kronologi &amp; Keterangan
            </label>
            <textarea
              id="kc-desc"
              rows={3}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Ringkasan kejadian, penyebab awal, dan tindakan pertolongan pertama"
              className={fieldInputClass}
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setDrawerOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit">Simpan Laporan</Button>
          </div>
        </form>
      </SlideDrawer>
    </div>
  );
}
