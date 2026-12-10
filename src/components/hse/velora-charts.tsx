'use client';

import React, { useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { AnimatePresence, motion } from 'motion/react';
import { AnimatedNumber } from '@/components/ui/animated-number';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(useGSAP);
}

/* -------------------------------------------------------------------------- */
/* 1. VELORA LOLLIPOP STEM CHART (Inspeksi · TBM/Observasi · Temuan)           */
/* -------------------------------------------------------------------------- */

export interface VeloraLollipopPoint {
  label: string;
  primary: number; // Inspeksi / Aktivitas Proaktif (Petrol Teal)
  secondary: number; // TBM / Briefing / Near Miss (Iris Lavender)
  tertiary: number; // Temuan K3 (Warm Peach)
}

interface VeloraLollipopChartProps {
  data: VeloraLollipopPoint[];
  seriesLabels?: [string, string, string];
  peakLabel?: string;
  animationKey?: string;
}

export function VeloraLollipopChart({
  data,
  seriesLabels = ['Inspeksi', 'TBM & Briefing', 'Temuan'],
  peakLabel = 'Peak',
  animationKey = 'default',
}: VeloraLollipopChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [hiddenSeries, setHiddenSeries] = useState<Record<number, boolean>>({});

  const visibleTotals = useMemo(() => {
    return data.map((d, idx) => {
      const p = hiddenSeries[0] ? 0 : d.primary;
      const s = hiddenSeries[1] ? 0 : d.secondary;
      const t = hiddenSeries[2] ? 0 : d.tertiary;
      const total = p + s + t;
      // Rotate harmonic series accent across Petrol -> Lavender -> Peach or pick dominant
      let accent: 'primary' | 'secondary' | 'tertiary' = 'primary';
      if (t >= p && t >= s && t > 0) accent = 'tertiary';
      else if (s > p && s >= t) accent = 'secondary';
      else if (p === 0 && s === 0 && t === 0) {
        accent = idx % 3 === 1 ? 'secondary' : idx % 3 === 2 ? 'tertiary' : 'primary';
      }
      return {
        label: d.label,
        primary: p,
        secondary: s,
        tertiary: t,
        total,
        accent,
      };
    });
  }, [data, hiddenSeries]);

  const { maxVal, peakIdx, ticks } = useMemo(() => {
    const rawMax = Math.max(4, ...visibleTotals.map((d) => d.total));
    const roundedMax = rawMax <= 6 ? 6 : Math.ceil(rawMax / 4) * 4;
    let bestIdx = 0;
    let bestVal = -1;
    visibleTotals.forEach((d, idx) => {
      if (d.total >= bestVal) {
        bestVal = d.total;
        bestIdx = idx;
      }
    });
    return {
      maxVal: roundedMax,
      peakIdx: bestIdx,
      ticks: [roundedMax, Math.round(roundedMax / 2), 0],
    };
  }, [visibleTotals]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.velora-lollipop-stem', {
          scaleY: 0,
          transformOrigin: 'bottom center',
          duration: 0.65,
          stagger: 0.035,
          ease: 'power3.out',
          clearProps: 'transform',
        });
        gsap.from('.velora-lollipop-dot', {
          scale: 0,
          opacity: 0,
          duration: 0.45,
          stagger: 0.035,
          delay: 0.14,
          ease: 'back.out(1.8)',
          clearProps: 'transform,opacity',
        });
      });
      return () => mm.revert();
    },
    { scope: containerRef, dependencies: [animationKey, visibleTotals.length] }
  );

  const toggleSeries = (idx: number) => {
    setHiddenSeries((prev) => {
      const next = { ...prev, [idx]: !prev[idx] };
      if (next[0] && next[1] && next[2]) return {};
      return next;
    });
  };

  const accentColors = {
    primary: {
      main: 'var(--chart-primary)',
      ring: 'color-mix(in srgb, var(--chart-primary) 22%, transparent)',
      stem: 'linear-gradient(to bottom, var(--chart-primary) 0%, transparent 100%)',
    },
    secondary: {
      main: 'var(--chart-secondary)',
      ring: 'color-mix(in srgb, var(--chart-secondary) 22%, transparent)',
      stem: 'linear-gradient(to bottom, var(--chart-secondary) 0%, transparent 100%)',
    },
    tertiary: {
      main: 'var(--chart-tertiary)',
      ring: 'color-mix(in srgb, var(--chart-tertiary) 22%, transparent)',
      stem: 'linear-gradient(to bottom, var(--chart-tertiary) 0%, transparent 100%)',
    },
  };

  const activePoint = hoveredIdx !== null ? visibleTotals[hoveredIdx] : null;
  const peakPoint = visibleTotals[peakIdx];

  return (
    <div ref={containerRef} className="flex flex-col gap-3">
      {/* Interactive Legend Dots */}
      <div className="flex flex-wrap items-center gap-3 text-[12px]">
        {[
          { idx: 0, label: seriesLabels[0], color: 'var(--chart-primary)' },
          { idx: 1, label: seriesLabels[1], color: 'var(--chart-secondary)' },
          { idx: 2, label: seriesLabels[2], color: 'var(--chart-tertiary)' },
        ].map((item) => {
          const isMuted = Boolean(hiddenSeries[item.idx]);
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => toggleSeries(item.idx)}
              className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 transition-opacity ${
                isMuted
                  ? 'opacity-40 line-through text-[var(--ink-muted)]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{ backgroundColor: item.color }}
              />
              <span className="font-medium">{item.label}</span>
            </button>
          );
        })}

        <AnimatePresence mode="wait">
          {activePoint ? (
            <motion.span
              key={`hover-${activePoint.label}`}
              initial={{ opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="ml-auto inline-flex items-center gap-2 rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-primary)] tabular-nums"
            >
              <span className="font-semibold">{activePoint.label}:</span>
              <span>{activePoint.primary} Insp</span>
              <span className="text-[var(--ink-muted)]">·</span>
              <span>{activePoint.secondary} TBM</span>
              <span className="text-[var(--ink-muted)]">·</span>
              <span>{activePoint.tertiary} Temuan</span>
            </motion.span>
          ) : null}
        </AnimatePresence>
      </div>

      {/* Chart Grid & Lollipop Stems */}
      <div className="relative pt-7 pb-1">
        <div className="flex items-stretch gap-2.5 h-[168px]">
          {/* Y-Axis Labels */}
          <div className="flex flex-col justify-between py-0.5 pr-1 text-[10px] font-medium text-[var(--ink-muted)] tabular-nums select-none w-7 text-right">
            {ticks.map((t, i) => (
              <span key={`${t}-${i}`}>{t}</span>
            ))}
          </div>

          {/* Plot Canvas */}
          <div className="relative flex-1 flex items-end justify-between gap-1 sm:gap-2">
            {/* Subtle Dashed Gridlines */}
            <div className="pointer-events-none absolute inset-0 flex flex-col justify-between py-1">
              {ticks.map((_, i) => (
                <div
                  key={i}
                  className={`w-full border-b ${
                    i === ticks.length - 1
                      ? 'border-[var(--border-subtle)]'
                      : 'border-dashed border-[var(--border-subtle)]/80'
                  }`}
                />
              ))}
            </div>

            {/* Columns */}
            {visibleTotals.map((point, idx) => {
              const pct = Math.max(4, Math.min(100, (point.total / maxVal) * 100));
              const isPeak = idx === peakIdx && point.total > 0;
              const isHovered = hoveredIdx === idx;
              const cfg = accentColors[point.accent];

              return (
                <div
                  key={`${point.label}-${idx}`}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onFocus={() => setHoveredIdx(idx)}
                  onBlur={() => setHoveredIdx(null)}
                  tabIndex={0}
                  className="group relative flex-1 h-full flex flex-col items-center justify-end cursor-pointer focus:outline-none"
                  aria-label={`${point.label}: ${point.total} aktivitas`}
                >
                  {/* Floating Peak Pill */}
                  {isPeak && peakPoint && peakPoint.total > 0 && (
                    <div
                      className="pointer-events-none absolute z-20 -translate-x-1/2 left-1/2 whitespace-nowrap rounded-full bg-[var(--pill-active-ink)] dark:bg-[var(--accent)] text-white dark:text-[var(--accent-fg)] px-2.5 py-0.5 text-[10px] font-semibold shadow-md tabular-nums"
                      style={{ bottom: `calc(${pct}% + 12px)` }}
                    >
                      <span>{point.total}</span>{' '}
                      <span className="opacity-75 font-medium">{peakLabel}</span>
                    </div>
                  )}

                  {/* Vertical Stem + Top Circle Marker */}
                  <div
                    className="relative flex flex-col items-center justify-end w-full"
                    style={{ height: `${pct}%` }}
                  >
                    {/* Lollipop Dot */}
                    <span
                      className={`velora-lollipop-dot relative z-10 -mb-1 h-2.5 w-2.5 rounded-full border-2 border-[var(--bg-surface)] transition-transform duration-200 ${
                        isPeak || isHovered ? 'scale-125' : 'group-hover:scale-125'
                      }`}
                      style={{
                        backgroundColor: cfg.main,
                        boxShadow: `0 0 0 4px ${cfg.ring}`,
                      }}
                    />
                    {/* Gradient Stem */}
                    <div
                      className={`velora-lollipop-stem w-[2px] flex-1 rounded-full transition-all duration-200 ${
                        isPeak || isHovered ? 'w-[2.5px] opacity-100' : 'opacity-85 group-hover:opacity-100'
                      }`}
                      style={{ backgroundImage: cfg.stem }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* X-Axis Tick Labels */}
        <div className="flex items-center gap-2.5 mt-2">
          <div className="w-7" />
          <div className="flex-1 flex items-center justify-between gap-1 sm:gap-2">
            {visibleTotals.map((point, idx) => {
              const isPeak = idx === peakIdx && point.total > 0;
              return (
                <div
                  key={`${point.label}-x-${idx}`}
                  className={`flex-1 text-center text-[10px] tabular-nums truncate transition-colors ${
                    isPeak || hoveredIdx === idx
                      ? 'font-bold text-[var(--ink-primary)]'
                      : 'font-medium text-[var(--ink-muted)]'
                  }`}
                >
                  {point.label}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. VELORA 26-TICK SEGMENTED ARCH GAUGE (Skor Kesiapan K3)                 */
/* -------------------------------------------------------------------------- */

interface VeloraSegmentedGaugeProps {
  score: number;
  subtitle?: string;
  isSimulating?: boolean;
  simBonus?: number;
}

const GAUGE_TICKS = 26;

export function VeloraSegmentedGauge({
  score,
  subtitle = 'kesiapan hari ini',
  isSimulating = false,
  simBonus = 0,
}: VeloraSegmentedGaugeProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const clampedScore = Math.max(0, Math.min(100, Math.round(score)));
  const activeCount = Math.round((clampedScore / 100) * GAUGE_TICKS);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.velora-gauge-tick', {
          opacity: 0.12,
          scale: 0.75,
          transformOrigin: 'center center',
          duration: 0.38,
          stagger: 0.018,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        });
      });
      return () => mm.revert();
    },
    { scope: rootRef, dependencies: [activeCount] }
  );

  // Build 26 radial rounded segments spanning -180deg (left) to 0deg (right)
  const cx = 130;
  const cy = 120;
  const innerR = 78;
  const outerR = 104;

  const tickSpecs = useMemo(() => {
    const items = [];
    for (let i = 0; i < GAUGE_TICKS; i++) {
      const progress = i / (GAUGE_TICKS - 1);
      // Angle from 180deg (PI) -> 0deg (0) along upper arch
      const angleRad = Math.PI * (1 - progress);
      const x1 = cx + innerR * Math.cos(angleRad);
      const y1 = cy - innerR * Math.sin(angleRad);
      const x2 = cx + outerR * Math.cos(angleRad);
      const y2 = cy - outerR * Math.sin(angleRad);
      const isActive = i < activeCount;

      // Palette-aware gradient along active 26-tick arch
      const activeColor =
        progress < 0.35
          ? 'var(--gauge-tick-1)'
          : progress < 0.7
            ? 'var(--gauge-tick-2)'
            : 'var(--gauge-tick-3)';

      items.push({
        i,
        x1,
        y1,
        x2,
        y2,
        isActive,
        activeColor,
      });
    }
    return items;
  }, [activeCount]);

  return (
    <div ref={rootRef} className="relative mx-auto w-full max-w-[260px] select-none">
      <svg
        viewBox="0 0 260 138"
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label={`Skor Kesiapan K3 ${clampedScore} persen`}
      >
        {tickSpecs.map((t) => (
          <line
            key={t.i}
            x1={t.x1.toFixed(2)}
            y1={t.y1.toFixed(2)}
            x2={t.x2.toFixed(2)}
            y2={t.y2.toFixed(2)}
            strokeWidth={6.5}
            strokeLinecap="round"
            className="velora-gauge-tick transition-colors duration-300"
            stroke={t.isActive ? t.activeColor : 'var(--border-subtle)'}
            strokeOpacity={t.isActive ? 1 : 0.75}
          />
        ))}
      </svg>

      {/* Center Readout Nested Under Arch */}
      <div className="pointer-events-none absolute inset-x-0 bottom-1 flex flex-col items-center text-center">
        <div className="font-heading text-[36px] sm:text-[40px] font-bold tracking-tight text-[var(--ink-primary)] leading-none tabular-nums">
          <AnimatedNumber value={clampedScore} suffix="%" />
        </div>
        <div className="mt-1.5 flex items-center gap-1.5">
          <span className="text-[11.5px] font-medium text-[var(--ink-secondary)]">
            {subtitle}
          </span>
          {isSimulating && simBonus > 0 && (
            <span className="rounded-full bg-[var(--tint-mint)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--tint-mint-ink)] tabular-nums">
              +{simBonus}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. VELORA PAIRED CAPSULE FLOW BARS (Arus Inspeksi vs Penyelesaian)         */
/* -------------------------------------------------------------------------- */

export interface VeloraPairedBucket {
  label: string;
  left: number; // Deep Petrol capsule (Inspeksi / Terjadwal)
  right: number; // Iris Lavender capsule (Temuan Selesai / Observasi)
}

interface VeloraPairedBarsChartProps {
  data: VeloraPairedBucket[];
  leftLabel?: string;
  rightLabel?: string;
  animationKey?: string;
}

export function VeloraPairedBarsChart({
  data,
  leftLabel = 'Inspeksi',
  rightLabel = 'Selesai',
  animationKey = 'flow',
}: VeloraPairedBarsChartProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const { maxVal, peakIdx, ticks } = useMemo(() => {
    const rawMax = Math.max(
      4,
      ...data.map((d) => Math.max(d.left, d.right))
    );
    const roundedMax = rawMax <= 6 ? 6 : Math.ceil(rawMax / 2) * 2;
    let bestIdx = 0;
    let bestCombined = -1;
    data.forEach((d, idx) => {
      const combined = d.left + d.right;
      if (combined >= bestCombined) {
        bestCombined = combined;
        bestIdx = idx;
      }
    });
    return {
      maxVal: roundedMax,
      peakIdx: bestIdx,
      ticks: [roundedMax, Math.round(roundedMax / 2), 0],
    };
  }, [data]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.velora-capsule-bar', {
          scaleY: 0,
          transformOrigin: 'bottom center',
          duration: 0.6,
          stagger: 0.04,
          ease: 'power3.out',
          clearProps: 'transform',
        });
      });
      return () => mm.revert();
    },
    { scope: rootRef, dependencies: [animationKey, data.length] }
  );

  const activeBucket = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div ref={rootRef} className="flex flex-col gap-3">
      {/* Compact Legend */}
      <div className="flex flex-wrap items-center gap-3 text-[12px]">
        <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-secondary)]">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: 'var(--chart-primary)' }}
          />
          {leftLabel}
        </span>
        <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-secondary)]">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: 'var(--chart-secondary)' }}
          />
          {rightLabel}
        </span>

        {activeBucket && (
          <span className="ml-auto rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--ink-primary)] tabular-nums">
            {activeBucket.label}: {activeBucket.left} / {activeBucket.right}
          </span>
        )}
      </div>

      {/* Capsule Bars Plot */}
      <div className="relative pt-6 pb-1">
        <div className="flex items-stretch gap-2 h-[152px]">
          <div className="flex flex-col justify-between py-0.5 pr-1 text-[10px] font-medium text-[var(--ink-muted)] tabular-nums w-6 text-right select-none">
            {ticks.map((t, i) => (
              <span key={`${t}-${i}`}>{t}</span>
            ))}
          </div>

          <div className="relative flex-1 flex items-end justify-between gap-1.5 sm:gap-2.5">
            <div className="pointer-events-none absolute inset-0 flex flex-col justify-between py-1">
              {ticks.map((_, i) => (
                <div
                  key={i}
                  className={`w-full border-b ${
                    i === ticks.length - 1
                      ? 'border-[var(--border-subtle)]'
                      : 'border-dashed border-[var(--border-subtle)]/75'
                  }`}
                />
              ))}
            </div>

            {data.map((bucket, idx) => {
              const leftPct = Math.max(8, Math.min(100, (bucket.left / maxVal) * 100));
              const rightPct = Math.max(8, Math.min(100, (bucket.right / maxVal) * 100));
              const isPeak = idx === peakIdx && bucket.left + bucket.right > 0;
              const isHovered = hoveredIdx === idx;
              const peakValue = bucket.left + bucket.right;

              return (
                <div
                  key={`${bucket.label}-${idx}`}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  tabIndex={0}
                  className="group relative flex-1 h-full flex items-end justify-center gap-1 cursor-pointer focus:outline-none"
                  aria-label={`${bucket.label}: ${bucket.left} ${leftLabel}, ${bucket.right} ${rightLabel}`}
                >
                  {isPeak && (
                    <div
                      className="pointer-events-none absolute z-20 -translate-x-1/2 left-1/2 rounded-full bg-[var(--pill-active-ink)] dark:bg-[var(--accent)] text-white dark:text-[var(--accent-fg)] px-2.5 py-0.5 text-[10.5px] font-bold shadow-md tabular-nums whitespace-nowrap"
                      style={{
                        bottom: `calc(${Math.max(leftPct, rightPct)}% + 8px)`,
                      }}
                    >
                      {peakValue}
                    </div>
                  )}

                  {/* Left Capsule: Primary Series */}
                  <div
                    className={`velora-capsule-bar w-2.5 sm:w-3.5 rounded-full transition-colors duration-200 ${
                      isPeak || isHovered ? 'shadow-sm' : 'opacity-90 group-hover:opacity-100'
                    }`}
                    style={{
                      height: `${leftPct}%`,
                      backgroundColor:
                        isPeak || isHovered
                          ? 'var(--chart-primary)'
                          : 'var(--chart-primary-soft)',
                    }}
                  />

                  {/* Right Capsule: Secondary Series */}
                  <div
                    className={`velora-capsule-bar w-2.5 sm:w-3.5 rounded-full transition-colors duration-200 ${
                      isPeak || isHovered ? 'shadow-sm' : 'opacity-90 group-hover:opacity-100'
                    }`}
                    style={{
                      height: `${rightPct}%`,
                      backgroundColor:
                        isPeak || isHovered
                          ? 'var(--chart-secondary)'
                          : 'var(--chart-secondary-soft)',
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* X-Axis Labels */}
        <div className="flex items-center gap-2 mt-2">
          <div className="w-6" />
          <div className="flex-1 flex items-center justify-between gap-1.5 sm:gap-2.5">
            {data.map((bucket, idx) => (
              <div
                key={`${bucket.label}-x-${idx}`}
                className={`flex-1 text-center text-[10px] tabular-nums truncate ${
                  idx === peakIdx || hoveredIdx === idx
                    ? 'font-bold text-[var(--ink-primary)]'
                    : 'font-medium text-[var(--ink-muted)]'
                }`}
              >
                {bucket.label}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
