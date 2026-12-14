'use client';

import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Download,
  FilterX,
  Grid3X3,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { FREQ_LEVELS, SEV_LEVELS, createUid } from '@/lib/hse/constants';
import { calcRiskCategory } from '@/lib/hse/calculations';
import {
  F_SCALE,
  P_SCALE,
  S_SCALE,
  exportIbprExcel,
  fineKinneyLevel,
  ibprFineKinney,
} from '@/lib/hse/ibpr-excel';
import { useHse } from '@/lib/store/hse-store';
import { cn } from '@/lib/utils';
import { RiskMatrixGrid } from '@/components/hse/risk-matrix-grid';
import {
  Button,
  EmptyState,
  PageHeader,
  Panel,
  PanelHeader,
  RiskBadge,
  fieldInputClass,
  fieldLabelClass,
} from '@/components/ui/primitives';
import { SlideDrawer } from '@/components/ui/slide-drawer';
import type {
  FrequencyLevel,
  IbprRecord,
  RiskCategory,
  SeverityLevel,
} from '@/types/hse';

export function IbprView() {
  const { db, updateDb, user } = useHse();
  const [catFilter, setCatFilter] = useState<'Semua' | RiskCategory>('Semua');
  const [areaFilter, setAreaFilter] = useState<string>('Semua Area');
  const [selectedCell, setSelectedCell] = useState<{
    freq: FrequencyLevel;
    sev: SeverityLevel;
  } | null>(null);
  const [query, setQuery] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form state
  const [area, setArea] = useState('');
  const [bahaya, setBahaya] = useState('');
  const [risiko, setRisiko] = useState('');
  const [frekuensi, setFrekuensi] = useState<FrequencyLevel>('Sedang');
  const [keparahan, setKeparahan] = useState<SeverityLevel>('Sedang');
  const [pengendalian, setPengendalian] = useState('');
  const [aktivitas, setAktivitas] = useState('');
  const [rutin, setRutin] = useState<'Rutin' | 'Non-rutin'>('Rutin');
  const [pengendalianTambahan, setPengendalianTambahan] = useState('');
  const [pAwal, setPAwal] = useState(0.3);
  const [fAwal, setFAwal] = useState(3);
  const [sAwal, setSAwal] = useState(5);
  const [pSisa, setPSisa] = useState<number | ''>('');
  const [fSisa, setFSisa] = useState<number | ''>('');
  const [sSisa, setSSisa] = useState<number | ''>('');

  const computedCat = calcRiskCategory(frekuensi, keparahan);
  const sampleCount = useMemo(
    () => db.ibpr.filter((r) => r.contoh).length,
    [db.ibpr]
  );

  const handleClearExamples = () => {
    if (sampleCount === 0) return;
    updateDb((prev) => ({
      ...prev,
      ibpr: prev.ibpr.filter((r) => !r.contoh),
    }));
    toast.success(`${sampleCount} data contoh IBPR berhasil dibersihkan`);
  };

  const areaOptions = useMemo(() => {
    const set = new Set<string>();
    db.ibpr.forEach((r) => {
      if (r.area?.trim()) set.add(r.area.trim());
    });
    return ['Semua Area', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [db.ibpr]);

  const activeAreaFilter = areaOptions.includes(areaFilter)
    ? areaFilter
    : 'Semua Area';

  const cellCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of db.ibpr) {
      const k = `${r.frekuensi}::${r.keparahan}`;
      map[k] = (map[k] || 0) + 1;
    }
    return map;
  }, [db.ibpr]);

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return db.ibpr
      .map((r) => ({ ...r, cat: calcRiskCategory(r.frekuensi, r.keparahan) }))
      .filter((r) => {
        if (
          selectedCell &&
          (r.frekuensi !== selectedCell.freq || r.keparahan !== selectedCell.sev)
        ) {
          return false;
        }
        if (activeAreaFilter !== 'Semua Area' && (r.area || '').trim() !== activeAreaFilter) {
          return false;
        }
        if (catFilter !== 'Semua' && r.cat !== catFilter) return false;
        if (!q) return true;
        return `${r.area} ${r.bahaya} ${r.risiko} ${r.pengendalian || ''}`
          .toLowerCase()
          .includes(q);
      });
  }, [db.ibpr, selectedCell, activeAreaFilter, catFilter, query]);

  const openCreateDrawer = () => {
    setEditingId(null);
    setArea('');
    setBahaya('');
    setRisiko('');
    setFrekuensi('Sedang');
    setKeparahan('Sedang');
    setPengendalian('');
    setAktivitas('');
    setRutin('Rutin');
    setPengendalianTambahan('');
    setPAwal(0.3); setFAwal(3); setSAwal(5);
    setPSisa(''); setFSisa(''); setSSisa('');
    setDrawerOpen(true);
  };

  const openEditDrawer = (r: IbprRecord) => {
    setEditingId(r.id);
    setArea(r.area || '');
    setBahaya(r.bahaya || '');
    setRisiko(r.risiko || '');
    setFrekuensi(r.frekuensi);
    setKeparahan(r.keparahan);
    const fk = ibprFineKinney(r);
    setPengendalian(fk.pengendalianAda);
    setAktivitas(r.aktivitas || '');
    setRutin(fk.rutin as 'Rutin' | 'Non-rutin');
    setPengendalianTambahan(fk.pengendalianTambahan);
    setPAwal(fk.pAwal); setFAwal(fk.fAwal); setSAwal(fk.sAwal);
    setPSisa(fk.pSisa ?? ''); setFSisa(fk.fSisa ?? ''); setSSisa(fk.sSisa ?? '');
    setDrawerOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bahaya.trim() || !risiko.trim()) {
      toast.error('Isi potensi bahaya dan risikonya terlebih dahulu.');
      return;
    }

    const row: IbprRecord = {
      id: editingId || createUid(),
      contoh: false,
      area: area.trim() || 'Umum',
      bahaya: bahaya.trim(),
      risiko: risiko.trim(),
      frekuensi,
      keparahan,
      pengendalian: pengendalian.trim(),
      aktivitas: aktivitas.trim() || undefined,
      rutin,
      pengendalianAda: pengendalian.trim(),
      pengendalianTambahan: pengendalianTambahan.trim(),
      pAwal, fAwal, sAwal,
      pSisa: pSisa === '' ? undefined : pSisa,
      fSisa: fSisa === '' ? undefined : fSisa,
      sSisa: sSisa === '' ? undefined : sSisa,
    };

    updateDb((prev) => ({
      ...prev,
      ibpr: editingId
        ? prev.ibpr.map((x) => (x.id === editingId ? row : x))
        : [row, ...prev.ibpr],
    }));

    toast.success(
      editingId
        ? `Baris IBPR diperbarui — kategori ${computedCat}`
        : `Baris IBPR ditambahkan — kategori ${computedCat}`
    );
    setEditingId(null);
    setBahaya('');
    setRisiko('');
    setPengendalian('');
    setDrawerOpen(false);
  };

  const handleExport = async () => {
    try {
      await exportIbprExcel(filtered, {
        departemen: activeAreaFilter !== 'Semua Area' ? activeAreaFilter : '',
        disusun: user?.name || '',
      });
      toast.success('Form IBPR (template Fine-Kinney) diunduh');
    } catch {
      toast.error('Gagal membuat file Excel IBPR');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Grid3X3}
        eyebrow="Modul 06 — Register IBPR / HIRADC"
        title="Identifikasi Bahaya & Matriks Risiko 5×5"
        description="Klik salah satu sel pada Matriks Risiko 5×5 untuk memfilter daftar bahaya secara instan. Kategori risiko dihitung otomatis dari kombinasi Frekuensi dan Keparahan."
        actions={
          <>
            {sampleCount > 0 && (
              <Button variant="danger" size="sm" onClick={handleClearExamples}>
                <Trash2 className="h-3.5 w-3.5" />
                <span>Bersihkan Contoh ({sampleCount})</span>
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={handleExport}>
              <Download className="h-4 w-4" />
              <span>Ekspor Excel</span>
            </Button>
            <Button size="md" onClick={openCreateDrawer}>
              <Plus className="h-4 w-4" />
              <span>Tambah Bahaya IBPR</span>
            </Button>
          </>
        }
      />

      {/* Interactive 5x5 Risk Matrix */}
      <Panel>
        <PanelHeader
          title="Matriks Penilaian Risiko Interaktif (5×5)"
          subtitle={
            selectedCell
              ? `Menampilkan sel: ${selectedCell.freq} × ${selectedCell.sev}`
              : `${db.ibpr.length} baris bahaya terpetakan`
          }
          right={
            selectedCell && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setSelectedCell(null)}
              >
                <FilterX className="h-3.5 w-3.5" />
                <span>Reset Pilihan Sel</span>
              </Button>
            )
          }
        />
        <RiskMatrixGrid
          counts={cellCounts}
          selectedCell={selectedCell}
          onSelectCell={(freq, sev) =>
            setSelectedCell((prev) =>
              prev?.freq === freq && prev?.sev === sev ? null : { freq, sev }
            )
          }
        />
      </Panel>

      {/* Register Table */}
      <Panel>
        {/* Hirarki Pengendalian Legend */}
        <div className="mb-4 flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 px-3 py-2">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] mr-1">
            Hirarki Pengendalian (PP 50/2012):
          </span>
          {[
            '1. Eliminasi',
            '2. Substitusi',
            '3. Rekayasa Teknik',
            '4. Administrasi',
            '5. APD',
          ].map((h) => (
            <span
              key={h}
              className="rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[10.5px] text-[var(--text-secondary)]"
            >
              {h}
            </span>
          ))}
        </div>

        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {(['Semua', 'Ekstrim', 'Tinggi', 'Sedang', 'Rendah'] as const).map(
              (c) => {
                const active = catFilter === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCatFilter(c)}
                    className={cn(
                      'relative rounded-full border px-3 py-1 font-mono text-xs font-medium transition-colors cursor-pointer',
                      active
                        ? 'border-[var(--accent-border)] text-[var(--accent)]'
                        : 'border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="ibpr-cat-pill"
                        transition={{ type: 'spring', duration: 0.28, bounce: 0.12 }}
                        className="absolute inset-0 rounded-full bg-[var(--accent-soft)]"
                      />
                    )}
                    <span className="relative z-10">{c}</span>
                  </button>
                );
              }
            )}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <select
              aria-label="Filter area IBPR"
              value={activeAreaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
              className={cn(fieldInputClass, 'py-1.5 text-xs sm:w-52')}
            >
              {areaOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari area, bahaya, pengendalian..."
                className={cn(fieldInputClass, 'pl-9 py-1.5')}
              />
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={ShieldAlert}
            title="Tidak ada baris IBPR yang cocok"
            description="Reset filter matriks atau tambahkan identifikasi bahaya baru."
          />
        ) : (
          <>
            {/* Mobile Card Layout */}
            <div className="space-y-3 md:hidden">
              {filtered.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 p-3.5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--accent)]">
                        {r.area}
                      </div>
                      <h3 className="mt-0.5 text-sm font-semibold text-[var(--text-primary)] leading-snug">
                        {r.bahaya}
                      </h3>
                    </div>
                    <RiskBadge category={r.cat} />
                  </div>

                  <p className="text-xs text-[var(--text-secondary)]">
                    <span className="font-medium text-[var(--text-primary)]">Risiko:</span>{' '}
                    {r.risiko}
                  </p>
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                    <span className="font-medium text-[var(--text-secondary)]">Pengendalian:</span>{' '}
                    {r.pengendalian || '–'}
                  </p>

                  <div className="flex items-center justify-between border-t border-[var(--border-default)] pt-2.5">
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      {r.frekuensi} × {r.keparahan}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditDrawer(r)}
                        aria-label="Edit baris IBPR"
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] active:scale-95"
                      >
                        <Pencil className="h-3.5 w-3.5 text-[var(--accent)]" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updateDb((prev) => ({
                            ...prev,
                            ibpr: prev.ibpr.filter((x) => x.id !== r.id),
                          }));
                          toast.success('Baris IBPR dihapus');
                        }}
                        aria-label="Hapus baris IBPR"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-default)] text-[var(--text-muted)] active:scale-95"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table Layout */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border-default)] font-mono text-[10.5px] uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-2.5 pr-3">Area / Aktivitas</th>
                  <th className="py-2.5 pr-3">Potensi Bahaya &amp; Risiko</th>
                  <th className="py-2.5 pr-3">Pengendalian</th>
                  <th className="py-2.5 pr-3">Frek. × Kep.</th>
                  <th className="py-2.5 pr-3">Kategori</th>
                  <th className="py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-default)]">
                {filtered.map((r) => (
                  <tr
                    key={r.id}
                    className="hover:bg-[var(--bg-elevated)]/50 transition-colors"
                  >
                    <td className="py-3 pr-3 max-w-[200px]">
                      <div className="font-medium text-[var(--text-primary)]">
                        {r.area}
                      </div>
                      {r.contoh && (
                        <span className="font-mono text-[10px] text-[var(--text-muted)]">
                          contoh bawaan
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-3 max-w-sm">
                      <div className="font-medium text-[var(--text-primary)]">
                        {r.bahaya}
                      </div>
                      <div className="text-xs text-[var(--text-secondary)]">
                        Risiko: {r.risiko}
                      </div>
                    </td>
                    <td className="py-3 pr-3 max-w-xs text-xs text-[var(--text-secondary)]">
                      {r.pengendalian || '–'}
                    </td>
                    <td className="py-3 pr-3 font-mono text-xs text-[var(--text-muted)] whitespace-nowrap">
                      {r.frekuensi} × {r.keparahan}
                    </td>
                    <td className="py-3 pr-3">
                      <RiskBadge category={r.cat} />
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditDrawer(r)}
                          aria-label="Edit baris IBPR"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-default)] text-[var(--text-muted)] hover:border-[var(--accent-border)] hover:text-[var(--accent)] cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            updateDb((prev) => ({
                              ...prev,
                              ibpr: prev.ibpr.filter((x) => x.id !== r.id),
                            }));
                            toast.success('Baris IBPR dihapus');
                          }}
                          aria-label="Hapus baris IBPR"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-default)] text-[var(--text-muted)] hover:border-[var(--status-danger)] hover:text-[var(--status-danger)] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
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
        onClose={() => {
          setDrawerOpen(false);
          setEditingId(null);
        }}
        title={
          editingId
            ? 'Edit Identifikasi Bahaya (IBPR)'
            : 'Tambah Identifikasi Bahaya (IBPR)'
        }
        description="Lengkapi aktivitas, potensi bahaya, risiko, dan hirarki pengendalian."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="ib-area" className={fieldLabelClass}>
              Area / Aktivitas
            </label>
            <input
              id="ib-area"
              type="text"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="mis. Area Operasional / Gudang / Proyek / Klinik"
              className={fieldInputClass}
            />
            {areaOptions.length > 1 && (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {areaOptions
                  .filter((opt) => opt !== 'Semua Area')
                  .slice(0, 6)
                  .map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setArea(opt)}
                      className="rounded-md border border-[var(--border-default)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--accent)] cursor-pointer transition-colors"
                    >
                      {opt}
                    </button>
                  ))}
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ib-aktivitas" className={fieldLabelClass}>
                Aktivitas / Pekerjaan
              </label>
              <input
                id="ib-aktivitas"
                type="text"
                value={aktivitas}
                onChange={(e) => setAktivitas(e.target.value)}
                placeholder="Pekerjaan yang dinilai"
                className={fieldInputClass}
              />
            </div>
            <div>
              <label htmlFor="ib-rutin" className={fieldLabelClass}>
                Rutin / Non-rutin
              </label>
              <select
                id="ib-rutin"
                value={rutin}
                onChange={(e) => setRutin(e.target.value as 'Rutin' | 'Non-rutin')}
                className={fieldInputClass}
              >
                <option value="Rutin">Rutin</option>
                <option value="Non-rutin">Non-rutin</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="ib-bahaya" className={fieldLabelClass}>
              Potensi Bahaya *
            </label>
            <input
              id="ib-bahaya"
              type="text"
              required
              value={bahaya}
              onChange={(e) => setBahaya(e.target.value)}
              placeholder="Sumber bahaya"
              className={fieldInputClass}
            />
          </div>
          <div>
            <label htmlFor="ib-risiko" className={fieldLabelClass}>
              Risiko / Dampak *
            </label>
            <input
              id="ib-risiko"
              type="text"
              required
              value={risiko}
              onChange={(e) => setRisiko(e.target.value)}
              placeholder="Akibat yang mungkin terjadi"
              className={fieldInputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ib-freq" className={fieldLabelClass}>
                Frekuensi
              </label>
              <select
                id="ib-freq"
                value={frekuensi}
                onChange={(e) =>
                  setFrekuensi(e.target.value as FrequencyLevel)
                }
                className={fieldInputClass}
              >
                {FREQ_LEVELS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ib-sev" className={fieldLabelClass}>
                Keparahan
              </label>
              <select
                id="ib-sev"
                value={keparahan}
                onChange={(e) => setKeparahan(e.target.value as SeverityLevel)}
                className={fieldInputClass}
              >
                {SEV_LEVELS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/60 p-3.5">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              Kategori Risiko Otomatis:
            </span>
            <RiskBadge category={computedCat} />
          </div>

          <div>
            <label htmlFor="ib-ctrl" className={fieldLabelClass}>
              Pengendalian yang Sudah Ada
            </label>
            <textarea
              id="ib-ctrl"
              rows={3}
              value={pengendalian}
              onChange={(e) => setPengendalian(e.target.value)}
              placeholder="Rekayasa teknik, pengendalian administratif, dan APD"
              className={fieldInputClass}
            />
          </div>

          <div>
            <label htmlFor="ib-ctrl-add" className={fieldLabelClass}>
              Pengendalian Tambahan
            </label>
            <textarea
              id="ib-ctrl-add"
              rows={3}
              value={pengendalianTambahan}
              onChange={(e) => setPengendalianTambahan(e.target.value)}
              placeholder="Pengendalian lanjutan yang direncanakan"
              className={fieldInputClass}
            />
          </div>

          <fieldset className="space-y-3 rounded-xl border border-[var(--border-default)] p-3.5">
            <legend className="px-1 text-xs font-semibold text-[var(--text-primary)]">
              Penilaian Fine-Kinney (P × F × S)
            </legend>
            <div className="grid grid-cols-3 gap-2">
              {([
                ['P Awal', pAwal, setPAwal, P_SCALE],
                ['F Awal', fAwal, setFAwal, F_SCALE],
                ['S Awal', sAwal, setSAwal, S_SCALE],
              ] as const).map(([label, val, setter, scale]) => (
                <div key={label} className="min-w-0">
                  <label className={fieldLabelClass}>{label}</label>
                  <select
                    aria-label={label}
                    value={val}
                    onChange={(e) => setter(Number(e.target.value))}
                    className={fieldInputClass}
                  >
                    {scale.map((o) => (
                      <option key={o.v} value={o.v}>{o.label}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            <p className="font-mono text-[11px] text-[var(--text-muted)]">
              Risiko Awal R = {(pAwal * fAwal * sAwal).toFixed(2).replace('.', ',')} — {fineKinneyLevel(pAwal * fAwal * sAwal)}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {([
                ['P Sisa', pSisa, setPSisa, P_SCALE],
                ['F Sisa', fSisa, setFSisa, F_SCALE],
                ['S Sisa', sSisa, setSSisa, S_SCALE],
              ] as const).map(([label, val, setter, scale]) => (
                <div key={label} className="min-w-0">
                  <label className={fieldLabelClass}>{label}</label>
                  <select
                    aria-label={label}
                    value={val}
                    onChange={(e) => setter(e.target.value === '' ? '' : Number(e.target.value))}
                    className={fieldInputClass}
                  >
                    <option value="">— belum dinilai —</option>
                    {scale.map((o) => (
                      <option key={o.v} value={o.v}>{o.label}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            {pSisa !== '' && fSisa !== '' && sSisa !== '' && (
              <p className="font-mono text-[11px] text-[var(--text-muted)]">
                Risiko Sisa R = {(pSisa * fSisa * sSisa).toFixed(2).replace('.', ',')} — {fineKinneyLevel(pSisa * fSisa * sSisa)}
              </p>
            )}
          </fieldset>

          <div className="pt-2 flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setDrawerOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit">
              {editingId ? 'Simpan Perubahan' : 'Tambah ke Register'}
            </Button>
          </div>
        </form>
      </SlideDrawer>
    </div>
  );
}
