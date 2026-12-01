'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  ClipboardCopy,
  CloudSun,
  FileCheck2,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { createUid } from '@/lib/hse/constants';
import { computeK3Score, formatDateId, todayIso } from '@/lib/hse/calculations';
import {
  SHIFT_HANDOVER_KEY,
  type ShiftHandoverEntry,
  buildShiftDigestText,
  getActiveShiftName,
  parseShiftHandovers,
  serializeShiftHandovers,
} from '@/lib/hse/shift-handover';
import { useHse } from '@/lib/store/hse-store';
import { cn } from '@/lib/utils';
import {
  Button,
  EmptyState,
  StatusPill,
  fieldInputClass,
  fieldLabelClass,
} from '@/components/ui/primitives';
import { K3SealButton } from '@/components/ui/seal-button';
import { SlideDrawer } from '@/components/ui/slide-drawer';

interface ShiftHandoverDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function ShiftHandoverDrawer({
  open,
  onClose,
}: ShiftHandoverDrawerProps) {
  const { db, user, updateDb } = useHse();
  const [shift, setShift] = useState<'Pagi' | 'Siang' | 'Malam'>(() =>
    getActiveShiftName()
  );
  const [handoverTo, setHandoverTo] = useState('');
  const [siteWeather, setSiteWeather] =
    useState<ShiftHandoverEntry['siteWeather']>('Cerah');
  const [ptwVerified, setPtwVerified] = useState(true);
  const [lotoVerified, setLotoVerified] = useState(true);
  const [aparReady, setAparReady] = useState(true);
  const [notes, setNotes] = useState('');
  const [copiedDigest, setCopiedDigest] = useState(false);

  const today = todayIso();
  const score = useMemo(() => computeK3Score(db), [db]);
  const openFindingsCount = useMemo(
    () => db.findings.filter((f) => f.status !== 'Close').length,
    [db.findings]
  );
  const overdueCount = useMemo(
    () =>
      db.findings.filter(
        (f) => f.status !== 'Close' && f.deadline && f.deadline < today
      ).length,
    [db.findings, today]
  );
  const activePermitsCount = useMemo(
    () => db.permits.filter((p) => p.status === 'Aktif').length,
    [db.permits]
  );

  const entries = useMemo(() => parseShiftHandovers(db), [db]);

  const handleCopyDigest = async () => {
    const text = buildShiftDigestText(db, `Shift ${shift}`, user?.name);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedDigest(true);
      toast.success('Ringkasan K3 disalin — siap tempel ke WhatsApp/Email');
      setTimeout(() => setCopiedDigest(false), 2200);
    } catch {
      toast.error('Tidak dapat mengakses clipboard browser');
    }
  };

  const handleSealHandover = () => {
    if (!handoverTo.trim()) {
      toast.error('Isi nama petugas penerima shift terlebih dahulu.');
      return;
    }

    const newEntry: ShiftHandoverEntry = {
      id: createUid(),
      createdAt: new Date().toISOString(),
      date: today,
      shift,
      handoverFrom: user?.name || 'Petugas HSE',
      handoverTo: handoverTo.trim(),
      siteWeather,
      ptwVerified,
      lotoVerified,
      aparReady,
      notes: notes.trim(),
      k3ScoreSnapshot: score.score,
      openFindingsSnapshot: openFindingsCount,
      overdueSnapshot: overdueCount,
      activePermitsSnapshot: activePermitsCount,
    };

    updateDb((prev) => {
      const existing = parseShiftHandovers(prev);
      return {
        ...prev,
        customOptions: {
          ...prev.customOptions,
          [SHIFT_HANDOVER_KEY]: serializeShiftHandovers([newEntry, ...existing]),
        },
      };
    });

    toast.success(`Serah terima Shift ${shift} resmi disahkan`);
    setHandoverTo('');
    setNotes('');
  };

  const handleDeleteEntry = (id: string) => {
    updateDb((prev) => {
      const remaining = parseShiftHandovers(prev).filter((e) => e.id !== id);
      return {
        ...prev,
        customOptions: {
          ...prev.customOptions,
          [SHIFT_HANDOVER_KEY]: serializeShiftHandovers(remaining),
        },
      };
    });
    toast.success('Catatan serah terima dihapus');
  };

  return (
    <SlideDrawer
      open={open}
      onClose={onClose}
      title="Serah Terima Shift & Laporan Cepat"
      description="Logbook serah terima shift HSE lengkap dengan verifikasi izin kerja, kondisi area, dan salin ringkasan WhatsApp."
      widthClass="max-w-xl"
    >
      <div className="space-y-5">
        {/* 1-Click Digest Copy Card */}
        <div className="k3-hero relative overflow-hidden rounded-2xl border border-[var(--accent-border)]/70 bg-[image:var(--hero-grad)] p-4 text-[var(--hero-fg)]">
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[var(--accent)] to-transparent opacity-70" />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent)]">
                Ringkasan Eksekutif Harian
              </div>
              <div className="mt-0.5 text-xs text-[var(--hero-dim)]">
                Skor K3 <strong className="text-[var(--hero-fg)]">{score.score}/100</strong> · {openFindingsCount} temuan terbuka · {activePermitsCount} PTW aktif
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => void handleCopyDigest()}
              className="shrink-0"
            >
              {copiedDigest ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <ClipboardCopy className="h-3.5 w-3.5" />
              )}
              <span>{copiedDigest ? 'Tersalin!' : 'Salin Laporan WA'}</span>
            </Button>
          </div>
        </div>

        {/* Handover Form */}
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/60 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Catat Serah Terima Shift Baru
            </h3>
            <span className="font-mono text-[10px] text-[var(--accent-ink)]">
              {formatDateId(today)}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="sh-shift" className={fieldLabelClass}>
                Shift Berakhir
              </label>
              <select
                id="sh-shift"
                value={shift}
                onChange={(e) =>
                  setShift(e.target.value as 'Pagi' | 'Siang' | 'Malam')
                }
                className={fieldInputClass}
              >
                <option value="Pagi">Shift Pagi</option>
                <option value="Siang">Shift Siang</option>
                <option value="Malam">Shift Malam</option>
              </select>
            </div>
            <div>
              <label htmlFor="sh-weather" className={fieldLabelClass}>
                Kondisi Area
              </label>
              <select
                id="sh-weather"
                value={siteWeather}
                onChange={(e) =>
                  setSiteWeather(
                    e.target.value as ShiftHandoverEntry['siteWeather']
                  )
                }
                className={fieldInputClass}
              >
                <option value="Cerah">Cerah / Normal</option>
                <option value="Hujan / Licin">Hujan / Licin</option>
                <option value="Berangin">Berangin Kencang</option>
                <option value="Shutdown / TA">Shutdown / TA</option>
              </select>
            </div>
            <div>
              <label htmlFor="sh-to" className={fieldLabelClass}>
                Penerima Shift *
              </label>
              <input
                id="sh-to"
                type="text"
                value={handoverTo}
                onChange={(e) => setHandoverTo(e.target.value)}
                placeholder="Nama pengawas berikutnya"
                className={fieldInputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {[
              {
                label: `PTW Aktif (${activePermitsCount}) Terverifikasi`,
                checked: ptwVerified,
                toggle: () => setPtwVerified((v) => !v),
              },
              {
                label: 'LOTO & Isolasi Diperiksa',
                checked: lotoVerified,
                toggle: () => setLotoVerified((v) => !v),
              },
              {
                label: 'APAR & P3K Area Siap',
                checked: aparReady,
                toggle: () => setAparReady((v) => !v),
              },
            ].map((chk) => (
              <button
                key={chk.label}
                type="button"
                onClick={chk.toggle}
                aria-pressed={chk.checked}
                className={cn(
                  'flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition-colors cursor-pointer min-h-[44px]',
                  chk.checked
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                    : 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                )}
              >
                <span
                  className={cn(
                    'flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                    chk.checked
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'border-[var(--border-strong)]'
                  )}
                >
                  {chk.checked && <Check className="h-3 w-3 stroke-[3]" />}
                </span>
                <span className="leading-snug">{chk.label}</span>
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="sh-notes" className={fieldLabelClass}>
              Instruksi / Pekerjaan Kritis Untuk Shift Berikutnya
            </label>
            <textarea
              id="sh-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="mis. Pengelasan di Tank 3 lanjut sampai 22:00 WIB, pantau APAR unit B2 dan area licin dekat gerbang B..."
              className={fieldInputClass}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="font-mono text-[10.5px] text-[var(--text-muted)]">
              Penyerah: <strong className="text-[var(--text-primary)]">{user?.name || 'HSE'}</strong>
            </span>
            <K3SealButton
              label="Tahan untuk Sahkan Serah Terima"
              variant="emerald"
              onSeal={handleSealHandover}
            />
          </div>
        </div>

        {/* Chronological Handover History */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Logbook Serah Terima ({entries.length})
            </h3>
          </div>

          {entries.length === 0 ? (
            <EmptyState
              icon={FileCheck2}
              title="Belum ada log serah terima shift"
              description="Sahkan serah terima shift pertama di atas agar transisi pengawas K3 antar shift tercatat rapi."
            />
          ) : (
            <div className="space-y-2.5">
              {entries.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3.5 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <StatusPill label={`Shift ${item.shift}`} tone="ok" />
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--text-muted)]">
                        <CloudSun className="h-3 w-3" />
                        {item.siteWeather}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10.5px] text-[var(--text-muted)]">
                        {formatDateId(item.date)} · K3 {item.k3ScoreSnapshot}%
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteEntry(item.id)}
                        aria-label="Hapus catatan handover"
                        className="text-[var(--text-muted)] hover:text-[var(--status-danger)] cursor-pointer p-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                    <UserCheck className="h-3.5 w-3.5 text-[var(--accent-ink)] shrink-0" />
                    <span>
                      <strong>{item.handoverFrom}</strong> →{' '}
                      <strong>{item.handoverTo}</strong>
                    </span>
                    <span className="font-mono text-[10.5px] text-[var(--text-muted)]">
                      ({item.openFindingsSnapshot} temuan · {item.activePermitsSnapshot} PTW)
                    </span>
                  </div>

                  {item.notes && (
                    <p className="text-xs leading-relaxed text-[var(--text-primary)] rounded-lg bg-[var(--bg-canvas)]/70 p-2.5 border border-[var(--border-subtle)]">
                      {item.notes}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-1.5 text-[10px] font-mono text-[var(--text-muted)]">
                    {item.ptwVerified && (
                      <span className="inline-flex items-center gap-1 text-[var(--status-ok)]">
                        <ShieldCheck className="h-3 w-3" /> PTW OK
                      </span>
                    )}
                    {item.lotoVerified && (
                      <span className="inline-flex items-center gap-1 text-[var(--status-ok)]">
                        <ShieldCheck className="h-3 w-3" /> LOTO OK
                      </span>
                    )}
                    {item.aparReady && (
                      <span className="inline-flex items-center gap-1 text-[var(--status-ok)]">
                        <ShieldCheck className="h-3 w-3" /> APAR Siap
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </SlideDrawer>
  );
}
