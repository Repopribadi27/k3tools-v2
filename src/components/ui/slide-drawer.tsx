'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { cn, useIsMounted } from '@/lib/utils';

interface SlideDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  widthClass?: string;
}

export function SlideDrawer({
  open,
  onClose,
  title,
  description,
  children,
  widthClass = 'max-w-lg',
}: SlideDrawerProps) {
  const mounted = useIsMounted();
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const touchStartYRef = useRef<number | null>(null);
  const touchStartAtRef = useRef<number>(0);

  const focusedRef = useRef(false);
  useEffect(() => {
    if (!open) {
      focusedRef.current = false;
      return;
    }
    // Fokuskan tombol tutup HANYA saat drawer baru terbuka. Versi lama
    // menjalankan .focus() di setiap render ulang induk (onClose inline),
    // mencuri fokus dari input — keyboard mobile tertutup setelah 1 huruf.
    if (!focusedRef.current) {
      focusedRef.current = true;
      closeBtnRef.current?.focus();
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!mounted) return null;

  const isSmallScreen =
    typeof window !== 'undefined' && window.innerWidth < 640;

  const handleSheetTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!isSmallScreen || e.touches.length !== 1) return;
    touchStartYRef.current = e.touches[0].clientY;
    touchStartAtRef.current = performance.now();
    setDragging(true);
  };

  const handleSheetTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!isSmallScreen || touchStartYRef.current === null) return;
    const delta = e.touches[0].clientY - touchStartYRef.current;
    setDragY(delta > 0 ? delta : delta * 0.18);
  };

  const handleSheetTouchEnd = () => {
    if (touchStartYRef.current === null) return;
    const elapsed = Math.max(1, performance.now() - touchStartAtRef.current);
    const velocity = dragY / elapsed;
    const shouldClose = dragY > 85 || (dragY > 36 && velocity > 0.42);
    touchStartYRef.current = null;
    setDragging(false);
    setDragY(0);
    if (shouldClose) {
      onClose();
    }
  };

  const currentDragY = open ? Math.max(0, dragY) : 0;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-stretch sm:justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="drawer-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: Math.max(0.2, 1 - currentDragY / 380) }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
          />
          <motion.div
            initial={isSmallScreen ? { y: '100%' } : { x: '100%' }}
            animate={{ x: 0, y: currentDragY }}
            exit={isSmallScreen ? { y: '100%' } : { x: '100%' }}
            transition={
              dragging
                ? { duration: 0 }
                : { duration: 0.28, ease: [0.32, 0.72, 0, 1] }
            }
            className={cn(
              'relative z-10 flex max-h-[92dvh] sm:max-h-none sm:h-dvh w-full flex-col rounded-t-3xl sm:rounded-none border-t sm:border-t-0 sm:border-l border-[var(--border-default)] bg-[var(--bg-surface)] shadow-2xl',
              widthClass
            )}
          >
            <div
              onTouchStart={handleSheetTouchStart}
              onTouchMove={handleSheetTouchMove}
              onTouchEnd={handleSheetTouchEnd}
              onTouchCancel={handleSheetTouchEnd}
              className="touch-pan-x select-none sm:touch-auto"
            >
              <div className="sm:hidden flex justify-center pt-3 pb-1.5 cursor-grab active:cursor-grabbing" aria-hidden="true">
                <span className="h-1.5 w-11 rounded-full bg-[var(--border-strong)]" />
              </div>
              <div className="flex items-start justify-between gap-3 border-b border-[var(--border-default)] px-4 pb-3.5 pt-1.5 sm:px-6 sm:py-4">
                <div className="min-w-0">
                  <h2
                    id="drawer-title"
                    className="font-display text-base sm:text-lg font-semibold text-[var(--text-primary)]"
                  >
                    {title}
                  </h2>
                  {description && (
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {description}
                    </p>
                  )}
                </div>
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup panel"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] active:scale-95 transition-transform cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="k3-scroll-contain flex-1 overflow-y-auto px-4 py-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-5">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
