'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Fingerprint } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * K3SealButton — signature interaction K3Tools.
 * Hold-to-seal (default 650ms) untuk aksi berisiko tinggi: mengesahkan
 * inspeksi, menutup temuan kritis, mengirim laporan insiden, memicu darurat.
 * Menggantikan dialog konfirmasi generik dengan interlock taktil.
 */
export function K3SealButton({
  label = 'Tahan untuk Mengesahkan',
  variant = 'emerald',
  duration = 650,
  onSeal,
  className,
}: {
  label?: string;
  variant?: 'emerald' | 'danger';
  duration?: number;
  onSeal?: () => void;
  className?: string;
}) {
  const [holding, setHolding] = useState(false);
  const [sealed, setSealed] = useState(false);
  const [stamp, setStamp] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const danger = variant === 'danger';
  const fillBg = danger ? 'var(--status-danger)' : 'var(--accent)';
  const flashColor = danger
    ? 'text-[var(--status-danger)]'
    : 'text-[var(--accent)]';

  function clearTimers() {
    if (timer.current) clearTimeout(timer.current);
    if (resetTimer.current) clearTimeout(resetTimer.current);
    timer.current = null;
    resetTimer.current = null;
  }

  function startHold() {
    if (sealed) return;
    clearTimers();
    setHolding(true);
    timer.current = setTimeout(() => {
      setHolding(false);
      setSealed(true);
      const time = new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).format(new Date());
      setStamp(time.replace(/\./g, ':'));
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(14);
      }
      onSeal?.();
      resetTimer.current = setTimeout(() => setSealed(false), 2600);
    }, duration);
  }

  function cancelHold() {
    if (sealed) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  }

  useEffect(() => clearTimers, []);

  const filled = holding || sealed;

  return (
    <button
      type="button"
      aria-pressed={sealed}
      onPointerDown={(e) => {
        if (e.button === 0 || e.pointerType === 'touch') startHold();
      }}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) startHold();
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') cancelHold();
      }}
      onContextMenu={(e) => e.preventDefault()}
      className={cn(
        'relative inline-flex h-11 min-h-[44px] select-none touch-none items-center justify-center gap-2 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-5 text-sm font-semibold text-[var(--text-primary)] cursor-pointer',
        className
      )}
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 origin-left"
        style={{
          backgroundColor: fillBg,
          transform: `scaleX(${filled ? 1 : 0})`,
          transition: holding
            ? `transform ${duration}ms linear`
            : 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      />
      {sealed && (
        <span
          aria-hidden="true"
          className={cn(
            'k3-seal-flash pointer-events-none absolute inset-0 rounded-xl',
            flashColor
          )}
        />
      )}
      <span
        className={cn(
          'relative z-10 inline-flex items-center gap-2 transition-colors duration-150',
          filled && 'text-[var(--accent-fg)]'
        )}
      >
        {sealed ? (
          <>
            <Check className="h-4 w-4" aria-hidden="true" />
            <span className="font-mono text-xs tracking-wide">
              DISAHKAN {stamp} WIB
            </span>
          </>
        ) : (
          <>
            <Fingerprint className="h-4 w-4" aria-hidden="true" />
            <span>{label}</span>
          </>
        )}
      </span>
    </button>
  );
}
