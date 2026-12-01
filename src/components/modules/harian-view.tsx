'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import { motion } from 'motion/react';
import {
  Camera,
  CheckCheck,
  Download,
  Flame,
  ListChecks,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { DAILY_GROUPS, createUid } from '@/lib/hse/constants';
import {
  addDaysIso,
  dailyScore,
  dailyStreak,
  exportCsv,
  formatDateId,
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
  PanelHeader,
  StatusPill,
  fieldInputClass,
  fieldLabelClass,
} from '@/components/ui/primitives';
import { ManagedSelect } from '@/components/ui/managed-select';
import { K3SealButton } from '@/components/ui/seal-button';
import type { DailyInspectionRecord } from '@/types/hse';

export type DailyGroupTemplate = { group: string; items: string[] };
export const DAILY_TEMPLATE_KEY = '__k3_daily_groups__';

export function getSavedDailyGroups(
  customOptions?: Record<string, string[]>
): DailyGroupTemplate[] {
  const raw = customOptions?.[DAILY_TEMPLATE_KEY]?.[0];
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as DailyGroupTemplate[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {
      // Fallback to defaults
    }
  }
  return DAILY_GROUPS;
}

interface DraftDailyItem {
  group: string;
  label: string;
  ok: 0 | 1 | 2 | null;
}

export function HarianView() {
  const { db, user, updateDb } = useHse();
  const [date, setDate] = useState(todayIso());
  const [shift, setShift] = useState<string>('Pagi');
  const [area, setArea] = useState('');
  const [inspector, setInspector] = useState(user?.name || '');
  const [note, setNote] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [photoBlob, setPhotoBlob] = useState<Blob | null>(null);
  const [uploading, setUploading] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const [manageMode, setManageMode] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [itemDraftByGroup, setItemDraftByGroup] = useState<Record<string, string>>({});

  const dailyGroups = useMemo(
    () => getSavedDailyGroups(db.customOptions),
    [db.customOptions]
  );

  const [items, setItems] = useState<DraftDailyItem[]>(() =>
    getSavedDailyGroups(db.customOptions).flatMap((g) =>
      g.items.map((label) => ({ group: g.group, label, ok: null }))
    )
  );

  const areaSuggestions = useMemo(() => {
    const set = new Set<string>();
    db.daily.forEach((d) => d.area?.trim() && set.add(d.area.trim()));
    db.findings.forEach((f) => f.location?.trim() && set.add(f.location.trim()));
    db.ibpr.forEach((r) => r.area?.trim() && set.add(r.area.trim()));
    return Array.from(set).slice(0, 6);
  }, [db.daily, db.findings, db.ibpr]);

  const persistDailyGroups = (nextGroups: DailyGroupTemplate[]) => {
    updateDb((prev) => ({
      ...prev,
      customOptions: {
        ...prev.customOptions,
        [DAILY_TEMPLATE_KEY]: [JSON.stringify(nextGroups)],
      },
    }));
    setItems((prevItems) => {
      const prevMap = new Map(
        prevItems.map((it) => [`${it.group}::${it.label}`, it.ok] as const)
      );
      return nextGroups.flatMap((g) =>
        g.items.map((label) => ({
          group: g.group,
          label,
          ok: prevMap.get(`${g.group}::${label}`) ?? null,
        }))
      );
    });
  };

  const handleAddGroup = () => {
    const clean = newGroupName.trim();
    if (!clean) return;
    if (dailyGroups.some((g) => g.group.toLowerCase() === clean.toLowerCase())) {
      toast.error('Kategori tersebut sudah ada.');
      return;
    }
    const next = [...dailyGroups, { group: clean, items: ['Pemeriksaan kondisi aman area'] }];
    persistDailyGroups(next);
    setNewGroupName('');
    toast.success(`Kategori "${clean}" ditambahkan`);
  };

  const handleRemoveGroup = (groupName: string) => {
    if (dailyGroups.length <= 1) {
      toast.error('Minimal sisakan 1 kategori pemeriksaan.');
      return;
    }
    persistDailyGroups(dailyGroups.filter((g) => g.group !== groupName));
    toast.success(`Kategori "${groupName}" dihapus`);
  };

  const handleAddCheckItem = (groupName: string) => {
    const text = (itemDraftByGroup[groupName] || '').trim();
    if (!text) return;
    const next = dailyGroups.map((g) =>
      g.group === groupName && !g.items.includes(text)
        ? { ...g, items: [...g.items, text] }
        : g
    );
    persistDailyGroups(next);
    setItemDraftByGroup((p) => ({ ...p, [groupName]: '' }));
    toast.success('Poin periksa ditambahkan');
  };

  const handleRemoveCheckItem = (groupName: string, label: string) => {
    const targetGroup = dailyGroups.find((g) => g.group === groupName);
    if (targetGroup && targetGroup.items.length <= 1 && dailyGroups.length <= 1) {
      toast.error('Minimal sisakan 1 poin pemeriksaan.');
      return;
    }
    const next = dailyGroups
      .map((g) =>
        g.group === groupName
          ? { ...g, items: g.items.filter((x) => x !== label) }
          : g
      )
      .filter((g) => g.items.length > 0);
    persistDailyGroups(next);
    toast.success('Poin periksa dihapus');
  };

  const handleRestoreDefaultGroups = () => {
    updateDb((prev) => {
      const nextOpts = { ...prev.customOptions };
      delete nextOpts[DAILY_TEMPLATE_KEY];
      return { ...prev, customOptions: nextOpts };
    });
    setItems(
      DAILY_GROUPS.flatMap((g) =>
        g.items.map((label) => ({ group: g.group, label, ok: null }))
      )
    );
    toast.success('Template checklist harian dikembalikan ke bawaan');
  };

  const streak = useMemo(() => dailyStreak(db), [db]);
  const today = todayIso();
  const doneToday = db.daily.some((r) => r.date === today);

  const last14Days = useMemo(() => {
    return Array.from({ length: 14 }, (_, idx) => {
      const ds = addDaysIso(today, -(13 - idx));
      const count = db.daily.filter((r) => r.date === ds).length;
      return {
        ds,
        dayNum: ds.slice(8),
        done: count > 0,
        count,
        isToday: ds === today,
      };
    });
  }, [db.daily, today]);

  const checkedCount = items.filter((i) => i.ok !== null).length;
  const ngCount = items.filter((i) => i.ok === 0).length;
  const progressPct = Math.round((checkedCount / items.length) * 100);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { blob, dataUrl } = await compressImageFile(file, 1024, 0.76);
      setPhotoBlob(blob);
      setPhotoPreview(dataUrl);
    } catch {
      toast.error('Gagal memproses foto. Pastikan format gambar valid.');
    }
  };

  const persistDailyInspection = async () => {
    if (!area.trim()) {
      toast.error('Isi dulu area atau lokasi shift.');
      return;
    }
    if (items.some((i) => i.ok === null)) {
      toast.error(
        `Masih ada ${items.length - checkedCount} titik periksa yang belum dipilih.`
      );
      return;
    }

    setUploading(true);
    try {
      let finalPhotoUrl = photoPreview;
      if (photoBlob && user?.cloud) {
        const sb = getSupabaseBrowserClient();
        finalPhotoUrl = await uploadEvidencePhoto(
          sb,
          user.id,
          photoBlob,
          photoPreview,
          'daily'
        );
      }

      const targetDate = date || today;
      const rec: DailyInspectionRecord = {
        id: createUid(),
        date: targetDate,
        shift: shift as DailyInspectionRecord['shift'],
        area: area.trim(),
        by: inspector.trim() || user?.name || 'Inspektur Shift',
        items: items.map((i) => ({ t: i.label, ok: i.ok as 0 | 1 | 2 })),
        note: note.trim(),
        foto: finalPhotoUrl || '',
      };

      const ngItems = items.filter((i) => i.ok === 0);
      const deadline7 = addDaysIso(targetDate, 7);

      updateDb((prev) => ({
        ...prev,
        daily: [rec, ...prev.daily],
        findings: [
          ...ngItems.map((ng) => ({
            id: createUid(),
            date: targetDate,
            location: rec.area,
            desc: `Temuan inspeksi harian (${rec.shift}): ${ng.label}`,
            freq: 'Sedang' as const,
            sev: 'Sedang' as const,
            cat: 'Sedang' as const,
            pic: rec.by,
            deadline: deadline7,
            status: 'Open' as const,
            source: 'Inspeksi Harian',
            foto: finalPhotoUrl || '',
          })),
          ...prev.findings,
        ],
      }));

      const sc = dailyScore(rec);
      toast.success(
        `Inspeksi harian tersimpan — skor ${sc ?? 100}%${
          ngItems.length > 0
            ? `, ${ngItems.length} temuan dibuat (tenggat 7 hari)`
            : ''
        }`
      );
      setArea('');
      setNote('');
      setPhotoPreview('');
      setPhotoBlob(null);
      setItems((prev) => prev.map((i) => ({ ...i, ok: null })));
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await persistDailyInspection();
  };

  const handleExport = () => {
    exportCsv(
      `inspeksi-harian-${today}`,
      ['Tanggal', 'Shift', 'Area', 'Inspektur', 'Skor %', 'OK', 'NG', 'N/A', 'Catatan'],
      [...db.daily]
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
        .map((r) => [
          r.date,
          r.shift,
          r.area,
          r.by,
          dailyScore(r),
          r.items.filter((i) => i.ok === 1).length,
          r.items.filter((i) => i.ok === 0).length,
          r.items.filter((i) => i.ok === 2).length,
          r.note,
        ])
    );
    toast.success('File Excel inspeksi harian diunduh');
  };

  const history = [...db.daily].sort((a, b) =>
    (b.date || '').localeCompare(a.date || '')
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Modul 03 — Inspeksi Harian"
        icon={ListChecks}
        title={`Checklist Awal Shift (${items.length} Titik)`}
        description="Pemeriksaan cepat awal shift yang dapat disesuaikan untuk sektor industri apa pun — tambah atau hapus kategori maupun aktivitas periksa sesuai kebutuhan lapangan."
        actions={
          <Button variant="ghost" size="sm" onClick={handleExport}>
            <Download className="h-4 w-4" />
            <span>Ekspor Excel</span>
          </Button>
        }
      />

      {/* 14-Day Compliance Heatmap & Streak */}
      <Panel>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Konsistensi 14 Hari Terakhir
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Status hari ini:{' '}
              <strong
                className={
                  doneToday
                    ? 'text-[var(--status-ok)]'
                    : 'text-[var(--status-warn)]'
                }
              >
                {doneToday ? 'Sudah dilakukan' : 'Belum dilakukan'}
              </strong>
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-1.5 font-mono text-xs font-semibold text-[var(--accent)]">
            <Flame className="h-4 w-4" />
            <span>Streak: {streak} hari berturut-turut</span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {last14Days.map((d) => (
            <motion.div
              key={d.ds}
              whileHover={{ y: -2, scale: 1.06 }}
              transition={{ duration: 0.14 }}
              title={`${formatDateId(d.ds)} — ${d.done ? `${d.count}x inspeksi` : 'Belum ada inspeksi'}`}
              className={cn(
                'flex h-10 w-10 flex-col items-center justify-center rounded-xl border font-mono text-xs transition-colors',
                d.done
                  ? 'border-[var(--status-ok)]/40 bg-[var(--status-ok-bg)] text-[var(--status-ok)] font-bold'
                  : 'border-[var(--border-default)] bg-[var(--bg-canvas)] text-[var(--text-muted)]',
                d.isToday && 'ring-2 ring-[var(--accent)] ring-offset-1 ring-offset-[var(--bg-surface)]'
              )}
            >
              <span>{d.dayNum}</span>
            </motion.div>
          ))}
        </div>
      </Panel>

      {/* Daily Inspection Form */}
      <Panel>
        <PanelHeader
          icon={ListChecks}
          title="Formulir Pemeriksaan Shift"
          subtitle={`${checkedCount}/${items.length} titik selesai (${progressPct}%) · ${ngCount} NG`}
          right={
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant={manageMode ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => setManageMode((v) => !v)}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>{manageMode ? 'Selesai Kelola' : 'Kustomisasi Item'}</span>
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() =>
                  setItems((prev) => prev.map((i) => ({ ...i, ok: 1 })))
                }
              >
                <CheckCheck className="h-3.5 w-3.5 text-[var(--status-ok)]" />
                <span>Tandai Semua OK</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  setItems((prev) => prev.map((i) => ({ ...i, ok: null })))
                }
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </Button>
            </div>
          }
        />

        {manageMode && (
          <div className="mb-5 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)]/50 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[var(--accent-ink)]">
                Mode Kustomisasi Universal — Tambah atau Hapus Kategori &amp; Poin Periksa
              </span>
              {Boolean(db.customOptions?.[DAILY_TEMPLATE_KEY]?.length) && (
                <button
                  type="button"
                  onClick={handleRestoreDefaultGroups}
                  className="inline-flex items-center gap-1 font-mono text-[10.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Pulihkan Bawaan</span>
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddGroup();
                  }
                }}
                placeholder="Tambah kategori baru (mis. Area Crane, Lab Kimia, Kantor Lt. 2)..."
                className={cn(fieldInputClass, 'min-w-[220px] flex-1 py-2 text-xs')}
              />
              <Button type="button" size="sm" onClick={handleAddGroup}>
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah Kategori</span>
              </Button>
            </div>
          </div>
        )}

        {/* Progress Bar */}
        <div className="mb-5 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
          <motion.div
            animate={{ width: `${progressPct}%` }}
            transition={{ type: 'spring', duration: 0.4, bounce: 0 }}
            className="h-full rounded-full bg-[var(--accent)]"
          />
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="dy-date" className={fieldLabelClass}>
                Tanggal
              </label>
              <input
                id="dy-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={fieldInputClass}
              />
            </div>
            <div>
              <label htmlFor="dy-shift" className={fieldLabelClass}>
                Shift
              </label>
              <ManagedSelect
                id="dy-shift"
                value={shift}
                onChange={setShift}
                optionsKey="shift-kerja"
                defaults={['Pagi', 'Siang', 'Malam']}
                className={fieldInputClass}
              />
            </div>
            <div>
              <label htmlFor="dy-area" className={fieldLabelClass}>
                Area / Lokasi *
              </label>
              <input
                id="dy-area"
                type="text"
                required
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="mis. Lantai Produksi / Gudang / Area Proyek"
                className={fieldInputClass}
              />
              {areaSuggestions.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {areaSuggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setArea(s)}
                      className="rounded-md border border-[var(--border-default)] bg-[var(--bg-canvas)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)] hover:border-[var(--accent-border)] hover:text-[var(--accent-ink)] cursor-pointer transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div>
              <label htmlFor="dy-by" className={fieldLabelClass}>
                Inspektur
              </label>
              <input
                id="dy-by"
                type="text"
                value={inspector}
                onChange={(e) => setInspector(e.target.value)}
                placeholder="Nama pemeriksa"
                className={fieldInputClass}
              />
            </div>
          </div>

          <div className="space-y-5">
            {dailyGroups.map((grp) => (
              <div key={grp.group} className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-ink)]">
                    {grp.group} ({grp.items.length})
                  </div>
                  {manageMode && (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={itemDraftByGroup[grp.group] || ''}
                        onChange={(e) =>
                          setItemDraftByGroup((p) => ({
                            ...p,
                            [grp.group]: e.target.value,
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCheckItem(grp.group);
                          }
                        }}
                        placeholder="+ Tambah poin..."
                        aria-label={`Tambah poin pada ${grp.group}`}
                        className="h-8 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => handleAddCheckItem(grp.group)}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </Button>
                      <button
                        type="button"
                        onClick={() => handleRemoveGroup(grp.group)}
                        aria-label={`Hapus kategori ${grp.group}`}
                        title={`Hapus kategori ${grp.group}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-default)] text-[var(--text-muted)] hover:border-[var(--status-danger)] hover:text-[var(--status-danger)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
                <div className="space-y-2">
                  {items
                    .map((item, globalIdx) => ({ item, globalIdx }))
                    .filter(({ item }) => item.group === grp.group)
                    .map(({ item, globalIdx }) => (
                      <div
                        key={`${grp.group}::${item.label}`}
                        className={cn(
                          'flex flex-col gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center sm:justify-between transition-colors',
                          item.ok === 0
                            ? 'border-[var(--status-danger)]/40 bg-[var(--status-danger-bg)]/35'
                            : 'border-[var(--border-default)] bg-[var(--bg-canvas)]/50'
                        )}
                      >
                        <span className="text-sm text-[var(--text-primary)] flex-1">
                          {item.label}
                        </span>
                        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                          <div className="inline-flex rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-0.5">
                            {(
                              [
                                { v: 1 as const, lbl: 'OK', cls: 'bg-[var(--status-ok)] text-white' },
                                { v: 0 as const, lbl: 'NG', cls: 'bg-[var(--status-danger)] text-white' },
                                { v: 2 as const, lbl: 'N/A', cls: 'bg-[var(--bg-subtle)] text-[var(--text-primary)]' },
                              ] as const
                            ).map((opt) => {
                              const selected = item.ok === opt.v;
                              return (
                                <button
                                  key={opt.lbl}
                                  type="button"
                                  onClick={() =>
                                    setItems((prev) =>
                                      prev.map((x, idx) =>
                                        idx === globalIdx ? { ...x, ok: opt.v } : x
                                      )
                                    )
                                  }
                                  className={cn(
                                    'relative min-h-[38px] min-w-[52px] rounded-md px-3 font-mono text-xs font-semibold transition-colors cursor-pointer active:scale-95',
                                    selected
                                      ? 'text-white'
                                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                  )}
                                >
                                  {selected && (
                                    <motion.span
                                      layoutId={`daily-seg-${globalIdx}`}
                                      transition={{ type: 'spring', duration: 0.25, bounce: 0.14 }}
                                      className={cn('absolute inset-0 rounded-md', opt.cls)}
                                    />
                                  )}
                                  <span
                                    className={cn(
                                      'relative z-10',
                                      selected && opt.v === 2 && 'text-[var(--text-primary)]'
                                    )}
                                  >
                                    {opt.lbl}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                          {manageMode && (
                            <button
                              type="button"
                              onClick={() => handleRemoveCheckItem(grp.group, item.label)}
                              aria-label={`Hapus poin ${item.label}`}
                              title="Hapus poin periksa"
                              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-default)] text-[var(--text-muted)] hover:border-[var(--status-danger)] hover:text-[var(--status-danger)] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="dy-note" className={fieldLabelClass}>
                Catatan Shift (Opsional)
              </label>
              <textarea
                id="dy-note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Catatan kondisi lapangan atau tindakan cepat yang sudah diambil"
                className={fieldInputClass}
              />
            </div>

            <div>
              <label htmlFor="dy-foto" className={fieldLabelClass}>
                Foto Bukti / Temuan (Opsional)
              </label>
              <label
                htmlFor="dy-foto"
                className="flex cursor-pointer items-center justify-center gap-3 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)]/60 p-4 text-xs text-[var(--text-secondary)] hover:border-[var(--accent)] transition-colors min-h-[86px]"
              >
                <Camera className="h-5 w-5 text-[var(--accent)]" />
                <span>
                  {photoPreview
                    ? 'Ganti foto bukti (terkompresi otomatis)'
                    : 'Klik untuk pilih / ambil foto lapangan'}
                </span>
                <input
                  id="dy-foto"
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
              </label>
              {photoPreview && (
                <div className="mt-2 flex items-center gap-3">
                  <Image
                    src={photoPreview}
                    alt="Pratinjau foto temuan"
                    width={96}
                    height={64}
                    unoptimized
                    className="h-16 w-24 rounded-lg border border-[var(--border-default)] object-cover"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setPhotoPreview('');
                      setPhotoBlob(null);
                    }}
                  >
                    Hapus Foto
                  </Button>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {checkedCount === items.length && area.trim() ? (
              <K3SealButton
                label={uploading ? 'Menyimpan...' : 'Tahan untuk Sahkan Inspeksi'}
                variant="emerald"
                onSeal={() => {
                  if (!uploading) void persistDailyInspection();
                }}
              />
            ) : (
              <Button type="submit" size="lg" disabled={uploading}>
                <ListChecks className="h-4 w-4" />
                <span>
                  {uploading ? 'Mengunggah & Menyimpan...' : 'Simpan Inspeksi Harian'}
                </span>
              </Button>
            )}
            <span className="font-mono text-[11px] text-[var(--text-muted)]">
              {checkedCount === items.length
                ? 'Checklist lengkap — tahan segel untuk mengesahkan'
                : `${items.length - checkedCount} titik lagi sebelum segel aktif`}
            </span>
          </div>
        </form>
      </Panel>

      {/* History */}
      <Panel>
        <PanelHeader
          title="Riwayat Inspeksi Harian"
          subtitle={`${history.length} catatan shift tersimpan`}
        />
        {history.length === 0 ? (
          <EmptyState
            icon={ListChecks}
            title="Belum ada inspeksi harian"
            description="Lakukan pemeriksaan awal shift di atas untuk mulai melacak streak kepatuhan."
          />
        ) : (
          <>
            {/* Mobile Daily History Cards */}
            <div className="space-y-3 md:hidden">
              {history.map((r) => {
                const sc = dailyScore(r);
                const ok = r.items.filter((i) => i.ok === 1).length;
                const ng = r.items.filter((i) => i.ok === 0).length;
                const na = r.items.filter((i) => i.ok === 2).length;
                return (
                  <div
                    key={r.id}
                    className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-[11px] text-[var(--text-muted)]">
                          {formatDateId(r.date)} · Shift {r.shift}
                        </span>
                        <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                          {r.area}
                        </h3>
                      </div>
                      <StatusPill
                        label={sc === null ? '–' : `${sc}%`}
                        tone={
                          sc === null
                            ? 'neutral'
                            : sc >= 90
                              ? 'ok'
                              : sc >= 75
                                ? 'warn'
                                : 'danger'
                        }
                      />
                    </div>
                    <div className="text-xs text-[var(--text-secondary)]">
                      Inspektur: {r.by} ·{' '}
                      <span className="font-mono">OK {ok} / NG {ng} / N-A {na}</span>
                    </div>
                    {r.note && (
                      <p className="text-xs text-[var(--text-muted)]">{r.note}</p>
                    )}
                    <div className="flex items-center justify-between border-t border-[var(--border-default)] pt-2">
                      {r.foto ? (
                        <button
                          type="button"
                          onClick={() => setLightboxUrl(r.foto || null)}
                          className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-default)] px-2.5 py-1.5 text-xs text-[var(--accent)]"
                        >
                          <Image
                            src={r.foto}
                            alt="Bukti inspeksi"
                            width={32}
                            height={24}
                            unoptimized
                            className="h-6 w-8 rounded object-cover"
                          />
                          <span>Lihat Foto</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-[var(--text-muted)]">
                          Tanpa foto
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          updateDb((prev) => ({
                            ...prev,
                            daily: prev.daily.filter((x) => x.id !== r.id),
                          }));
                          toast.success('Catatan inspeksi harian dihapus');
                        }}
                        aria-label="Hapus inspeksi harian"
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
                  <th className="py-2.5 pr-3">Shift</th>
                  <th className="py-2.5 pr-3">Area</th>
                  <th className="py-2.5 pr-3">Skor</th>
                  <th className="py-2.5 pr-3">OK / NG / N-A</th>
                  <th className="py-2.5 pr-3">Foto</th>
                  <th className="py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-default)]">
                {history.map((r) => {
                  const sc = dailyScore(r);
                  const ok = r.items.filter((i) => i.ok === 1).length;
                  const ng = r.items.filter((i) => i.ok === 0).length;
                  const na = r.items.filter((i) => i.ok === 2).length;
                  return (
                    <tr
                      key={r.id}
                      className="hover:bg-[var(--bg-elevated)]/50 transition-colors"
                    >
                      <td className="py-3 pr-3 font-mono text-xs text-[var(--text-muted)] whitespace-nowrap">
                        {formatDateId(r.date)}
                      </td>
                      <td className="py-3 pr-3 text-xs font-medium text-[var(--text-primary)]">
                        {r.shift}
                      </td>
                      <td className="py-3 pr-3">
                        <div className="font-medium text-[var(--text-primary)]">
                          {r.area}
                        </div>
                        <div className="text-xs text-[var(--text-muted)]">
                          {r.by}
                          {r.note ? ` · ${r.note}` : ''}
                        </div>
                      </td>
                      <td className="py-3 pr-3">
                        <StatusPill
                          label={sc === null ? '–' : `${sc}%`}
                          tone={
                            sc === null
                              ? 'neutral'
                              : sc >= 90
                                ? 'ok'
                                : sc >= 75
                                  ? 'warn'
                                  : 'danger'
                          }
                        />
                      </td>
                      <td className="py-3 pr-3 font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                        {ok} / {ng} / {na}
                      </td>
                      <td className="py-3 pr-3">
                        {r.foto ? (
                          <button
                            type="button"
                            onClick={() => setLightboxUrl(r.foto || null)}
                            className="cursor-pointer rounded-md overflow-hidden border border-[var(--border-default)]"
                          >
                            <Image
                              src={r.foto}
                              alt="Bukti inspeksi"
                              width={48}
                              height={36}
                              unoptimized
                              className="h-9 w-12 object-cover"
                            />
                          </button>
                        ) : (
                          <span className="text-xs text-[var(--text-muted)]">–</span>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            updateDb((prev) => ({
                              ...prev,
                              daily: prev.daily.filter((x) => x.id !== r.id),
                            }));
                            toast.success('Catatan inspeksi harian dihapus');
                          }}
                          aria-label="Hapus inspeksi harian"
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

      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            aria-label="Tutup pratinjau foto"
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
          <Image
            src={lightboxUrl}
            alt="Foto bukti lapangan"
            width={1200}
            height={900}
            unoptimized
            className="max-h-[88vh] w-auto max-w-full rounded-xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
