'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Cloud,
  CloudOff,
  Contrast,
  FileKey2,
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
  UserCheck,
  X,
} from 'lucide-react';
import { ClipboardCheck, FileBarChart2, Gauge, ShieldCheck } from 'lucide-react';
import { computeK3Score, daysUntil, todayIso } from '@/lib/hse/calculations';
import { NAV_GROUPS, NAV_MODULES } from '@/lib/hse/navigation';
import { useHse } from '@/lib/store/hse-store';
import { cn } from '@/lib/utils';
import { K3Logo } from '@/components/ui/primitives';
import { AnimatedThemeToggler } from '@/components/ui/animated-theme-toggler';
import { Dock, DockIcon } from '@/components/ui/dock';
import { CommandPalette } from '@/components/shell/command-palette';
import { EmergencyDrawer } from '@/components/shell/emergency-drawer';
import { QuickCaptureDrawer } from '@/components/shell/quick-capture-drawer';
import type { ModuleSlug } from '@/types/hse';

interface AppShellProps {
  activeModule: ModuleSlug;
  onSelectModule: (slug: ModuleSlug) => void;
  onOpenHandover?: () => void;
  children: React.ReactNode;
}

const DOCK_ACTIONS: Array<{
  slug?: ModuleSlug;
  label: string;
  icon: typeof ListChecks;
  action?: 'palette' | 'emergency' | 'capture' | 'handover';
}> = [
  { label: 'Lapor Cepat (N)', icon: Plus, action: 'capture' },
  { slug: 'harian', label: 'Inspeksi Harian', icon: ListChecks },
  { slug: 'temuan', label: 'Temuan & Kanban', icon: AlertTriangle },
  { slug: 'tbm', label: 'Toolbox Meeting', icon: Megaphone },
  { slug: 'izin', label: 'Izin Kerja (PTW)', icon: FileKey2 },
  { label: 'Serah Terima Shift (H)', icon: UserCheck, action: 'handover' },
  { label: 'Darurat & P3K (E)', icon: LifeBuoy, action: 'emergency' },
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
  onOpenHandover,
  children,
}: AppShellProps) {
  const {
    user,
    db,
    syncState,
    lastSavedAt,
    theme,
    density,
    outdoor,
    toggleTheme,
    toggleDensity,
    toggleOutdoor,
    signOut,
    forceCloudSync,
  } = useHse();

  const [railCollapsed, setRailCollapsed] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [navDragX, setNavDragX] = useState(0);
  const [navSwiping, setNavSwiping] = useState(false);
  const navTouchStartRef = useRef<{ x: number; y: number } | null>(null);
  const [moduleSwitcherOpen, setModuleSwitcherOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [dockVisible, setDockVisible] = useState(false);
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
        setAlertsOpen(false);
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
      } else if (e.key.toLowerCase() === 'd') {
        e.preventDefault();
        setDockVisible((prev) => !prev);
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
  const openFindingsCount = db.findings.filter((f) => f.status !== 'Close').length;
  const shellMonthPrefix = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
  const inspThisMonthCount = db.inspections.filter((i) => (i.date || '').startsWith(shellMonthPrefix)).length;
  const incidentsThisYearCount = db.incidents.filter((i) => (i.date || '').startsWith(String(new Date().getFullYear()))).length;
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

  const activeGroupName = NAV_MODULES.find((m) => m.slug === activeModule)?.group;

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
            'px-3 pb-3 pt-3.5 border-b border-[var(--border-subtle)]',
            isMobile && 'pt-[calc(0.85rem+env(safe-area-inset-top,0px))]'
          )}
        >
          <div
            className={cn(
              'flex items-center gap-3',
              compact && 'justify-center px-0'
            )}
          >
            <K3Logo
              className={cn(
                'shrink-0 drop-shadow-sm',
                compact ? 'h-8 w-8' : 'h-9 w-9'
              )}
            />
            {!compact && (
              <div className="min-w-0 flex-1">
                <div className="font-display text-[17px] font-bold tracking-tight text-[var(--text-primary)] truncate leading-none">
                  K3<span className="text-[var(--accent-ink)]">Tools</span>
                </div>
                <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.18em] text-[var(--text-muted)] truncate">
                  Universal HSE v2
                </div>
              </div>
            )}
            {isMobile && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Tutup menu"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          {isMobile && (
            <div className="mt-2.5 space-y-2">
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
            </div>
          )}
        </div>

        <nav
          className="k3-scroll-contain flex-1 overflow-y-auto px-2.5 py-3 space-y-4"
          aria-label="Navigasi Modul K3"
        >
          {NAV_GROUPS.map((group) => {
            const items = NAV_MODULES.filter((m) => m.group === group);
            const GroupIcon = GROUP_ICONS[group];
            // Grup berisi modul aktif selalu terbuka — sidebar tidak pernah tampil kosong.
            const isGroupCollapsed = Boolean(collapsedGroups[group]) && group !== activeGroupName;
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
                    aria-expanded={!isGroupCollapsed}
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
                        isGroupCollapsed && '-rotate-90'
                      )}
                    />
                  </button>
                )}
                <AnimatePresence initial={false}>
                  {(compact || !isGroupCollapsed) && (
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
          'no-print hidden lg:flex flex-col sticky top-0 h-dvh shrink-0 border-r border-[var(--border-default)] bg-[var(--bg-surface)] transition-[width] duration-200 ease-out z-30',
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
              animate={{ x: mobileMenuOpen ? navDragX : '-100%' }}
              exit={{ x: '-100%' }}
              transition={
                navSwiping
                  ? { duration: 0 }
                  : { duration: 0.26, ease: [0.32, 0.72, 0, 1] }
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
              {renderSidebarContent(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Backdrop for Navbar Popovers */}
      {(moduleSwitcherOpen || alertsOpen) && (
        <div
          className="no-print fixed inset-0 z-20"
          onClick={() => {
            setModuleSwitcherOpen(false);
            setAlertsOpen(false);
          }}
          aria-hidden="true"
        />
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
      {/* Top Command Floating Capsule Navbar */}
      <div className="no-print sticky top-0 z-30 pl-[max(0.625rem,env(safe-area-inset-left,0px))] pr-[max(0.625rem,env(safe-area-inset-right,0px))] sm:px-5 lg:px-7 pt-[calc(0.5rem+env(safe-area-inset-top,0px))] pb-1 pointer-events-none">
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
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/80 text-[var(--text-primary)] lg:hidden active:scale-95 transition-transform"
            >
              <Menu className="h-[18px] w-[18px]" />
            </button>

            <div className="relative min-w-0 flex-1 sm:flex-initial sm:max-w-[220px] xl:max-w-[195px] 2xl:max-w-[240px]">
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

          {/* Right Cluster: Quick Capture + Alerts + Omni-Search + Darurat SOS + Utilities */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setQuickCaptureOpen(true)}
              title="Lapor Temuan Cepat (N)"
              aria-label="Lapor Temuan Cepat"
              className="inline-flex h-9 w-9 sm:w-auto sm:px-2.5 items-center justify-center gap-1.5 rounded-xl bg-[image:var(--btn-grad)] text-xs font-semibold text-[var(--accent-fg)] k3-sheen hover:brightness-105 active:scale-[0.96] transition-[filter,transform] cursor-pointer"
            >
              <Plus className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              <span className="hidden 2xl:inline">Lapor</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setModuleSwitcherOpen(false);
                  setAlertsOpen((v) => !v);
                }}
                aria-expanded={alertsOpen}
                aria-label="Pusat Peringatan Shift"
                title={`Pusat Peringatan Shift (${shiftAlerts.length})`}
                className={cn(
                  'relative flex h-9 w-9 items-center justify-center rounded-xl border transition-colors cursor-pointer active:scale-95',
                  alertsOpen
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border-default)] bg-[var(--bg-elevated)]/60 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                )}
              >
                <Bell className="h-4 w-4" />
                {shiftAlerts.length > 0 && (
                  <span
                    className={cn(
                      'absolute -right-1 -top-1 flex min-w-[16px] h-4 items-center justify-center rounded-full px-1 font-mono text-[9px] font-bold shadow-sm',
                      shiftAlerts.some((a) => a.tone === 'danger')
                        ? 'bg-rose-600 text-white'
                        : 'bg-[var(--accent)] text-[var(--accent-fg)]'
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
                    className="fixed inset-x-3 top-[70px] z-50 sm:inset-x-auto sm:absolute sm:right-0 sm:top-[calc(100%+0.5rem)] sm:w-[360px] rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3.5 shadow-[var(--shadow-elevated)]"
                  >
                    <div className="mb-2.5 flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                      <div>
                        <div className="font-display text-sm font-bold text-[var(--text-primary)]">
                          Pusat Peringatan Shift
                        </div>
                        <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                          {shiftLabel} · {shiftAlerts.length} Prioritas Aktif
                        </div>
                      </div>
                      <span className="font-mono text-[10px] text-[var(--accent)]">
                        K3 {k3Readiness}%
                      </span>
                    </div>

                    {shiftAlerts.length === 0 ? (
                      <div className="flex flex-col items-center gap-2 py-6 text-center">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--status-ok)]/30 bg-[var(--status-ok-bg)] text-[var(--status-ok)]">
                          <ShieldCheck className="h-5 w-5" />
                        </span>
                        <div className="text-xs font-semibold text-[var(--text-primary)]">
                          Semua Kendali Shift Normal
                        </div>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Tidak ada temuan lewat tenggat, APAR kedaluwarsa, atau agenda hari ini yang terlewat.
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
                              <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                                {al.title}
                              </div>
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
              className="inline-flex h-8 w-8 sm:h-9 sm:w-auto items-center justify-center gap-1.5 rounded-xl border border-[var(--status-danger)]/40 bg-[var(--status-danger-bg)] sm:px-2.5 text-xs font-semibold text-[var(--status-danger)] hover:brightness-110 transition-[filter,transform] active:scale-[0.96] cursor-pointer"
              title="Panduan Tanggap Darurat & P3K (E)"
              aria-label="Panduan Tanggap Darurat & P3K"
            >
              <LifeBuoy className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              <span className="hidden sm:inline">Darurat</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenHandover?.()}
              title="Buka Serah Terima Shift & Salin WA (H)"
              className="hidden 2xl:flex items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 px-2.5 py-1.5 font-mono text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent-border)] cursor-pointer transition-colors"
            >
              <span className="k3-breathe h-1.5 w-1.5 rounded-full bg-[var(--status-ok)]" />
              <span className="text-[var(--text-muted)]">
                {shiftLabel.replace('Shift ', '')}
              </span>
              <span className="text-[var(--border-strong)]">·</span>
              <span className="tabular-nums font-medium text-[var(--text-primary)]">
                {clockText.slice(0, 5)}
              </span>
              <span className="tabular-nums text-[var(--text-muted)]">
                {clockText.slice(5)}
              </span>
            </button>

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
              onClick={toggleOutdoor}
              title={outdoor ? 'Matikan mode kontras lapangan' : 'Aktifkan mode kontras lapangan (sinar matahari)'}
              aria-label="Mode kontras lapangan"
              aria-pressed={outdoor}
              className={cn(
                'hidden sm:flex h-9 w-9 items-center justify-center rounded-xl border bg-[var(--bg-elevated)]/60 transition-colors cursor-pointer active:scale-95',
                outdoor
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              )}
            >
              <Contrast className="h-4 w-4" />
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

            <AnimatedThemeToggler
              theme={theme}
              onToggleTheme={toggleTheme}
              className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl"
            />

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
        className="no-print fixed left-[max(0.75rem,env(safe-area-inset-left,0px))] right-[max(0.75rem,env(safe-area-inset-right,0px))] bottom-[max(0.65rem,env(safe-area-inset-bottom,0px))] z-30 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-[var(--shadow-elevated)] k3-dock-in md:hidden"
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
                  const isCapture = item.action === 'capture';
                  return (
                    <DockIcon
                      key={item.label}
                      onClick={() => {
                        if (item.action === 'palette') setPaletteOpen(true);
                        else if (item.action === 'emergency') setEmergencyOpen(true);
                        else if (item.action === 'capture') setQuickCaptureOpen(true);
                        else if (item.action === 'handover') onOpenHandover?.();
                        else if (item.slug) onSelectModule(item.slug);
                      }}
                      title={item.label}
                      aria-label={item.label}
                      className={cn(
                        'group border',
                        isEmergency
                          ? 'border-[var(--status-danger)]/35 bg-[var(--status-danger-bg)] text-[var(--status-danger)]'
                          : isCapture
                            ? 'border-transparent bg-[image:var(--btn-grad)] text-[var(--accent-fg)]'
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
          title={dockVisible ? 'Sembunyikan Quick Dock (D)' : 'Buka Quick Dock (D)'}
          aria-label={dockVisible ? 'Sembunyikan Quick Dock' : 'Buka Quick Dock'}
          className={cn(
            'flex items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/92 text-[var(--text-muted)] hover:border-[var(--accent-border)] hover:text-[var(--text-primary)] shadow-[var(--shadow-card)] backdrop-blur-md transition-colors cursor-pointer',
            dockVisible ? 'h-10 w-10' : 'h-9 gap-1.5 px-2.5'
          )}
        >
          {dockVisible ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <>
              <ChevronUp className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Dock
              </span>
            </>
          )}
        </button>
      </div>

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
                { keys: 'N', desc: 'Lapor temuan cepat dari modul mana pun' },
                { keys: 'H', desc: 'Buka Serah Terima Shift & Salin WA' },
                { keys: 'D', desc: 'Tampilkan / sembunyikan Quick Dock desktop' },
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
