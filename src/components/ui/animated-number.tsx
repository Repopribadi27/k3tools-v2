'use client';

import React, { useEffect, useRef, useState } from 'react';

interface AnimatedNumberProps {
  value: number | null;
  decimals?: number;
  suffix?: string;
}

export function AnimatedNumber({
  value,
  decimals = 0,
  suffix = '',
}: AnimatedNumberProps) {
  const [display, setDisplay] = useState<number>(value ?? 0);
  const currentRef = useRef<number>(0);

  useEffect(() => {
    if (value === null || !Number.isFinite(value)) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    const duration = reduced ? 0 : 900;
    const startVal = currentRef.current;
    const startTime = performance.now();

    const step = (now: number) => {
      const progress =
        duration === 0 ? 1 : Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = startVal + (value - startVal) * eased;
      currentRef.current = next;
      setDisplay(next);
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        currentRef.current = value;
      }
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [value]);

  if (value === null || !Number.isFinite(value)) {
    return <span className="tabular-nums">–</span>;
  }

  return (
    <span className="tabular-nums">
      {display.toLocaleString('id-ID', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
      {suffix}
    </span>
  );
}
