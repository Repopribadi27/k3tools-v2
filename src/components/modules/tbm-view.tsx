'use client';

import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import {
  Calendar,
  Download,
  FileText,
  MapPin,
  Megaphone,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useHse } from '@/lib/store/hse-store';
import { TBM_DEFAULT_TOPICS, createUid } from '@/lib/hse/constants';
import { exportCsv, formatDateId, todayIso } from '@/lib/hse/calculations';
import { AnimatedNumber } from '@/components/ui/animated-number';
import { BlurFade } from '@/components/ui/blur-fade';
import {
  Button,
  EmptyState,
  PageHeader,
  Panel,
  StatusPill,
  fieldInputClass,
  fieldLabelClass,
} from '@/components/ui/primitives';
import { SlideDrawer } from '@/components/ui/slide-drawer';
import { cn } from '@/lib/utils';
import type { TbmRecord } from '@/types/hse';

const TBM_TOPICS_KEY = '__k3_tbm_topics__';

interface TbmFormState {
  date: string;
  area: string;
  speaker: string;
  topic: string;
  participants: number;
  hazards: string;
  notes: string;
}

function createDefaultForm(today: string): TbmFormState {
  return {
    date: today,
    area: 'Area Produksi — Lini Utama',
    speaker: '',
    topic: '',
    participants: 15,
    hazards: '',
    notes: '',
  };
}

export function TbmView() {
  const { db, updateDb } = useHse();
  const today = todayIso();
  const monthPrefix = today.slice(0, 7);

  const [searchQuery, setSearchQuery] = useState('');
  const [areaFilter, setAreaFilter] = useState('Semua Area');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<TbmFormState>(() => createDefaultForm(today));
  const [newTopicPreset, setNewTopicPreset] = useState('');

  const hasCustomTopics = TBM_TOPICS_KEY in (db.customOptions || {});
  const topicPresets = useMemo(
    () =>
      hasCustomTopics
        ? db.customOptions?.[TBM_TOPICS_KEY] || []
        : TBM_DEFAULT_TOPICS,
    [db.customOptions, hasCustomTopics]
  );

  const handleAddTopicPreset = (rawLabel: string) => {
    const clean = rawLabel.trim();
    if (!clean) return;
    if (topicPresets.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      toast.info('Topik preset tersebut sudah tersedia');
      return;
    }
    const next = [...topicPresets, clean];
    updateDb((prev) => ({
      ...prev,
      customOptions: {
        ...(prev.customOptions || {}),
        [TBM_TOPICS_KEY]: next,
      },
    }));
    setNewTopicPreset('');
    toast.success('Preset topik TBM ditambahkan');
  };

  const handleRemoveTopicPreset = (label: string) => {
    const next = topicPresets.filter((t) => t !== label);
    updateDb((prev) => ({
      ...prev,
      customOptions: {
        ...(prev.customOptions || {}),
        [TBM_TOPICS_KEY]: next,
      },
    }));
    toast.success(`Preset topik "${label}" dihapus`);
  };

  const handleResetTopicPresets = () => {
    updateDb((prev) => {
      const nextCustom = { ...(prev.customOptions || {}) };
      delete nextCustom[TBM_TOPICS_KEY];
      return { ...prev, customOptions: nextCustom };
    });
    toast.success('Preset topik TBM dipulihkan ke bawaan');
  };

  const areas = useMemo(() => {
    const set = new Set<string>();
    db.tbm.forEach((t) => {
      if (t.area) set.add(t.area);
    });
    return ['Semua Area', ...Array.from(set)];
  }, [db.tbm]);

  const metrics = useMemo(() => {
    const totalSessions = db.tbm.length;
    const monthSessions = db.tbm.filter((t) =>
      (t.date || '').startsWith(monthPrefix)
    );
    const totalParticipants = db.tbm.reduce(
      (sum, t) => sum + (Number(t.participants) || 0),
      0
    );
    const monthParticipants = monthSessions.reduce(
      (sum, t) => sum + (Number(t.participants) || 0),
      0
    );
    const avgParticipants =
      totalSessions > 0 ? Math.round(totalParticipants / totalSessions) : 0;
    return {
      totalSessions,
      monthCount: monthSessions.length,
      totalParticipants,
      monthParticipants,
      avgParticipants,
    };
  }, [db.tbm, monthPrefix]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return [...db.tbm]
      .filter((t) => {
        if (areaFilter !== 'Semua Area' && t.area !== areaFilter) return false;
        if (!q) return true;
        return `${t.topic} ${t.speaker} ${t.area} ${t.hazards} ${t.notes || ''}`
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [db.tbm, areaFilter, searchQuery]);

  const openCreateDrawer = () => {
    setEditingId(null);
    setForm(createDefaultForm(today));
    setDrawerOpen(true);
  };

  const openEditDrawer = (rec: TbmRecord) => {
    setEditingId(rec.id);
    setForm({
      date: rec.date || today,
      area: rec.area || '',
      speaker: rec.speaker || '',
      topic: rec.topic || '',
      participants: Number(rec.participants) || 0,
      hazards: rec.hazards || '',
      notes: rec.notes || '',
    });
    setDrawerOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.topic.trim() || !form.area.trim()) {
      toast.error('Area dan Topik Toolbox Meeting wajib diisi');
      return;
    }

    const record: TbmRecord = {
      id: editingId || createUid(),
      date: form.date || today,
      area: form.area.trim(),
      speaker: form.speaker.trim() || 'Koordinator HSE',
      topic: form.topic.trim(),
      participants: Math.max(1, Number(form.participants) || 1),
      hazards: form.hazards.trim() || 'Bahaya mekanik & penggunaan APD standar',
      notes: form.notes.trim(),
    };

    updateDb((prev) => ({
      ...prev,
      tbm: editingId
        ? prev.tbm.map((t) => (t.id === editingId ? record : t))
        : [record, ...prev.tbm],
    }));

    toast.success(
      editingId
        ? 'Log Toolbox Meeting diperbarui'
        : 'Log Toolbox Meeting berhasil dicatat'
    );
    setDrawerOpen(false);
    setEditingId(null);
  };

  const handleDelete = (id: string) => {
    updateDb((prev) => ({
      ...prev,
      tbm: prev.tbm.filter((t) => t.id !== id),
    }));
    toast.success('Catatan Toolbox Meeting dihapus');
  };

  const handleExport = () => {
    exportCsv(
      'k3tools-toolbox-meeting',
      ['Tanggal', 'Area', 'Pemateri', 'Topik TBM', 'Peserta', 'Bahaya Utama', 'Catatan'],
      filteredRows.map((t) => [
        t.date,
        t.area,
        t.speaker,
        t.topic,
        t.participants,
        t.hazards,
        t.notes || '',
      ])
    );
    toast.success('File CSV Toolbox Meeting diunduh');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Megaphone}
        eyebrow="Modul 07 — Briefing & Komunikasi K3"
        title="Toolbox Meeting (TBM) & Safety Talk"
        description="Dokumentasikan briefing keselamatan kerja harian sebelum shift dimulai, daftar bahaya utama, jumlah peserta, serta instruksi pencegahan lapangan."
        actions={
          <>
            <Button variant="ghost" size="sm" onClick={handleExport}>
              <Download className="h-4 w-4" />
              <span>Ekspor CSV</span>
            </Button>
            <Button size="md" onClick={openCreateDrawer}>
              <Plus className="h-4 w-4" />
              <span>Catat TBM</span>
            </Button>
          </>
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <BlurFade delay={0} direction="up">
          <Panel className="p-4">
            <div className="flex items-center justify-between text-[var(--text-muted)]">
              <span className="font-mono text-[11px] uppercase tracking-wider">
                Total Sesi TBM
              </span>
              <Megaphone className="h-4 w-4 text-[var(--accent)]" />
            </div>
            <div className="mt-2 font-display text-2xl font-bold text-[var(--text-primary)]">
              <AnimatedNumber value={metrics.totalSessions} />
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              <span className="font-mono text-[var(--status-ok)]">
                {metrics.monthCount} sesi
              </span>{' '}
              bulan ini
            </p>
          </Panel>
        </BlurFade>

        <BlurFade delay={0.04} direction="up">
          <Panel className="p-4">
            <div className="flex items-center justify-between text-[var(--text-muted)]">
              <span className="font-mono text-[11px] uppercase tracking-wider">
                Peserta Bulan Ini
              </span>
              <Users className="h-4 w-4 text-[var(--status-info)]" />
            </div>
            <div className="mt-2 font-display text-2xl font-bold text-[var(--text-primary)]">
              <AnimatedNumber value={metrics.monthParticipants} />
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              pekerja mengikuti briefing
            </p>
          </Panel>
        </BlurFade>

        <BlurFade delay={0.08} direction="up">
          <Panel className="p-4">
            <div className="flex items-center justify-between text-[var(--text-muted)]">
              <span className="font-mono text-[11px] uppercase tracking-wider">
                Akumulasi Peserta
              </span>
              <UserCheck className="h-4 w-4 text-[var(--status-ok)]" />
            </div>
            <div className="mt-2 font-display text-2xl font-bold text-[var(--text-primary)]">
              <AnimatedNumber value={metrics.totalParticipants} />
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              total kehadiran tercatat
            </p>
          </Panel>
        </BlurFade>

        <BlurFade delay={0.12} direction="up">
          <Panel className="p-4">
            <div className="flex items-center justify-between text-[var(--text-muted)]">
              <span className="font-mono text-[11px] uppercase tracking-wider">
                Rata-rata / Sesi
              </span>
              <FileText className="h-4 w-4 text-[var(--status-warn)]" />
            </div>
            <div className="mt-2 font-display text-2xl font-bold text-[var(--text-primary)]">
              <AnimatedNumber value={metrics.avgParticipants} />
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              peserta per safety briefing
            </p>
          </Panel>
        </BlurFade>
      </div>

      {/* Filter & Search Toolbar */}
      <Panel className="p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {areas.map((area) => {
              const active = areaFilter === area;
              return (
                <button
                  key={area}
                  type="button"
                  onClick={() => setAreaFilter(area)}
                  className={cn(
                    'relative rounded-full border px-3 py-1 font-mono text-xs font-medium transition-colors cursor-pointer',
                    active
                      ? 'border-[var(--accent-border)] text-[var(--accent)]'
                      : 'border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="tbm-area-pill"
                      transition={{ type: 'spring', duration: 0.28, bounce: 0.1 }}
                      className="absolute inset-0 rounded-full bg-[var(--accent-soft)]"
                    />
                  )}
                  <span className="relative z-10">{area}</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari topik, pemateri, bahaya..."
              className={cn(fieldInputClass, 'pl-9 py-1.5')}
            />
          </div>
        </div>
      </Panel>

      {/* Briefing Feed */}
      {filteredRows.length === 0 ? (
        <Panel>
          <EmptyState
            icon={Megaphone}
            title="Belum ada log Toolbox Meeting"
            description="Catat pelaksanaan safety briefing harian atau pre-shift TBM untuk memenuhi pembinaan SDM PP 50/2012."
            action={
              <Button size="sm" onClick={openCreateDrawer}>
                <Plus className="h-4 w-4" />
                <span>Catat TBM Pertama</span>
              </Button>
            }
          />
        </Panel>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <AnimatePresence mode="popLayout">
            {filteredRows.map((item) => (
              <motion.div
                layout
                key={item.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.2 }}
              >
                <Panel className="h-full flex flex-col justify-between gap-4 hover:border-[var(--border-strong)] transition-colors">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[var(--text-muted)]">
                        <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[var(--text-secondary)]">
                          <Calendar className="h-3 w-3 text-[var(--accent)]" />
                          {formatDateId(item.date)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {item.area}
                        </span>
                      </div>

                      <StatusPill
                        label={`${item.participants} Peserta`}
                        tone="ok"
                      />
                    </div>

                    <div>
                      <h3 className="font-display text-base font-semibold text-[var(--text-primary)] leading-snug">
                        {item.topic}
                      </h3>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        Pemateri:{' '}
                        <strong className="font-medium text-[var(--text-primary)]">
                          {item.speaker}
                        </strong>
                      </p>
                    </div>

                    <div className="rounded-xl border border-[var(--status-warn)]/25 bg-[var(--status-warn-bg)]/40 px-3 py-2 text-xs">
                      <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--status-warn)] font-semibold">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        <span>Fokus Bahaya &amp; Pengendalian</span>
                      </div>
                      <p className="mt-1 text-[var(--text-primary)] leading-relaxed">
                        {item.hazards}
                      </p>
                    </div>

                    {item.notes && (
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        Catatan: {item.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-2 border-t border-[var(--border-default)] pt-3">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEditDrawer(item)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </Button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      aria-label={`Hapus TBM ${item.topic}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-default)] text-[var(--text-muted)] hover:border-[var(--status-danger)] hover:text-[var(--status-danger)] cursor-pointer transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </Panel>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Drawer Input / Edit TBM */}
      <SlideDrawer
        open={drawerOpen}
        onClose={() => {
          setDrawerOpen(false);
          setEditingId(null);
        }}
        title={
          editingId ? 'Edit Log Toolbox Meeting' : 'Catat Toolbox Meeting Baru'
        }
        description="Dokumentasi safety briefing harian atau pre-shift"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={fieldLabelClass} htmlFor="tbm-date">
                Tanggal
              </label>
              <input
                id="tbm-date"
                type="date"
                value={form.date}
                onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                className={fieldInputClass}
                required
              />
            </div>

            <div>
              <label className={fieldLabelClass} htmlFor="tbm-participants">
                Jumlah Peserta
              </label>
              <input
                id="tbm-participants"
                type="number"
                min={1}
                max={999}
                value={form.participants}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    participants: Number(e.target.value) || 1,
                  }))
                }
                className={fieldInputClass}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={fieldLabelClass} htmlFor="tbm-area">
                Area / Unit Kerja
              </label>
              <input
                id="tbm-area"
                type="text"
                value={form.area}
                onChange={(e) => setForm((p) => ({ ...p, area: e.target.value }))}
                placeholder="cth. Area Produksi — Pemotongan"
                className={fieldInputClass}
                required
              />
            </div>

            <div>
              <label className={fieldLabelClass} htmlFor="tbm-speaker">
                Pemateri / Pengawas K3
              </label>
              <input
                id="tbm-speaker"
                type="text"
                value={form.speaker}
                onChange={(e) =>
                  setForm((p) => ({ ...p, speaker: e.target.value }))
                }
                placeholder="cth. Koordinator HSE / SPV Shift"
                className={fieldInputClass}
              />
            </div>
          </div>

          <div>
            <label className={fieldLabelClass} htmlFor="tbm-topic">
              Topik Safety Briefing
            </label>
            <input
              id="tbm-topic"
              type="text"
              value={form.topic}
              onChange={(e) => setForm((p) => ({ ...p, topic: e.target.value }))}
              placeholder="cth. Prosedur LOTO, Inspeksi Kerja Panas, atau Keselamatan Area"
              className={fieldInputClass}
              required
            />
            <div className="mt-2 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Preset Topik Cepat ({topicPresets.length})
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {form.topic.trim() &&
                    !topicPresets.some(
                      (t) => t.toLowerCase() === form.topic.trim().toLowerCase()
                    ) && (
                      <button
                        type="button"
                        onClick={() => handleAddTopicPreset(form.topic)}
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                        <span>Simpan ke Preset</span>
                      </button>
                    )}
                  {hasCustomTopics && (
                    <button
                      type="button"
                      onClick={handleResetTopicPresets}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[10px] font-mono text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors cursor-pointer"
                    >
                      <RotateCcw className="h-2.5 w-2.5" />
                      <span>Pulihkan</span>
                    </button>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {topicPresets.map((preset) => (
                  <span
                    key={preset}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-md border pl-2 pr-1 py-1 text-[11px] transition-colors',
                      form.topic === preset
                        ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)] font-medium'
                        : 'border-[var(--border-default)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, topic: preset }))}
                      className="text-left hover:text-[var(--accent)] cursor-pointer transition-colors"
                    >
                      + {preset}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveTopicPreset(preset)}
                      title={`Hapus preset "${preset}"`}
                      aria-label={`Hapus preset ${preset}`}
                      className="rounded p-0.5 text-[var(--text-muted)] hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger)] cursor-pointer transition-colors"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={newTopicPreset}
                  onChange={(e) => setNewTopicPreset(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTopicPreset(newTopicPreset);
                    }
                  }}
                  placeholder="Tambah preset topik kustom (semua industri)..."
                  className={cn(fieldInputClass, 'h-8 py-1 text-xs')}
                />
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => handleAddTopicPreset(newTopicPreset)}
                  disabled={!newTopicPreset.trim()}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah</span>
                </Button>
              </div>
            </div>
          </div>

          <div>
            <label className={fieldLabelClass} htmlFor="tbm-hazards">
              Bahaya Utama yang Dibahas
            </label>
            <textarea
              id="tbm-hazards"
              rows={2}
              value={form.hazards}
              onChange={(e) =>
                setForm((p) => ({ ...p, hazards: e.target.value }))
              }
              placeholder="cth. Energi mekanik/listrik, bahan kimia B3, pekerjaan ketinggian, atau kebisingan > 85 dBA"
              className={fieldInputClass}
            />
          </div>

          <div>
            <label className={fieldLabelClass} htmlFor="tbm-notes">
              Tindak Lanjut / Catatan Peserta (Opsional)
            </label>
            <textarea
              id="tbm-notes"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Masukan dari operator atau kebutuhan APD tambahan..."
              className={fieldInputClass}
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-[var(--border-default)] pt-4">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setDrawerOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit">
              {editingId ? 'Simpan Perubahan' : 'Simpan Log TBM'}
            </Button>
          </div>
        </form>
      </SlideDrawer>
    </div>
  );
}
