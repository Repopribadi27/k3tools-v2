'use client';

/**
 * Strip konteks kiri atas (desktop) — redesain editorial 14 Des 2026
 * atas kritik Rizki: versi pill blur + chip pastel terasa AI slop.
 *
 * Arah: komposisi tipografi tanpa kotak. Nama modul display Bricolage
 * dengan grupnya sebagai baris kecil di atas, hairline vertikal, jam
 * mono dua baris, status kritis sebagai titik warna + angka + kata.
 * Tidak ada kapsul, tidak ada ikon generik, tidak ada badge bertumpuk;
 * aksen warna hanya titik status. Di atas, strip murni teks di kanvas
 * tanpa permukaan apa pun; keterbacaan saat scroll dijaga selubung
 * sewarna kanvas yang hanya muncul ketika halaman bergeser, terkurung
 * di belakang teks (globals.css .k3-context-strip::before) dan memudar
 * di semua tepi — tanpa blur, tanpa pita, tidak menyeberang ke rel.
 *
 * taste/hallmark/impeccable: satu ide, label sentence-case tanpa
 * tracked capitals, warna lewat token, dekorasi nol — semua angka
 * data nyata. better-typography: hierarki lewat ukuran+berat,
 * tabular-nums untuk jam/angka. better-layout: grup dipisah ruang
 * lapang, hairline hanya antar grup besar. better-motion: ganti
 * modul fade+naik 180ms, status fade; reduced-motion dihormati.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { NAV_MODULES } from '@/lib/hse/navigation';
import { daysUntil } from '@/lib/hse/calculations';
import { useHse } from '@/lib/store/hse-store';
import type { ModuleSlug } from '@/types/hse';

/** Jam WIB live — komponen terpisah agar interval 1 detik tidak
 *  me-render ulang seluruh shell. Dua baris sejajar blok modul. */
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
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      })
    : '';

  return (
    <span
      aria-hidden="true"
      title="Waktu Indonesia Barat (WIB)"
      className="hidden shrink-0 flex-col justify-center whitespace-nowrap leading-none min-[1150px]:flex"
    >
      <span className="text-[11px] font-medium text-[var(--strip-secondary)]">
        {date}
      </span>
      <span className="mt-1 font-mono text-[13px] font-semibold tabular-nums tracking-tight text-[var(--strip-primary)]">
        {time}
        <span className="ml-1.5 text-[10px] font-medium text-[var(--strip-muted)]">
          WIB
        </span>
      </span>
    </span>
  );
}

interface StatusItem {
  id: string;
  count: number;
  label: string;
  title: string;
  target: ModuleSlug;
  dot: string;
}

export function ContextStrip({
  activeModule,
  onSelectModule,
  scrolled = false,
}: {
  activeModule: ModuleSlug;
  onSelectModule: (slug: ModuleSlug) => void;
  scrolled?: boolean;
}) {
  const { db } = useHse();
  const reduceMotion = useReducedMotion();

  const activeNav = NAV_MODULES.find((m) => m.slug === activeModule);

  const items = useMemo<StatusItem[]>(() => {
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

    const list: StatusItem[] = [];
    if (kritis > 0) {
      list.push({
        id: 'kritis',
        count: kritis,
        label: 'kritis',
        title: `${kritis} temuan risiko tinggi/ekstrim masih terbuka — buka Temuan & Tindak Lanjut`,
        target: 'temuan',
        dot: 'var(--status-danger)',
      });
    }
    if (aparBad > 0) {
      list.push({
        id: 'apar',
        count: aparBad,
        label: aparExpired > 0 ? 'APAR lewat' : 'APAR jatuh tempo',
        title:
          aparExpired > 0
            ? `${aparExpired} APAR kedaluwarsa, total ${aparBad} kedaluwarsa/jatuh tempo ≤ 30 hari — buka Register APAR`
            : `${aparBad} APAR jatuh tempo ≤ 30 hari — buka Register APAR`,
        target: 'apar',
        dot: aparExpired > 0 ? 'var(--status-danger)' : 'var(--status-warn)',
      });
    }
    if (ptwAktif > 0) {
      list.push({
        id: 'ptw',
        count: ptwAktif,
        label: 'PTW aktif',
        title: `${ptwAktif} izin kerja (PTW) sedang aktif — buka Izin Kerja`,
        target: 'izin',
        dot: 'var(--status-ok)',
      });
    }
    return list;
  }, [db.apar, db.findings, db.permits]);

  return (
    <div
      data-scrolled={scrolled || undefined}
      className="k3-context-strip pointer-events-none relative hidden h-[54px] min-w-0 shrink items-center gap-5 lg:flex"
      aria-label="Konteks modul aktif"
    >
      {/* Blok modul: grup kecil di atas, nama display di bawah */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={activeModule}
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -5 }}
          transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
          className="flex min-w-0 flex-col justify-center leading-none"
        >
          <span className="block text-[11px] font-medium text-[var(--strip-secondary)]">
            {activeNav?.group ?? 'K3Tools'}
          </span>
          <span className="mt-1 block truncate font-display text-[19px] font-semibold leading-[1.05] tracking-[-0.01em] text-[var(--strip-primary)]">
            {activeNav?.label ?? 'K3Tools'}
          </span>
        </motion.span>
      </AnimatePresence>

      <span
        aria-hidden="true"
        className="hidden h-8 w-px shrink-0 bg-[var(--strip-border)] min-[1150px]:block"
      />
      <WibClock />

      {/* Status nyata: titik warna + angka + kata, klik ke modulnya.
          Hanya tampil bila > 0; di lebar sempit hilang bertahap. */}
      {items.length > 0 && (
        <>
          <span
            aria-hidden="true"
            className="hidden h-8 w-px shrink-0 bg-[var(--strip-border)] 2xl:block"
          />
          <div className="pointer-events-auto hidden shrink-0 items-center gap-4 2xl:flex">
            <AnimatePresence initial={false}>
              {items.map((item) => (
                <motion.button
                  key={item.id}
                  type="button"
                  layout={!reduceMotion}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
                  onClick={() => onSelectModule(item.target)}
                  title={item.title}
                  aria-label={item.title}
                  className="group flex cursor-pointer items-baseline gap-2 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
                >
                  <span
                    aria-hidden="true"
                    className="relative top-[-1px] h-[7px] w-[7px] shrink-0 self-center rounded-full"
                    style={{ backgroundColor: item.dot }}
                  />
                  <span className="font-display text-[15px] font-semibold tabular-nums text-[var(--strip-primary)]">
                    {item.count}
                  </span>
                  <span className="text-[12px] font-medium text-[var(--strip-secondary)] underline-offset-4 transition-colors duration-150 group-hover:text-[var(--strip-primary)] group-hover:underline">
                    {item.label}
                  </span>
                </motion.button>
              ))}
            </AnimatePresence>
          </div>
        </>
      )}
    </div>
  );
}
