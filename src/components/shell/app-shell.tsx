'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
} from 'motion/react';
import {
  AlertTriangle,
  Bell,
  ChevronDown,
  ChevronRight,
  Cloud,
  CloudOff,
  Contrast,
  HardDrive,
  Keyboard,
  LayoutDashboard,
  LifeBuoy,
  ListChecks,
  LogOut,
  Megaphone,
  Menu,
  Plus,
  RefreshCw,
  Rows3,
  Search,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { ClipboardCheck, FileBarChart2, Gauge } from 'lucide-react';
import { computeK3Score, daysUntil, todayIso } from '@/lib/hse/calculations';
import {
  NAV_GROUPS,
  NAV_MODULES,
  TOP_DOMAIN_NAV,
  type TopDomainId,
} from '@/lib/hse/navigation';
import { useHse } from '@/lib/store/hse-store';
import { cn, useIsMounted } from '@/lib/utils';
import { K3Logo } from '@/components/ui/primitives';
import { AnimatedThemeToggler } from '@/components/ui/animated-theme-toggler';
import { PaletteSwitcher } from '@/components/ui/palette-switcher';
import { CommandPalette } from '@/components/shell/command-palette';
import { EmergencyDrawer } from '@/components/shell/emergency-drawer';
import { QuickCaptureDrawer } from '@/components/shell/quick-capture-drawer';
import { NavSidebar } from '@/components/shell/nav-sidebar';
import { ContextStrip } from '@/components/shell/context-strip';
import type { ModuleSlug } from '@/types/hse';

interface AppShellProps {
  activeModule: ModuleSlug;
  onSelectModule: (slug: ModuleSlug) => void;
  onOpenHandover?: () => void;
  children: React.ReactNode;
}

const GROUP_ICONS: Record<string, typeof Gauge> = {
  Utama: Gauge,
  Operasional: ClipboardCheck,
  'Sarana & Kepatuhan': ShieldCheck,
  'Laporan & Sistem': FileBarChart2,
};

export function AppShell({
  activeModule,
  onSelectModule,
  onOpenHandover,
  children,
}: AppShellProps) {
  const {
    user,
    db,
    syncState,
    theme,
    density,
    outdoor,
    toggleTheme,
    toggleDensity,
    toggleOutdoor,
    signOut,
    forceCloudSync,
  } = useHse();

  const mounted = useIsMounted();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [navDragX, setNavDragX] = useState(0);
  const [navSwiping, setNavSwiping] = useState(false);
  const navTouchStartRef = useRef<{ x: number; y: number } | null>(null);
  const [openDomainMenu, setOpenDomainMenu] = useState<TopDomainId | null>(null);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [clockText, setClockText] = useState('--:--:--');
  const [shiftLabel, setShiftLabel] = useState('Shift Aktif');

  const { scrollY, scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 30,
    restDelta: 0.001,
  });

  useMotionValueEvent(scrollY, 'change', (latest) => {
    setScrolled(latest > 18);
  });

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const h = now.getHours();
      setShiftLabel(
        h >= 6 && h < 14 ? 'Shift Pagi' : h >= 14 && h < 22 ? 'Shift Sore' : 'Shift Malam'
      );
      setClockText(
        now
          .toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })
          .replace(/\./g, ':')
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || '').toUpperCase();
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        setOpenDomainMenu(null);
        setAlertsOpen(false);
        setAccountOpen(false);
        setQuickCaptureOpen(false);
        setShortcutsOpen(false);
        return;
      }
      if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '/') {
        e.preventDefault();
        setPaletteOpen(true);
      } else if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setQuickCaptureOpen(true);
      } else if (e.key.toLowerCase() === 'h' && onOpenHandover) {
        e.preventDefault();
        onOpenHandover();
      } else if (e.key.toLowerCase() === 't') {
        toggleTheme();
      } else if (e.key.toLowerCase() === 'e') {
        setEmergencyOpen((prev) => !prev);
      } else if (e.key === '?') {
        setShortcutsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleTheme, onOpenHandover]);

  const activeNav = NAV_MODULES.find((m) => m.slug === activeModule);
  const activeDomain =
    TOP_DOMAIN_NAV.find((d) => d.slugs.includes(activeModule)) || TOP_DOMAIN_NAV[0];

  const openFindingsCount = db.findings.filter((f) => f.status !== 'Close').length;
  const shellMonthPrefix = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
  const inspThisMonthCount = db.inspections.filter((i) =>
    (i.date || '').startsWith(shellMonthPrefix)
  ).length;
  const incidentsThisYearCount = db.incidents.filter((i) =>
    (i.date || '').startsWith(String(new Date().getFullYear()))
  ).length;
  const today = todayIso();
  const overdueFindingsCount = db.findings.filter(
    (f) => f.status !== 'Close' && f.deadline && f.deadline < today
  ).length;
  const k3Readiness = useMemo(() => computeK3Score(db).score, [db]);

  const shiftAlerts = useMemo(() => {
    const items: Array<{
      id: string;
      title: string;
      detail: string;
      tone: 'danger' | 'warn';
      target: ModuleSlug;
    }> = [];
    if (overdueFindingsCount > 0) {
      items.push({
        id: 'overdue',
        title: `${overdueFindingsCount} Temuan Lewat Tenggat`,
        detail: 'Membutuhkan verifikasi & penutupan CAPA segera',
        tone: 'danger',
        target: 'temuan',
      });
    }
    const extrimCount = db.findings.filter(
      (f) => f.status !== 'Close' && f.cat === 'Ekstrim'
    ).length;
    if (extrimCount > 0) {
      items.push({
        id: 'extrim',
        title: `${extrimCount} Risiko Ekstrim Terbuka`,
        detail: 'Pantau pengendalian di Kanban & Register IBPR',
        tone: 'danger',
        target: 'temuan',
      });
    }
    const aparExpired = db.apar.filter((a) => a.exp && a.exp < today).length;
    if (aparExpired > 0) {
      items.push({
        id: 'apar-exp',
        title: `${aparExpired} APAR Kedaluwarsa`,
        detail: 'Jadwalkan pengisian ulang atau inspeksi ulang unit',
        tone: 'danger',
        target: 'apar',
      });
    }
    const aparSoon = db.apar.filter((a) => {
      const d = daysUntil(a.exp);
      return d !== null && d >= 0 && d <= 30;
    }).length;
    if (aparSoon > 0) {
      items.push({
        id: 'apar-soon',
        title: `${aparSoon} APAR Jatuh Tempo ≤ 30 Hari`,
        detail: 'Persiapkan pengadaan atau servis terjadwal',
        tone: 'warn',
        target: 'apar',
      });
    }
    const compDue = db.compliance.filter((c) => {
      if (c.status === 'Selesai') return false;
      const d = daysUntil(c.due);
      return d !== null && d <= 14;
    }).length;
    if (compDue > 0) {
      items.push({
        id: 'comp-due',
        title: `${compDue} Kepatuhan Mendekati Tenggat`,
        detail: 'Periksa berkas riksa uji atau sertifikasi personil',
        tone: 'warn',
        target: 'kepatuhan',
      });
    }
    if (!db.daily.some((r) => r.date === today)) {
      items.push({
        id: 'daily-missing',
        title: 'Inspeksi Harian Shift Belum Dicatat',
        detail: 'Pengisian checklist harian memberi +5 poin kesiapan',
        tone: 'warn',
        target: 'harian',
      });
    }
    if (!db.tbm.some((t) => t.date === today)) {
      items.push({
        id: 'tbm-missing',
        title: 'Belum Ada Toolbox Meeting Hari Ini',
        detail: 'Catat pengarahan singkat sebelum pekerjaan dimulai',
        tone: 'warn',
        target: 'tbm',
      });
    }
    return items;
  }, [db.apar, db.compliance, db.daily, db.findings, db.tbm, overdueFindingsCount, today]);

  const initials = (user?.name || 'HSE')
    .split(' ')
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const syncBadge = () => {
    if (!user?.cloud) {
      return {
        label: 'Lokal Offline',
        Icon: HardDrive,
        cls: 'border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]',
      };
    }
    if (syncState === 'sinkron') {
      return {
        label: 'Tersinkron Supabase',
        Icon: Cloud,
        cls: 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]',
      };
    }
    if (syncState === 'antre') {
      return {
        label: 'Menyinkron...',
        Icon: RefreshCw,
        cls: 'border-[var(--status-warn)]/30 bg-[var(--status-warn-bg)] text-[var(--status-warn)]',
      };
    }
    if (syncState === 'offline') {
      return {
        label: 'Offline (Lokal)',
        Icon: CloudOff,
        cls: 'border-[var(--status-warn)]/30 bg-[var(--status-warn-bg)] text-[var(--status-warn)]',
      };
    }
    return {
      label: 'Gagal Sinkron',
      Icon: CloudOff,
      cls: 'border-[var(--status-danger)]/35 bg-[var(--status-danger-bg)] text-[var(--status-danger)]',
    };
  };

  const syncInfo = syncBadge();
  const SyncIcon = syncInfo.Icon;

  const domainBadgeCount = (id: TopDomainId) => {
    if (id === 'operasional') return openFindingsCount;
    if (id === 'sarana') return db.apar.filter((a) => a.exp && a.exp < today).length;
    if (id === 'kepatuhan')
      return db.compliance.filter((c) => {
        if (c.status === 'Selesai') return false;
        const d = daysUntil(c.due);
        return d !== null && d <= 14;
      }).length;
    return 0;
  };

  const renderMobileDrawerContent = () => (
    <div className="flex h-full flex-col">
      <div className="px-3 pb-3 pt-[calc(0.85rem+env(safe-area-inset-top,0px))] border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white border border-[var(--border-default)] shadow-sm">
            <K3Logo className="h-7 w-7" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="font-display text-[17px] font-bold tracking-tight text-[var(--text-primary)] truncate leading-none">
              K3<span className="text-[var(--accent)]">Tools</span>
            </div>
            <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.18em] text-[var(--text-muted)] truncate">
              Universal HSE v2
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Tutup menu"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 space-y-2">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setPaletteOpen(true);
            }}
            className="flex w-full items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/80 px-3 py-2.5 text-xs text-[var(--text-muted)] cursor-pointer active:scale-[0.98]"
          >
            <Search className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span className="flex-1 text-left">Cari modul, temuan, regulasi...</span>
          </button>
          <div className="grid grid-cols-2 gap-1.5">
            {onOpenHandover && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenHandover();
                }}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-2 text-[11px] font-semibold text-[var(--accent)] cursor-pointer"
              >
                <UserCheck className="h-3.5 w-3.5" />
                <span>Handover</span>
              </button>
            )}
            <button
              type="button"
              onClick={toggleOutdoor}
              className={cn(
                'flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-semibold cursor-pointer',
                outdoor
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
              )}
            >
              <Contrast className="h-3.5 w-3.5" />
              <span>{outdoor ? 'Lapangan On' : 'Kontras Site'}</span>
            </button>
          </div>
          <PaletteSwitcher variant="card" />
        </div>
      </div>

      <nav
        className="k3-scroll-contain flex-1 overflow-y-auto px-2.5 py-3 space-y-4"
        aria-label="Navigasi Modul K3 Mobile"
      >
        {NAV_GROUPS.map((group) => {
          const items = NAV_MODULES.filter((m) => m.group === group);
          const GroupIcon = GROUP_ICONS[group];
          return (
            <div key={group}>
              <div className="mb-1.5 flex items-center gap-2 px-2.5 text-[11px] font-medium text-[var(--text-muted)]">
                {GroupIcon && <GroupIcon className="h-3.5 w-3.5 text-[var(--accent)]" />}
                <span>{group}</span>
              </div>
              <div className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  const active = activeModule === item.slug;
                  return (
                    <button
                      key={item.slug}
                      type="button"
                      aria-current={active ? 'page' : undefined}
                      onClick={() => {
                        onSelectModule(item.slug);
                        setMobileMenuOpen(false);
                      }}
                      className={cn(
                        'k3-nav-item relative flex w-full items-center gap-2.5 rounded-full px-3 py-2 text-[13px] font-medium transition-colors cursor-pointer min-h-[40px]',
                        active
                          ? 'bg-[var(--nav-pill-bg)] border border-[var(--nav-pill-border)] text-[var(--text-primary)] font-semibold shadow-[0_4px_14px_-6px_rgba(0,0,0,0.35)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                      )}
                    >
                      <Icon
                        className={cn(
                          'h-4 w-4 shrink-0',
                          active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                        )}
                      />
                      <span className="flex-1 truncate text-left">{item.label}</span>
                      {item.slug === 'temuan' && openFindingsCount > 0 && (
                        <span className="rounded-full bg-[var(--status-danger-bg)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--status-danger)]">
                          {openFindingsCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-[var(--border-default)] p-2.5 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] space-y-2">
        <div className="grid grid-cols-3 gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/60 p-2.5 text-center">
          <div>
            <div className="font-display text-base font-bold text-[var(--status-danger)] tabular-nums">
              {openFindingsCount}
            </div>
            <div className="text-[9.5px] uppercase text-[var(--text-muted)]">Temuan</div>
          </div>
          <div>
            <div className="font-display text-base font-bold text-[var(--text-primary)] tabular-nums">
              {inspThisMonthCount}
            </div>
            <div className="text-[9.5px] uppercase text-[var(--text-muted)]">Inspeksi</div>
          </div>
          <div>
            <div className="font-display text-base font-bold text-[var(--status-warn)] tabular-nums">
              {incidentsThisYearCount}
            </div>
            <div className="text-[9.5px] uppercase text-[var(--text-muted)]">Insiden</div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/60 p-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent)] font-display text-xs font-bold text-[var(--accent-fg)] shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
              {user?.name}
            </div>
            <div className="truncate font-mono text-[10px] text-[var(--text-muted)]">
              {user?.email}
            </div>
          </div>
          <button
            type="button"
            onClick={() => void signOut()}
            aria-label="Keluar dari sesi"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--status-danger)] cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  const subModules =
    activeDomain.id !== 'beranda'
      ? NAV_MODULES.filter((m) => activeDomain.slugs.includes(m.slug))
      : [];

  return (
    <div
      className={cn(
        'k3-coastal-hood min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col',
        density === 'compact' && 'k3-density-compact'
      )}
    >
      <a
        href="#k3-main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-[var(--accent)] focus:px-3.5 focus:py-2 focus:text-[13px] focus:font-semibold focus:text-[var(--accent-fg)]"
      >
        Lewati ke konten utama
      </a>

      {/* Mobile Left Slide Drawer (portaled to body for rock-solid stacking) */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {mobileMenuOpen && (
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Menu Navigasi Modul K3"
                className="no-print fixed inset-0 z-[80] lg:hidden flex"
              >
                <motion.div
                  key="k3-mobile-nav-backdrop"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
                  onClick={() => setMobileMenuOpen(false)}
                />
                <motion.aside
                  key="k3-mobile-nav-panel"
                  initial={{ x: -320 }}
                  animate={{ x: navSwiping ? navDragX : 0 }}
                  exit={{ x: -320 }}
                  transition={
                    navSwiping
                      ? { duration: 0 }
                      : { duration: 0.24, ease: [0.32, 0.72, 0, 1] }
                  }
                  onTouchStart={(e) => {
                    if (e.touches.length !== 1) return;
                    navTouchStartRef.current = {
                      x: e.touches[0].clientX,
                      y: e.touches[0].clientY,
                    };
                  }}
                  onTouchMove={(e) => {
                    const start = navTouchStartRef.current;
                    if (!start) return;
                    const dx = e.touches[0].clientX - start.x;
                    const dy = Math.abs(e.touches[0].clientY - start.y);
                    if (!navSwiping && dy > Math.abs(dx)) {
                      navTouchStartRef.current = null;
                      return;
                    }
                    if (dx < -6) {
                      setNavSwiping(true);
                      setNavDragX(dx);
                    }
                  }}
                  onTouchEnd={() => {
                    const shouldClose = navDragX < -72;
                    navTouchStartRef.current = null;
                    setNavSwiping(false);
                    setNavDragX(0);
                    if (shouldClose) setMobileMenuOpen(false);
                  }}
                  onTouchCancel={() => {
                    navTouchStartRef.current = null;
                    setNavSwiping(false);
                    setNavDragX(0);
                  }}
                  className="relative z-10 w-[min(86vw,310px)] h-dvh pb-[env(safe-area-inset-bottom,0px)] pt-[env(safe-area-inset-top,0px)] bg-[var(--bg-surface)] border-r border-[var(--border-default)] shadow-2xl"
                >
                  {renderMobileDrawerContent()}
                </motion.aside>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Backdrop for Header Popovers */}
      {(openDomainMenu || alertsOpen || accountOpen) && (
        <div
          className="no-print fixed inset-0 z-20"
          onClick={() => {
            setOpenDomainMenu(null);
            setAlertsOpen(false);
            setAccountOpen(false);
          }}
          aria-hidden="true"
        />
      )}

      {/* Nav shell desktop lintas palet: rel tersegmentasi + panel jendela */}
      <NavSidebar
        activeModule={activeModule}
        onSelectModule={onSelectModule}
        collapsed={navCollapsed}
        onToggleCollapsed={() => setNavCollapsed((v) => !v)}
      />

      <div
        className={cn(
          'flex min-w-0 flex-1 flex-col transition-[padding] duration-300 ease-out',
          navCollapsed ? 'lg:pl-[92px]' : 'lg:pl-[404px]'
        )}
      >
      {/* Floating Velora-Style Top Header */}
      <div className="no-print sticky top-0 z-30 pl-[max(0.625rem,env(safe-area-inset-left,0px))] pr-[max(0.625rem,env(safe-area-inset-right,0px))] sm:px-6 lg:px-6 pt-[calc(0.65rem+env(safe-area-inset-top,0px))] lg:pt-4 pb-1 pointer-events-none">
        <header
          className={cn(
            'pointer-events-auto relative z-50 mx-auto flex max-w-[1400px] k3-shell-header items-center justify-between gap-2.5 rounded-full px-2.5 py-2 sm:px-3.5 lg:px-0 lg:py-0 transition-[background-color,border-color,box-shadow] duration-250',
            scrolled
              ? 'border border-white/18 bg-[var(--header-scrolled-bg)] shadow-[0_14px_34px_-12px_rgba(6,24,29,0.5)] backdrop-blur-xl'
              : 'border border-transparent bg-transparent'
          )}
        >
          {/* Scroll Progress Hairline when scrolled */}
          {scrolled && (
            <motion.div
              style={{ scaleX }}
              aria-hidden="true"
              className="k3-scroll-hairline pointer-events-none absolute inset-x-8 bottom-0 h-[1.5px] origin-left rounded-full bg-gradient-to-r from-[var(--hood-highlight)]/75 via-white/85 to-[var(--hood-highlight-strong)]/75 opacity-85"
            />
          )}

          {/* Left: Hamburger (mobile) + White Circular Emblem Lockup */}
          <div className="flex items-center gap-2.5 min-w-0 lg:hidden">
            <button
              type="button"
              onClick={() => {
                setAlertsOpen(false);
                setAccountOpen(false);
                setOpenDomainMenu(null);
                setMobileMenuOpen(true);
              }}
              aria-label="Buka menu navigasi"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/22 bg-white/12 text-white backdrop-blur-md lg:hidden active:scale-95 transition-transform cursor-pointer"
            >
              <Menu className="h-[18px] w-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => {
                setOpenDomainMenu(null);
                onSelectModule('dashboard');
              }}
              className="group flex items-center gap-2.5 text-left cursor-pointer min-w-0 lg:hidden"
            >
              <span className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full bg-white shadow-[0_6px_16px_-4px_rgba(7,26,31,0.35)] transition-transform duration-200 group-hover:scale-105">
                <K3Logo className="h-6 w-6 sm:h-7 sm:w-7" />
              </span>
              <div className="hidden min-w-0 min-[440px]:block">
                <div className="font-display text-[15px] sm:text-[17px] font-bold tracking-tight text-white truncate leading-none">
                  K3Tools
                </div>
                <div className="mt-0.5 font-mono text-[8.5px] sm:text-[9px] uppercase tracking-[0.18em] text-white/75 truncate">
                  Universal HSE OS
                </div>
              </div>
            </button>
          </div>

          {/* Center: 5-Domain Floating Frosted Glass Capsule Navigation (Desktop lg+) */}
          <nav
            aria-label="Navigasi Domain Utama"
            className="hidden" aria-hidden="true" data-legacy-domain-capsule="hidden"
          >
            {TOP_DOMAIN_NAV.map((domain) => {
              const Icon = domain.icon;
              const isActive = activeDomain.id === domain.id;
              const isOpen = openDomainMenu === domain.id;
              const badge = domainBadgeCount(domain.id);
              const domainModules = NAV_MODULES.filter((m) =>
                domain.slugs.includes(m.slug)
              );

              return (
                <div key={domain.id} className="relative">
                  <button
                    type="button"
                    aria-expanded={domain.id !== 'beranda' ? isOpen : undefined}
                    onClick={() => {
                      setAlertsOpen(false);
                      setAccountOpen(false);
                      if (domain.id === 'beranda') {
                        setOpenDomainMenu(null);
                        onSelectModule('dashboard');
                      } else {
                        setOpenDomainMenu((prev) =>
                          prev === domain.id ? null : domain.id
                        );
                      }
                    }}
                    className={cn(
                      'relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
                      isActive
                        ? 'text-[var(--pill-active-ink)] font-semibold'
                        : 'text-white/85 hover:text-white'
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="velora-top-pill"
                        transition={{ type: 'spring', duration: 0.36, bounce: 0.12 }}
                        className="absolute inset-0 rounded-full bg-white shadow-[0_4px_14px_-4px_rgba(7,26,31,0.3)]"
                      />
                    )}
                    <Icon
                      className={cn(
                        'relative z-10 h-3.5 w-3.5',
                        isActive ? 'text-[var(--accent)]' : 'text-white/80'
                      )}
                    />
                    <span className="relative z-10">{domain.label}</span>
                    {badge > 0 && (
                      <span
                        className={cn(
                          'relative z-10 rounded-full px-1.5 py-0.2 font-mono text-[9.5px] font-bold',
                          isActive
                            ? 'bg-rose-500/15 text-rose-700'
                            : 'bg-rose-500 text-white'
                        )}
                      >
                        {badge}
                      </span>
                    )}
                    {domain.id !== 'beranda' && (
                      <ChevronDown
                        className={cn(
                          'relative z-10 h-3 w-3 transition-transform duration-150 opacity-75',
                          isOpen && 'rotate-180'
                        )}
                      />
                    )}
                  </button>

                  {/* Sub-Module Popover Menu for Domain */}
                  <AnimatePresence>
                    {isOpen && domain.id !== 'beranda' && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.97 }}
                        transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
                        className="absolute left-1/2 top-[calc(100%+0.65rem)] z-50 w-64 -translate-x-1/2 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/96 p-2 shadow-[var(--shadow-elevated)] backdrop-blur-xl"
                      >
                        <div className="mb-1 flex items-center justify-between px-2.5 py-1">
                          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                            Modul {domain.label}
                          </span>
                          <span className="font-mono text-[10px] text-[var(--accent)]">
                            {domainModules.length} fitur
                          </span>
                        </div>
                        <div className="space-y-0.5">
                          {domainModules.map((m) => {
                            const MIcon = m.icon;
                            const curr = activeModule === m.slug;
                            return (
                              <button
                                key={m.slug}
                                type="button"
                                onClick={() => {
                                  onSelectModule(m.slug);
                                  setOpenDomainMenu(null);
                                }}
                                className={cn(
                                  'flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs transition-colors cursor-pointer',
                                  curr
                                    ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                                )}
                              >
                                <MIcon className="h-3.5 w-3.5 shrink-0" />
                                <span className="flex-1 truncate">{m.label}</span>
                                <span className="font-mono text-[10px] opacity-60">
                                  {m.code}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </nav>

          {/* Strip konteks melayang kiri (desktop): breadcrumb modul,
              jam WIB, chip status nyata — mengisi ruang kosong header */}
          <ContextStrip activeModule={activeModule} onSelectModule={onSelectModule} scrolled={scrolled} />

          {/* Right Cluster: Frosted Search + Alerts + Emergency + Theme + Avatar */}
          <div className="k3-header-utils flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              title="Pencarian Cepat & Lompat Modul (⌘K / /)"
              aria-label="Pencarian cepat modul"
              className="hidden md:flex h-10 items-center gap-2.5 rounded-full border border-white/18 bg-white/10 pl-3.5 pr-2.5 text-xs text-white/85 backdrop-blur-md transition-colors hover:bg-white/18 hover:text-white cursor-pointer"
            >
              <Search className="h-3.5 w-3.5 shrink-0 text-white/80" />
              <span className="hidden xl:inline whitespace-nowrap">Cari modul &amp; temuan</span>
              <kbd className="shrink-0 rounded-full bg-white/14 px-2 py-0.5 font-mono text-[10px] text-white/95">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setQuickCaptureOpen(true)}
              title="Lapor Temuan Cepat (N)"
              aria-label="Lapor Temuan Cepat"
              className="flex md:hidden h-9 w-9 items-center justify-center rounded-full bg-white text-[#102a30] shadow-sm active:scale-95 transition-transform cursor-pointer"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setOpenDomainMenu(null);
                  setAccountOpen(false);
                  setAlertsOpen((v) => !v);
                }}
                aria-expanded={alertsOpen}
                aria-label="Pusat Peringatan Shift"
                title={`Pusat Peringatan Shift (${shiftAlerts.length})`}
                className={cn(
                  'relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border backdrop-blur-md transition-colors cursor-pointer active:scale-95',
                  alertsOpen
                    ? 'border-white/40 bg-white/25 text-white'
                    : 'border-white/18 bg-white/10 text-white hover:bg-white/18'
                )}
              >
                <Bell className="h-4 w-4" />
                {shiftAlerts.length > 0 && (
                  <span
                    className={cn(
                      'absolute -right-0.5 -top-0.5 flex min-w-[17px] h-[17px] items-center justify-center rounded-full px-1 font-mono text-[9px] font-bold shadow-sm',
                      shiftAlerts.some((a) => a.tone === 'danger')
                        ? 'bg-rose-500 text-white'
                        : 'bg-amber-400 text-[#102a30]'
                    )}
                  >
                    {shiftAlerts.length}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {alertsOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
                    className="fixed inset-x-3 top-[72px] z-50 sm:inset-x-auto sm:absolute sm:right-0 sm:top-[calc(100%+0.6rem)] sm:w-[360px] rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3.5 shadow-[var(--shadow-elevated)] text-[var(--text-primary)]"
                  >
                    <div className="mb-2.5 flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                      <div>
                        <div className="font-display text-sm font-bold">
                          Pusat Peringatan Shift
                        </div>
                        <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                          {shiftLabel} · {clockText}
                        </div>
                      </div>
                      <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent)]">
                        K3 {k3Readiness}%
                      </span>
                    </div>

                    {shiftAlerts.length === 0 ? (
                      <div className="flex flex-col items-center gap-2 py-6 text-center">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--status-ok)]/30 bg-[var(--status-ok-bg)] text-[var(--status-ok)]">
                          <ShieldCheck className="h-5 w-5" />
                        </span>
                        <div className="text-xs font-semibold">Semua Kendali Shift Normal</div>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Tidak ada temuan lewat tenggat atau APAR kedaluwarsa.
                        </p>
                      </div>
                    ) : (
                      <div className="k3-scroll-contain max-h-[54vh] space-y-1.5 overflow-y-auto pr-0.5">
                        {shiftAlerts.map((al) => (
                          <button
                            key={al.id}
                            type="button"
                            onClick={() => {
                              onSelectModule(al.target);
                              setAlertsOpen(false);
                            }}
                            className="group flex w-full items-start gap-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/60 p-2.5 text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                          >
                            <span
                              className={cn(
                                'mt-1.5 h-2 w-2 shrink-0 rounded-full',
                                al.tone === 'danger'
                                  ? 'bg-[var(--status-danger)] k3-breathe'
                                  : 'bg-[var(--status-warn)]'
                              )}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-semibold truncate">{al.title}</div>
                              <div className="mt-0.5 text-[11px] text-[var(--text-muted)] leading-snug">
                                {al.detail}
                              </div>
                            </div>
                            <ChevronRight className="mt-1 h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
                          </button>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={() => setEmergencyOpen(true)}
              className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-rose-300/35 bg-rose-500/20 text-white backdrop-blur-md transition-colors hover:bg-rose-500/35 active:scale-95 cursor-pointer"
              title="Panduan Tanggap Darurat & P3K (E)"
              aria-label="Panduan Tanggap Darurat & P3K"
            >
              <LifeBuoy className="h-4 w-4" />
            </button>

            <PaletteSwitcher variant="pill" />

            <AnimatedThemeToggler
              theme={theme}
              onToggleTheme={toggleTheme}
              className="!h-9 !w-9 sm:!h-10 sm:!w-10 !rounded-full !border-white/18 !bg-white/10 !text-white hover:!bg-white/18 backdrop-blur-md"
            />

            {/* User Avatar & Account Controls Popover */}
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => {
                  setOpenDomainMenu(null);
                  setAlertsOpen(false);
                  setAccountOpen((v) => !v);
                }}
                aria-expanded={accountOpen}
                aria-label="Akun & Pengaturan Cepat"
                className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white/40 bg-white font-display text-xs font-bold text-[var(--pill-active-ink)] shadow-sm transition-transform hover:scale-105 active:scale-95 cursor-pointer"
              >
                {initials}
              </button>

              <AnimatePresence>
                {accountOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
                    className="absolute right-0 top-[calc(100%+0.6rem)] z-50 w-72 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3.5 shadow-[var(--shadow-elevated)] text-[var(--text-primary)] space-y-3"
                  >
                    <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] pb-2.5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent)] font-display text-xs font-bold text-[var(--accent-fg)] shrink-0">
                        {initials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-bold">{user?.name}</div>
                        <div className="truncate font-mono text-[10px] text-[var(--text-muted)]">
                          {user?.email}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => void forceCloudSync()}
                      className={cn(
                        'flex w-full items-center gap-2 rounded-xl border px-2.5 py-2 text-xs font-medium cursor-pointer transition-colors',
                        syncInfo.cls
                      )}
                    >
                      <SyncIcon
                        className={cn(
                          'h-3.5 w-3.5 shrink-0',
                          syncState === 'antre' && 'animate-spin'
                        )}
                      />
                      <span className="flex-1 text-left truncate">{syncInfo.label}</span>
                      <span className="font-mono text-[9.5px] opacity-75">Sync</span>
                    </button>

                    <div className="grid grid-cols-2 gap-1.5 text-xs">
                      <button
                        type="button"
                        onClick={toggleOutdoor}
                        className={cn(
                          'flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 font-medium cursor-pointer transition-colors',
                          outdoor
                            ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                            : 'border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                        )}
                      >
                        <Contrast className="h-3.5 w-3.5" />
                        <span>Kontras</span>
                      </button>
                      <button
                        type="button"
                        onClick={toggleDensity}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2.5 py-2 font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <Rows3 className="h-3.5 w-3.5" />
                        <span>{density === 'compact' ? 'Padat' : 'Lega'}</span>
                      </button>
                    </div>

                    <PaletteSwitcher variant="card" />

                    <div className="space-y-1 border-t border-[var(--border-subtle)] pt-2 text-xs">
                      {onOpenHandover && (
                        <button
                          type="button"
                          onClick={() => {
                            setAccountOpen(false);
                            onOpenHandover();
                          }}
                          className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          <UserCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
                          <span>Serah Terima Shift (H)</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setAccountOpen(false);
                          setShortcutsOpen(true);
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <Keyboard className="h-3.5 w-3.5 text-[var(--accent)]" />
                        <span>Pintasan Keyboard (?)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void signOut()}
                        className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[var(--status-danger)] hover:bg-[var(--status-danger-bg)] cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Keluar Sesi</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Sub-Module Translucent Pill Ribbon on Non-Dashboard Pages (Desktop lg+) */}
        {false && subModules.length > 0 && (
          <div className="pointer-events-auto relative z-0 mx-auto mt-2 hidden max-w-[1400px] justify-center lg:flex">
            <div className="k3-touch-pan-x inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-white/16 bg-white/10 p-1 backdrop-blur-md">
              {subModules.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.slug;
                return (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => onSelectModule(item.slug)}
                    className={cn(
                      'relative inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-medium transition-colors cursor-pointer whitespace-nowrap',
                      active
                        ? 'text-[var(--pill-active-ink)] font-semibold'
                        : 'text-white/85 hover:text-white'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="velora-sub-pill"
                        transition={{ type: 'spring', duration: 0.34, bounce: 0.1 }}
                        className="absolute inset-0 rounded-full bg-white shadow-sm"
                      />
                    )}
                    <Icon
                      className={cn(
                        'relative z-10 h-3 w-3',
                        active ? 'text-[var(--accent)]' : 'text-white/80'
                      )}
                    />
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Main Content */}
      <main
        id="k3-main"
        tabIndex={-1}
        className={cn(
          'mx-auto w-full min-w-0 max-w-[1400px] flex-1',
          density === 'compact'
            ? 'px-3.5 pt-2 pb-[calc(6.25rem+env(safe-area-inset-bottom,0px))] sm:px-6 md:pb-16 lg:px-8'
            : 'px-3.5 pt-3 pb-[calc(6.25rem+env(safe-area-inset-bottom,0px))] sm:px-6 md:pb-20 lg:px-8 lg:pt-4'
        )}
      >
        {/* Mobile Active Module Chip Strip when outside Dashboard */}
        {activeModule !== 'dashboard' && activeNav && (
          <div className="mb-2 flex items-center gap-2 lg:hidden">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/12 px-2.5 py-1 font-mono text-[10.5px] text-white backdrop-blur-sm">
              <span>{activeNav.code}</span>
              <span>·</span>
              <span className="font-sans font-semibold">{activeNav.label}</span>
            </span>
          </div>
        )}
        {children}
      </main>

      </div>

      {/* Floating Island Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi Cepat Mobile"
        className="no-print fixed left-[max(0.75rem,env(safe-area-inset-left,0px))] right-[max(0.75rem,env(safe-area-inset-right,0px))] bottom-[max(0.65rem,env(safe-area-inset-bottom,0px))] z-30 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)]/95 backdrop-blur-xl shadow-[var(--shadow-elevated)] k3-dock-in md:hidden"
      >
        <div className="grid grid-cols-5 h-[62px] px-1.5 py-1.5 gap-0.5">
          {(
            [
              { slug: 'dashboard', label: 'Beranda', icon: LayoutDashboard },
              { slug: 'harian', label: 'Harian', icon: ListChecks },
              { slug: 'temuan', label: 'Temuan', icon: AlertTriangle, badge: openFindingsCount },
              { slug: 'tbm', label: 'TBM', icon: Megaphone },
              { label: 'Menu', icon: Menu, isMenu: true },
            ] as Array<{
              slug?: ModuleSlug;
              label: string;
              icon: typeof LayoutDashboard;
              badge?: number;
              isMenu?: boolean;
            }>
          ).map((tab) => {
            const Icon = tab.icon;
            const active = tab.isMenu
              ? mobileMenuOpen
              : Boolean(tab.slug && activeModule === tab.slug && !mobileMenuOpen);
            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => {
                  if (tab.isMenu) {
                    setMobileMenuOpen(true);
                  } else if (tab.slug) {
                    onSelectModule(tab.slug);
                    setMobileMenuOpen(false);
                  }
                }}
                className={cn(
                  'relative flex flex-col items-center justify-center gap-0.5 rounded-2xl min-h-[48px] px-1 text-[10px] font-medium transition-colors active:scale-[0.96] cursor-pointer',
                  active ? 'text-[var(--accent)] font-semibold' : 'text-[var(--text-muted)]'
                )}
              >
                {active && tab.slug !== 'temuan' && (
                  <motion.span
                    layoutId="k3-mobile-nav-capsule"
                    transition={{ type: 'spring', duration: 0.4, bounce: 0 }}
                    className="absolute inset-0 rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)]"
                  />
                )}
                <motion.div
                  animate={active ? { y: -1, scale: 1.06 } : { y: 0, scale: 1 }}
                  transition={{ type: 'spring', duration: 0.3, bounce: 0 }}
                  className={cn(
                    'relative z-10',
                    tab.slug === 'temuan' &&
                      'flex h-10 w-10 -translate-y-2.5 items-center justify-center rounded-full border border-[var(--border-default)] bg-[image:var(--btn-grad)] text-[var(--accent-fg)] shadow-[var(--glow-accent)]'
                  )}
                >
                  <Icon className="h-[18px] w-[18px]" />
                  {tab.badge !== undefined && tab.badge > 0 && (
                    <span className="absolute -right-2.5 -top-1.5 flex min-w-[16px] h-4 items-center justify-center rounded-full bg-rose-600 px-1 font-mono text-[9px] font-bold text-white shadow-sm">
                      {tab.badge > 99 ? '99+' : tab.badge}
                    </span>
                  )}
                </motion.div>
                <span className="relative z-10 truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <EmergencyDrawer
        open={emergencyOpen}
        onClose={() => setEmergencyOpen(false)}
      />

      <QuickCaptureDrawer
        open={quickCaptureOpen}
        onClose={() => setQuickCaptureOpen(false)}
        onCreated={() => onSelectModule('temuan')}
      />

      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        onSelectModule={onSelectModule}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onQuickCapture={() => setQuickCaptureOpen(true)}
        onOpenHandover={onOpenHandover}
      />

      {shortcutsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4"
          onClick={() => setShortcutsOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Pintasan keyboard"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
            className="w-full max-w-md rounded-[24px] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-base font-semibold">Pintasan Keyboard</h2>
              <button
                type="button"
                onClick={() => setShortcutsOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-default)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="divide-y divide-[var(--border-default)] text-xs">
              {[
                { keys: 'Ctrl + K / /', desc: 'Buka pencarian & lompat modul' },
                { keys: 'N', desc: 'Lapor temuan cepat dari modul mana pun' },
                { keys: 'H', desc: 'Buka Serah Terima Shift & Salin WA' },
                { keys: 'E', desc: 'Buka panduan Tanggap Darurat & P3K' },
                { keys: 'T', desc: 'Ganti tema Terang / Gelap' },
                { keys: '?', desc: 'Tampilkan daftar pintasan ini' },
                { keys: 'Esc', desc: 'Tutup dialog, drawer, atau menu' },
              ].map((row) => (
                <div key={row.keys} className="flex items-center justify-between py-2.5">
                  <span className="text-[var(--text-secondary)]">{row.desc}</span>
                  <kbd className="rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-primary)]">
                    {row.keys}
                  </kbd>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
