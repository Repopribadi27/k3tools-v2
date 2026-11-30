'use client';

import React from 'react';
import { motion } from 'motion/react';
import { FREQ_LEVELS, RISK_MATRIX, SEV_LEVELS } from '@/lib/hse/constants';
import { cn } from '@/lib/utils';
import type { FrequencyLevel, RiskCategory, SeverityLevel } from '@/types/hse';

interface RiskMatrixGridProps {
  counts?: Record<string, number>;
  selectedCell?: { freq: FrequencyLevel; sev: SeverityLevel } | null;
  onSelectCell?: (freq: FrequencyLevel, sev: SeverityLevel, cat: RiskCategory) => void;
  compact?: boolean;
}

const CELL_COLORS: Record<RiskCategory, string> = {
  Rendah:
    'bg-[var(--status-ok-bg)] text-[var(--status-ok)] border-[var(--status-ok)]/25 hover:border-[var(--status-ok)]',
  Sedang:
    'bg-[var(--status-warn-bg)] text-[var(--status-warn)] border-[var(--status-warn)]/25 hover:border-[var(--status-warn)]',
  Tinggi:
    'bg-[var(--status-high-bg)] text-[var(--status-high)] border-[var(--status-high)]/30 hover:border-[var(--status-high)]',
  Ekstrim:
    'bg-[var(--status-danger-bg)] text-[var(--status-danger)] border-[var(--status-danger)]/35 hover:border-[var(--status-danger)]',
};

export function RiskMatrixGrid({
  counts = {},
  selectedCell,
  onSelectCell,
  compact = false,
}: RiskMatrixGridProps) {
  const freqsDesc = [...FREQ_LEVELS].reverse();

  return (
    <div className="k3-touch-pan-x w-full overflow-x-auto pb-1">
      <div
        className={cn(
          'w-full min-w-[284px] sm:min-w-[500px]',
          compact && 'w-full min-w-[280px] sm:min-w-[420px]'
        )}
      >
        <div className="mb-2 flex flex-wrap items-center justify-between gap-1 text-[10px] sm:text-[11px] font-mono text-[var(--text-muted)]">
          <span>FREKUENSI × KEPARAHAN</span>
          <span>Ketuk sel</span>
        </div>

        <div className="grid grid-cols-[60px_repeat(5,minmax(0,1fr))] sm:grid-cols-[120px_repeat(5,minmax(0,1fr))] gap-1 sm:gap-1.5 items-stretch">
          <div />
          {SEV_LEVELS.map((sev) => (
            <div
              key={sev}
              className="px-0.5 sm:px-1 py-1 text-center font-mono text-[8px] sm:text-[10px] font-medium text-[var(--text-muted)] leading-tight break-words"
            >
              {sev}
            </div>
          ))}

          {freqsDesc.map((freq) => (
            <React.Fragment key={freq}>
              <div className="flex items-center justify-end pr-1 sm:pr-2 text-right font-mono text-[8.5px] sm:text-[10.5px] font-medium text-[var(--text-secondary)] leading-tight break-words">
                {freq}
              </div>
              {SEV_LEVELS.map((sev) => {
                const cat = RISK_MATRIX[freq][sev];
                const key = `${freq}::${sev}`;
                const count = counts[key] || 0;
                const isSelected =
                  selectedCell?.freq === freq && selectedCell?.sev === sev;

                return (
                  <motion.button
                    key={key}
                    type="button"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    transition={{ duration: 0.14, ease: [0.23, 1, 0.32, 1] }}
                    onClick={() => onSelectCell?.(freq, sev, cat)}
                    title={`${freq} × ${sev} = ${cat} (${count} item)`}
                    className={cn(
                      'relative flex flex-col items-center justify-center rounded-lg border transition-colors duration-150 cursor-pointer',
                      compact ? 'h-10 sm:h-11 px-0.5 sm:px-1' : 'h-12 sm:h-14 px-1 sm:px-2',
                      CELL_COLORS[cat],
                      cat === 'Ekstrim' && count > 0 && 'k3-cell-pulse'
                    )}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="ibpr-cell-ring"
                        transition={{ type: 'spring', duration: 0.3, bounce: 0.16 }}
                        className="pointer-events-none absolute inset-0 rounded-lg ring-2 ring-[var(--text-primary)] ring-offset-2 ring-offset-[var(--bg-surface)]"
                      />
                    )}
                    <span className="font-display text-xs sm:text-sm font-bold tabular-nums leading-none">
                      {count}
                    </span>
                    <span className="mt-0.5 font-mono text-[8px] sm:text-[9px] uppercase tracking-wider opacity-85">
                      {cat}
                    </span>
                  </motion.button>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
