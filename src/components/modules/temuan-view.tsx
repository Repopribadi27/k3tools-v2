'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Download,
  Kanban,
  Pencil,
  Plus,
  Search,
  Table2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { FREQ_LEVELS, SEV_LEVELS, createUid } from '@/lib/hse/constants';
import {
  calcRiskCategory,
  exportCsv,
  formatDateId,
  parseFindingsCsv,
  todayIso,
} from '@/lib/hse/calculations';
import { useHse } from '@/lib/store/hse-store';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { uploadEvidencePhoto } from '@/lib/supabase/sync';
import { cn, compressImageFile } from '@/lib/utils';
import {
  Button,
  EmptyState,
  PageHeader,
  Panel,
  RiskBadge,
  StatusPill,
  fieldInputClass,
  fieldLabelClass,
} from '@/components/ui/primitives';
import { ManagedSelect } from '@/components/ui/managed-select';
import { SlideDrawer } from '@/components/ui/slide-drawer';
import { K3SealButton } from '@/components/ui/seal-button';
import type {
  FindingRecord,
  FindingStatus,
  FrequencyLevel,
  SeverityLevel,
} from '@/types/hse';

export function TemuanView() {
  const { db, user, updateDb } = useHse();
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [statusFilter, setStatusFilter] = useState<'Semua' | FindingStatus>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<{
    key: 'date' | 'cat' | 'deadline' | 'status';
    dir: 1 | -1;
  }>({ key: 'date', dir: -1 });
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Create form state
  const [date, setDate] = useState(todayIso());
  const [location, setLocation] = useState('');
  const [source, setSource] = useState('Observasi Lapangan');
  const [pic, setPic] = useState('');
  const [desc, setDesc] = useState('');
  const [freq, setFreq] = useState<FrequencyLevel>('Sedang');
  const [sev, setSev] = useState<SeverityLevel>('Sedang');
  const [deadline, setDeadline] = useState('');
  const [status, setStatus] = useState<FindingStatus>('Open');
  const [createActionNote, setCreateActionNote] = useState('');
  const [createFotoPreview, setCreateFotoPreview] = useState('');
  const [createFotoBlob, setCreateFotoBlob] = useState<Blob | null>(null);
  const [savingCreate, setSavingCreate] = useState(false);

  // CAPA detail & edit drawer state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState(todayIso());
  const [editLocation, setEditLocation] = useState('');
  const [editSource, setEditSource] = useState('Observasi Lapangan');
  const [editPic, setEditPic] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editFreq, setEditFreq] = useState<FrequencyLevel>('Sedang');
  const [editSev, setEditSev] = useState<SeverityLevel>('Sedang');
  const [editDeadline, setEditDeadline] = useState('');
  const [editStatus, setEditStatus] = useState<FindingStatus>('Open');
  const [editActionNote, setEditActionNote] = useState('');
  const [editFoto, setEditFoto] = useState('');
  const [editFotoBlob, setEditFotoBlob] = useState<Blob | null>(null);
  const [editClosedFoto, setEditClosedFoto] = useState('');
  const [editClosedFotoBlob, setEditClosedFotoBlob] = useState<Blob | null>(null);
  const [savingCapa, setSavingCapa] = useState(false);
  const [compareSplit, setCompareSplit] = useState(50);

  const computedCat = calcRiskCategory(freq, sev);
  const editComputedCat = calcRiskCategory(editFreq, editSev);
  const today = todayIso();

  const filteredRows = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const list = db.findings.filter((f) => {
      if (statusFilter !== 'Semua' && f.status !== statusFilter) return false;
      if (!q) return true;
      return `${f.desc} ${f.location} ${f.pic} ${f.cat} ${f.source}`
        .toLowerCase()
        .includes(q);
    });

    return [...list].sort((a, b) => {
      const av = String(a[sortBy.key] || '');
      const bv = String(b[sortBy.key] || '');
      return av.localeCompare(bv) * sortBy.dir;
    });
  }, [db.findings, statusFilter, searchQuery, sortBy]);

  const toggleSort = (key: 'date' | 'cat' | 'deadline' | 'status') => {
    setSortBy((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === 1 ? -1 : 1 }
        : { key, dir: 1 }
    );
  };

  const openCapaDrawer = (f: FindingRecord) => {
    setEditingId(f.id);
    setEditDate(f.date || today);
    setEditLocation(f.location || '');
    setEditSource(f.source || 'Observasi Lapangan');
    setEditPic(f.pic || '');
    setEditDesc(f.desc || '');
    setEditFreq(f.freq);
    setEditSev(f.sev);
    setEditDeadline(f.deadline || '');
    setEditStatus(f.status);
    setEditActionNote(f.actionNote || '');
    setEditFoto(f.foto || '');
    setEditFotoBlob(null);
    setEditClosedFoto(f.closedFoto || '');
    setEditClosedFotoBlob(null);
  };

  const handlePhotoPick = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'create' | 'before' | 'after'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { blob, dataUrl } = await compressImageFile(file, 1024, 0.76);
      if (target === 'create') {
        setCreateFotoBlob(blob);
        setCreateFotoPreview(dataUrl);
      } else if (target === 'before') {
        setEditFotoBlob(blob);
        setEditFoto(dataUrl);
      } else {
        setEditClosedFotoBlob(blob);
        setEditClosedFoto(dataUrl);
      }
    } catch {
      toast.error('Gagal memproses foto. Pastikan format gambar valid.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveFinding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!desc.trim()) {
      toast.error('Isi deskripsi temuan terlebih dahulu.');
      return;
    }

    setSavingCreate(true);
    try {
      let fotoUrl = createFotoPreview;
      if (createFotoBlob && user?.cloud) {
        const sb = getSupabaseBrowserClient();
        fotoUrl = await uploadEvidencePhoto(
          sb,
          user.id,
          createFotoBlob,
          createFotoPreview,
          'findings'
        );
      }

      const rec: FindingRecord = {
        id: createUid(),
        date: date || today,
        location: location.trim(),
        desc: desc.trim(),
        freq,
        sev,
        cat: computedCat,
        pic: pic.trim(),
        deadline,
        status,
        source: source || 'Manual',
        foto: fotoUrl || undefined,
        actionNote: createActionNote.trim() || undefined,
        closedAt: status === 'Close' ? today : undefined,
      };

      updateDb((prev) => ({
        ...prev,
        findings: [rec, ...prev.findings],
      }));

      toast.success(`Temuan tersimpan — kategori risiko ${computedCat}`);
      setLocation('');
      setDesc('');
      setPic('');
      setDeadline('');
      setCreateActionNote('');
      setCreateFotoPreview('');
      setCreateFotoBlob(null);
      setDrawerOpen(false);
    } finally {
      setSavingCreate(false);
    }
  };

  const saveCapaData = async () => {
    if (!editingId || !editDesc.trim()) {
      toast.error('Deskripsi temuan tidak boleh kosong.');
      return;
    }

    setSavingCapa(true);
    try {
      const sb = user?.cloud ? getSupabaseBrowserClient() : null;
      let finalBefore = editFoto;
      let finalAfter = editClosedFoto;

      if (editFotoBlob && sb && user?.id) {
        finalBefore = await uploadEvidencePhoto(
          sb,
          user.id,
          editFotoBlob,
          editFoto,
          'findings'
        );
      }
      if (editClosedFotoBlob && sb && user?.id) {
        finalAfter = await uploadEvidencePhoto(
          sb,
          user.id,
          editClosedFotoBlob,
          editClosedFoto,
          'findings'
        );
      }

      updateDb((prev) => ({
        ...prev,
        findings: prev.findings.map((f) => {
          if (f.id !== editingId) return f;
          const nextClosedAt =
            editStatus === 'Close' ? f.closedAt || today : undefined;
          return {
            ...f,
            date: editDate || today,
            location: editLocation.trim(),
            source: editSource || f.source || 'Manual',
            pic: editPic.trim(),
            desc: editDesc.trim(),
            freq: editFreq,
            sev: editSev,
            cat: editComputedCat,
            deadline: editDeadline,
            status: editStatus,
            actionNote: editActionNote.trim() || undefined,
            foto: finalBefore || undefined,
            closedFoto: finalAfter || undefined,
            closedAt: nextClosedAt,
          };
        }),
      }));

      toast.success(
        editStatus === 'Close'
          ? 'Temuan resmi disahkan & ditutup'
          : 'Detail temuan & CAPA diperbarui'
      );
      setEditingId(null);
    } finally {
      setSavingCapa(false);
    }
  };

  const handleSaveCapa = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveCapaData();
  };

  const handleStatusChange = (id: string, nextStatus: FindingStatus) => {
    updateDb((prev) => ({
      ...prev,
      findings: prev.findings.map((f) =>
        f.id === id
          ? {
              ...f,
              status: nextStatus,
              closedAt: nextStatus === 'Close' ? f.closedAt || today : undefined,
            }
          : f
      ),
    }));
    toast.success(`Status temuan diubah ke ${nextStatus}`);
  };

  const handleDelete = (id: string) => {
    updateDb((prev) => ({
      ...prev,
      findings: prev.findings.filter((f) => f.id !== id),
    }));
    if (editingId === id) setEditingId(null);
    toast.success('Temuan dihapus');
  };

  const handleExport = () => {
    exportCsv(
      `temuan-k3-${today}`,
      [
        'Tanggal',
        'Lokasi',
        'Temuan',
        'Frekuensi',
        'Keparahan',
        'Kategori',
        'PIC',
        'Tenggat',
        'Status',
        'Tindakan Perbaikan (CAPA)',
        'Sumber',
      ],
      filteredRows.map((f) => [
        f.date,
        f.location,
        f.desc,
        f.freq,
        f.sev,
        f.cat,
        f.pic,
        f.deadline,
        f.status,
        f.actionNote || '',
        f.source,
      ])
    );
    toast.success('File Excel temuan diunduh');
  };

  const handleDownloadTemplate = () => {
    exportCsv(
      'template-import-temuan',
      [
        'Tanggal',
        'Temuan',
        'Lokasi',
        'Kategori',
        'Frekuensi',
        'Keparahan',
        'PIC',
        'Tenggat',
        'Status',
      ],
      [
        [
          today,
          'Contoh: APAR terhalang tumpukan palet kayu',
          'Gudang Bahan Baku',
          'Sedang',
          'Sedang',
          'Sedang',
          'Budi',
          today,
          'Open',
        ],
      ]
    );
  };

  const handleImportCsv = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const imported = parseFindingsCsv(String(reader.result || ''));
      if (imported.length === 0) {
        toast.error(
          'Tidak ada baris valid. Unduh Template CSV untuk format kolom yang benar.'
        );
        return;
      }
      updateDb((prev) => ({
        ...prev,
        findings: [...imported, ...prev.findings],
      }));
      toast.success(`${imported.length} temuan berhasil diimpor`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={AlertTriangle}
        eyebrow="Modul 04 — Temuan & Tindak Lanjut"
        title="Temuan Bahaya & Action Tracking"
        description="Kelola temuan inspeksi, near-miss, dan observasi lapangan dalam tampilan Tabel atau Kanban Board. Kategori risiko terhitung otomatis dari matriks IBPR 5×5."
        actions={
          <>
            <Button variant="ghost" size="sm" onClick={handleDownloadTemplate}>
              Template CSV
            </Button>
            <label className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--border-default)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer">
              <Upload className="h-3.5 w-3.5" />
              <span>Import CSV</span>
              <input
                type="file"
                accept=".csv,.txt,text/csv"
                onChange={handleImportCsv}
                className="hidden"
              />
            </label>
            <Button variant="ghost" size="sm" onClick={handleExport}>
              <Download className="h-4 w-4" />
              <span>Ekspor Excel</span>
            </Button>
            <Button size="md" onClick={() => setDrawerOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>Catat Temuan</span>
            </Button>
          </>
        }
      />

      {/* Toolbar: Animated View Switch, Status Pills & Search */}
      <Panel className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] p-0.5">
              {(
                [
                  { id: 'table', label: 'Tabel', Icon: Table2 },
                  { id: 'kanban', label: 'Kanban Board', Icon: Kanban },
                ] as const
              ).map(({ id, label, Icon }) => {
                const active = viewMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setViewMode(id)}
                    className={cn(
                      'relative inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                      active
                        ? 'text-[var(--text-primary)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="temuan-view-pill"
                        transition={{ type: 'spring', duration: 0.3, bounce: 0.12 }}
                        className="absolute inset-0 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-strong)]"
                      />
                    )}
                    <Icon className="relative z-10 h-3.5 w-3.5" />
                    <span className="relative z-10">{label}</span>
                  </button>
                );
              })}
            </div>

            {viewMode === 'table' && (
              <div className="flex flex-wrap gap-1.5">
                {(['Semua', 'Open', 'Proses', 'Close'] as const).map((s) => {
                  const active = statusFilter === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setStatusFilter(s)}
                      className={cn(
                        'relative rounded-full border px-3 py-1 font-mono text-xs font-medium transition-colors cursor-pointer',
                        active
                          ? 'border-[var(--accent-border)] text-[var(--accent)]'
                          : 'border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="temuan-status-pill"
                          transition={{ type: 'spring', duration: 0.28, bounce: 0.1 }}
                          className="absolute inset-0 rounded-full bg-[var(--accent-soft)]"
                        />
                      )}
                      <span className="relative z-10">{s}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari temuan, lokasi, atau PIC..."
              className={cn(fieldInputClass, 'pl-9 py-1.5')}
            />
          </div>
        </div>
      </Panel>

      {/* Main Content with Smooth View Transition */}
      <AnimatePresence mode="popLayout" initial={false}>
        {viewMode === 'table' ? (
          <motion.div
            key="table-view"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
          >
            <Panel>
              {filteredRows.length === 0 ? (
                <EmptyState
                  icon={AlertTriangle}
                  title="Tidak ada temuan ditemukan"
                  description="Ubah filter status atau klik 'Catat Temuan' untuk menambahkan temuan baru."
                  action={
                    <Button size="sm" onClick={() => setDrawerOpen(true)}>
                      <Plus className="h-4 w-4" />
                      <span>Catat Temuan Baru</span>
                    </Button>
                  }
                />
              ) : (
                <>
                  {/* Mobile Native Cards */}
                  <div className="space-y-3 md:hidden">
                    {filteredRows.map((f) => {
                      const isOverdue =
                        f.status !== 'Close' && f.deadline && f.deadline < today;
                      return (
                        <div
                          key={f.id}
                          onClick={() => openCapaDrawer(f)}
                          className={cn(
                            'rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 p-3.5 space-y-2.5 cursor-pointer active:scale-[0.99] transition-transform',
                            isOverdue && 'border-[var(--status-danger)]/45 bg-[var(--status-danger-bg)]/15'
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <RiskBadge category={f.cat} />
                            <span className="font-mono text-[11px] text-[var(--text-muted)]">
                              {formatDateId(f.date)}
                            </span>
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-[var(--text-primary)] leading-snug">
                              {f.desc}
                            </div>
                            <div className="mt-1 text-xs text-[var(--text-muted)]">
                              {f.location || '–'} · PIC: {f.pic || 'Belum ditunjuk'}
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                            {f.deadline && (
                              <span
                                className={cn(
                                  'font-mono',
                                  isOverdue
                                    ? 'font-bold text-[var(--status-danger)]'
                                    : 'text-[var(--text-secondary)]'
                                )}
                              >
                                Tenggat: {formatDateId(f.deadline)}
                                {isOverdue ? ' (Overdue)' : ''}
                              </span>
                            )}
                            {(f.foto || f.closedFoto) && (
                              <span className="inline-flex items-center gap-1 rounded bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--accent)]">
                                <Camera className="h-2.5 w-2.5" />
                                {f.foto && f.closedFoto ? 'Before/After' : 'Foto'}
                              </span>
                            )}
                            {f.actionNote && (
                              <span className="inline-flex items-center gap-1 rounded bg-[var(--status-ok-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--status-ok)]">
                                CAPA
                              </span>
                            )}
                          </div>
                          <div
                            className="flex items-center justify-between gap-2 border-t border-[var(--border-default)] pt-2.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <select
                              aria-label={`Status temuan ${f.desc}`}
                              value={f.status}
                              onChange={(e) =>
                                handleStatusChange(
                                  f.id,
                                  e.target.value as FindingStatus
                                )
                              }
                              className="min-h-[38px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-sm font-medium text-[var(--text-primary)]"
                            >
                              <option value="Open">Open</option>
                              <option value="Proses">Proses</option>
                              <option value="Close">Close</option>
                            </select>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openCapaDrawer(f)}
                                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] active:scale-95"
                              >
                                <Pencil className="h-3.5 w-3.5 text-[var(--accent)]" />
                                <span>CAPA</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(f.id)}
                                aria-label="Hapus temuan"
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-default)] text-[var(--text-muted)] active:scale-95"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border-default)] font-mono text-[10.5px] uppercase tracking-wider text-[var(--text-muted)]">
                        <th className="py-2.5 pr-3">
                          <button
                            type="button"
                            onClick={() => toggleSort('date')}
                            className="cursor-pointer hover:text-[var(--text-primary)]"
                          >
                            Tanggal {sortBy.key === 'date' ? (sortBy.dir === 1 ? '↑' : '↓') : ''}
                          </button>
                        </th>
                        <th className="py-2.5 pr-3">Deskripsi &amp; Lokasi</th>
                        <th className="py-2.5 pr-3">
                          <button
                            type="button"
                            onClick={() => toggleSort('cat')}
                            className="cursor-pointer hover:text-[var(--text-primary)]"
                          >
                            Risiko {sortBy.key === 'cat' ? (sortBy.dir === 1 ? '↑' : '↓') : ''}
                          </button>
                        </th>
                        <th className="py-2.5 pr-3">PIC</th>
                        <th className="py-2.5 pr-3">
                          <button
                            type="button"
                            onClick={() => toggleSort('deadline')}
                            className="cursor-pointer hover:text-[var(--text-primary)]"
                          >
                            Tenggat{' '}
                            {sortBy.key === 'deadline' ? (sortBy.dir === 1 ? '↑' : '↓') : ''}
                          </button>
                        </th>
                        <th className="py-2.5 pr-3">Status</th>
                        <th className="py-2.5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-default)]">
                      {filteredRows.map((f) => {
                        const isOverdue =
                          f.status !== 'Close' && f.deadline && f.deadline < today;
                        return (
                          <tr
                            key={f.id}
                            onClick={() => openCapaDrawer(f)}
                            className={cn(
                              'cursor-pointer transition-colors hover:bg-[var(--bg-elevated)]/50',
                              isOverdue && 'bg-[var(--status-danger-bg)]/25'
                            )}
                          >
                            <td className="py-3 pr-3 font-mono text-xs text-[var(--text-muted)] whitespace-nowrap">
                              {formatDateId(f.date)}
                            </td>
                            <td className="py-3 pr-3 max-w-md">
                              <div className="font-medium text-[var(--text-primary)]">
                                {f.desc}
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-muted)]">
                                <span>
                                  {f.location || '–'} · Sumber: {f.source}
                                </span>
                                {(f.foto || f.closedFoto) && (
                                  <span className="inline-flex items-center gap-1 rounded bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--accent)]">
                                    <Camera className="h-2.5 w-2.5" />
                                    {f.foto && f.closedFoto ? 'Before/After' : 'Foto'}
                                  </span>
                                )}
                                {f.actionNote && (
                                  <span className="inline-flex items-center gap-1 rounded bg-[var(--status-ok-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--status-ok)]">
                                    CAPA
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3 pr-3">
                              <RiskBadge category={f.cat} />
                            </td>
                            <td className="py-3 pr-3 text-xs text-[var(--text-secondary)]">
                              {f.pic || '–'}
                            </td>
                            <td className="py-3 pr-3 font-mono text-xs whitespace-nowrap">
                              <span
                                className={
                                  isOverdue
                                    ? 'font-semibold text-[var(--status-danger)]'
                                    : 'text-[var(--text-secondary)]'
                                }
                              >
                                {formatDateId(f.deadline)}
                              </span>
                              {isOverdue && (
                                <span className="block text-[10px] font-bold text-[var(--status-danger)]">
                                  LEWAT TENGGAT
                                </span>
                              )}
                            </td>
                            <td
                              className="py-3 pr-3"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <select
                                aria-label={`Status temuan ${f.desc}`}
                                value={f.status}
                                onChange={(e) =>
                                  handleStatusChange(
                                    f.id,
                                    e.target.value as FindingStatus
                                  )
                                }
                                className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                              >
                                <option value="Open">Open</option>
                                <option value="Proses">Proses</option>
                                <option value="Close">Close</option>
                              </select>
                            </td>
                            <td
                              className="py-3 text-right whitespace-nowrap"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openCapaDrawer(f)}
                                  aria-label="Edit CAPA & Bukti Foto"
                                  title="Detail CAPA & Bukti Foto"
                                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-default)] px-2 text-xs text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--accent)] cursor-pointer"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                  <span className="hidden xl:inline">CAPA</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDelete(f.id)}
                                  aria-label="Hapus temuan"
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-default)] text-[var(--text-muted)] hover:border-[var(--status-danger)] hover:text-[var(--status-danger)] cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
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
          </motion.div>
        ) : (
          <motion.div
            key="kanban-view"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="grid grid-cols-1 gap-4 lg:grid-cols-3"
          >
            {(['Open', 'Proses', 'Close'] as const).map((colStatus) => {
              const colItems = db.findings.filter((f) => {
                if (f.status !== colStatus) return false;
                const q = searchQuery.toLowerCase().trim();
                if (!q) return true;
                return `${f.desc} ${f.location} ${f.pic}`.toLowerCase().includes(q);
              });
              const nextStatus: Record<FindingStatus, FindingStatus | null> = {
                Open: 'Proses',
                Proses: 'Close',
                Close: null,
              };
              const targetNext = nextStatus[colStatus];

              return (
                <Panel key={colStatus} className="flex flex-col gap-3">
                  <div className="flex items-center justify-between border-b border-[var(--border-default)] pb-3">
                    <div className="flex items-center gap-2">
                      <StatusPill
                        label={colStatus}
                        tone={
                          colStatus === 'Close'
                            ? 'ok'
                            : colStatus === 'Proses'
                              ? 'warn'
                              : 'danger'
                        }
                      />
                      <span className="font-mono text-xs text-[var(--text-muted)]">
                        ({colItems.length})
                      </span>
                    </div>
                  </div>

                  {colItems.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                      Tidak ada kartu berstatus {colStatus}.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      <AnimatePresence mode="popLayout">
                        {colItems.map((item) => {
                          const isOverdue =
                            item.status !== 'Close' &&
                            item.deadline &&
                            item.deadline < today;
                          return (
                            <motion.div
                              layout
                              key={item.id}
                              initial={{ opacity: 0, scale: 0.96, y: 8 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.95 }}
                              transition={{
                                layout: { type: 'spring', duration: 0.35, bounce: 0.14 },
                                duration: 0.2,
                              }}
                              className={cn(
                                'rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 p-3.5 space-y-2.5 hover:border-[var(--border-strong)] transition-colors',
                                isOverdue && 'border-[var(--status-danger)]/40'
                              )}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <RiskBadge category={item.cat} />
                                <span className="font-mono text-[10.5px] text-[var(--text-muted)]">
                                  {formatDateId(item.date)}
                                </span>
                              </div>
                              <p
                                onClick={() => openCapaDrawer(item)}
                                className="text-xs font-semibold text-[var(--text-primary)] leading-relaxed cursor-pointer hover:text-[var(--accent)] transition-colors"
                              >
                                {item.desc}
                              </p>
                              <div className="text-[11px] text-[var(--text-muted)] space-y-0.5">
                                <div>Lokasi: {item.location || '–'}</div>
                                <div>PIC: {item.pic || 'Belum ditunjuk'}</div>
                                {item.deadline && (
                                  <div
                                    className={
                                      isOverdue
                                        ? 'text-[var(--status-danger)] font-semibold'
                                        : ''
                                    }
                                  >
                                    Tenggat: {formatDateId(item.deadline)}
                                    {isOverdue ? ' (Overdue)' : ''}
                                  </div>
                                )}
                                {(item.foto || item.closedFoto || item.actionNote) && (
                                  <div className="flex flex-wrap gap-1 pt-1">
                                    {(item.foto || item.closedFoto) && (
                                      <span className="inline-flex items-center gap-1 rounded bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--accent)]">
                                        <Camera className="h-2.5 w-2.5" />
                                        {item.foto && item.closedFoto
                                          ? 'Foto Before/After'
                                          : 'Ada Bukti Foto'}
                                      </span>
                                    )}
                                    {item.actionNote && (
                                      <span className="inline-flex items-center gap-1 rounded bg-[var(--status-ok-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--status-ok)]">
                                        CAPA Tercatat
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                              <div className="flex items-center justify-between border-t border-[var(--border-default)] pt-2">
                                {targetNext ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleStatusChange(item.id, targetNext)
                                    }
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline cursor-pointer active:scale-95 transition-transform"
                                  >
                                    <span>Pindah ke {targetNext}</span>
                                    <ArrowRight className="h-3 w-3" />
                                  </button>
                                ) : (
                                  <span className="font-mono text-[10px] text-[var(--status-ok)]">
                                    Selesai ditindaklanjuti
                                  </span>
                                )}
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => openCapaDrawer(item)}
                                    aria-label="Detail CAPA temuan"
                                    className="text-[var(--text-muted)] hover:text-[var(--accent)] cursor-pointer"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDelete(item.id)}
                                    aria-label="Hapus temuan"
                                    className="text-[var(--text-muted)] hover:text-[var(--status-danger)] cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>
                    </div>
                  )}
                </Panel>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* SlideDrawer Form */}
      <SlideDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Catat Temuan Bahaya"
        description="Penilaian kategori risiko dihitung otomatis dari matriks Frekuensi × Keparahan."
      >
        <form onSubmit={handleSaveFinding} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="fd-date" className={fieldLabelClass}>
                Tanggal
              </label>
              <input
                id="fd-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={fieldInputClass}
              />
            </div>
            <div>
              <label htmlFor="fd-deadline" className={fieldLabelClass}>
                Tenggat Tindak Lanjut
              </label>
              <input
                id="fd-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className={fieldInputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="fd-loc" className={fieldLabelClass}>
                Lokasi / Area
              </label>
              <input
                id="fd-loc"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="mis. Area Kerja / Gudang / Proyek"
                className={fieldInputClass}
              />
            </div>
            <div>
              <label htmlFor="fd-source" className={fieldLabelClass}>
                Sumber Temuan
              </label>
              <ManagedSelect
                id="fd-source"
                value={source}
                onChange={setSource}
                optionsKey="sumber-temuan"
                defaults={[
                  'Inspeksi K3',
                  'Inspeksi Harian',
                  'Observasi Lapangan',
                  'Laporan Pekerja',
                  'Audit Internal',
                  'Manual',
                ]}
                className={fieldInputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="fd-desc" className={fieldLabelClass}>
              Deskripsi Temuan *
            </label>
            <textarea
              id="fd-desc"
              rows={3}
              required
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Jelaskan kondisi atau tindakan tidak aman yang ditemukan"
              className={fieldInputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="fd-freq" className={fieldLabelClass}>
                Frekuensi
              </label>
              <select
                id="fd-freq"
                value={freq}
                onChange={(e) => setFreq(e.target.value as FrequencyLevel)}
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
              <label htmlFor="fd-sev" className={fieldLabelClass}>
                Keparahan
              </label>
              <select
                id="fd-sev"
                value={sev}
                onChange={(e) => setSev(e.target.value as SeverityLevel)}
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

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="fd-pic" className={fieldLabelClass}>
                PIC / Penanggung Jawab
              </label>
              <input
                id="fd-pic"
                type="text"
                value={pic}
                onChange={(e) => setPic(e.target.value)}
                placeholder="Nama / Departemen"
                className={fieldInputClass}
              />
            </div>
            <div>
              <label htmlFor="fd-status" className={fieldLabelClass}>
                Status Awal
              </label>
              <select
                id="fd-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as FindingStatus)}
                className={fieldInputClass}
              >
                <option value="Open">Open</option>
                <option value="Proses">Proses</option>
                <option value="Close">Close</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="fd-action" className={fieldLabelClass}>
              Rencana Perbaikan / CAPA Awal (Opsional)
            </label>
            <textarea
              id="fd-action"
              rows={2}
              value={createActionNote}
              onChange={(e) => setCreateActionNote(e.target.value)}
              placeholder="Langkah pencegahan atau tindakan korektif sementara..."
              className={fieldInputClass}
            />
          </div>

          <div>
            <span className={fieldLabelClass}>Bukti Foto Temuan (Opsional)</span>
            <div className="flex items-center gap-3">
              <label className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--accent)] cursor-pointer">
                <Camera className="h-3.5 w-3.5" />
                <span>{createFotoPreview ? 'Ganti Foto' : 'Unggah Foto'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handlePhotoPick(e, 'create')}
                  className="hidden"
                />
              </label>
              {createFotoPreview && (
                <div className="relative h-12 w-16 overflow-hidden rounded-lg border border-[var(--border-default)]">
                  <Image
                    src={createFotoPreview}
                    alt="Pratinjau foto temuan"
                    fill
                    unoptimized
                    className="object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setCreateFotoPreview('');
                      setCreateFotoBlob(null);
                    }}
                    aria-label="Hapus pratinjau foto"
                    className="absolute right-0.5 top-0.5 rounded-full bg-black/70 p-0.5 text-white cursor-pointer"
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setDrawerOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={savingCreate}>
              {savingCreate ? 'Menyimpan...' : 'Simpan Temuan'}
            </Button>
          </div>
        </form>
      </SlideDrawer>

      {/* CAPA Detail & Before/After Photo Drawer */}
      <SlideDrawer
        open={editingId !== null}
        onClose={() => setEditingId(null)}
        title="Detail Temuan & Verifikasi CAPA"
        description="Perbarui status, catatan tindakan korektif, serta bukti foto sebelum dan sesudah perbaikan."
        widthClass="max-w-xl"
      >
        <form onSubmit={handleSaveCapa} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ed-date" className={fieldLabelClass}>
                Tanggal Temuan
              </label>
              <input
                id="ed-date"
                type="date"
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
                className={fieldInputClass}
              />
            </div>
            <div>
              <label htmlFor="ed-deadline" className={fieldLabelClass}>
                Tenggat CAPA
              </label>
              <input
                id="ed-deadline"
                type="date"
                value={editDeadline}
                onChange={(e) => setEditDeadline(e.target.value)}
                className={fieldInputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ed-loc" className={fieldLabelClass}>
                Lokasi / Area
              </label>
              <input
                id="ed-loc"
                type="text"
                value={editLocation}
                onChange={(e) => setEditLocation(e.target.value)}
                className={fieldInputClass}
              />
            </div>
            <div>
              <label htmlFor="ed-pic" className={fieldLabelClass}>
                PIC / Penanggung Jawab
              </label>
              <input
                id="ed-pic"
                type="text"
                value={editPic}
                onChange={(e) => setEditPic(e.target.value)}
                className={fieldInputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="ed-source" className={fieldLabelClass}>
              Sumber Temuan
            </label>
            <ManagedSelect
              id="ed-source"
              value={editSource}
              onChange={setEditSource}
              optionsKey="sumber-temuan"
              defaults={[
                'Inspeksi K3',
                'Inspeksi Harian',
                'Observasi Lapangan',
                'Laporan Pekerja',
                'Audit Internal',
                'Manual',
              ]}
              className={fieldInputClass}
            />
          </div>

          <div>
            <label htmlFor="ed-desc" className={fieldLabelClass}>
              Deskripsi Temuan *
            </label>
            <textarea
              id="ed-desc"
              rows={2}
              required
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              className={fieldInputClass}
            />
          </div>

          <div className="grid grid-cols-3 gap-3 items-end">
            <div>
              <label htmlFor="ed-freq" className={fieldLabelClass}>
                Frekuensi
              </label>
              <select
                id="ed-freq"
                value={editFreq}
                onChange={(e) => setEditFreq(e.target.value as FrequencyLevel)}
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
              <label htmlFor="ed-sev" className={fieldLabelClass}>
                Keparahan
              </label>
              <select
                id="ed-sev"
                value={editSev}
                onChange={(e) => setEditSev(e.target.value as SeverityLevel)}
                className={fieldInputClass}
              >
                {SEV_LEVELS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ed-status" className={fieldLabelClass}>
                Status Tindak Lanjut
              </label>
              <select
                id="ed-status"
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as FindingStatus)}
                className={fieldInputClass}
              >
                <option value="Open">Open</option>
                <option value="Proses">Proses</option>
                <option value="Close">Close</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/60 px-3.5 py-2.5">
            <span className="text-xs text-[var(--text-secondary)]">
              Penilaian Risiko Aktif:
            </span>
            <RiskBadge category={editComputedCat} />
          </div>

          <div>
            <label htmlFor="ed-action" className={fieldLabelClass}>
              Tindakan Korektif &amp; Pencegahan (CAPA)
            </label>
            <textarea
              id="ed-action"
              rows={3}
              value={editActionNote}
              onChange={(e) => setEditActionNote(e.target.value)}
              placeholder="Catat perbaikan fisik, pengadaan komponen, atau edukasi operator yang dilakukan..."
              className={fieldInputClass}
            />
          </div>

          {/* Interactive Before vs After Slider when both photos exist */}
          {editFoto && editClosedFoto && (
            <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 p-3 space-y-2.5">
              <div className="flex items-center justify-between text-[10.5px] font-mono uppercase tracking-wider">
                <span className="text-[var(--text-secondary)] font-semibold">
                  Komparasi Geser Before / After
                </span>
                <span className="text-[var(--accent)] tabular-nums">
                  {compareSplit}%
                </span>
              </div>
              <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-[var(--border-default)] select-none">
                <Image
                  src={editFoto}
                  alt="Kondisi awal sebelum perbaikan"
                  fill
                  unoptimized
                  className="object-cover"
                />
                <div
                  className="absolute inset-0"
                  style={{ clipPath: `inset(0 ${100 - compareSplit}% 0 0)` }}
                >
                  <Image
                    src={editClosedFoto}
                    alt="Kondisi sesudah perbaikan CAPA"
                    fill
                    unoptimized
                    className="object-cover"
                  />
                </div>
                <span className="pointer-events-none absolute left-2 top-2 rounded bg-black/70 px-1.5 py-0.5 font-mono text-[9.5px] text-[#eef6ff]">
                  AFTER CAPA
                </span>
                <span className="pointer-events-none absolute right-2 top-2 rounded bg-black/70 px-1.5 py-0.5 font-mono text-[9.5px] text-[#93c5fd]">
                  BEFORE
                </span>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 w-0.5 bg-[#eef6ff] shadow"
                  style={{ left: `${compareSplit}%` }}
                />
              </div>
              <input
                type="range"
                min={5}
                max={95}
                value={compareSplit}
                onChange={(e) => setCompareSplit(Number(e.target.value))}
                aria-label="Geser perbandingan foto before dan after"
                className="w-full accent-[var(--accent)] cursor-ew-resize"
              />
            </div>
          )}

          {/* Before / After Photo Evidence */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--status-warn)] font-semibold">
                  Kondisi Awal (Before)
                </span>
                {editFoto && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditFoto('');
                      setEditFotoBlob(null);
                    }}
                    className="text-[11px] text-[var(--text-muted)] hover:text-[var(--status-danger)] cursor-pointer"
                  >
                    Hapus
                  </button>
                )}
              </div>
              {editFoto ? (
                <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-[var(--border-default)]">
                  <Image
                    src={editFoto}
                    alt="Foto sebelum perbaikan"
                    fill
                    unoptimized
                    className="object-cover"
                  />
                </div>
              ) : (
                <div className="flex aspect-video w-full items-center justify-center rounded-lg border border-dashed border-[var(--border-strong)] text-[11px] text-[var(--text-muted)]">
                  Belum ada foto awal
                </div>
              )}
              <label className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--border-default)] py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--accent)] cursor-pointer">
                <Camera className="h-3.5 w-3.5" />
                <span>{editFoto ? 'Ganti Foto Before' : 'Unggah Before'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handlePhotoPick(e, 'before')}
                  className="hidden"
                />
              </label>
            </div>

            <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--status-ok)] font-semibold">
                  Sesudah Perbaikan (After)
                </span>
                {editClosedFoto && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditClosedFoto('');
                      setEditClosedFotoBlob(null);
                    }}
                    className="text-[11px] text-[var(--text-muted)] hover:text-[var(--status-danger)] cursor-pointer"
                  >
                    Hapus
                  </button>
                )}
              </div>
              {editClosedFoto ? (
                <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-[var(--border-default)]">
                  <Image
                    src={editClosedFoto}
                    alt="Foto sesudah perbaikan"
                    fill
                    unoptimized
                    className="object-cover"
                  />
                </div>
              ) : (
                <div className="flex aspect-video w-full items-center justify-center rounded-lg border border-dashed border-[var(--border-strong)] text-[11px] text-[var(--text-muted)]">
                  Belum ada foto verifikasi
                </div>
              )}
              <label className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--border-default)] py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--accent)] cursor-pointer">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{editClosedFoto ? 'Ganti Foto After' : 'Unggah After'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handlePhotoPick(e, 'after')}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-default)]">
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={() => {
                if (editingId) handleDelete(editingId);
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Hapus</span>
            </Button>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setEditingId(null)}
              >
                Tutup
              </Button>
              {editStatus === 'Close' ? (
                <K3SealButton
                  label={savingCapa ? 'Menyimpan...' : 'Tahan untuk Sahkan Close'}
                  variant="emerald"
                  onSeal={() => {
                    if (!savingCapa) void saveCapaData();
                  }}
                />
              ) : (
                <Button type="submit" disabled={savingCapa}>
                  {savingCapa ? 'Menyimpan...' : 'Simpan Verifikasi CAPA'}
                </Button>
              )}
            </div>
          </div>
        </form>
      </SlideDrawer>
    </div>
  );
}
