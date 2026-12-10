'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Mic,
  MicOff,
  Minus,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  FIELD_QUICK_NOTES,
  buildFieldPhotoStamp,
  type DailyPatrolItemDraft,
} from '@/lib/hse/daily-patrol-helpers';
import {
  cn,
  compressImageFile,
  getOptionalGpsLabel,
  useIsMounted,
} from '@/lib/utils';
import { Button } from '@/components/ui/primitives';
import { K3SealButton } from '@/components/ui/seal-button';
import type { RiskCategory } from '@/types/hse';

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
}

interface BrowserSpeechRecognitionResult {
  0: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionEvent {
  results: ArrayLike<BrowserSpeechRecognitionResult>;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

interface WindowWithSpeech extends Window {
  SpeechRecognition?: new () => BrowserSpeechRecognition;
  webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
}

interface FieldPatrolRunnerProps {
  open: boolean;
  onClose: () => void;
  area: string;
  shift: string;
  items: DailyPatrolItemDraft[];
  previousNgLabels: Set<string>;
  uploading: boolean;
  onUpdateItem: (
    idx: number,
    patch: Partial<DailyPatrolItemDraft>,
    photoBlob?: Blob | null
  ) => void;
  onMarkRemainingOk: () => void;
  onSealSubmit: () => void;
}

export function FieldPatrolRunner({
  open,
  onClose,
  area,
  shift,
  items,
  previousNgLabels,
  uploading,
  onUpdateItem,
  onMarkRemainingOk,
  onSealSubmit,
}: FieldPatrolRunnerProps) {
  const mounted = useIsMounted();
  const [activeIdx, setActiveIdx] = useState<number>(() => {
    const firstEmpty = items.findIndex((i) => i.ok === null);
    return firstEmpty >= 0 ? firstEmpty : 0;
  });
  const [useGpsStamp, setUseGpsStamp] = useState(true);
  const [capturingPhoto, setCapturingPhoto] = useState(false);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const safeIdx = Math.max(0, Math.min(items.length - 1, activeIdx));
  const currentItem = items[safeIdx];

  const checkedCount = useMemo(
    () => items.filter((i) => i.ok !== null).length,
    [items]
  );
  const ngCount = useMemo(
    () => items.filter((i) => i.ok === 0).length,
    [items]
  );
  const remainingCount = items.length - checkedCount;
  const progressPct =
    items.length > 0 ? Math.round((checkedCount / items.length) * 100) : 0;

  const speechSupported = useMemo(() => {
    if (!mounted || typeof window === 'undefined') return false;
    const w = window as WindowWithSpeech;
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  }, [mounted]);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore stop errors
      }
    };
  }, []);

  if (!mounted || !open || !currentItem) return null;

  const triggerHaptic = (pattern: number | number[]) => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(pattern);
    }
  };

  const findNextPendingIndex = (fromIdx: number, nextStatus?: 0 | 1 | 2): number | null => {
    for (let i = fromIdx + 1; i < items.length; i++) {
      if (items[i].ok === null) return i;
    }
    for (let i = 0; i < fromIdx; i++) {
      if (items[i].ok === null) return i;
    }
    if (nextStatus !== undefined && fromIdx + 1 < items.length) {
      return fromIdx + 1;
    }
    return null;
  };

  const handleChooseStatus = (val: 0 | 1 | 2) => {
    if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);

    if (val === 0) {
      triggerHaptic([18, 28, 18]);
      onUpdateItem(safeIdx, {
        ok: 0,
        ngCat: currentItem.ngCat || 'Sedang',
      });
      return;
    }

    triggerHaptic(val === 1 ? 14 : 8);
    onUpdateItem(safeIdx, { ok: val });

    const nextTarget = findNextPendingIndex(safeIdx, val);
    if (nextTarget !== null && nextTarget !== safeIdx) {
      advanceTimerRef.current = setTimeout(() => {
        setActiveIdx(nextTarget);
      }, 170);
    }
  };

  const handleJumpNextPending = () => {
    const idx = items.findIndex((it, i) => i !== safeIdx && it.ok === null);
    if (idx >= 0) {
      setActiveIdx(idx);
    } else {
      toast.info('Semua titik sudah diperiksa!');
    }
  };

  const handleCameraPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setCapturingPhoto(true);
    try {
      const gpsLabel = useGpsStamp ? await getOptionalGpsLabel(3200) : null;
      const stamp = buildFieldPhotoStamp(area, shift, gpsLabel);
      const { blob, dataUrl } = await compressImageFile(file, 1080, 0.78, stamp);
      onUpdateItem(safeIdx, { ok: 0, ngFoto: dataUrl }, blob);
      toast.success(
        gpsLabel
          ? 'Foto tersimpan dengan watermark waktu & GPS'
          : 'Foto bukti tersimpan dengan cap waktu WIB'
      );
    } catch {
      toast.error('Gagal memproses foto kamera.');
    } finally {
      setCapturingPhoto(false);
    }
  };

  const handleToggleVoice = () => {
    if (typeof window === 'undefined') return;
    const w = window as WindowWithSpeech;
    const SpeechCtor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechCtor) {
      toast.error('Browser perangkat ini belum mendukung dikte suara.');
      return;
    }

    if (listening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
      setListening(false);
      return;
    }

    try {
      const rec = new SpeechCtor();
      rec.lang = 'id-ID';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          const prev = (currentItem.ngNote || '').trim();
          onUpdateItem(safeIdx, {
            ok: 0,
            ngNote: prev ? `${prev}. ${transcript}` : transcript,
          });
          toast.success('Catatan suara ditambahkan');
        }
      };
      rec.onerror = () => {
        setListening(false);
        toast.error('Tidak ada suara tertangkap atau izin mikrofon ditolak.');
      };
      rec.onend = () => {
        setListening(false);
      };
      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      toast.error('Gagal menyalakan mikrofon.');
    }
  };

  const isPrevNg = previousNgLabels.has(currentItem.label);
  const allComplete = remainingCount === 0 && Boolean(area.trim());

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mode Patroli Fokus Satu Tangan"
      className="no-print fixed inset-0 z-[90] flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]"
    >
      {/* Top Field HUD Header */}
      <header className="shrink-0 border-b border-[var(--border-default)] bg-[var(--hero-bg)] px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top,0px))] text-white">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--hood-highlight)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" />
              <span>PATROLI LAPANGAN · SHIFT {shift.toUpperCase()}</span>
            </div>
            <p className="truncate font-heading text-sm font-bold text-white">
              {area.trim() || 'Area Belum Dipilih'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Keluar Mode Patroli Fokus"
            className="flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-white/20 bg-white/12 px-3 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            <span>Tutup</span>
          </button>
        </div>

        {/* Progress Track + Unchecked Jump */}
        <div className="mx-auto mt-3 max-w-xl space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-white/85 tabular-nums">
            <span>
              Progres: <strong>{checkedCount}/{items.length}</strong> ({progressPct}%)
              {ngCount > 0 && (
                <span className="ml-2 rounded-full bg-[#EF4444]/85 px-2 py-0.5 text-[10px] font-bold text-white">
                  {ngCount} NG
                </span>
              )}
            </span>
            {remainingCount > 0 ? (
              <button
                type="button"
                onClick={handleJumpNextPending}
                className="font-semibold text-[var(--hood-highlight)] underline-offset-2 hover:underline cursor-pointer"
              >
                Lompat belum cek ({remainingCount}) →
              </button>
            ) : (
              <span className="font-semibold text-[var(--hood-highlight-strong)]">Lengkap!</span>
            )}
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
            <motion.div
              animate={{ width: `${progressPct}%` }}
              transition={{ type: 'spring', duration: 0.35, bounce: 0 }}
              className="h-full rounded-full"
              style={{
                backgroundImage:
                  'linear-gradient(90deg, var(--showcase-bar-2-from), var(--showcase-bar-2-to))',
              }}
            />
          </div>
        </div>
      </header>

      {/* Main Scrollable Active Checkpoint Card */}
      <div className="k3-scroll-contain flex-1 overflow-y-auto px-4 py-5">
        <div className="mx-auto flex max-w-xl flex-col gap-4">
          {/* Card Counter + Quick Complete All OK */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 font-mono text-[11px] font-semibold text-[var(--accent-ink)] truncate">
                {currentItem.group}
              </span>
              <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums shrink-0">
                #{safeIdx + 1}/{items.length}
              </span>
            </div>
            {remainingCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(16);
                  onMarkRemainingOk();
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--status-ok)] hover:border-[var(--status-ok)] cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>Sisa OK ({remainingCount})</span>
              </button>
            )}
          </div>

          {/* Active Inspection Prompt Card */}
          <AnimatePresence mode="wait">
            <motion.div
              key={`${safeIdx}-${currentItem.label}`}
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.16 }}
              className={cn(
                'rounded-[24px] border p-5 shadow-[var(--shadow-card)] transition-colors',
                currentItem.ok === 0
                  ? 'border-[var(--status-danger)]/45 bg-[var(--bg-surface)]'
                  : currentItem.ok === 1
                    ? 'border-[var(--status-ok)]/40 bg-[var(--bg-surface)]'
                    : 'border-[var(--border-default)] bg-[var(--bg-surface)]'
              )}
            >
              {isPrevNg && (
                <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--status-warn-bg)] px-3 py-1 text-[11px] font-semibold text-[var(--status-warn)]">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>Waspada: Status NG pada shift sebelumnya di area ini</span>
                </div>
              )}

              <h2 className="font-heading text-xl sm:text-2xl font-bold leading-snug text-[var(--text-primary)]">
                {currentItem.label}
              </h2>

              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                <span className="text-[var(--text-muted)]">Status saat ini:</span>
                {currentItem.ok === 1 && (
                  <span className="rounded-full bg-[var(--status-ok-bg)] px-2.5 py-0.5 font-semibold text-[var(--status-ok)]">
                    ✓ Kondisi OK / Aman
                  </span>
                )}
                {currentItem.ok === 0 && (
                  <span className="rounded-full bg-[var(--status-danger-bg)] px-2.5 py-0.5 font-semibold text-[var(--status-danger)]">
                    ✕ Temuan NG (Dilaporkan)
                  </span>
                )}
                {currentItem.ok === 2 && (
                  <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 font-semibold text-[var(--text-secondary)]">
                    — N/A (Tidak Relevan)
                  </span>
                )}
                {currentItem.ok === null && (
                  <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 font-medium text-[var(--text-muted)]">
                    Menunggu penilaian
                  </span>
                )}
              </div>

              {/* Inline NG Fast Evidence Panel */}
              {currentItem.ok === 0 && (
                <div className="mt-5 space-y-3.5 rounded-2xl border border-[var(--status-danger)]/25 bg-[var(--status-danger-bg)]/35 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-[var(--status-danger)]">
                      <ShieldAlert className="h-4 w-4" />
                      Detail Bukti &amp; Risiko Temuan NG
                    </span>
                    <button
                      type="button"
                      onClick={() => setUseGpsStamp((v) => !v)}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold border cursor-pointer transition-colors',
                        useGpsStamp
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                          : 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                      )}
                    >
                      <MapPin className="h-3 w-3" />
                      <span>{useGpsStamp ? 'Cap GPS + Jam Aktif' : 'Cap Jam Saja'}</span>
                    </button>
                  </div>

                  {/* Quick Risk Level Pills */}
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { cat: 'Sedang' as RiskCategory, desc: 'Tenggat 7 hr' },
                        { cat: 'Tinggi' as RiskCategory, desc: 'Tenggat 3 hr' },
                        { cat: 'Ekstrim' as RiskCategory, desc: 'Segera 1 hr' },
                      ] as const
                    ).map((opt) => {
                      const active = (currentItem.ngCat || 'Sedang') === opt.cat;
                      return (
                        <button
                          key={opt.cat}
                          type="button"
                          onClick={() => onUpdateItem(safeIdx, { ngCat: opt.cat })}
                          className={cn(
                            'rounded-xl border px-2 py-2 text-center transition-all cursor-pointer',
                            active
                              ? opt.cat === 'Ekstrim'
                                ? 'border-[#D1384D] bg-[#D1384D] text-white shadow-sm'
                                : opt.cat === 'Tinggi'
                                  ? 'border-[#CF5E24] bg-[#CF5E24] text-white shadow-sm'
                                  : 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)] shadow-sm'
                              : 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                          )}
                        >
                          <span className="block text-xs font-bold">{opt.cat}</span>
                          <span className="block text-[9.5px] opacity-80">{opt.desc}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* 1-Tap Rear Camera & Preview */}
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex flex-1 min-w-[160px] items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--accent)] bg-[var(--bg-surface)] px-3 py-2.5 text-xs font-semibold text-[var(--accent-ink)] cursor-pointer active:scale-[0.98]">
                      <Camera className="h-4 w-4 shrink-0" />
                      <span>
                        {capturingPhoto
                          ? 'Memproses cap...'
                          : currentItem.ngFoto
                            ? 'Ambil Ulang Kamera'
                            : 'Jepret Kamera Lapangan'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={handleCameraPhoto}
                        className="hidden"
                      />
                    </label>

                    {currentItem.ngFoto && (
                      <div className="relative flex items-center gap-2">
                        <Image
                          src={currentItem.ngFoto}
                          alt="Foto temuan titik ini"
                          width={72}
                          height={54}
                          unoptimized
                          className="h-12 w-16 rounded-lg border border-[var(--border-default)] object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => onUpdateItem(safeIdx, { ngFoto: '' }, null)}
                          aria-label="Hapus foto item"
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--status-danger)] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Quick Field Reason Chips */}
                  <div className="flex flex-wrap gap-1.5">
                    {FIELD_QUICK_NOTES.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => {
                          const prev = (currentItem.ngNote || '').trim();
                          if (prev.includes(chip)) return;
                          onUpdateItem(safeIdx, {
                            ngNote: prev ? `${prev}; ${chip}` : chip,
                          });
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <Sparkles className="h-2.5 w-2.5 text-[var(--accent)]" />
                        <span>{chip}</span>
                      </button>
                    ))}
                  </div>

                  {/* Voice Dictation + Note Input */}
                  <div className="flex items-start gap-2">
                    <textarea
                      rows={2}
                      value={currentItem.ngNote || ''}
                      onChange={(e) =>
                        onUpdateItem(safeIdx, { ngNote: e.target.value })
                      }
                      placeholder="Catatan singkat kondisi NG atau langsung tekan mikrofon..."
                      className="flex-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                    />
                    {speechSupported && (
                      <button
                        type="button"
                        onClick={handleToggleVoice}
                        title={
                          listening
                            ? 'Hentikan dikte suara'
                            : 'Dikte catatan dengan suara (Indonesia)'
                        }
                        aria-label="Dikte suara catatan temuan"
                        className={cn(
                          'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-all cursor-pointer',
                          listening
                            ? 'border-[#D1384D] bg-[#D1384D] text-white animate-pulse'
                            : 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--accent)] hover:border-[var(--accent)]'
                        )}
                      >
                        {listening ? (
                          <MicOff className="h-4.5 w-4.5" />
                        ) : (
                          <Mic className="h-4.5 w-4.5" />
                        )}
                      </button>
                    )}
                  </div>

                  {/* Advance after filling NG details */}
                  {safeIdx + 1 < items.length && (
                    <div className="flex justify-end">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setActiveIdx(safeIdx + 1)}
                      >
                        <span>Simpan Detail &amp; Lanjut</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Thumb-Zone Fixed Bottom Action Dock */}
      <footer className="shrink-0 border-t border-[var(--border-default)] bg-[var(--bg-surface)] px-4 pt-3 pb-[calc(0.9rem+env(safe-area-inset-bottom,0px))] shadow-[0_-12px_30px_-14px_rgba(16,42,48,0.18)]">
        <div className="mx-auto max-w-xl space-y-2.5">
          {/* Card Navigation Bar */}
          <div className="flex items-center justify-between gap-2 text-xs">
            <button
              type="button"
              disabled={safeIdx <= 0}
              onClick={() => setActiveIdx(Math.max(0, safeIdx - 1))}
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3 font-medium text-[var(--text-secondary)] disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Sebelumnya</span>
            </button>

            <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
              {safeIdx + 1} / {items.length}
            </span>

            <button
              type="button"
              disabled={safeIdx >= items.length - 1}
              onClick={() =>
                setActiveIdx(Math.min(items.length - 1, safeIdx + 1))
              }
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3 font-medium text-[var(--text-secondary)] disabled:opacity-40 cursor-pointer"
            >
              <span>Berikutnya</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Primary Giant Thumb Controls */}
          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => handleChooseStatus(1)}
              className={cn(
                'flex min-h-[54px] items-center justify-center gap-2 rounded-2xl font-heading text-sm font-bold transition-all active:scale-95 cursor-pointer',
                currentItem.ok === 1
                  ? 'bg-[#128C68] text-white shadow-md ring-2 ring-[#128C68]/40'
                  : 'border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--status-ok)] hover:bg-[var(--status-ok-bg)]'
              )}
            >
              <Check className="h-5 w-5 stroke-[2.5]" />
              <span>OK</span>
            </button>

            <button
              type="button"
              onClick={() => handleChooseStatus(0)}
              className={cn(
                'flex min-h-[54px] items-center justify-center gap-2 rounded-2xl font-heading text-sm font-bold transition-all active:scale-95 cursor-pointer',
                currentItem.ok === 0
                  ? 'bg-[#D1384D] text-white shadow-md ring-2 ring-[#D1384D]/40'
                  : 'border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--status-danger)] hover:bg-[var(--status-danger-bg)]'
              )}
            >
              <X className="h-5 w-5 stroke-[2.5]" />
              <span>NG</span>
            </button>

            <button
              type="button"
              onClick={() => handleChooseStatus(2)}
              className={cn(
                'flex min-h-[54px] items-center justify-center gap-2 rounded-2xl font-heading text-sm font-bold transition-all active:scale-95 cursor-pointer',
                currentItem.ok === 2
                  ? 'bg-[var(--pill-active-ink)] dark:bg-[var(--accent)] text-white dark:text-[var(--accent-fg)] shadow-md'
                  : 'border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
              )}
            >
              <Minus className="h-5 w-5 stroke-[2.5]" />
              <span>N/A</span>
            </button>
          </div>

          {allComplete && (
            <div className="pt-1 flex justify-center">
              <K3SealButton
                label={
                  uploading
                    ? 'Menyimpan Inspeksi...'
                    : 'Semua Terisi — Tahan untuk Sahkan'
                }
                variant="emerald"
                className="w-full justify-center"
                onSeal={onSealSubmit}
              />
            </div>
          )}
        </div>
      </footer>
    </div>,
    document.body
  );
}
