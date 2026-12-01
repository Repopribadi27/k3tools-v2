'use client';

import React, { useMemo, useState } from 'react';
import {
  CalendarCheck2,
  Download,
  Plus,
  Scale,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { COMPLIANCE_PRESETS, createUid } from '@/lib/hse/constants';
import {
  daysUntil,
  exportCsv,
  formatDateId,
  todayIso,
} from '@/lib/hse/calculations';
import { useHse } from '@/lib/store/hse-store';
import { cn } from '@/lib/utils';
import {
  Button,
  DueCountdownBadge,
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
import type { AuditRecord, ComplianceStatus, ProgramStatus } from '@/types/hse';

/* ===================== MODUL 10: MAN POWER ===================== */
export function ManpowerView() {
  const { db, updateDb } = useHse();
  const [date, setDate] = useState(todayIso());
  const [area, setArea] = useState('');
  const [hadir, setHadir] = useState('0');
  const [absen, setAbsen] = useState('0');
  const [note, setNote] = useState('');

  const rows = useMemo(
    () =>
      [...db.manpower].sort((a, b) => (b.date || '').localeCompare(a.date || '')),
    [db.manpower]
  );

  const areaSuggestions = useMemo(() => {
    const set = new Set<string>();
    db.manpower.forEach((r) => {
      if (r.area) set.add(r.area);
    });
    return Array.from(set).slice(0, 6);
  }, [db.manpower]);

  const lastDate = rows[0]?.date || '';
  const lastRows = lastDate ? rows.filter((r) => r.date === lastDate) : [];
  const lastTotal = lastRows.reduce((s, r) => s + (Number(r.hadir) || 0), 0);
  const lastAbsen = lastRows.reduce((s, r) => s + (Number(r.absen) || 0), 0);
  const rate =
    lastTotal + lastAbsen > 0
      ? Math.round((lastTotal / (lastTotal + lastAbsen)) * 100)
      : 0;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!area.trim()) {
      toast.error('Isi area atau proyek terlebih dahulu.');
      return;
    }
    updateDb((prev) => ({
      ...prev,
      manpower: [
        {
          id: createUid(),
          date: date || todayIso(),
          area: area.trim(),
          hadir: Number(hadir) || 0,
          absen: Number(absen) || 0,
          note: note.trim(),
        },
        ...prev.manpower,
      ],
    }));
    toast.success('Catatan man power tersimpan');
    setArea('');
    setNote('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Users}
        eyebrow="Modul 10 — Man Power"
        title="Rekap Kehadiran Pekerja"
        description="Catat jumlah pekerja hadir dan absen per area atau proyek setiap hari. Total hari terakhir otomatis tampil sebagai indikator Man Power di Dashboard."
        actions={
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              exportCsv(
                `man-power-${todayIso()}`,
                ['Tanggal', 'Area / Proyek', 'Hadir', 'Absen', 'Kehadiran %', 'Keterangan'],
                rows.map((r) => [
                  r.date,
                  r.area,
                  r.hadir,
                  r.absen,
                  r.hadir + r.absen > 0
                    ? Math.round((r.hadir / (r.hadir + r.absen)) * 100)
                    : 0,
                  r.note,
                ])
              );
              toast.success('File Excel man power diunduh');
            }}
          >
            <Download className="h-4 w-4" />
            <span>Ekspor Excel</span>
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Panel className="p-4">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
            Hadir Hari Terakhir
          </div>
          <div className="mt-1.5 font-display text-2xl font-bold tabular-nums">
            {lastTotal}
          </div>
          <div className="text-[11px] text-[var(--text-muted)]">
            {lastDate ? formatDateId(lastDate) : 'Belum ada data'}
          </div>
        </Panel>
        <Panel className="p-4">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
            Absen (Sakit/Izin/Cuti)
          </div>
          <div className="mt-1.5 font-display text-2xl font-bold tabular-nums">
            {lastAbsen}
          </div>
        </Panel>
        <Panel className="p-4">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
            Tingkat Kehadiran
          </div>
          <div className="mt-1.5 font-display text-2xl font-bold text-[var(--accent)] tabular-nums">
            {rate}%
          </div>
        </Panel>
        <Panel className="p-4">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
            Total Catatan
          </div>
          <div className="mt-1.5 font-display text-2xl font-bold tabular-nums">
            {rows.length}
          </div>
        </Panel>
      </div>

      <Panel>
        <PanelHeader title="Catat Man Power Harian" />
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label htmlFor="mp-date" className={fieldLabelClass}>
                Tanggal
              </label>
              <input
                id="mp-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={fieldInputClass}
              />
            </div>
            <div className="lg:col-span-2">
              <label htmlFor="mp-area" className={fieldLabelClass}>
                Area / Proyek *
              </label>
              <input
                id="mp-area"
                type="text"
                required
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="mis. Area Operasional / Proyek / Gudang"
                className={fieldInputClass}
              />
              {areaSuggestions.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {areaSuggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setArea(s)}
                      className="rounded-md border border-[var(--border-default)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--accent)] cursor-pointer transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div>
              <label htmlFor="mp-hadir" className={fieldLabelClass}>
                Hadir
              </label>
              <input
                id="mp-hadir"
                type="number"
                min={0}
                value={hadir}
                onChange={(e) => setHadir(e.target.value)}
                className={fieldInputClass}
              />
            </div>
            <div>
              <label htmlFor="mp-absen" className={fieldLabelClass}>
                Absen
              </label>
              <input
                id="mp-absen"
                type="number"
                min={0}
                value={absen}
                onChange={(e) => setAbsen(e.target.value)}
                className={fieldInputClass}
              />
            </div>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label htmlFor="mp-note" className={fieldLabelClass}>
                Keterangan (Opsional)
              </label>
              <input
                id="mp-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="mis. 1 pekerja izin sakit"
                className={fieldInputClass}
              />
            </div>
            <Button type="submit">
              <Users className="h-4 w-4" />
              <span>Simpan Catatan</span>
            </Button>
          </div>
        </form>
      </Panel>

      <Panel>
        <PanelHeader title="Riwayat Man Power" />
        {rows.length === 0 ? (
          <EmptyState
            icon={Users}
            title="Belum ada catatan man power"
            description="Mulai catat jumlah pekerja hadir per area di atas."
          />
        ) : (
          <>
            <div className="space-y-2.5 md:hidden">
              {rows.map((r) => {
                const tot = (Number(r.hadir) || 0) + (Number(r.absen) || 0);
                return (
                  <div
                    key={r.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 p-3.5"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="font-mono text-[11px] text-[var(--text-muted)]">
                        {formatDateId(r.date)} ·{' '}
                        <span className="font-semibold text-[var(--accent)]">
                          {tot > 0 ? `${Math.round((r.hadir / tot) * 100)}%` : '–'} hadir
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-[var(--text-primary)]">
                        {r.area}
                      </div>
                      <div className="font-mono text-xs text-[var(--text-secondary)]">
                        Hadir: {r.hadir} · Absen: {r.absen}
                      </div>
                      {r.note && (
                        <p className="text-xs text-[var(--text-muted)]">{r.note}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        updateDb((prev) => ({
                          ...prev,
                          manpower: prev.manpower.filter((x) => x.id !== r.id),
                        }));
                        toast.success('Catatan man power dihapus');
                      }}
                      aria-label="Hapus man power"
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-default)] text-[var(--text-muted)]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border-default)] font-mono text-[10.5px] uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-2.5 pr-3">Tanggal</th>
                  <th className="py-2.5 pr-3">Area / Proyek</th>
                  <th className="py-2.5 pr-3">Hadir</th>
                  <th className="py-2.5 pr-3">Absen</th>
                  <th className="py-2.5 pr-3">Kehadiran</th>
                  <th className="py-2.5 pr-3">Keterangan</th>
                  <th className="py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-default)]">
                {rows.map((r) => {
                  const tot = (Number(r.hadir) || 0) + (Number(r.absen) || 0);
                  return (
                    <tr key={r.id} className="hover:bg-[var(--bg-elevated)]/50">
                      <td className="py-3 pr-3 font-mono text-xs text-[var(--text-muted)]">
                        {formatDateId(r.date)}
                      </td>
                      <td className="py-3 pr-3 font-medium text-[var(--text-primary)]">
                        {r.area}
                      </td>
                      <td className="py-3 pr-3 font-mono text-xs tabular-nums">
                        {r.hadir}
                      </td>
                      <td className="py-3 pr-3 font-mono text-xs tabular-nums">
                        {r.absen}
                      </td>
                      <td className="py-3 pr-3 font-mono text-xs text-[var(--accent)] tabular-nums">
                        {tot > 0 ? `${Math.round((r.hadir / tot) * 100)}%` : '–'}
                      </td>
                      <td className="py-3 pr-3 text-xs text-[var(--text-secondary)]">
                        {r.note || '–'}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            updateDb((prev) => ({
                              ...prev,
                              manpower: prev.manpower.filter((x) => x.id !== r.id),
                            }));
                            toast.success('Catatan man power dihapus');
                          }}
                          aria-label="Hapus man power"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-default)] text-[var(--text-muted)] hover:border-[var(--status-danger)] hover:text-[var(--status-danger)] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          </>
        )}
      </Panel>
    </div>
  );
}

/* ===================== MODUL 11: KEPATUHAN REGULASI ===================== */
export function KepatuhanView() {
  const { db, updateDb } = useHse();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [jenis, setJenis] = useState('Riksa Uji Peralatan');
  const [due, setDue] = useState('');
  const [nama, setNama] = useState('');
  const [objek, setObjek] = useState('');
  const [ket, setKet] = useState('');

  const today = todayIso();
  const rows = useMemo(
    () =>
      [...db.compliance].sort(
        (a, b) =>
          (a.status === b.status ? 0 : a.status === 'Terjadwal' ? -1 : 1) ||
          (a.due || '9999').localeCompare(b.due || '9999')
      ),
    [db.compliance]
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim()) {
      toast.error('Isi nama kewajiban terlebih dahulu.');
      return;
    }
    updateDb((prev) => ({
      ...prev,
      compliance: [
        {
          id: createUid(),
          jenis,
          nama: nama.trim(),
          objek: objek.trim(),
          due,
          ket: ket.trim(),
          status: 'Terjadwal',
        },
        ...prev.compliance,
      ],
    }));
    toast.success('Jadwal kepatuhan ditambahkan');
    setNama('');
    setObjek('');
    setKet('');
    setDue('');
    setDrawerOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Scale}
        eyebrow="Modul 11 — Kepatuhan Regulasi"
        title="Kalender Kewajiban K3 Berkala"
        description="Pantau riksa uji peralatan, MCU pekerja, pengukuran lingkungan kerja, perpanjangan SKP/SIO, dan laporan triwulan P2K3."
        actions={
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                exportCsv(
                  `kepatuhan-k3-${today}`,
                  ['Jenis', 'Kewajiban', 'Objek', 'Dasar Regulasi', 'Jatuh Tempo', 'Status'],
                  rows.map((c) => [c.jenis, c.nama, c.objek, c.ket, c.due, c.status])
                );
                toast.success('File Excel kepatuhan diunduh');
              }}
            >
              <Download className="h-4 w-4" />
              <span>Ekspor Excel</span>
            </Button>
            <Button size="md" onClick={() => setDrawerOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>Tambah Jadwal Kepatuhan</span>
            </Button>
          </>
        }
      />

      <Panel>
        {rows.length === 0 ? (
          <EmptyState
            icon={Scale}
            title="Belum ada jadwal kepatuhan"
            description="Tambahkan jadwal riksa uji, MCU, atau pelaporan P2K3."
          />
        ) : (
          <>
            <div className="space-y-3 md:hidden">
              {rows.map((c) => {
                const overdue =
                  c.status === 'Terjadwal' && c.due && c.due < today;
                return (
                  <div
                    key={c.id}
                    className={cn(
                      'rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 p-3.5 space-y-2.5',
                      overdue && 'border-[var(--status-danger)]/45 bg-[var(--status-danger-bg)]/15'
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusPill label={c.jenis} tone="info" />
                      {c.status === 'Terjadwal' ? (
                        <DueCountdownBadge days={daysUntil(c.due)} />
                      ) : (
                        <StatusPill label="Selesai" tone="ok" />
                      )}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-[var(--text-primary)]">
                        {c.nama}
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">
                        Objek: {c.objek || '–'} · Tempo: {formatDateId(c.due)}
                      </div>
                      {c.ket && (
                        <div className="mt-0.5 text-xs text-[var(--text-secondary)]">
                          {c.ket}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-[var(--border-default)] pt-2">
                      <select
                        aria-label={`Status kepatuhan ${c.nama}`}
                        value={c.status}
                        onChange={(e) => {
                          const next = e.target.value as ComplianceStatus;
                          updateDb((prev) => ({
                            ...prev,
                            compliance: prev.compliance.map((x) =>
                              x.id === c.id ? { ...x, status: next } : x
                            ),
                          }));
                          toast.success('Status kepatuhan diperbarui');
                        }}
                        className="min-h-[38px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-sm font-medium text-[var(--text-primary)]"
                      >
                        <option value="Terjadwal">Terjadwal</option>
                        <option value="Selesai">Selesai</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          updateDb((prev) => ({
                            ...prev,
                            compliance: prev.compliance.filter((x) => x.id !== c.id),
                          }));
                          toast.success('Jadwal kepatuhan dihapus');
                        }}
                        aria-label="Hapus kepatuhan"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-default)] text-[var(--text-muted)]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border-default)] font-mono text-[10.5px] uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-2.5 pr-3">Jenis</th>
                  <th className="py-2.5 pr-3">Kewajiban &amp; Regulasi</th>
                  <th className="py-2.5 pr-3">Objek / Sasaran</th>
                  <th className="py-2.5 pr-3">Jatuh Tempo</th>
                  <th className="py-2.5 pr-3">Sisa Waktu</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-default)]">
                {rows.map((c) => {
                  const overdue =
                    c.status === 'Terjadwal' && c.due && c.due < today;
                  return (
                    <tr
                      key={c.id}
                      className={cn(
                        'hover:bg-[var(--bg-elevated)]/50',
                        overdue && 'bg-[var(--status-danger-bg)]/25'
                      )}
                    >
                      <td className="py-3 pr-3">
                        <StatusPill label={c.jenis} tone="info" />
                      </td>
                      <td className="py-3 pr-3">
                        <div className="font-medium text-[var(--text-primary)]">
                          {c.nama}
                        </div>
                        <div className="text-xs text-[var(--text-muted)]">
                          {c.ket || '–'}
                        </div>
                      </td>
                      <td className="py-3 pr-3 text-xs text-[var(--text-secondary)]">
                        {c.objek || '–'}
                      </td>
                      <td className="py-3 pr-3 font-mono text-xs text-[var(--text-muted)] whitespace-nowrap">
                        {formatDateId(c.due)}
                      </td>
                      <td className="py-3 pr-3">
                        {c.status === 'Terjadwal' ? (
                          <DueCountdownBadge days={daysUntil(c.due)} />
                        ) : (
                          <StatusPill label="Selesai" tone="ok" />
                        )}
                      </td>
                      <td className="py-3 pr-3">
                        <select
                          aria-label={`Status kepatuhan ${c.nama}`}
                          value={c.status}
                          onChange={(e) => {
                            const next = e.target.value as ComplianceStatus;
                            updateDb((prev) => ({
                              ...prev,
                              compliance: prev.compliance.map((x) =>
                                x.id === c.id ? { ...x, status: next } : x
                              ),
                            }));
                            toast.success('Status kepatuhan diperbarui');
                          }}
                          className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                        >
                          <option value="Terjadwal">Terjadwal</option>
                          <option value="Selesai">Selesai</option>
                        </select>
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            updateDb((prev) => ({
                              ...prev,
                              compliance: prev.compliance.filter(
                                (x) => x.id !== c.id
                              ),
                            }));
                            toast.success('Jadwal kepatuhan dihapus');
                          }}
                          aria-label="Hapus kepatuhan"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-default)] text-[var(--text-muted)] hover:border-[var(--status-danger)] hover:text-[var(--status-danger)] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          </>
        )}
      </Panel>

      <SlideDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Tambah Jadwal Kepatuhan"
        description="Jatuh tempo yang ditambahkan otomatis muncul di Radar Tenggat Dashboard."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="cp-jenis" className={fieldLabelClass}>
                Jenis Kewajiban
              </label>
              <ManagedSelect
                id="cp-jenis"
                value={jenis}
                onChange={(v) => setJenis(v)}
                optionsKey="jenis-kewajiban"
                defaults={Object.keys(COMPLIANCE_PRESETS)}
                className={fieldInputClass}
              />
            </div>
            <div>
              <label htmlFor="cp-due" className={fieldLabelClass}>
                Jatuh Tempo
              </label>
              <input
                id="cp-due"
                type="date"
                value={due}
                onChange={(e) => setDue(e.target.value)}
                className={fieldInputClass}
              />
            </div>
          </div>
          <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)]/60 p-3 text-xs text-[var(--text-secondary)]">
            {COMPLIANCE_PRESETS[jenis]}
          </div>
          <div>
            <label htmlFor="cp-nama" className={fieldLabelClass}>
              Nama Kewajiban *
            </label>
            <input
              id="cp-nama"
              type="text"
              required
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="mis. Riksa uji berkala crane overhead"
              className={fieldInputClass}
            />
          </div>
          <div>
            <label htmlFor="cp-obj" className={fieldLabelClass}>
              Objek / Sasaran
            </label>
            <input
              id="cp-obj"
              type="text"
              value={objek}
              onChange={(e) => setObjek(e.target.value)}
              placeholder="Alat, area, atau kelompok pekerja"
              className={fieldInputClass}
            />
          </div>
          <div>
            <label htmlFor="cp-ket" className={fieldLabelClass}>
              Dasar Regulasi
            </label>
            <input
              id="cp-ket"
              type="text"
              value={ket}
              onChange={(e) => setKet(e.target.value)}
              placeholder="mis. Permenaker No. 8 Tahun 2020"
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
            <Button type="submit">Simpan Jadwal</Button>
          </div>
        </form>
      </SlideDrawer>
    </div>
  );
}

/* ===================== MODUL 12: AUDIT INTERNAL ===================== */
export function AuditView() {
  const { db, updateDb } = useHse();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [date, setDate] = useState(todayIso());
  const [area, setArea] = useState('');
  const [auditor, setAuditor] = useState('');
  const [jenis, setJenis] = useState<AuditRecord['jenis']>('Internal');
  const [status, setStatus] = useState<'Terjadwal' | 'Selesai'>('Terjadwal');
  const [temuan, setTemuan] = useState('0');
  const [note, setNote] = useState('');

  const today = todayIso();
  const rows = [...db.audits].sort((a, b) =>
    (a.date || '').localeCompare(b.date || '')
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!area.trim()) {
      toast.error('Isi area atau lingkup audit.');
      return;
    }
    updateDb((prev) => ({
      ...prev,
      audits: [
        {
          id: createUid(),
          date: date || today,
          area: area.trim(),
          auditor: auditor.trim(),
          jenis,
          status,
          temuan: Number(temuan) || 0,
          note: note.trim(),
        },
        ...prev.audits,
      ],
    }));
    toast.success('Jadwal / hasil audit tersimpan');
    setArea('');
    setAuditor('');
    setTemuan('0');
    setNote('');
    setDrawerOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={ShieldCheck}
        eyebrow="Modul 12 — Audit SMK3"
        title="Audit Internal & Eksternal"
        description="Jadwalkan dan dokumentasikan hasil audit K3 beserta jumlah temuan dan auditor pelaksana."
        actions={
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                exportCsv(
                  `audit-k3-${today}`,
                  ['Tanggal', 'Area / Lingkup', 'Auditor', 'Jenis', 'Status', 'Jumlah Temuan', 'Catatan'],
                  rows.map((r) => [
                    r.date,
                    r.area,
                    r.auditor,
                    r.jenis,
                    r.status,
                    r.temuan,
                    r.note,
                  ])
                );
                toast.success('File Excel audit diunduh');
              }}
            >
              <Download className="h-4 w-4" />
              <span>Ekspor Excel</span>
            </Button>
            <Button size="md" onClick={() => setDrawerOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>Tambah Audit</span>
            </Button>
          </>
        }
      />

      <Panel>
        {rows.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title="Belum ada catatan audit"
            description="Tambahkan jadwal atau laporan audit SMK3."
          />
        ) : (
          <>
            <div className="space-y-3 md:hidden">
              {rows.map((r) => {
                const od = r.status === 'Terjadwal' && r.date && r.date < today;
                return (
                  <div
                    key={r.id}
                    className={cn(
                      'rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 p-3.5 space-y-2',
                      od && 'border-[var(--status-danger)]/45 bg-[var(--status-danger-bg)]/15'
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusPill label={r.jenis} tone="info" />
                      <StatusPill
                        label={r.status}
                        tone={r.status === 'Selesai' ? 'ok' : 'warn'}
                      />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-[var(--text-primary)]">
                        {r.area}
                      </div>
                      <div className="font-mono text-[11px] text-[var(--text-muted)]">
                        {formatDateId(r.date)} · Auditor: {r.auditor || '–'} · {r.temuan} temuan
                        {od ? ' · LEWAT JADWAL' : ''}
                      </div>
                    </div>
                    {r.note && (
                      <p className="text-xs text-[var(--text-secondary)]">{r.note}</p>
                    )}
                    <div className="flex justify-end border-t border-[var(--border-default)] pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          updateDb((prev) => ({
                            ...prev,
                            audits: prev.audits.filter((x) => x.id !== r.id),
                          }));
                          toast.success('Audit dihapus');
                        }}
                        aria-label="Hapus audit"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-default)] text-[var(--text-muted)]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border-default)] font-mono text-[10.5px] uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-2.5 pr-3">Tanggal</th>
                  <th className="py-2.5 pr-3">Area / Lingkup</th>
                  <th className="py-2.5 pr-3">Auditor</th>
                  <th className="py-2.5 pr-3">Jenis</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 pr-3">Temuan</th>
                  <th className="py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-default)]">
                {rows.map((r) => {
                  const od = r.status === 'Terjadwal' && r.date && r.date < today;
                  return (
                    <tr
                      key={r.id}
                      className={cn(
                        'hover:bg-[var(--bg-elevated)]/50',
                        od && 'bg-[var(--status-danger-bg)]/25'
                      )}
                    >
                      <td className="py-3 pr-3 font-mono text-xs whitespace-nowrap">
                        <div>{formatDateId(r.date)}</div>
                        {od && (
                          <span className="text-[10px] font-bold text-[var(--status-danger)]">
                            LEWAT JADWAL
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-3">
                        <div className="font-medium text-[var(--text-primary)]">
                          {r.area}
                        </div>
                        {r.note && (
                          <div className="text-xs text-[var(--text-muted)]">
                            {r.note}
                          </div>
                        )}
                      </td>
                      <td className="py-3 pr-3 text-xs text-[var(--text-secondary)]">
                        {r.auditor || '–'}
                      </td>
                      <td className="py-3 pr-3">
                        <StatusPill label={r.jenis} tone="info" />
                      </td>
                      <td className="py-3 pr-3">
                        <StatusPill
                          label={r.status}
                          tone={r.status === 'Selesai' ? 'ok' : 'warn'}
                        />
                      </td>
                      <td className="py-3 pr-3 font-mono text-xs font-bold tabular-nums">
                        {r.temuan}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            updateDb((prev) => ({
                              ...prev,
                              audits: prev.audits.filter((x) => x.id !== r.id),
                            }));
                            toast.success('Audit dihapus');
                          }}
                          aria-label="Hapus audit"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-default)] text-[var(--text-muted)] hover:border-[var(--status-danger)] hover:text-[var(--status-danger)] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          </>
        )}
      </Panel>

      <SlideDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Tambah Jadwal / Hasil Audit"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="au-date" className={fieldLabelClass}>
                Tanggal
              </label>
              <input
                id="au-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={fieldInputClass}
              />
            </div>
            <div>
              <label htmlFor="au-jenis" className={fieldLabelClass}>
                Jenis
              </label>
              <ManagedSelect
                id="au-jenis"
                value={jenis}
                onChange={setJenis}
                optionsKey="jenis-audit"
                defaults={[
                  'Internal',
                  'Eksternal',
                  'SMK3',
                  'ISO 45001',
                  'Pelanggan / Vendor',
                ]}
                className={fieldInputClass}
              />
            </div>
          </div>
          <div>
            <label htmlFor="au-area" className={fieldLabelClass}>
              Area / Lingkup Audit *
            </label>
            <input
              id="au-area"
              type="text"
              required
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="mis. Seluruh Fasilitas / Area Proyek / Unit Bisnis"
              className={fieldInputClass}
            />
          </div>
          <div>
            <label htmlFor="au-auditor" className={fieldLabelClass}>
              Auditor
            </label>
            <input
              id="au-auditor"
              type="text"
              value={auditor}
              onChange={(e) => setAuditor(e.target.value)}
              placeholder="Nama auditor / tim"
              className={fieldInputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="au-status" className={fieldLabelClass}>
                Status
              </label>
              <select
                id="au-status"
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as 'Terjadwal' | 'Selesai')
                }
                className={fieldInputClass}
              >
                <option value="Terjadwal">Terjadwal</option>
                <option value="Selesai">Selesai</option>
              </select>
            </div>
            <div>
              <label htmlFor="au-temuan" className={fieldLabelClass}>
                Jumlah Temuan
              </label>
              <input
                id="au-temuan"
                type="number"
                min={0}
                value={temuan}
                onChange={(e) => setTemuan(e.target.value)}
                className={fieldInputClass}
              />
            </div>
          </div>
          <div>
            <label htmlFor="au-note" className={fieldLabelClass}>
              Catatan
            </label>
            <textarea
              id="au-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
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
            <Button type="submit">Simpan Audit</Button>
          </div>
        </form>
      </SlideDrawer>
    </div>
  );
}

/* ===================== MODUL 13: PROGRAM KERJA K3 ===================== */
export function ProgramView() {
  const { db, updateDb } = useHse();
  const [name, setName] = useState('');
  const [pic, setPic] = useState('');
  const [month, setMonth] = useState('');

  const doneCount = db.programs.filter((p) => p.status === 'Selesai').length;
  const pct =
    db.programs.length > 0
      ? Math.round((doneCount / db.programs.length) * 100)
      : 0;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Isi nama program kerja terlebih dahulu.');
      return;
    }
    updateDb((prev) => ({
      ...prev,
      programs: [
        ...prev.programs,
        {
          id: createUid(),
          name: name.trim(),
          pic: pic.trim(),
          month: month.trim(),
          status: 'Belum',
        },
      ],
    }));
    toast.success('Program kerja ditambahkan');
    setName('');
    setPic('');
    setMonth('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={CalendarCheck2}
        eyebrow="Modul 13 — Program Kerja K3"
        title="Rencana & Realisasi Program K3"
        description="Lacak progres pelaksanaan program kerja tahunan K3 bersama PIC dan target jadwalnya."
        actions={
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              exportCsv(
                `program-kerja-${todayIso()}`,
                ['Program', 'PIC', 'Jadwal', 'Status'],
                db.programs.map((p) => [p.name, p.pic, p.month, p.status])
              );
              toast.success('File Excel program kerja diunduh');
            }}
          >
            <Download className="h-4 w-4" />
            <span>Ekspor Excel</span>
          </Button>
        }
      />

      <Panel>
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="font-medium text-[var(--text-secondary)]">
            Progres Penyelesaian Program ({doneCount}/{db.programs.length})
          </span>
          <span className="font-mono font-bold text-[var(--accent)] tabular-nums">
            {pct}%
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
          <div
            className="k3-fill h-full rounded-full bg-[var(--accent)]"
            style={{ width: `${pct}%` }}
          />
        </div>
      </Panel>

      <Panel>
        <PanelHeader title="Tambah Program Kerja" />
        <form onSubmit={handleAdd} className="grid grid-cols-1 gap-4 sm:grid-cols-4 items-end">
          <div className="sm:col-span-2">
            <label htmlFor="pg-name" className={fieldLabelClass}>
              Nama Program *
            </label>
            <input
              id="pg-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="mis. Inspeksi perancah mingguan"
              className={fieldInputClass}
            />
          </div>
          <div>
            <label htmlFor="pg-pic" className={fieldLabelClass}>
              PIC
            </label>
            <input
              id="pg-pic"
              type="text"
              value={pic}
              onChange={(e) => setPic(e.target.value)}
              placeholder="Penanggung jawab"
              className={fieldInputClass}
            />
          </div>
          <div>
            <label htmlFor="pg-month" className={fieldLabelClass}>
              Jadwal / Target
            </label>
            <div className="flex gap-2">
              <input
                id="pg-month"
                type="text"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                placeholder="mis. Maret / Bulanan"
                className={fieldInputClass}
              />
              <Button type="submit">
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </form>
      </Panel>

      <Panel>
        <PanelHeader title="Daftar Program Kerja" />
        {db.programs.length === 0 ? (
          <EmptyState
            icon={CalendarCheck2}
            title="Belum ada program kerja"
            description="Tambahkan program kerja K3 di formulir di atas."
          />
        ) : (
          <>
            <div className="space-y-3 md:hidden">
              {db.programs.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 p-3.5 space-y-2.5"
                >
                  <div>
                    <div className="text-sm font-semibold text-[var(--text-primary)]">
                      {p.name}
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">
                      PIC: {p.pic || '–'} · Jadwal: {p.month || '–'}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-[var(--border-default)] pt-2">
                    <select
                      aria-label={`Status program ${p.name}`}
                      value={p.status}
                      onChange={(e) => {
                        const next = e.target.value as ProgramStatus;
                        updateDb((prev) => ({
                          ...prev,
                          programs: prev.programs.map((x) =>
                            x.id === p.id ? { ...x, status: next } : x
                          ),
                        }));
                        toast.success('Status program diperbarui');
                      }}
                      className="min-h-[38px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-sm font-medium text-[var(--text-primary)]"
                    >
                      <option value="Belum">Belum</option>
                      <option value="Berjalan">Berjalan</option>
                      <option value="Selesai">Selesai</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        updateDb((prev) => ({
                          ...prev,
                          programs: prev.programs.filter((x) => x.id !== p.id),
                        }));
                        toast.success('Program dihapus');
                      }}
                      aria-label="Hapus program"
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
                    <th className="py-2.5 pr-3">Program</th>
                    <th className="py-2.5 pr-3">PIC</th>
                    <th className="py-2.5 pr-3">Jadwal</th>
                    <th className="py-2.5 pr-3">Status</th>
                    <th className="py-2.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-default)]">
                  {db.programs.map((p) => (
                    <tr key={p.id} className="hover:bg-[var(--bg-elevated)]/50">
                      <td className="py-3 pr-3 font-medium text-[var(--text-primary)]">
                        {p.name}
                      </td>
                      <td className="py-3 pr-3 text-xs text-[var(--text-secondary)]">
                        {p.pic || '–'}
                      </td>
                      <td className="py-3 pr-3 text-xs text-[var(--text-secondary)]">
                        {p.month || '–'}
                      </td>
                      <td className="py-3 pr-3">
                        <select
                          aria-label={`Status program ${p.name}`}
                          value={p.status}
                          onChange={(e) => {
                            const next = e.target.value as ProgramStatus;
                            updateDb((prev) => ({
                              ...prev,
                              programs: prev.programs.map((x) =>
                                x.id === p.id ? { ...x, status: next } : x
                              ),
                            }));
                            toast.success('Status program diperbarui');
                          }}
                          className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                        >
                          <option value="Belum">Belum</option>
                          <option value="Berjalan">Berjalan</option>
                          <option value="Selesai">Selesai</option>
                        </select>
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            updateDb((prev) => ({
                              ...prev,
                              programs: prev.programs.filter((x) => x.id !== p.id),
                            }));
                            toast.success('Program dihapus');
                          }}
                          aria-label="Hapus program"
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
    </div>
  );
}
