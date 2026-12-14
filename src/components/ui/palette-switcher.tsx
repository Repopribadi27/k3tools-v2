'use client';

import React, { useRef } from 'react';
import { flushSync } from 'react-dom';
import { Check, Palette } from 'lucide-react';
import { useHse, type ColorPalette } from '@/lib/store/hse-store';
import { cn } from '@/lib/utils';

interface PaletteSwitcherProps {
  variant?: 'pill' | 'card' | 'floating';
  className?: string;
}

const PALETTE_OPTIONS: Array<{
  id: ColorPalette;
  label: string;
  desc: string;
  gradient: string;
  swatch: string;
}> = [
  {
    id: 'petrol',
    label: 'Coastal Petrol',
    desc: '#126E7D · #15434C · #8A7CE0',
    gradient: 'linear-gradient(135deg, #15434C 0%, #126E7D 58%, #8A7CE0 100%)',
    swatch: '#126E7D',
  },
  {
    id: 'garnet',
    label: 'Garnet Rose',
    desc: '#FBE6E8 · #B8283F · #330511',
    gradient: 'linear-gradient(180deg, #FBE6E8 0%, #E8939C 32%, #B8283F 62%, #7A1027 84%, #330511 100%)',
    swatch: '#B8283F',
  },
  {
    id: 'studio',
    label: 'Studio',
    desc: '#D9DADC · #26272E · rel + sidebar',
    gradient: 'linear-gradient(180deg, #E9EAEB 0%, #B9BABE 45%, #26272E 100%)',
    swatch: '#26272E',
  },
  {
    id: 'bordeaux',
    label: 'Carbon Graphite',
    desc: '#E6E7E9 · #858A92 · #060709',
    gradient: 'linear-gradient(180deg, #E6E7E9 0%, #A8ADB6 32%, #858A92 62%, #454B55 84%, #060709 100%)',
    swatch: '#858A92',
  },
];

const PALETTE_SHORT: Record<ColorPalette, string> = {
  petrol: 'Petrol',
  garnet: 'Garnet',
  bordeaux: 'Carbon',
  studio: 'Studio',
};

const NEXT_PALETTE: Record<ColorPalette, ColorPalette> = {
  petrol: 'garnet',
  garnet: 'bordeaux',
  bordeaux: 'studio',
  studio: 'petrol',
};

export function PaletteSwitcher({
  variant = 'pill',
  className,
}: PaletteSwitcherProps) {
  const { palette, setPalette, togglePalette } = useHse();
  const btnRef = useRef<HTMLButtonElement>(null);

  const runWithTransition = (
    nextPalette: ColorPalette,
    triggerEl?: HTMLElement | null
  ) => {
    if (nextPalette === palette) return;

    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!doc.startViewTransition || reduced || !triggerEl) {
      setPalette(nextPalette);
      return;
    }

    const rect = triggerEl.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const vt = doc.startViewTransition(() => {
      flushSync(() => {
        setPalette(nextPalette);
      });
    });

    vt.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${maxRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 460,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        );
      })
      .catch(() => {
        // Fallback already applied
      });
  };

  if (variant === 'card') {
    return (
      <div className={cn('space-y-1.5', className)}>
        <div className="flex items-center justify-between px-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <Palette className="h-3 w-3 text-[var(--accent)]" />
            <span>Palet Warna Utama</span>
          </span>
          <span className="text-[var(--accent-ink)]">
            {PALETTE_SHORT[palette]}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {PALETTE_OPTIONS.map((opt) => {
            const active = palette === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={(e) => runWithTransition(opt.id, e.currentTarget)}
                aria-pressed={active}
                className={cn(
                  'relative flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition-all cursor-pointer active:scale-[0.98]',
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)] shadow-xs'
                    : 'border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                )}
              >
                <span
                  className="h-5 w-5 shrink-0 rounded-full border border-white/50 shadow-sm"
                  style={{ backgroundImage: opt.gradient }}
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[11.5px] font-semibold leading-tight">
                    {opt.label}
                  </div>
                  <div className="truncate font-mono text-[9px] text-[var(--text-muted)]">
                    {opt.swatch}
                  </div>
                </div>
                {active && (
                  <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const nextPalette: ColorPalette = NEXT_PALETTE[palette];

  if (variant === 'floating') {
    return (
      <button
        ref={btnRef}
        type="button"
        onClick={() => runWithTransition(nextPalette, btnRef.current)}
        title={`Ganti mode warna ke ${PALETTE_OPTIONS.find((p) => p.id === nextPalette)?.label} (Saat ini: ${PALETTE_OPTIONS.find((p) => p.id === palette)?.label})`}
        aria-label={`Ubah palet warna (aktif: ${PALETTE_OPTIONS.find((p) => p.id === palette)?.label})`}
        className={cn(
          'inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] shadow-md hover:border-[var(--accent)] transition-all cursor-pointer active:scale-95',
          className
        )}
      >
        <span
          className="h-4 w-4 rounded-full border border-white/50 shadow-xs"
          style={{
            backgroundImage: PALETTE_OPTIONS.find((p) => p.id === palette)?.gradient,
          }}
        />
        <span>{PALETTE_SHORT[palette]}</span>
      </button>
    );
  }

  return (
    <button
      ref={btnRef}
      type="button"
      onClick={() => {
        if (btnRef.current) runWithTransition(nextPalette, btnRef.current);
        else togglePalette();
      }}
      title={`Ganti mode warna ke ${PALETTE_OPTIONS.find((p) => p.id === nextPalette)?.label} (Saat ini: ${PALETTE_OPTIONS.find((p) => p.id === palette)?.label})`}
      aria-label={`Ganti palet warna (aktif: ${PALETTE_OPTIONS.find((p) => p.id === palette)?.label})`}
      className={cn(
        'flex h-9 sm:h-10 items-center gap-1.5 rounded-full border border-white/18 bg-white/10 px-2.5 text-[11px] font-semibold text-white backdrop-blur-md transition-all hover:bg-white/18 active:scale-95 cursor-pointer',
        className
      )}
    >
      <span className="relative flex h-4.5 w-9 items-center">
        {PALETTE_OPTIONS.map((opt, i) => (
          <span
            key={opt.id}
            className={cn(
              'h-3.5 w-3.5 rounded-full border border-white/80 transition-transform',
              i > 0 && '-ml-1.5',
              palette === opt.id ? 'scale-110 z-10 shadow-sm' : 'opacity-70 scale-90'
            )}
            style={{ backgroundImage: opt.gradient }}
          />
        ))}
      </span>
      <span className="hidden xl:inline whitespace-nowrap">
        {PALETTE_SHORT[palette]}
      </span>
    </button>
  );
}
