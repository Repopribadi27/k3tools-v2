'use client';

/**
 * Strip konteks melayang kiri atas (desktop) — mengisi ruang kosong di
 * samping pill utilitas setelah header jadi transparan (14 Des 2026).
 * Satu bahasa permukaan dengan pill utilitas: blur, radius penuh,
 * bayangan nav yang sama. Isi: breadcrumb modul aktif, jam/tanggal WIB
 * live, dan chip status nyata yang bisa diklik (hanya tampil bila > 0).
 *
 * better-layout: kontrol melayang, konten mengalir di bawahnya; area
 * antara strip dan pill utilitas tetap tembus klik (pointer-events
 * hanya pada strip itu sendiri).
 * better-ui: radius konsentris (pill penuh, chip di dalamnya penuh),
 * satu bayangan; chip status memakai token --chip-* yang sudah lolos
 * AA di semua palet + tema (audit kontras Studio 14 Des).
 * better-motion: pergantian modul fade+geser 180ms ease-out, chip
 * pop halus; reduced-motion dihormati.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AlertTriangle, ChevronRight, FileKey2, Flame } from 'lucide-react';
import { NAV_MODULES } from '@/lib/hse/navigation';
import { daysUntil } from '@/lib/hse/calculations';
import { useHse } from '@/lib/store/hse-store';
import { cn } from '@/lib/utils';
import type { ModuleSlug } from '@/types/hse';

/** Jam WIB live — komponen terpisah agar interval 1 detik tidak
 *  me-render ulang seluruh shell. Detik kecil mono, tanggal tenang. */
function WibClock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const time = now
    ? now
        .toLocaleTimeString('id-ID', {
          timeZone: 'Asia/Jakarta',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
        .replace(/\./g, ':')
    : '--:--:--';
  const date = now
    ? now.toLocaleDateString('id-ID', {
        timeZone: 'Asia/Jakarta',
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      })
    : '';

  return (
    <span
      aria-hidden="true"
      title="Waktu Indonesia Barat (WIB)"
      className="hidden min-[1150px]:flex shrink-0 items-baseline gap-1.5 whitespace-nowrap"
    >
      <span className="hidden 2xl:inline text-[11px] font-medium text-white/70">
        {date} ·
      </span>
      <span className="font-mono text-[12px] font-semibold tabular-nums tracking-tight text-white/90">
        {time}
      </span>
      <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-white/60">
        WIB
      </span>
    </span>
  );
}

interface StatusChip {
  id: string;
  count: number;
  label: string;
  title: string;
  target: ModuleSlug;
  icon: typeof AlertTriangle;
  tone: 'danger' | 'warn' | 'ok';
}

const CHIP_TONE: Record<StatusChip['tone'], string> = {
  danger: 'bg-[var(--chip-danger-bg)] text-[var(--chip-danger-ink)]',
  warn: 'bg-[var(--chip-warn-bg)] text-[var(--chip-warn-ink)]',
  ok: 'bg-[var(--chip-ok-bg)] text-[var(--chip-ok-ink)]',
};

export function ContextStrip({
  activeModule,
  onSelectModule,
}: {
  activeModule: ModuleSlug;
  onSelectModule: (slug: ModuleSlug) => void;
}) {
  const { db } = useHse();
  const reduceMotion = useReducedMotion();

  const activeNav = NAV_MODULES.find((m) => m.slug === activeModule);
  const ActiveIcon = activeNav?.icon;

  const chips = useMemo<StatusChip[]>(() => {
    const kritis = db.findings.filter(
      (f) => f.status !== 'Close' && (f.cat === 'Ekstrim' || f.cat === 'Tinggi')
    ).length;
    const aparExpired = db.apar.filter((a) => {
      const d = daysUntil(a.exp);
      return d !== null && d < 0;
    }).length;
    const aparBad = db.apar.filter((a) => {
      const d = daysUntil(a.exp);
      return d !== null && d <= 30;
    }).length;
    const ptwAktif = db.permits.filter((p) => p.status === 'Aktif').length;

    const list: StatusChip[] = [];
    if (kritis > 0) {
      list.push({
        id: 'kritis',
        count: kritis,
        label: 'Kritis',
        title: `${kritis} temuan risiko tinggi/ekstrim masih terbuka — buka Temuan & Tindak Lanjut`,
        target: 'temuan',
        icon: AlertTriangle,
        tone: 'danger',
      });
    }
    if (aparBad > 0) {
      list.push({
        id: 'apar',
        count: aparBad,
        label: 'APAR',
        title:
          aparExpired > 0
            ? `${aparExpired} APAR kedaluwarsa, total ${aparBad} kedaluwarsa/jatuh tempo ≤ 30 hari — buka Register APAR`
            : `${aparBad} APAR jatuh tempo ≤ 30 hari — buka Register APAR`,
        target: 'apar',
        icon: Flame,
        tone: aparExpired > 0 ? 'danger' : 'warn',
      });
    }
    if (ptwAktif > 0) {
      list.push({
        id: 'ptw',
        count: ptwAktif,
        label: 'PTW aktif',
        title: `${ptwAktif} izin kerja (PTW) sedang aktif — buka Izin Kerja`,
        target: 'izin',
        icon: FileKey2,
        tone: 'ok',
      });
    }
    return list;
  }, [db.apar, db.findings, db.permits]);

  return (
    <div
      className="k3-context-strip hidden min-w-0 items-center gap-3 lg:flex"
      aria-label="Konteks modul aktif"
    >
      {/* Breadcrumb ringkas: grup › modul aktif */}
      <div className="flex h-10 min-w-0 items-center gap-1.5 pl-2 pr-1">
        {ActiveIcon && (
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/12 text-white">
            <ActiveIcon className="h-3.5 w-3.5" strokeWidth={2} />
          </span>
        )}
        <span className="hidden 2xl:inline shrink-0 text-[11px] font-medium text-white/65">
          {activeNav?.group}
        </span>
        <ChevronRight
          className="hidden 2xl:block h-3 w-3 shrink-0 text-white/45"
          aria-hidden="true"
        />
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={activeModule}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
            className="truncate text-[13px] font-semibold tracking-tight text-white"
          >
            {activeNav?.label ?? 'K3Tools'}
          </motion.span>
        </AnimatePresence>
      </div>

      <span
        aria-hidden="true"
        className="hidden h-5 w-px shrink-0 bg-white/18 min-[1150px]:block"
      />
      <WibClock />

      {/* Chip status nyata — hanya yang > 0, klik menuju modulnya.
          Di lebar sempit disembunyikan bertahap agar tidak tabrakan
          dengan pill utilitas (better-layout: hold structure until it breaks). */}
      {chips.length > 0 && (
        <>
          <span
            aria-hidden="true"
            className="hidden h-5 w-px shrink-0 bg-white/18 min-[1400px]:block"
          />
          <div className="hidden shrink-0 items-center gap-1.5 min-[1400px]:flex">
            <AnimatePresence initial={false}>
              {chips.map((chip) => {
                const Icon = chip.icon;
                return (
                  <motion.button
                    key={chip.id}
                    type="button"
                    layout={!reduceMotion}
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
                    onClick={() => onSelectModule(chip.target)}
                    title={chip.title}
                    aria-label={chip.title}
                    className={cn(
                      'inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full px-2.5',
                      'text-[11px] font-bold tabular-nums transition-transform duration-150',
                      'hover:scale-[1.04] active:scale-95',
                      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
                      CHIP_TONE[chip.tone]
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2.25} />
                    <span>{chip.count}</span>
                    <span className="hidden font-semibold 2xl:inline">{chip.label}</span>
                  </motion.button>
                );
              })}
            </AnimatePresence>
          </div>
        </>
      )}
    </div>
  );
}
