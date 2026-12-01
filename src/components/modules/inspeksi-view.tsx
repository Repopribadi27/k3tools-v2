'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  ClipboardCheck,
  Download,
  Eye,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { CHECKLIST_TEMPLATES, createUid } from '@/lib/hse/constants';
import { exportCsv, formatDateId, todayIso } from '@/lib/hse/calculations';
import { useHse } from '@/lib/store/hse-store';
import { cn } from '@/lib/utils';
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
import type { InspectionItem, InspectionRecord } from '@/types/hse';

export function InspeksiView() {
  const { db, user, updateDb } = useHse();
  const [date, setDate] = useState(todayIso());
  const [area, setArea] = useState('');
  const [type, setType] = useState<string>('Umum');
  const [inspector, setInspector] = useState(user?.name || '');
  const [note, setNote] = useState('');
  const [customItem, setCustomItem] = useState('');
  const inspTplKey = (t: string) => `__k3_insp_tpl__${t}`;
  const resolveTemplateItems = (targetType: string): string[] => {
    const custom = db.customOptions?.[inspTplKey(targetType)];
    if (Array.isArray(custom) && custom.length > 0) return custom;
    return CHECKLIST_TEMPLATES[targetType] || CHECKLIST_TEMPLATES.Umum;
  };
  const [items, setItems] = useState<InspectionItem[]>(() =>
    resolveTemplateItems('Umum').map((label) => ({ label, ok: true }))
  );
  const [detailRecord, setDetailRecord] = useState<InspectionRecord | null>(null);

  const handleTypeChange = (nextType: string) => {
    setType(nextType);
    setItems(resolveTemplateItems(nextType).map((label) => ({ label, ok: true })));
  };

  const handleAddCustomItem = () => {
    const trimmed = customItem.trim();
    if (!trimmed) return;
    setItems((prev) => [...prev, { label: trimmed, ok: true }]);
    setCustomItem('');
  };

  const handleRemoveChecklistItem = (idx: number) => {
    if (items.length <= 1) {
      toast.error('Minimal sisakan 1 poin checklist.');
      return;
    }
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveTemplateDefaults = () => {
    updateDb((prev) => ({
      ...prev,
      customOptions: {
        ...prev.customOptions,
        [inspTplKey(type)]: items.map((i) => i.label),
      },
    }));
    toast.success(`Susunan ${items.length} poin disimpan sebagai template "${type}"`);
  };

  const handleResetTemplateDefaults = () => {
    updateDb((prev) => {
      const nextOpts = { ...prev.customOptions };
      delete nextOpts[inspTplKey(type)];
      return { ...prev, customOptions: nextOpts };
    });
    const base = CHECKLIST_TEMPLATES[type] || CHECKLIST_TEMPLATES.Umum;
    setItems(base.map((label) => ({ label, ok: true })));
    toast.success(`Template "${type}" dikembalikan ke bawaan`);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!area.trim()) {
      toast.error('Isi dulu area atau lokasi inspeksi.');
      return;
    }

    const record: InspectionRecord = {
      id: createUid(),
      date: date || todayIso(),
      area: area.trim(),
      type,
      by: inspector.trim() || user?.name || 'Petugas K3',
      note: note.trim(),
      items: items.map((i) => ({ ...i })),
    };

    const badItems = items.filter((i) => !i.ok);
    updateDb((prev) => ({
      ...prev,
      inspections: [record, ...prev.inspections],
      findings: [
        ...badItems.map((b) => ({
          id: createUid(),
          date: record.date,
          location: record.area,
          desc: `Temuan inspeksi ${record.type}: ${b.label}`,
          freq: 'Sedang' as const,
          sev: 'Sedang' as const,
          cat: 'Sedang' as const,
          pic: '',
          deadline: '',
          status: 'Open' as const,
          source: 'Inspeksi K3',
        })),
        ...prev.findings,
      ],
    }));

    toast.success(
      badItems.length > 0
        ? `Inspeksi tersimpan — ${badItems.length} temuan otomatis diteruskan ke daftar Temuan.`
        : 'Inspeksi tersimpan — semua item checklist OK.'
    );
    setArea('');
    setNote('');
    handleTypeChange(type);
  };

  const handleExport = () => {
    exportCsv(
      `inspeksi-k3-${todayIso()}`,
      ['Tanggal', 'Area', 'Jenis', 'Pemeriksa', 'Jumlah Temuan', 'Catatan'],
      [...db.inspections]
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
        .map((r) => [
          r.date,
          r.area,
          r.type,
          r.by,
          r.items.filter((i) => !i.ok).length,
          r.note,
        ])
    );
    toast.success('File Excel inspeksi K3 diunduh');
  };

  const sortedHistory = [...db.inspections].sort((a, b) =>
    (b.date || '').localeCompare(a.date || '')
  );

  return (
    <div className="space-y-6">
      <PageHeader
        icon={ClipboardCheck}
        eyebrow="Modul 02 — Inspeksi K3"
        title="Inspeksi K3 Terstruktur"
        description="Gunakan template checklist standar atau tambahkan titik periksa khusus. Setiap item berstatus Temuan otomatis tercatat di modul Temuan & Tindak Lanjut."
        actions={
          <Button variant="ghost" size="sm" onClick={handleExport}>
            <Download className="h-4 w-4" />
            <span>Ekspor Excel</span>
          </Button>
        }
      />

      <Panel>
        <PanelHeader
          icon={ClipboardCheck}
          title="Form Inspeksi Baru"
          subtitle={`Template aktif: ${type} (${items.length} titik periksa)`}
        />
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="ins-date" className={fieldLabelClass}>
                Tanggal
              </label>
              <input
                id="ins-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={fieldInputClass}
              />
            </div>
            <div>
              <label htmlFor="ins-area" className={fieldLabelClass}>
                Area / Lokasi *
              </label>
              <input
                id="ins-area"
                type="text"
                required
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="mis. Lantai Produksi / Area Proyek / Gudang Utama"
                className={fieldInputClass}
              />
            </div>
            <div>
              <label htmlFor="ins-type" className={fieldLabelClass}>
                Jenis Checklist
              </label>
              <ManagedSelect
                id="ins-type"
                value={type}
                onChange={(v) => handleTypeChange(v)}
                optionsKey="jenis-inspeksi"
                defaults={Object.keys(CHECKLIST_TEMPLATES)}
                className={fieldInputClass}
              />
            </div>
            <div>
              <label htmlFor="ins-by" className={fieldLabelClass}>
                Pemeriksa
              </label>
              <input
                id="ins-by"
                type="text"
                value={inspector}
                onChange={(e) => setInspector(e.target.value)}
                placeholder="Nama pemeriksa"
                className={fieldInputClass}
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  Daftar Periksa ({items.filter((i) => !i.ok).length} Temuan)
                </span>
                <button
                  type="button"
                  onClick={handleSaveTemplateDefaults}
                  title="Simpan daftar periksa saat ini agar dipakai lagi pada jenis inspeksi ini"
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent-ink)] hover:brightness-105 cursor-pointer"
                >
                  <Save className="h-3 w-3" />
                  <span>Simpan Template</span>
                </button>
                {Boolean(db.customOptions?.[inspTplKey(type)]?.length) && (
                  <button
                    type="button"
                    onClick={handleResetTemplateDefaults}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-default)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <RotateCcw className="h-2.5 w-2.5" />
                    <span>Bawaan</span>
                  </button>
                )}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customItem}
                  onChange={(e) => setCustomItem(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomItem();
                    }
                  }}
                  placeholder="+ Tambah poin checklist"
                  className="h-9 rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleAddCustomItem}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah</span>
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {items.map((item, idx) => (
                <div
                  key={`${item.label}-${idx}`}
                  className={cn(
                    'flex items-center justify-between gap-3 rounded-xl border p-3 transition-colors',
                    item.ok
                      ? 'border-[var(--border-default)] bg-[var(--bg-canvas)]/50'
                      : 'border-[var(--status-danger)]/40 bg-[var(--status-danger-bg)]/40'
                  )}
                >
                  <span className="text-sm text-[var(--text-primary)] flex-1 min-w-0">
                    {item.label}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="inline-flex rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          setItems((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, ok: true } : x))
                          )
                        }
                        className={cn(
                          'relative inline-flex items-center gap-1 rounded-md px-3 py-1.5 font-mono text-xs font-semibold transition-colors cursor-pointer min-h-[36px] active:scale-95',
                          item.ok
                            ? 'text-white'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        )}
                      >
                        {item.ok && (
                          <motion.span
                            layoutId={`insp-seg-${idx}`}
                            transition={{ type: 'spring', duration: 0.25, bounce: 0.14 }}
                            className="absolute inset-0 rounded-md bg-[var(--status-ok)]"
                          />
                        )}
                        <CheckCircle2 className="relative z-10 h-3.5 w-3.5" />
                        <span className="relative z-10">OK</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setItems((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, ok: false } : x))
                          )
                        }
                        className={cn(
                          'relative inline-flex items-center gap-1 rounded-md px-3 py-1.5 font-mono text-xs font-semibold transition-colors cursor-pointer min-h-[36px] active:scale-95',
                          !item.ok
                            ? 'text-white'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        )}
                      >
                        {!item.ok && (
                          <motion.span
                            layoutId={`insp-seg-${idx}`}
                            transition={{ type: 'spring', duration: 0.25, bounce: 0.14 }}
                            className="absolute inset-0 rounded-md bg-[var(--status-danger)]"
                          />
                        )}
                        <XCircle className="relative z-10 h-3.5 w-3.5" />
                        <span className="relative z-10">Temuan</span>
                      </button>
                    </div>
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveChecklistItem(idx)}
                        aria-label={`Hapus poin ${item.label}`}
                        title="Hapus poin"
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-default)] text-[var(--text-muted)] hover:border-[var(--status-danger)] hover:text-[var(--status-danger)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="ins-note" className={fieldLabelClass}>
              Catatan Tambahan (Opsional)
            </label>
            <textarea
              id="ins-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ringkasan kondisi area atau catatan tindak lanjut"
              className={fieldInputClass}
            />
          </div>

          <Button type="submit" size="lg">
            <ClipboardCheck className="h-4 w-4" />
            <span>Simpan Hasil Inspeksi</span>
          </Button>
        </form>
      </Panel>

      <Panel>
        <PanelHeader
          title="Riwayat Inspeksi K3"
          subtitle={`${sortedHistory.length} inspeksi tersimpan`}
        />
        {sortedHistory.length === 0 ? (
          <EmptyState
            icon={ClipboardCheck}
            title="Belum ada riwayat inspeksi"
            description="Lengkapi formulir inspeksi di atas untuk mencatat inspeksi pertama Anda."
          />
        ) : (
          <>
            {/* Mobile Inspection History Cards */}
            <div className="space-y-3 md:hidden">
              {sortedHistory.map((r) => {
                const bad = r.items.filter((i) => !i.ok).length;
                return (
                  <div
                    key={r.id}
                    className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-[11px] text-[var(--text-muted)]">
                          {formatDateId(r.date)} · {r.type}
                        </span>
                        <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                          {r.area}
                        </h3>
                      </div>
                      <StatusPill
                        label={bad > 0 ? `${bad} Temuan` : 'Semua OK'}
                        tone={bad > 0 ? 'danger' : 'ok'}
                      />
                    </div>
                    <div className="flex items-center justify-between border-t border-[var(--border-default)] pt-2">
                      <span className="text-xs text-[var(--text-muted)]">
                        Pemeriksa: {r.by}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setDetailRecord(r)}
                          className="inline-flex h-9 items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)]"
                        >
                          <Eye className="h-3.5 w-3.5 text-[var(--accent)]" />
                          <span>Detail</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            updateDb((prev) => ({
                              ...prev,
                              inspections: prev.inspections.filter(
                                (x) => x.id !== r.id
                              ),
                            }));
                            toast.success('Inspeksi dihapus');
                          }}
                          aria-label="Hapus inspeksi"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-default)] text-[var(--text-muted)]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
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
                  <th className="py-2.5 pr-3">Area</th>
                  <th className="py-2.5 pr-3">Jenis</th>
                  <th className="py-2.5 pr-3">Pemeriksa</th>
                  <th className="py-2.5 pr-3">Hasil</th>
                  <th className="py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-default)]">
                {sortedHistory.map((r) => {
                  const bad = r.items.filter((i) => !i.ok).length;
                  return (
                    <tr
                      key={r.id}
                      className="hover:bg-[var(--bg-elevated)]/50 transition-colors"
                    >
                      <td className="py-3 pr-3 font-mono text-xs text-[var(--text-muted)] whitespace-nowrap">
                        {formatDateId(r.date)}
                      </td>
                      <td className="py-3 pr-3 font-medium text-[var(--text-primary)]">
                        {r.area}
                      </td>
                      <td className="py-3 pr-3 text-xs text-[var(--text-secondary)]">
                        {r.type}
                      </td>
                      <td className="py-3 pr-3 text-xs text-[var(--text-secondary)]">
                        {r.by}
                      </td>
                      <td className="py-3 pr-3">
                        <StatusPill
                          label={bad > 0 ? `${bad} Temuan` : 'Semua OK'}
                          tone={bad > 0 ? 'danger' : 'ok'}
                        />
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailRecord(r)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-default)] px-2.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Detail</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateDb((prev) => ({
                                ...prev,
                                inspections: prev.inspections.filter(
                                  (x) => x.id !== r.id
                                ),
                              }));
                              toast.success('Inspeksi dihapus');
                            }}
                            aria-label="Hapus inspeksi"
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

      <SlideDrawer
        open={Boolean(detailRecord)}
        onClose={() => setDetailRecord(null)}
        title={detailRecord?.area || 'Detail Inspeksi'}
        description={
          detailRecord
            ? `${formatDateId(detailRecord.date)} · ${detailRecord.type} · Oleh ${detailRecord.by}`
            : undefined
        }
      >
        {detailRecord && (
          <div className="space-y-4">
            {detailRecord.note && (
              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-3.5 text-xs text-[var(--text-secondary)]">
                <strong className="block text-[var(--text-primary)] mb-1">
                  Catatan Pemeriksa:
                </strong>
                {detailRecord.note}
              </div>
            )}
            <div className="space-y-2">
              {detailRecord.items.map((it, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-default)] p-3 text-xs"
                >
                  <span className="text-[var(--text-primary)]">{it.label}</span>
                  <StatusPill
                    label={it.ok ? 'OK' : 'Temuan'}
                    tone={it.ok ? 'ok' : 'danger'}
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </SlideDrawer>
    </div>
  );
}
