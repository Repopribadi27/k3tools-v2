'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
} from 'motion/react';
import {
  Activity,
  AlertTriangle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Cloud,
  CloudOff,
  FileKey2,
  HardDrive,
  Keyboard,
  LayoutDashboard,
  LifeBuoy,
  ListChecks,
  LogOut,
  Megaphone,
  Menu,
  RefreshCw,
  Rows3,
  Search,
  X,
} from 'lucide-react';
import { ClipboardCheck, FileBarChart2, Gauge, ShieldCheck } from 'lucide-react';
import { computeK3Score, todayIso } from '@/lib/hse/calculations';
import { NAV_GROUPS, NAV_MODULES } from '@/lib/hse/navigation';
import { useHse } from '@/lib/store/hse-store';
import { cn } from '@/lib/utils';
import { K3Logo } from '@/components/ui/primitives';
import { AnimatedThemeToggler } from '@/components/ui/animated-theme-toggler';
import { Dock, DockIcon } from '@/components/ui/dock';
import { CommandPalette } from '@/components/shell/command-palette';
import { EmergencyDrawer } from '@/components/shell/emergency-drawer';
import type { ModuleSlug } from '@/types/hse';

interface AppShellProps {
  activeModule: ModuleSlug;
  onSelectModule: (slug: ModuleSlug) => void;
  children: React.ReactNode;
}

const DOCK_ACTIONS: Array<{
  slug?: ModuleSlug;
  label: string;
  icon: typeof ListChecks;
  action?: 'palette' | 'emergency';
}> = [
  { slug: 'harian', label: 'Inspeksi Harian', icon: ListChecks },
  { slug: 'temuan', label: 'Temuan & Kanban', icon: AlertTriangle },
  { slug: 'tbm', label: 'Toolbox Meeting', icon: Megaphone },
  { slug: 'izin', label: 'Izin Kerja (PTW)', icon: FileKey2 },
  { label: 'Darurat & P3K', icon: LifeBuoy, action: 'emergency' },
  { label: 'Cari Cepat (⌘K)', icon: Search, action: 'palette' },
];

const GROUP_ICONS: Record<string, typeof Gauge> = {
  Utama: Gauge,
  Operasional: ClipboardCheck,
  'Sarana & Kepatuhan': ShieldCheck,
  'Laporan & Sistem': FileBarChart2,
};


export function AppShell({
  activeModule,
  onSelectModule,
  children,
}: AppShellProps) {
  const {
    user,
    db,
    syncState,
    lastSavedAt,
    theme,
    density,
    toggleTheme,
    toggleDensity,
    signOut,
    forceCloudSync,
  } = useHse();

  const [railCollapsed, setRailCollapsed] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moduleSwitcherOpen, setModuleSwitcherOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [dockVisible, setDockVisible] = useState(true);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [clockText, setClockText] = useState('--:--:--');
  const [dateText, setDateText] = useState('');
  const [shiftLabel, setShiftLabel] = useState('Shift Aktif');

  const { scrollY, scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 30,
    restDelta: 0.001,
  });

  useMotionValueEvent(scrollY, 'change', (latest) => {
    setScrolled(latest > 14);
  });

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const h = now.getHours();
      setShiftLabel(
        h >= 6 && h < 14
          ? 'Shift Pagi'
          : h >= 14 && h < 22
            ? 'Shift Siang'
            : 'Shift Malam'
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
      setDateText(
        now.toLocaleDateString('id-ID', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })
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
        setModuleSwitcherOpen(false);
        setShortcutsOpen(false);
        return;
      }
      if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '/') {
        e.preventDefault();
        setPaletteOpen(true);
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
  }, [toggleTheme]);

  const activeNav = NAV_MODULES.find((m) => m.slug === activeModule);
  const openFindingsCount = db.findings.filter((f) => f.status !== 'Close').length;
  const shellMonthPrefix = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
  const inspThisMonthCount = db.inspections.filter((i) => (i.date || '').startsWith(shellMonthPrefix)).length;
  const incidentsThisYearCount = db.incidents.filter((i) => (i.date || '').startsWith(String(new Date().getFullYear()))).length;
  const today = todayIso();
  const overdueFindingsCount = db.findings.filter(
    (f) => f.status !== 'Close' && f.deadline && f.deadline < today
  ).length;
  const k3Readiness = useMemo(() => computeK3Score(db).score, [db]);
  const CORE_NAV_PILLS: Array<{
    slug: ModuleSlug;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { slug: 'dashboard', label: 'Beranda', icon: LayoutDashboard },
    { slug: 'harian', label: 'Harian', icon: ListChecks },
    { slug: 'temuan', label: 'Temuan', icon: AlertTriangle, badge: openFindingsCount },
    { slug: 'tbm', label: 'TBM', icon: Megaphone },
    { slug: 'izin', label: 'PTW', icon: FileKey2 },
  ];
  const initials = (user?.name || 'HSE')
    .split(' ')
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

  // Grup berisi modul aktif selalu terbuka — sidebar tidak pernah tampil kosong.
  useEffect(() => {
    const activeGroup = NAV_MODULES.find((m) => m.slug === activeModule)?.group;
    if (!activeGroup) return;
    setCollapsedGroups((prev) =>
      prev[activeGroup] ? { ...prev, [activeGroup]: false } : prev
    );
  }, [activeModule]);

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

  const renderSidebarContent = (isMobile = false) => {
    const compact = !isMobile && railCollapsed;
    return (
      <div className="flex h-full flex-col">
        <div
          className={cn(
            'p-2.5 pb-1',
            isMobile && 'pt-[calc(0.625rem+env(safe-area-inset-top,0px))]'
          )}
        >
          <div
            className={cn(
              'k3-hero relative overflow-hidden flex items-center gap-3 rounded-2xl border border-[var(--border-default)] bg-[image:var(--hero-grad)] px-3.5 py-3 text-[var(--hero-fg)] shadow-[var(--shadow-card)]',
              compact && 'justify-center px-2'
            )}
          >
            <span aria-hidden="true" className="k3-hazard-dash absolute inset-x-0 top-0 h-1" />
            <K3Logo className="h-10 w-10 shrink-0" />
            {!compact && (
              <div className="min-w-0 flex-1">
                <div className="font-display text-[17px] font-bold tracking-tight text-[var(--hero-fg)] truncate">
                  K3<span className="text-[var(--accent)]">Tools</span>
                </div>
                <div className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-[var(--hero-dim)] truncate">
                  HSE Telemetry v2
                </div>
              </div>
            )}
            {isMobile && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Tutup menu"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--hero-dim)] text-[var(--hero-dim)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--hero-fg)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <nav
          className="k3-scroll-contain flex-1 overflow-y-auto px-2.5 py-3 space-y-4"
          aria-label="Navigasi Modul K3"
        >
          {NAV_GROUPS.map((group) => {
            const items = NAV_MODULES.filter((m) => m.group === group);
            const GroupIcon = GROUP_ICONS[group];
            return (
              <div key={group}>
                {!compact && (
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsedGroups((prev) => ({
                        ...prev,
                        [group]: !prev[group],
                      }))
                    }
                    aria-expanded={!collapsedGroups[group]}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <span
                      className={cn(
                        'flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors',
                        items.some((i) => i.slug === activeModule)
                          ? 'k3-sheen border-[var(--accent-border)] bg-[var(--accent)] text-[var(--accent-fg)]'
                          : 'border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--accent)]'
                      )}
                    >
                      {GroupIcon ? <GroupIcon className="h-3.5 w-3.5" /> : null}
                    </span>
                    <span className="flex-1 text-left">{group}</span>
                    <span className="rounded-full bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold normal-case tracking-normal text-[var(--text-muted)]">
                      {items.length}
                    </span>
                    <ChevronDown
                      className={cn(
                        'h-3.5 w-3.5 shrink-0 transition-transform duration-200',
                        collapsedGroups[group] && '-rotate-90'
                      )}
                    />
                  </button>
                )}
                <AnimatePresence initial={false}>
                  {(compact || !collapsedGroups[group]) && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                      className="overflow-hidden"
                    >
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
                        title={compact ? item.label : undefined}
                        className={cn(
                          'group relative flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium transition-[color,background-color,transform] duration-150 hover:translate-x-[2px] cursor-pointer min-h-[38px]',
                          compact && 'justify-center px-0',
                          active
                            ? 'text-[var(--text-primary)] font-semibold'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                        )}
                      >
                        {active && (
                          <motion.span
                            layoutId={isMobile ? 'k3-nav-mobile' : 'k3-nav-desktop'}
                            transition={{ type: 'spring', duration: 0.4, bounce: 0 }}
                            className="absolute inset-0 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)]"
                          />
                        )}
                        <span
                          className={cn(
                            'relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors duration-150',
                            active
                              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                              : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]'
                          )}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        {!compact && (
                          <>
                            <span className="relative z-10 flex-1 truncate text-left">
                              {item.label}
                            </span>
                            {item.slug === 'temuan' && openFindingsCount > 0 && (
                              <span className="relative z-10 rounded-full bg-[var(--status-danger-bg)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--status-danger)]">
                                {openFindingsCount}
                              </span>
                            )}
                          </>
                        )}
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

        <div
          className={cn(
            'border-t border-[var(--border-default)] p-2.5 space-y-2',
            isMobile && 'pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]'
          )}
        >
          {isMobile && (
            <button
              type="button"
              onClick={() => void forceCloudSync()}
              className={cn(
                'w-full rounded-xl border p-3 text-left transition-colors cursor-pointer active:scale-[0.98]',
                syncInfo.cls
              )}
            >
              <span className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-current">
                  <SyncIcon
                    className={cn(
                      'h-4 w-4',
                      syncState === 'antre' && 'animate-spin'
                    )}
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-[12.5px] font-bold leading-tight">
                    {user?.cloud ? 'Auto Sync Supabase' : 'Penyimpanan Lokal'}
                    {syncState === 'sinkron' && (
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--status-ok)] opacity-70" />
                        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[var(--status-ok)]" />
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] opacity-80">
                    {syncInfo.label}
                    {lastSavedAt
                      ? ` • ${new Date(lastSavedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`
                      : ''}
                  </span>
                </span>
                <span className="shrink-0 font-mono text-[9px] uppercase tracking-wider opacity-60">
                  Ketuk
                </span>
              </span>
            </button>
          )}
          {!isMobile && (
            <button
              type="button"
              onClick={() => setRailCollapsed((c) => !c)}
              className={cn(
                'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] transition-colors cursor-pointer',
                compact && 'justify-center px-0'
              )}
              title={compact ? 'Bentangkan sidebar' : 'Lipat sidebar'}
            >
              {compact ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <>
                  <ChevronLeft className="h-4 w-4" />
                  <span>Lipat Navigasi</span>
                </>
              )}
            </button>
          )}

          {!compact && (
            <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/60 p-3">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                  Ringkasan Langsung
                </span>
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent)] opacity-70" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <div
                    className={cn(
                      'font-display text-lg font-bold tabular-nums',
                      openFindingsCount > 0
                        ? 'text-[var(--status-danger)]'
                        : 'text-[var(--text-primary)]'
                    )}
                  >
                    {openFindingsCount}
                  </div>
                  <div className="mt-0.5 text-[9.5px] font-medium uppercase tracking-wide text-[var(--text-muted)]">
                    Temuan
                  </div>
                </div>
                <div>
                  <div className="font-display text-lg font-bold text-[var(--text-primary)] tabular-nums">
                    {inspThisMonthCount}
                  </div>
                  <div className="mt-0.5 text-[9.5px] font-medium uppercase tracking-wide text-[var(--text-muted)]">
                    Inspeksi
                  </div>
                </div>
                <div>
                  <div
                    className={cn(
                      'font-display text-lg font-bold tabular-nums',
                      incidentsThisYearCount > 0
                        ? 'text-[var(--status-warn)]'
                        : 'text-[var(--text-primary)]'
                    )}
                  >
                    {incidentsThisYearCount}
                  </div>
                  <div className="mt-0.5 text-[9.5px] font-medium uppercase tracking-wide text-[var(--text-muted)]">
                    Insiden
                  </div>
                </div>
              </div>
            </div>
          )}

          <div
            className={cn(
              'flex items-center gap-2.5 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)]/50 p-2.5 shadow-[var(--shadow-card)]',
              compact && 'justify-center p-2'
            )}
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent)] border border-transparent font-display text-xs font-bold text-[var(--accent-fg)] shadow-[var(--glow-accent)] shrink-0">
              {initials}
            </div>
            {!compact && (
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
                  {user?.name}
                </div>
                <div className="truncate font-mono text-[10px] text-[var(--text-muted)]">
                  {user?.email}
                </div>
              </div>
            )}
            {!compact && (
              <button
                type="button"
                onClick={() => void signOut()}
                title="Keluar"
                aria-label="Keluar dari sesi"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--status-danger)] transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      className={cn(
        'min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-primary)] flex',
        density === 'compact' && 'k3-density-compact'
      )}
    >
      <a
        href="#k3-main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-[var(--accent)] focus:px-3.5 focus:py-2 focus:text-[13px] focus:font-semibold focus:text-[var(--accent-fg)]"
      >
        Lewati ke konten utama
      </a>

      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'no-print hidden lg:flex flex-col sticky top-0 h-screen shrink-0 border-r border-[var(--border-default)] bg-[var(--bg-surface)] transition-[width] duration-200 ease-out z-30',
          railCollapsed ? 'w-[72px]' : 'w-[252px]'
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="no-print fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.26, ease: [0.32, 0.72, 0, 1] }}
              className="relative z-10 w-[min(86vw,310px)] h-dvh bg-[var(--bg-surface)] border-r border-[var(--border-default)] shadow-2xl"
            >
              {renderSidebarContent(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Backdrop for Navbar Module Switcher */}
      {moduleSwitcherOpen && (
        <div
          className="no-print fixed inset-0 z-20"
          onClick={() => setModuleSwitcherOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
      {/* Top Command Floating Capsule Navbar */}
      <div className="no-print sticky top-0 z-30 px-2.5 sm:px-5 lg:px-7 pt-[calc(0.5rem+env(safe-area-inset-top,0px))] pb-1 pointer-events-none">
        <header
          className={cn(
            'pointer-events-auto relative mx-auto flex max-w-[1380px] min-h-[54px] items-center justify-between gap-2 rounded-2xl border px-2.5 sm:px-3.5 transition-[background-color,border-color,box-shadow] duration-300',
            scrolled
              ? 'border-[var(--border-strong)] shadow-[var(--shadow-elevated)]'
              : 'border-[var(--border-default)] shadow-[var(--shadow-card)]'
          )}
        >
          {/* Isolated glass background so fixed overlays aren't trapped */}
          <span
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-0 -z-10 rounded-2xl transition-colors duration-300',
              scrolled ? 'bg-[var(--bg-surface)]' : 'bg-[var(--bg-surface)]'
            )}
          />
          {/* Subtle top specular reflection line */}
          <span
            aria-hidden="true"
            className="hidden"
          />

          {/* Scroll velocity progress hairline docked along navbar bottom */}
          <motion.div
            style={{ scaleX }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 bottom-0 h-[2px] origin-left rounded-full bg-gradient-to-r from-[var(--accent)] via-[var(--accent-border)] to-[var(--accent)] opacity-85"
          />

          {/* Left Cluster: Mobile Menu + Animated Module Switcher + Live Health Pulse */}
          <div className="flex flex-1 items-center gap-1.5 sm:gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/80 text-[var(--text-primary)] lg:hidden active:scale-95 transition-transform"
            >
              <Menu className="h-[18px] w-[18px]" />
            </button>

            <div className="relative min-w-0 max-w-[180px] sm:max-w-[220px] xl:max-w-[195px] 2xl:max-w-[240px]">
              <button
                type="button"
                onClick={() => setModuleSwitcherOpen((v) => !v)}
                aria-expanded={moduleSwitcherOpen}
                aria-label="Pilih modul cepat"
                className="group flex w-full items-center gap-1.5 sm:gap-2 rounded-xl border border-transparent hover:border-[var(--border-default)] hover:bg-[var(--bg-elevated)]/70 px-2 py-1.5 transition-colors cursor-pointer min-w-0 overflow-hidden"
              >
                <span className="hidden sm:inline-flex items-center rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--accent)] shrink-0">
                  {activeNav?.code || '01'}
                </span>
                <div className="min-w-0 flex-1 overflow-hidden text-left">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={activeModule}
                      initial={{ opacity: 0, y: 7 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -7 }}
                      transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
                      className="block font-display text-sm font-semibold text-[var(--text-primary)] truncate"
                    >
                      {activeNav?.label || 'Dashboard'}
                    </motion.span>
                  </AnimatePresence>
                </div>
                <ChevronDown
                  className={cn(
                    'h-3.5 w-3.5 text-[var(--text-muted)] transition-transform duration-200 shrink-0 hidden sm:block',
                    moduleSwitcherOpen && 'rotate-180 text-[var(--accent)]'
                  )}
                />
              </button>

              {/* Dynamic Quick Module Switcher Dropdown */}
              <AnimatePresence>
                {moduleSwitcherOpen && (
                  <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.97 }}
                      transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
                      className="absolute left-0 top-[calc(100%+0.5rem)] z-50 w-[min(90vw,340px)] rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 p-3 shadow-[var(--shadow-elevated)] backdrop-blur-xl"
                    >
                      <div className="mb-2 flex items-center justify-between px-1">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                          Lompat Cepat ({NAV_MODULES.length} Modul)
                        </span>
                        <span className="font-mono text-[10px] text-[var(--accent)]">
                          {dateText}
                        </span>
                      </div>
                      <div className="k3-scroll-contain grid max-h-[54vh] grid-cols-1 gap-0.5 overflow-y-auto pr-1">
                        {NAV_MODULES.map((m) => {
                          const Icon = m.icon;
                          const isCurr = m.slug === activeModule;
                          return (
                            <button
                              key={m.slug}
                              type="button"
                              onClick={() => {
                                onSelectModule(m.slug);
                                setModuleSwitcherOpen(false);
                              }}
                              className={cn(
                                'flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs transition-colors cursor-pointer',
                                isCurr
                                  ? 'bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--text-primary)] font-semibold'
                                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                              )}
                            >
                              <Icon
                                className={cn(
                                  'h-3.5 w-3.5 shrink-0',
                                  isCurr ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                                )}
                              />
                              <span className="flex-1 truncate">{m.label}</span>
                              <span className="font-mono text-[10px] text-[var(--text-muted)]">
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

            {/* Live K3 Readiness Micro Badge */}
            <button
              type="button"
              onClick={() => onSelectModule('dashboard')}
              title={`Skor Kesiapan K3: ${k3Readiness}/100`}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 px-2.5 py-1 font-mono text-[10.5px] text-[var(--text-secondary)] hover:border-[var(--accent-border)] transition-colors cursor-pointer shrink-0"
            >
              <Activity
                className={cn(
                  'h-3 w-3',
                  k3Readiness >= 80
                    ? 'text-[var(--status-ok)]'
                    : k3Readiness >= 60
                      ? 'text-[var(--status-warn)]'
                      : 'text-[var(--status-danger)]'
                )}
              />
              <span className="tabular-nums font-semibold text-[var(--text-primary)]">
                K3 {k3Readiness}%
              </span>
            </button>

            {overdueFindingsCount > 0 && (
              <button
                type="button"
                onClick={() => onSelectModule('temuan')}
                title="Temuan lewat tenggat — klik untuk tindak lanjut"
                className="hidden md:inline-flex xl:hidden 2xl:inline-flex items-center gap-1.5 rounded-full border border-[var(--status-danger)]/35 bg-[var(--status-danger-bg)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--status-danger)] hover:brightness-110 transition-[filter] cursor-pointer shrink-0"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--status-danger)] animate-pulse" />
                <span>{overdueFindingsCount} Overdue</span>
              </button>
            )}
          </div>

          {/* Center Cluster: Spring-Gliding Operational Shortcuts (Desktop XL+) */}
          <nav
            aria-label="Akses Cepat Navbar"
            className="hidden xl:flex shrink-0 items-center gap-0.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 p-1"
          >
            {CORE_NAV_PILLS.map((item) => {
              const Icon = item.icon;
              const active = activeModule === item.slug;
              return (
                <button
                  key={item.slug}
                  type="button"
                  onClick={() => onSelectModule(item.slug)}
                  className={cn(
                    'relative inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
                    active
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="k3-top-nav-pill"
                      transition={{ type: 'spring', duration: 0.4, bounce: 0 }}
                      className="absolute inset-0 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)]"
                    />
                  )}
                  <Icon
                    className={cn(
                      'relative z-10 h-3.5 w-3.5',
                      active ? 'text-[var(--accent)]' : 'opacity-80'
                    )}
                  />
                  <span className="relative z-10">{item.label}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="relative z-10 animate-pulse rounded-full bg-[var(--status-danger-bg)] px-1.5 py-0.2 font-mono text-[10px] font-bold text-[var(--status-danger)]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Cluster: Omni-Search + Shift Clock + Darurat SOS + Utilities */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="hidden md:flex items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/75 px-2.5 py-1.5 text-xs text-[var(--text-muted)] hover:border-[var(--accent-border)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <Search className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span className="hidden 2xl:inline">Cari cepat...</span>
              <kbd className="rounded border border-[var(--border-default)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px]">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setEmergencyOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--status-danger)]/40 bg-[var(--status-danger-bg)] px-2.5 text-xs font-semibold text-[var(--status-danger)] hover:brightness-110 transition-[filter,transform] active:scale-[0.96] cursor-pointer"
              title="Panduan Tanggap Darurat & P3K (E)"
            >
              <span className="relative flex h-2 w-2 shrink-0 sm:hidden">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--status-danger)] opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--status-danger)]" />
              </span>
              <LifeBuoy className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              <span className="hidden sm:inline">Darurat</span>
            </button>

            <div className="hidden lg:flex items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 px-2.5 py-1.5 font-mono text-[11px] text-[var(--text-secondary)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--status-ok)] animate-pulse" />
              <span className="text-[var(--text-muted)]">
                {shiftLabel.replace('Shift ', '')}
              </span>
              <span className="text-[var(--border-strong)]">·</span>
              <span className="tabular-nums font-medium text-[var(--text-primary)]">
                {clockText.slice(0, 5)}
              </span>
              <span className="hidden 2xl:inline tabular-nums text-[var(--text-muted)]">
                {clockText.slice(5)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => void forceCloudSync()}
              className={cn(
                'hidden lg:inline-flex xl:hidden 2xl:inline-flex h-9 items-center gap-1.5 rounded-xl border px-2.5 font-mono text-[11px] transition-colors cursor-pointer active:scale-95',
                syncInfo.cls
              )}
              title="Status sinkronisasi data"
            >
              <SyncIcon
                className={cn(
                  'h-3.5 w-3.5',
                  syncState === 'antre' && 'animate-spin'
                )}
              />
              <span className="hidden 2xl:inline">{syncInfo.label}</span>
            </button>

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Pencarian global"
              className="flex h-9 w-9 md:hidden items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/80 text-[var(--text-secondary)] active:scale-95 transition-transform"
            >
              <Search className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={toggleDensity}
              title={
                density === 'compact' ? 'Beralih ke mode nyaman' : 'Beralih ke mode padat'
              }
              aria-label="Ubah kepadatan tampilan"
              className={cn(
                'hidden sm:flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/60 transition-colors cursor-pointer active:scale-95',
                density === 'compact'
                  ? 'border-[var(--accent-border)] text-[var(--accent)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              )}
            >
              <Rows3 className="h-4 w-4" />
            </button>

            <AnimatedThemeToggler theme={theme} onToggleTheme={toggleTheme} />

            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              title="Pintasan keyboard (?)"
              aria-label="Pintasan keyboard"
              className="hidden sm:flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/60 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer active:scale-95"
            >
              <Keyboard className="h-4 w-4" />
            </button>
          </div>
        </header>
      </div>

      {/* Main Content */}
      <main
        id="k3-main"
        tabIndex={-1}
        className={cn(
          'mx-auto w-full min-w-0 max-w-[1380px] flex-1 k3-dotgrid',
          density === 'compact'
            ? 'px-3.5 pt-3 pb-[calc(6.25rem+env(safe-area-inset-bottom,0px))] sm:px-6 md:pb-20 lg:px-7'
            : 'px-3.5 pt-4 pb-[calc(6.25rem+env(safe-area-inset-bottom,0px))] sm:px-6 md:pb-20 lg:px-8 lg:pt-5'
        )}
      >
        {children}
      </main>
    </div>

      {/* Floating Island Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi Cepat Mobile"
        className="no-print fixed inset-x-3 bottom-[max(0.65rem,env(safe-area-inset-bottom,0px))] z-30 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-[var(--shadow-elevated)] k3-dock-in md:hidden"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[var(--accent)]/50 to-transparent"
        />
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
                  active
                    ? 'text-[var(--accent)] font-semibold'
                    : 'text-[var(--text-muted)]'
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
                      'flex h-10 w-10 -translate-y-2.5 items-center justify-center rounded-full border border-[var(--border-default)] bg-[image:var(--btn-grad)] text-[var(--bg-canvas)] shadow-[var(--glow-accent)]'
                  )}
                >
                  <Icon className="h-[18px] w-[18px]" />
                  {tab.badge !== undefined && tab.badge > 0 && (
                    <span className="absolute -right-2.5 -top-1.5 flex min-w-[16px] h-4 items-center justify-center rounded-full bg-[var(--status-danger)] px-1 font-mono text-[9px] font-bold text-white shadow-sm">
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

      {/* Compact Non-Intrusive Bottom-Right Quick-Action Dock */}
      <div className="no-print fixed bottom-4 right-5 z-20 hidden md:flex items-end gap-2">
        <AnimatePresence>
          {dockVisible && (
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
            >
              <Dock iconSize={36} iconMagnification={48} iconDistance={110}>
                {DOCK_ACTIONS.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.slug ? activeModule === item.slug : false;
                  const isEmergency = item.action === 'emergency';
                  return (
                    <DockIcon
                      key={item.label}
                      onClick={() => {
                        if (item.action === 'palette') setPaletteOpen(true);
                        else if (item.action === 'emergency') setEmergencyOpen(true);
                        else if (item.slug) onSelectModule(item.slug);
                      }}
                      title={item.label}
                      aria-label={item.label}
                      className={cn(
                        'group border',
                        isEmergency
                          ? 'border-[var(--status-danger)]/35 bg-[var(--status-danger-bg)] text-[var(--status-danger)]'
                          : isActive
                            ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                            : 'border-transparent bg-[var(--bg-elevated)]/80 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                      )}
                    >
                      <Icon className="h-[17px] w-[17px]" />
                      {isActive && (
                        <span className="absolute -bottom-1 h-1 w-1 rounded-full bg-[var(--accent)]" />
                      )}
                      <span className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-primary)] opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100">
                        {item.label}
                      </span>
                    </DockIcon>
                  );
                })}
              </Dock>
            </motion.div>
          )}
        </AnimatePresence>

        <button
          type="button"
          onClick={() => setDockVisible((v) => !v)}
          title={dockVisible ? 'Sembunyikan Quick Dock' : 'Tampilkan Quick Dock'}
          aria-label={dockVisible ? 'Sembunyikan Quick Dock' : 'Tampilkan Quick Dock'}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/90 text-[var(--text-muted)] hover:text-[var(--text-primary)] shadow-lg backdrop-blur-md transition-colors cursor-pointer"
        >
          {dockVisible ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronUp className="h-4 w-4" />
          )}
        </button>
      </div>

      <EmergencyDrawer
        open={emergencyOpen}
        onClose={() => setEmergencyOpen(false)}
      />

      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        onSelectModule={onSelectModule}
        onOpenShortcuts={() => setShortcutsOpen(true)}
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
            className="w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-base font-semibold">
                Pintasan Keyboard
              </h2>
              <button
                type="button"
                onClick={() => setShortcutsOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-default)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="divide-y divide-[var(--border-default)] text-xs">
              {[
                { keys: 'Ctrl + K / /', desc: 'Buka pencarian & lompat modul' },
                { keys: 'E', desc: 'Buka panduan Tanggap Darurat & P3K' },
                { keys: 'T', desc: 'Ganti tema Terang / Gelap' },
                { keys: '?', desc: 'Tampilkan daftar pintasan ini' },
                { keys: 'Esc', desc: 'Tutup dialog, drawer, atau menu' },
              ].map((row) => (
                <div
                  key={row.keys}
                  className="flex items-center justify-between py-2.5"
                >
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
