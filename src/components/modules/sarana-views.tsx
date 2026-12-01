'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  Download,
  FileKey2,
  FileText,
  Flame,
  HardHat,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { PTW_PRECAUTION_TEMPLATES, createUid } from '@/lib/hse/constants';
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
import { K3SealButton } from '@/components/ui/seal-button';
import type { AparCondition, PermitStatus } from '@/types/hse';

/* ===================== MODUL 07: APD ===================== */
export function ApdView() {
  const { db, updateDb } = useHse();
  const [name, setName] = useState('');
  const [stock, setStock] = useState('10');

  const [logDate, setLogDate] = useState(todayIso());
  const [worker, setWorker] = useState('');
  const [apdId, setApdId] = useState(db.apd[0]?.id || '');
  const [qty, setQty] = useState('1');

  const keluarByApd = useMemo(() => {
    const map: Record<string, number> = {};
    for (const l of db.apdLog) {
      map[l.apdId] = (map[l.apdId] || 0) + (Number(l.qty) || 0);
    }
    return map;
  }, [db.apdLog]);

  const handleAddApd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Isi nama APD terlebih dahulu.');
      return;
    }
    const newId = createUid();
    updateDb((prev) => ({
      ...prev,
      apd: [...prev.apd, { id: newId, name: name.trim(), stock: Number(stock) || 0 }],
    }));
    if (!apdId) setApdId(newId);
    setName('');
    setStock('10');
    toast.success('Jenis APD ditambahkan');
  };

  const handleAddLog = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = apdId || db.apd[0]?.id;
    const item = db.apd.find((a) => a.id === targetId);
    const amount = Number(qty) || 0;
    if (!worker.trim() || !item || amount < 1) {
      toast.error('Lengkapi nama pekerja, jenis APD, dan jumlah.');
      return;
    }
    const remaining = (Number(item.stock) || 0) - (keluarByApd[item.id] || 0);
    if (amount > remaining) {
      toast.error(`Stok tidak mencukupi — sisa ${remaining}`);
      return;
    }
    updateDb((prev) => ({
      ...prev,
      apdLog: [
        {
          id: createUid(),
          date: logDate || todayIso(),
          worker: worker.trim(),
          apdId: item.id,
          qty: amount,
        },
        ...prev.apdLog,
      ],
    }));
    setWorker('');
    setQty('1');
    toast.success('Pembagian APD tercatat');
  };

  const sortedLogs = [...db.apdLog].sort((a, b) =>
    (b.date || '').localeCompare(a.date || '')
  );

  return (
    <div className="space-y-6">
      <PageHeader
        icon={HardHat}
        eyebrow="Modul 07 — Alat Pelindung Diri"
        title="Stok & Distribusi APD"
        description="Kelola inventaris APD dan catat pembagian ke pekerja. Mengacu pada kewajiban pengurus menyediakan APD secara cuma-cuma (UU 1/1970 Pasal 14 huruf c)."
        actions={
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                exportCsv(
                  `stok-apd-${todayIso()}`,
                  ['APD', 'Stok Awal', 'Terbagi', 'Sisa'],
                  db.apd.map((a) => {
                    const k = keluarByApd[a.id] || 0;
                    return [a.name, a.stock, k, (Number(a.stock) || 0) - k];
                  })
                );
                toast.success('File Excel stok APD diunduh');
              }}
            >
              <Download className="h-4 w-4" />
              <span>Ekspor Stok</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                exportCsv(
                  `pembagian-apd-${todayIso()}`,
                  ['Tanggal', 'Pekerja', 'APD', 'Jumlah'],
                  sortedLogs.map((l) => [
                    l.date,
                    l.worker,
                    db.apd.find((a) => a.id === l.apdId)?.name || '(Terhapus)',
                    l.qty,
                  ])
                );
                toast.success('File Excel log APD diunduh');
              }}
            >
              <Download className="h-4 w-4" />
              <span>Ekspor Riwayat</span>
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel>
          <PanelHeader title="Tambah Jenis APD" />
          <form onSubmit={handleAddApd} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label htmlFor="ap-name" className={fieldLabelClass}>
                  Nama APD
                </label>
                <input
                  id="ap-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="mis. Face shield / Apron las"
                  className={fieldInputClass}
                />
              </div>
              <div>
                <label htmlFor="ap-stock" className={fieldLabelClass}>
                  Stok Awal
                </label>
                <input
                  id="ap-stock"
                  type="number"
                  min={0}
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className={fieldInputClass}
                />
              </div>
            </div>
            <Button type="submit">
              <Plus className="h-4 w-4" />
              <span>Tambah Jenis APD</span>
            </Button>
          </form>
        </Panel>

        <Panel>
          <PanelHeader title="Catat Pembagian ke Pekerja" />
          <form onSubmit={handleAddLog} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="al-date" className={fieldLabelClass}>
                  Tanggal
                </label>
                <input
                  id="al-date"
                  type="date"
                  value={logDate}
                  onChange={(e) => setLogDate(e.target.value)}
                  className={fieldInputClass}
                />
              </div>
              <div>
                <label htmlFor="al-qty" className={fieldLabelClass}>
                  Jumlah
                </label>
                <input
                  id="al-qty"
                  type="number"
                  min={1}
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  className={fieldInputClass}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="al-worker" className={fieldLabelClass}>
                  Nama Pekerja
                </label>
                <input
                  id="al-worker"
                  type="text"
                  value={worker}
                  onChange={(e) => setWorker(e.target.value)}
                  placeholder="Penerima APD"
                  className={fieldInputClass}
                />
              </div>
              <div>
                <label htmlFor="al-apd" className={fieldLabelClass}>
                  Jenis APD
                </label>
                <select
                  id="al-apd"
                  value={apdId || db.apd[0]?.id || ''}
                  onChange={(e) => setApdId(e.target.value)}
                  className={fieldInputClass}
                >
                  {db.apd.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <Button type="submit">
              <HardHat className="h-4 w-4" />
              <span>Catat Pembagian</span>
            </Button>
          </form>
        </Panel>
      </div>

      <Panel>
        <PanelHeader
          title="Inventaris & Sisa Stok APD"
          subtitle={`${db.apd.length} item terdaftar`}
        />
        {db.apd.length === 0 ? (
          <EmptyState
            icon={HardHat}
            title="Belum ada APD terdaftar"
            description="Tambahkan jenis APD di formulir di atas."
          />
        ) : (
          <>
            {/* Mobile APD Cards */}
            <div className="space-y-2.5 md:hidden">
              {db.apd.map((a) => {
                const used = keluarByApd[a.id] || 0;
                const sisa = (Number(a.stock) || 0) - used;
                const pct =
                  a.stock > 0 ? Math.max(0, Math.min(100, (sisa / a.stock) * 100)) : 0;
                return (
                  <div
                    key={a.id}
                    className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-[var(--text-primary)]">
                        {a.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          updateDb((prev) => ({
                            ...prev,
                            apd: prev.apd.filter((x) => x.id !== a.id),
                          }));
                          toast.success('Item APD dihapus');
                        }}
                        aria-label="Hapus APD"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-default)] text-[var(--text-muted)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between font-mono text-xs text-[var(--text-muted)]">
                      <span>Awal: {a.stock} · Terbagi: {used}</span>
                      <span
                        className={cn(
                          'font-bold',
                          sisa <= 0
                            ? 'text-[var(--status-danger)]'
                            : sisa <= 5
                              ? 'text-[var(--status-high)]'
                              : 'text-[var(--status-ok)]'
                        )}
                      >
                        Sisa: {sisa}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                      <div
                        className={cn(
                          'h-full rounded-full',
                          sisa <= 0
                            ? 'bg-[var(--status-danger)]'
                            : sisa <= 5
                              ? 'bg-[var(--status-high)]'
                              : 'bg-[var(--status-ok)]'
                        )}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border-default)] font-mono text-[10.5px] uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-2.5 pr-3">Nama APD</th>
                  <th className="py-2.5 pr-3">Stok Awal</th>
                  <th className="py-2.5 pr-3">Terbagi</th>
                  <th className="py-2.5 pr-3">Sisa &amp; Indikator</th>
                  <th className="py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-default)]">
                {db.apd.map((a) => {
                  const used = keluarByApd[a.id] || 0;
                  const sisa = (Number(a.stock) || 0) - used;
                  const pct =
                    a.stock > 0 ? Math.max(0, Math.min(100, (sisa / a.stock) * 100)) : 0;
                  return (
                    <tr key={a.id} className="hover:bg-[var(--bg-elevated)]/50">
                      <td className="py-3 pr-3 font-medium text-[var(--text-primary)]">
                        {a.name}
                      </td>
                      <td className="py-3 pr-3 font-mono text-xs tabular-nums">
                        {a.stock}
                      </td>
                      <td className="py-3 pr-3 font-mono text-xs tabular-nums text-[var(--text-secondary)]">
                        {used}
                      </td>
                      <td className="py-3 pr-3 min-w-[170px]">
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              'font-mono text-xs font-bold tabular-nums',
                              sisa <= 0
                                ? 'text-[var(--status-danger)]'
                                : sisa <= 5
                                  ? 'text-[var(--status-high)]'
                                  : 'text-[var(--status-ok)]'
                            )}
                          >
                            {sisa}
                          </span>
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                            <div
                              className={cn(
                                'h-full rounded-full',
                                sisa <= 0
                                  ? 'bg-[var(--status-danger)]'
                                  : sisa <= 5
                                    ? 'bg-[var(--status-high)]'
                                    : 'bg-[var(--status-ok)]'
                              )}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            updateDb((prev) => ({
                              ...prev,
                              apd: prev.apd.filter((x) => x.id !== a.id),
                            }));
                            toast.success('Item APD dihapus');
                          }}
                          aria-label="Hapus APD"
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

      <Panel>
        <PanelHeader
          title="Riwayat Pembagian APD"
          subtitle={`${sortedLogs.length} distribusi tercatat`}
        />
        {sortedLogs.length === 0 ? (
          <EmptyState
            title="Belum ada pembagian APD"
            description="Catatan distribusi APD ke pekerja akan muncul di sini."
          />
        ) : (
          <>
            {/* Mobile APD Log Cards */}
            <div className="space-y-2.5 md:hidden">
              {sortedLogs.map((l) => (
                <div
                  key={l.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 p-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                      {l.worker}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)] truncate">
                      {db.apd.find((a) => a.id === l.apdId)?.name || '(APD terhapus)'} ·{' '}
                      <span className="font-mono font-bold text-[var(--accent)]">
                        {l.qty} unit
                      </span>
                    </div>
                    <div className="mt-0.5 font-mono text-[10.5px] text-[var(--text-muted)]">
                      {formatDateId(l.date)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      updateDb((prev) => ({
                        ...prev,
                        apdLog: prev.apdLog.filter((x) => x.id !== l.id),
                      }));
                      toast.success('Log pembagian dihapus');
                    }}
                    aria-label="Hapus log APD"
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-default)] text-[var(--text-muted)]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border-default)] font-mono text-[10.5px] uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-2.5 pr-3">Tanggal</th>
                  <th className="py-2.5 pr-3">Pekerja</th>
                  <th className="py-2.5 pr-3">Jenis APD</th>
                  <th className="py-2.5 pr-3">Jumlah</th>
                  <th className="py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-default)]">
                {sortedLogs.map((l) => (
                  <tr key={l.id} className="hover:bg-[var(--bg-elevated)]/50">
                    <td className="py-3 pr-3 font-mono text-xs text-[var(--text-muted)]">
                      {formatDateId(l.date)}
                    </td>
                    <td className="py-3 pr-3 font-medium text-[var(--text-primary)]">
                      {l.worker}
                    </td>
                    <td className="py-3 pr-3 text-xs text-[var(--text-secondary)]">
                      {db.apd.find((a) => a.id === l.apdId)?.name || '(APD terhapus)'}
                    </td>
                    <td className="py-3 pr-3 font-mono text-xs tabular-nums">
                      {l.qty}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          updateDb((prev) => ({
                            ...prev,
                            apdLog: prev.apdLog.filter((x) => x.id !== l.id),
                          }));
                          toast.success('Log pembagian dihapus');
                        }}
                        aria-label="Hapus log APD"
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

/* ===================== MODUL 08: IZIN KERJA (PTW) ===================== */
const PTW_PRECAUTIONS_KEY = '__k3_ptw_precautions__';

export function IzinView() {
  const { db, updateDb } = useHse();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [slipPermitId, setSlipPermitId] = useState<string | null>(null);
  const [no, setNo] = useState('');
  const [jenis, setJenis] = useState('Pekerjaan Panas');
  const [pic, setPic] = useState('');
  const [lokasi, setLokasi] = useState('');
  const [date, setDate] = useState(todayIso());
  const [expiry, setExpiry] = useState('');
  const [selectedPrecautions, setSelectedPrecautions] = useState<string[]>([
    PTW_PRECAUTION_TEMPLATES[0],
    PTW_PRECAUTION_TEMPLATES[2],
    PTW_PRECAUTION_TEMPLATES[4],
  ]);
  const [newPrecautionText, setNewPrecautionText] = useState('');
  const [notes, setNotes] = useState('');

  const today = todayIso();
  const rows = [...db.permits].sort((a, b) =>
    (b.date || '').localeCompare(a.date || '')
  );
  const slipPermit = db.permits.find((p) => p.id === slipPermitId) || null;

  const hasCustomPrecautions =
    PTW_PRECAUTIONS_KEY in (db.customOptions || {});
  const precautionTemplates = useMemo(
    () =>
      hasCustomPrecautions
        ? db.customOptions?.[PTW_PRECAUTIONS_KEY] || []
        : PTW_PRECAUTION_TEMPLATES,
    [db.customOptions, hasCustomPrecautions]
  );

  const slipPrecautions = useMemo(() => {
    if (!slipPermit) return precautionTemplates;
    const set = new Set<string>(precautionTemplates);
    for (const item of slipPermit.precautions || []) {
      if (!set.has(item)) set.add(item);
    }
    return Array.from(set);
  }, [precautionTemplates, slipPermit]);

  const handleAddPrecautionTemplate = (
    permitIdToCheck?: string
  ) => {
    const clean = newPrecautionText.trim();
    if (!clean) return;
    if (!precautionTemplates.some((p) => p.toLowerCase() === clean.toLowerCase())) {
      const next = [...precautionTemplates, clean];
      updateDb((prev) => ({
        ...prev,
        customOptions: {
          ...(prev.customOptions || {}),
          [PTW_PRECAUTIONS_KEY]: next,
        },
        permits: permitIdToCheck
          ? prev.permits.map((p) =>
              p.id === permitIdToCheck
                ? {
                    ...p,
                    precautions: Array.from(
                      new Set([...(p.precautions || []), clean])
                    ),
                  }
                : p
            )
          : prev.permits,
      }));
      if (!permitIdToCheck) {
        setSelectedPrecautions((prev) =>
          prev.includes(clean) ? prev : [...prev, clean]
        );
      }
      setNewPrecautionText('');
      toast.success('Syarat keselamatan PTW ditambahkan');
    } else {
      toast.info('Syarat keselamatan tersebut sudah ada');
    }
  };

  const handleDeletePrecautionTemplate = (label: string) => {
    const next = precautionTemplates.filter((p) => p !== label);
    updateDb((prev) => ({
      ...prev,
      customOptions: {
        ...(prev.customOptions || {}),
        [PTW_PRECAUTIONS_KEY]: next,
      },
    }));
    setSelectedPrecautions((prev) => prev.filter((p) => p !== label));
    toast.success('Syarat keselamatan dihapus dari template');
  };

  const handleResetPrecautionTemplates = () => {
    updateDb((prev) => {
      const nextCustom = { ...(prev.customOptions || {}) };
      delete nextCustom[PTW_PRECAUTIONS_KEY];
      return { ...prev, customOptions: nextCustom };
    });
    toast.success('Checklist PTW dipulihkan ke bawaan');
  };

  const toggleCreatePrecaution = (label: string) => {
    setSelectedPrecautions((prev) =>
      prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]
    );
  };

  const toggleSlipPrecaution = (permitId: string, label: string) => {
    updateDb((prev) => ({
      ...prev,
      permits: prev.permits.map((p) => {
        if (p.id !== permitId) return p;
        const current = p.precautions || [];
        const next = current.includes(label)
          ? current.filter((x) => x !== label)
          : [...current, label];
        return { ...p, precautions: next };
      }),
    }));
  };

  const handleSealClosePermit = (permitId: string, permitNo: string) => {
    updateDb((prev) => ({
      ...prev,
      permits: prev.permits.map((p) =>
        p.id === permitId ? { ...p, status: 'Selesai' } : p
      ),
    }));
    toast.success(`Izin kerja ${permitNo} resmi disahkan selesai`);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!no.trim()) {
      toast.error('Isi nomor izin kerja.');
      return;
    }
    updateDb((prev) => ({
      ...prev,
      permits: [
        {
          id: createUid(),
          no: no.trim(),
          jenis,
          lokasi: lokasi.trim(),
          pic: pic.trim(),
          date: date || today,
          expiry,
          status: 'Aktif',
          precautions: selectedPrecautions,
          notes: notes.trim() || undefined,
        },
        ...prev.permits,
      ],
    }));
    toast.success(`Izin kerja ${no.trim()} diterbitkan`);
    setNo('');
    setLokasi('');
    setPic('');
    setExpiry('');
    setNotes('');
    setDrawerOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={FileKey2}
        eyebrow="Modul 09 — Permit to Work"
        title="Izin Kerja Berisiko Tinggi (PTW)"
        description="Kelola izin pekerjaan panas, ketinggian, ruang terbatas, listrik, dan penggalian lengkap dengan checklist persyaratan keselamatan & slip cetak."
        actions={
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                exportCsv(
                  `izin-kerja-${today}`,
                  [
                    'Nomor',
                    'Jenis',
                    'Lokasi',
                    'PIC',
                    'Terbit',
                    'Berlaku Sampai',
                    'Status',
                    'Persyaratan Keselamatan',
                    'Catatan',
                  ],
                  rows.map((r) => [
                    r.no,
                    r.jenis,
                    r.lokasi,
                    r.pic,
                    r.date,
                    r.expiry,
                    r.status,
                    (r.precautions || []).join('; '),
                    r.notes || '',
                  ])
                );
                toast.success('File Excel PTW diunduh');
              }}
            >
              <Download className="h-4 w-4" />
              <span>Ekspor Excel</span>
            </Button>
            <Button size="md" onClick={() => setDrawerOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>Terbitkan Izin Kerja</span>
            </Button>
          </>
        }
      />

      <Panel>
        {rows.length === 0 ? (
          <EmptyState
            icon={FileKey2}
            title="Belum ada izin kerja diterbitkan"
            description="Klik 'Terbitkan Izin Kerja' sebelum pekerjaan berisiko tinggi dimulai."
          />
        ) : (
          <>
            {/* Mobile PTW Cards */}
            <div className="space-y-3 md:hidden">
              {rows.map((r) => {
                const expired =
                  r.status === 'Aktif' && r.expiry && r.expiry < today;
                return (
                  <div
                    key={r.id}
                    className={cn(
                      'rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 p-3.5 space-y-2.5',
                      expired && 'border-[var(--status-danger)]/45 bg-[var(--status-danger-bg)]/15'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs font-bold text-[var(--accent)]">
                          {r.no}
                        </span>
                        <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                          {r.jenis}
                        </h3>
                      </div>
                      <span className="font-mono text-[10.5px] text-[var(--text-muted)]">
                        {(r.precautions || []).length} syarat K3
                      </span>
                    </div>
                    <div className="text-xs text-[var(--text-secondary)] space-y-0.5">
                      <div>Lokasi: {r.lokasi || '–'} · PIC: {r.pic || '–'}</div>
                      <div className="font-mono text-[11px] text-[var(--text-muted)]">
                        {formatDateId(r.date)} → {formatDateId(r.expiry)}
                        {expired && (
                          <span className="ml-1.5 font-bold text-[var(--status-danger)]">
                            KEDALUWARSA
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-[var(--border-default)] pt-2.5">
                      <select
                        aria-label={`Status izin ${r.no}`}
                        value={r.status}
                        onChange={(e) => {
                          const next = e.target.value as PermitStatus;
                          updateDb((prev) => ({
                            ...prev,
                            permits: prev.permits.map((p) =>
                              p.id === r.id ? { ...p, status: next } : p
                            ),
                          }));
                          toast.success('Status izin diperbarui');
                        }}
                        className="min-h-[38px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-sm font-medium text-[var(--text-primary)]"
                      >
                        <option value="Aktif">Aktif</option>
                        <option value="Selesai">Selesai</option>
                        <option value="Ditutup">Ditutup</option>
                      </select>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSlipPermitId(r.id)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] active:scale-95"
                        >
                          <FileText className="h-3.5 w-3.5 text-[var(--accent)]" />
                          <span>Slip</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            updateDb((prev) => ({
                              ...prev,
                              permits: prev.permits.filter((x) => x.id !== r.id),
                            }));
                            if (slipPermitId === r.id) setSlipPermitId(null);
                            toast.success('Izin kerja dihapus');
                          }}
                          aria-label="Hapus izin kerja"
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
                  <th className="py-2.5 pr-3">Nomor</th>
                  <th className="py-2.5 pr-3">Jenis Pekerjaan</th>
                  <th className="py-2.5 pr-3">Lokasi &amp; PIC</th>
                  <th className="py-2.5 pr-3">Masa Berlaku</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-default)]">
                {rows.map((r) => {
                  const expired =
                    r.status === 'Aktif' && r.expiry && r.expiry < today;
                  return (
                    <tr
                      key={r.id}
                      className={cn(
                        'hover:bg-[var(--bg-elevated)]/50',
                        expired && 'bg-[var(--status-danger-bg)]/25'
                      )}
                    >
                      <td className="py-3 pr-3 font-mono text-xs font-bold text-[var(--text-primary)]">
                        <div>{r.no}</div>
                        <span className="font-normal text-[10px] text-[var(--text-muted)]">
                          {(r.precautions || []).length} syarat K3
                        </span>
                      </td>
                      <td className="py-3 pr-3 text-xs text-[var(--text-secondary)]">
                        {r.jenis}
                      </td>
                      <td className="py-3 pr-3">
                        <div className="font-medium text-[var(--text-primary)]">
                          {r.lokasi || '–'}
                        </div>
                        <div className="text-xs text-[var(--text-muted)]">
                          PIC: {r.pic || '–'}
                        </div>
                      </td>
                      <td className="py-3 pr-3 font-mono text-xs">
                        <div>
                          {formatDateId(r.date)} → {formatDateId(r.expiry)}
                        </div>
                        {expired && (
                          <span className="font-bold text-[var(--status-danger)]">
                            KEDALUWARSA
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-3">
                        <select
                          aria-label={`Status izin ${r.no}`}
                          value={r.status}
                          onChange={(e) => {
                            const next = e.target.value as PermitStatus;
                            updateDb((prev) => ({
                              ...prev,
                              permits: prev.permits.map((p) =>
                                p.id === r.id ? { ...p, status: next } : p
                              ),
                            }));
                            toast.success('Status izin diperbarui');
                          }}
                          className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                        >
                          <option value="Aktif">Aktif</option>
                          <option value="Selesai">Selesai</option>
                          <option value="Ditutup">Ditutup</option>
                        </select>
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSlipPermitId(r.id)}
                            aria-label={`Lihat Slip PTW ${r.no}`}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-default)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--accent)] cursor-pointer"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            <span>Slip</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateDb((prev) => ({
                                ...prev,
                                permits: prev.permits.filter((x) => x.id !== r.id),
                              }));
                              if (slipPermitId === r.id) setSlipPermitId(null);
                              toast.success('Izin kerja dihapus');
                            }}
                            aria-label="Hapus izin kerja"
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
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Terbitkan Izin Kerja (PTW)"
        description="Pastikan identifikasi bahaya dan kontrol awal telah diverifikasi."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="pt-no" className={fieldLabelClass}>
                Nomor Izin *
              </label>
              <input
                id="pt-no"
                type="text"
                required
                value={no}
                onChange={(e) => setNo(e.target.value)}
                placeholder="mis. PTW-002"
                className={fieldInputClass}
              />
            </div>
            <div>
              <label htmlFor="pt-jenis" className={fieldLabelClass}>
                Jenis Pekerjaan
              </label>
              <ManagedSelect
                id="pt-jenis"
                value={jenis}
                onChange={(v) => setJenis(v)}
                optionsKey="jenis-izin-kerja"
                defaults={[
                  'Pekerjaan Panas',
                  'Bekerja di Ketinggian',
                  'Ruang Terbatas',
                  'Pekerjaan Listrik',
                  'Penggalian',
                  'Umum',
                ]}
                className={fieldInputClass}
              />
            </div>
          </div>
          <div>
            <label htmlFor="pt-loc" className={fieldLabelClass}>
              Lokasi Pekerjaan
            </label>
            <input
              id="pt-loc"
              type="text"
              value={lokasi}
              onChange={(e) => setLokasi(e.target.value)}
              placeholder="Area pekerjaan"
              className={fieldInputClass}
            />
          </div>
          <div>
            <label htmlFor="pt-pic" className={fieldLabelClass}>
              Penanggung Jawab (PIC)
            </label>
            <input
              id="pt-pic"
              type="text"
              value={pic}
              onChange={(e) => setPic(e.target.value)}
              placeholder="Nama pengawas / supervisor"
              className={fieldInputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="pt-date" className={fieldLabelClass}>
                Tanggal Terbit
              </label>
              <input
                id="pt-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={fieldInputClass}
              />
            </div>
            <div>
              <label htmlFor="pt-exp" className={fieldLabelClass}>
                Berlaku Sampai
              </label>
              <input
                id="pt-exp"
                type="date"
                value={expiry}
                onChange={(e) => setExpiry(e.target.value)}
                className={fieldInputClass}
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className={fieldLabelClass}>
                Persyaratan Keselamatan Wajib (Pre-Start Checklist)
              </span>
              {hasCustomPrecautions && (
                <button
                  type="button"
                  onClick={handleResetPrecautionTemplates}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[10px] font-mono text-[var(--text-muted)] hover:text-[var(--accent)] cursor-pointer transition-colors"
                >
                  <RotateCcw className="h-2.5 w-2.5" />
                  <span>Pulihkan</span>
                </button>
              )}
            </div>
            <div className="space-y-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/60 p-3">
              {precautionTemplates.map((item) => {
                const checked = selectedPrecautions.includes(item);
                return (
                  <div key={item} className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleCreatePrecaution(item)}
                      className={cn(
                        'flex flex-1 items-start gap-2.5 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors cursor-pointer',
                        checked
                          ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                          : 'border-transparent hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                      )}
                    >
                      <span
                        className={cn(
                          'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                          checked
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-black'
                            : 'border-[var(--border-strong)]'
                        )}
                      >
                        {checked && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                      <span className="leading-snug">{item}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePrecautionTemplate(item)}
                      title={`Hapus syarat "${item}"`}
                      aria-label={`Hapus syarat ${item}`}
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger)] cursor-pointer transition-colors"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
              <div className="flex items-center gap-1.5 pt-1 border-t border-[var(--border-default)]/70">
                <input
                  type="text"
                  value={newPrecautionText}
                  onChange={(e) => setNewPrecautionText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddPrecautionTemplate();
                    }
                  }}
                  placeholder="+ Tambah syarat keselamatan kustom..."
                  className={cn(fieldInputClass, 'h-8 py-1 text-xs')}
                />
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => handleAddPrecautionTemplate()}
                  disabled={!newPrecautionText.trim()}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah</span>
                </Button>
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="pt-notes" className={fieldLabelClass}>
              Instruksi / Batasan Tambahan (Opsional)
            </label>
            <textarea
              id="pt-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="cth. Pekerjaan pengelasan wajib diawasi Fire Watcher hingga 30 menit pasca kerja."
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
            <Button type="submit">Terbitkan Izin</Button>
          </div>
        </form>
      </SlideDrawer>

      {/* Printable Slip Izin Kerja (PTW) Drawer */}
      <SlideDrawer
        open={slipPermit !== null}
        onClose={() => setSlipPermitId(null)}
        title={`Slip Izin Kerja ${slipPermit?.no || ''}`}
        description="Verifikasi kepatuhan persyaratan K3 sebelum memulai pekerjaan berisiko tinggi."
        widthClass="max-w-xl"
      >
        {slipPermit && (
          <div className="space-y-4">
            <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)]/80 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-default)] pb-3">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    SURAT IZIN KERJA AMAN (PERMIT TO WORK)
                  </div>
                  <div className="mt-0.5 font-display text-lg font-bold text-[var(--text-primary)]">
                    {slipPermit.no} — {slipPermit.jenis}
                  </div>
                </div>
                <StatusPill
                  label={slipPermit.status}
                  tone={
                    slipPermit.status === 'Selesai'
                      ? 'ok'
                      : slipPermit.status === 'Aktif'
                        ? 'warn'
                        : 'neutral'
                  }
                />
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                    Lokasi Kerja
                  </div>
                  <div className="font-medium text-[var(--text-primary)]">
                    {slipPermit.lokasi || '–'}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                    Penanggung Jawab (PIC)
                  </div>
                  <div className="font-medium text-[var(--text-primary)]">
                    {slipPermit.pic || '–'}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                    Tanggal Terbit
                  </div>
                  <div className="font-mono text-[var(--text-primary)]">
                    {formatDateId(slipPermit.date)}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                    Masa Berlaku Hingga
                  </div>
                  <div className="font-mono text-[var(--text-primary)]">
                    {formatDateId(slipPermit.expiry)}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className={fieldLabelClass}>
                  Checklist Persyaratan Keselamatan (Klik untuk Verifikasi)
                </span>
                <div className="flex items-center gap-2">
                  {hasCustomPrecautions && (
                    <button
                      type="button"
                      onClick={handleResetPrecautionTemplates}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[10px] font-mono text-[var(--text-muted)] hover:text-[var(--accent)] cursor-pointer transition-colors"
                    >
                      <RotateCcw className="h-2.5 w-2.5" />
                      <span>Pulihkan</span>
                    </button>
                  )}
                  <span className="font-mono text-[11px] text-[var(--accent)]">
                    {(slipPermit.precautions || []).length} /{' '}
                    {slipPrecautions.length} terpenuhi
                  </span>
                </div>
              </div>
              <div className="space-y-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/60 p-3">
                {slipPrecautions.map((item) => {
                  const checked = (slipPermit.precautions || []).includes(item);
                  const inTemplates = precautionTemplates.includes(item);
                  return (
                    <div key={item} className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleSlipPrecaution(slipPermit.id, item)}
                        className={cn(
                          'flex flex-1 items-start gap-2.5 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors cursor-pointer',
                          checked
                            ? 'border-[var(--status-ok)]/30 bg-[var(--status-ok-bg)]/50 text-[var(--text-primary)]'
                            : 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                        )}
                      >
                        <span
                          className={cn(
                            'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                            checked
                              ? 'border-[var(--status-ok)] bg-[var(--status-ok)] text-black'
                              : 'border-[var(--border-strong)]'
                          )}
                        >
                          {checked && <Check className="h-3 w-3 stroke-[3]" />}
                        </span>
                        <span className="leading-snug">{item}</span>
                      </button>
                      {inTemplates && (
                        <button
                          type="button"
                          onClick={() => handleDeletePrecautionTemplate(item)}
                          title={`Hapus syarat "${item}" dari template`}
                          aria-label={`Hapus syarat ${item}`}
                          className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger)] cursor-pointer transition-colors"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
                <div className="flex items-center gap-1.5 pt-1 border-t border-[var(--border-default)]/70">
                  <input
                    type="text"
                    value={newPrecautionText}
                    onChange={(e) => setNewPrecautionText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddPrecautionTemplate(slipPermit.id);
                      }
                    }}
                    placeholder="+ Tambah syarat keselamatan untuk PTW..."
                    className={cn(fieldInputClass, 'h-8 py-1 text-xs')}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => handleAddPrecautionTemplate(slipPermit.id)}
                    disabled={!newPrecautionText.trim()}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Tambah</span>
                  </Button>
                </div>
              </div>
            </div>

            {slipPermit.notes && (
              <div className="rounded-xl border border-[var(--status-warn)]/30 bg-[var(--status-warn-bg)]/35 p-3 text-xs">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--status-warn)] font-semibold">
                  Catatan Khusus Pengawas K3
                </div>
                <p className="mt-1 text-[var(--text-primary)] leading-relaxed">
                  {slipPermit.notes}
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 pt-1 text-center text-[11px] text-[var(--text-muted)]">
              <div className="rounded-xl border border-dashed border-[var(--border-strong)] p-3">
                <div className="font-mono text-[10px] uppercase">
                  Pemberi Izin (HSE / K3)
                </div>
                <div className="mt-7 border-t border-[var(--border-default)] pt-1 font-medium text-[var(--text-secondary)]">
                  Koordinator P2K3
                </div>
              </div>
              <div className="rounded-xl border border-dashed border-[var(--border-strong)] p-3">
                <div className="font-mono text-[10px] uppercase">
                  Pelaksana Lapangan
                </div>
                <div className="mt-7 border-t border-[var(--border-default)] pt-1 font-medium text-[var(--text-secondary)]">
                  {slipPermit.pic || 'PIC Pekerjaan'}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-default)] pt-3">
              {slipPermit.status === 'Aktif' ? (
                <K3SealButton
                  label="Tahan untuk Sahkan Selesai"
                  variant="emerald"
                  onSeal={() => handleSealClosePermit(slipPermit.id, slipPermit.no)}
                />
              ) : (
                <span className="font-mono text-[11px] text-[var(--status-ok)]">
                  Status: {slipPermit.status}
                </span>
              )}
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setSlipPermitId(null)}
                >
                  Tutup
                </Button>
                <Button
                  type="button"
                  onClick={() => window.print()}
                >
                  <Printer className="h-4 w-4" />
                  <span>Cetak / PDF Slip</span>
                </Button>
              </div>
            </div>
          </div>
        )}
      </SlideDrawer>
    </div>
  );
}

/* ===================== MODUL 09: REGISTER APAR ===================== */
export function AparView() {
  const { db, updateDb } = useHse();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [kode, setKode] = useState('');
  const [lokasi, setLokasi] = useState('');
  const [jenis, setJenis] = useState('Serbuk Kimia (Powder)');
  const [ukuran, setUkuran] = useState('6 kg');
  const [exp, setExp] = useState('');
  const [kondisi, setKondisi] = useState<AparCondition>('Baik');

  const today = todayIso();

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!kode.trim()) {
      toast.error('Isi kode APAR terlebih dahulu.');
      return;
    }
    updateDb((prev) => ({
      ...prev,
      apar: [
        {
          id: createUid(),
          kode: kode.trim(),
          lokasi: lokasi.trim(),
          jenis,
          ukuran: ukuran.trim(),
          exp,
          kondisi,
        },
        ...prev.apar,
      ],
    }));
    toast.success(`APAR ${kode.trim()} ditambahkan`);
    setKode('');
    setLokasi('');
    setExp('');
    setDrawerOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Flame}
        eyebrow="Modul 09 — Proteksi Kebakaran"
        title="Register & Masa Berlaku APAR"
        description="Acuan PER.04/MEN/1980: jarak antar APAR maks. 15 m, tanda pemasangan 125 cm dari lantai, bagian atas APAR maks. 1,2 m. Pantau tanggal isi ulang secara real-time."
        actions={
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                exportCsv(
                  `register-apar-${today}`,
                  ['Kode', 'Lokasi', 'Jenis', 'Ukuran', 'Isi Ulang Berikutnya', 'Kondisi'],
                  db.apar.map((a) => [
                    a.kode,
                    a.lokasi,
                    a.jenis,
                    a.ukuran,
                    a.exp,
                    a.kondisi,
                  ])
                );
                toast.success('File Excel Register APAR diunduh');
              }}
            >
              <Download className="h-4 w-4" />
              <span>Ekspor Excel</span>
            </Button>
            <Button size="md" onClick={() => setDrawerOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>Tambah Unit APAR</span>
            </Button>
          </>
        }
      />

      <Panel>
        {db.apar.length === 0 ? (
          <EmptyState
            icon={Flame}
            title="Belum ada APAR terdaftar"
            description="Tambahkan daftar APAR beserta tanggal kadaluarsa isi ulangnya."
          />
        ) : (
          <>
            {/* Mobile APAR Cards */}
            <div className="space-y-3 md:hidden">
              {db.apar.map((a) => {
                const dd = daysUntil(a.exp);
                return (
                  <div
                    key={a.id}
                    className={cn(
                      'rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 p-3.5 space-y-2.5',
                      dd !== null && dd < 0 && 'border-[var(--status-danger)]/45 bg-[var(--status-danger-bg)]/15'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs font-bold text-[var(--accent)]">
                          {a.kode}
                        </span>
                        <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                          {a.lokasi || '–'}
                        </h3>
                      </div>
                      <DueCountdownBadge days={dd} />
                    </div>
                    <div className="text-xs text-[var(--text-secondary)]">
                      {a.jenis} ({a.ukuran}) · Exp:{' '}
                      <span className="font-mono">{formatDateId(a.exp)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-[var(--border-default)] pt-2.5">
                      <select
                        aria-label={`Kondisi ${a.kode}`}
                        value={a.kondisi}
                        onChange={(e) => {
                          const next = e.target.value as AparCondition;
                          updateDb((prev) => ({
                            ...prev,
                            apar: prev.apar.map((x) =>
                              x.id === a.id ? { ...x, kondisi: next } : x
                            ),
                          }));
                          toast.success('Kondisi APAR diperbarui');
                        }}
                        className="min-h-[38px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-sm font-medium text-[var(--text-primary)]"
                      >
                        <option value="Baik">Baik</option>
                        <option value="Perlu Servis">Perlu Servis</option>
                        <option value="Rusak">Rusak</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          updateDb((prev) => ({
                            ...prev,
                            apar: prev.apar.filter((x) => x.id !== a.id),
                          }));
                          toast.success('APAR dihapus');
                        }}
                        aria-label="Hapus APAR"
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
                  <th className="py-2.5 pr-3">Kode</th>
                  <th className="py-2.5 pr-3">Lokasi</th>
                  <th className="py-2.5 pr-3">Jenis &amp; Ukuran</th>
                  <th className="py-2.5 pr-3">Isi Ulang</th>
                  <th className="py-2.5 pr-3">Status Tenggat</th>
                  <th className="py-2.5 pr-3">Kondisi</th>
                  <th className="py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-default)]">
                {db.apar.map((a) => {
                  const dd = daysUntil(a.exp);
                  return (
                    <tr
                      key={a.id}
                      className={cn(
                        'hover:bg-[var(--bg-elevated)]/50',
                        dd !== null && dd < 0 && 'bg-[var(--status-danger-bg)]/25'
                      )}
                    >
                      <td className="py-3 pr-3 font-mono text-xs font-bold text-[var(--text-primary)]">
                        {a.kode}
                      </td>
                      <td className="py-3 pr-3 font-medium text-[var(--text-primary)]">
                        {a.lokasi || '–'}
                      </td>
                      <td className="py-3 pr-3 text-xs text-[var(--text-secondary)]">
                        {a.jenis} ({a.ukuran})
                      </td>
                      <td className="py-3 pr-3 font-mono text-xs text-[var(--text-muted)] whitespace-nowrap">
                        {formatDateId(a.exp)}
                      </td>
                      <td className="py-3 pr-3">
                        <DueCountdownBadge days={dd} />
                      </td>
                      <td className="py-3 pr-3">
                        <select
                          aria-label={`Kondisi ${a.kode}`}
                          value={a.kondisi}
                          onChange={(e) => {
                            const next = e.target.value as AparCondition;
                            updateDb((prev) => ({
                              ...prev,
                              apar: prev.apar.map((x) =>
                                x.id === a.id ? { ...x, kondisi: next } : x
                              ),
                            }));
                            toast.success('Kondisi APAR diperbarui');
                          }}
                          className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                        >
                          <option value="Baik">Baik</option>
                          <option value="Perlu Servis">Perlu Servis</option>
                          <option value="Rusak">Rusak</option>
                        </select>
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            updateDb((prev) => ({
                              ...prev,
                              apar: prev.apar.filter((x) => x.id !== a.id),
                            }));
                            toast.success('APAR dihapus');
                          }}
                          aria-label="Hapus APAR"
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
        title="Tambah Unit APAR"
        description="Catat identitas unit APAR dan jadwal isi ulang berikutnya."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ap2-kode" className={fieldLabelClass}>
                Kode APAR *
              </label>
              <input
                id="ap2-kode"
                type="text"
                required
                value={kode}
                onChange={(e) => setKode(e.target.value)}
                placeholder="mis. APAR-04"
                className={fieldInputClass}
              />
            </div>
            <div>
              <label htmlFor="ap2-size" className={fieldLabelClass}>
                Ukuran / Kapasitas
              </label>
              <input
                id="ap2-size"
                type="text"
                value={ukuran}
                onChange={(e) => setUkuran(e.target.value)}
                placeholder="mis. 6 kg"
                className={fieldInputClass}
              />
            </div>
          </div>
          <div>
            <label htmlFor="ap2-loc" className={fieldLabelClass}>
              Lokasi Pemasangan
            </label>
            <input
              id="ap2-loc"
              type="text"
              value={lokasi}
              onChange={(e) => setLokasi(e.target.value)}
              placeholder="Area / titik pemasangan"
              className={fieldInputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ap2-jenis" className={fieldLabelClass}>
                Media / Jenis
              </label>
              <ManagedSelect
                id="ap2-jenis"
                value={jenis}
                onChange={(v) => setJenis(v)}
                optionsKey="jenis-apar"
                defaults={[
                  'Serbuk Kimia (Powder)',
                  'CO2',
                  'Foam',
                  'Clean Agent',
                ]}
                className={fieldInputClass}
              />
            </div>
            <div>
              <label htmlFor="ap2-cond" className={fieldLabelClass}>
                Kondisi
              </label>
              <select
                id="ap2-cond"
                value={kondisi}
                onChange={(e) => setKondisi(e.target.value as AparCondition)}
                className={fieldInputClass}
              >
                <option value="Baik">Baik</option>
                <option value="Perlu Servis">Perlu Servis</option>
                <option value="Rusak">Rusak</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="ap2-exp" className={fieldLabelClass}>
              Tanggal Isi Ulang Berikutnya
            </label>
            <input
              id="ap2-exp"
              type="date"
              value={exp}
              onChange={(e) => setExp(e.target.value)}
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
            <Button type="submit">Simpan APAR</Button>
          </div>
        </form>
      </SlideDrawer>
    </div>
  );
}
