'use client';

/**
 * Shell navigasi desktop K3Tools (referensi Rizki 14 Des 2026, mix UI kita):
 * rel kiri TERSEGMENTASI dua potong melayang — potong atas gelap panjang
 * (lambang K3 + ikon domain + teks vertikal), celah, potong bawah terang
 * pendek (label vertikal + tombol pengaturan gelap di dasar) — dan panel
 * sidebar model jendela aplikasi: tiga titik window, profil, seksi
 * Utama/Status/Riwayat berlabel abu + hairline, item aktif pill sangat
 * terang berborder yang bergeser, lalu pencarian + kartu pohon folder
 * modul (induk berhitung, anak berindentasi garis pemandu, daun terpilih
 * pill abu). Geometri sama lintas palet; warna mengikuti token palet
 * (--nav-* di globals.css). Hanya desktop (lg+); mobile dock + drawer.
 * Semua item navigasi nyata dengan hitungan data nyata.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Archive,
  BookOpen,
  ChevronDown,
  CircleDot,
  FileBarChart2,
  Folder,
  FolderOpen,
  History,
  LayoutDashboard,
  PanelLeft,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { NAV_MODULES, TOP_DOMAIN_NAV } from '@/lib/hse/navigation';
import { daysUntil } from '@/lib/hse/calculations';
import { useHse } from '@/lib/store/hse-store';
import { cn } from '@/lib/utils';
import { K3Logo } from '@/components/ui/primitives';
import type { ModuleSlug } from '@/types/hse';

interface NavSidebarProps {
  activeModule: ModuleSlug;
  onSelectModule: (slug: ModuleSlug) => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

interface SectionItem {
  key: string;
  label: string;
  icon: LucideIcon;
  slug: ModuleSlug;
  count?: number;
  danger?: boolean;
  /** item dianggap aktif bila slug ini yang terbuka */
  activeWhen?: ModuleSlug;
}

const RECENT_KEY = 'k3_recent_modules';
const TREE_GROUPS = ['Operasional', 'Sarana & Kepatuhan', 'Laporan & Sistem'] as const;

export function NavSidebar({
  activeModule,
  onSelectModule,
  collapsed,
  onToggleCollapsed,
}: NavSidebarProps) {
  const { user, db } = useHse();
  const reduceMotion = useReducedMotion();
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  const activeDomain =
    TOP_DOMAIN_NAV.find((d) => d.slugs.includes(activeModule)) || TOP_DOMAIN_NAV[0];

  /* Riwayat modul terakhir dibuka (nyata, tersimpan lokal) */
  const [recentAll, setRecentAll] = useState<ModuleSlug[]>(() => {
    try {
      const raw = JSON.parse(
        localStorage.getItem(RECENT_KEY) || '[]'
      ) as ModuleSlug[];
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  });
  const [prevModule, setPrevModule] = useState(activeModule);
  if (prevModule !== activeModule) {
    setPrevModule(activeModule);
    setRecentAll((prev) =>
      [activeModule, ...prev.filter((s) => s !== activeModule)].slice(0, 6)
    );
  }
  useEffect(() => {
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(recentAll));
    } catch {
      /* abaikan */
    }
  }, [recentAll]);
  const recent = recentAll.filter((s) => s !== activeModule);

  const counts = useMemo(() => {
    const open = db.findings.filter((f) => f.status === 'Open').length;
    const proses = db.findings.filter((f) => f.status === 'Proses').length;
    const closed = db.findings.filter((f) => f.status === 'Close').length;
    const aparBad = db.apar.filter((a) => {
      const d = daysUntil(a.exp);
      return d !== null && d <= 30;
    }).length;
    const izinAktif = db.permits.filter((p) => p.status === 'Aktif').length;
    const kepDue = db.compliance.filter((c) => {
      if (c.status === 'Selesai') return false;
      const d = daysUntil(c.due);
      return d !== null && d <= 14;
    }).length;
    const auditTerjadwal = db.audits.filter((a) => a.status === 'Terjadwal').length;
    const perModule: Partial<Record<ModuleSlug, number>> = {
      temuan: open + proses,
      apar: aparBad,
      izin: izinAktif,
      kepatuhan: kepDue,
      audit: auditTerjadwal,
      ibpr: db.ibpr.length,
      inspeksi: db.inspections.length,
      kecelakaan: db.incidents.length,
    };
    return { open, proses, closed, auditTerjadwal, perModule };
  }, [db]);

  const recentSlug = recent[0];
  const recentLabel = recentSlug
    ? NAV_MODULES.find((m) => m.slug === recentSlug)?.label
    : undefined;

  const sections: { label: string; items: SectionItem[] }[] = [
    {
      label: 'Utama',
      items: [
        { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, slug: 'dashboard', count: counts.open, danger: counts.open > 0 },
        { key: 'regulasi', label: 'Perpustakaan Regulasi', icon: BookOpen, slug: 'regulasi' },
        { key: 'laporan', label: 'Laporan K3', icon: FileBarChart2, slug: 'laporan' },
      ],
    },
    {
      label: 'Status',
      items: [
        { key: 'temuan-baru', label: 'Temuan Baru', icon: CircleDot, slug: 'temuan', count: counts.open, danger: counts.open > 0 },
        { key: 'pembaruan', label: 'Pembaruan', icon: RefreshCw, slug: 'temuan', count: counts.proses },
        { key: 'tinjauan', label: 'Tinjauan Audit', icon: Users, slug: 'audit', count: counts.auditTerjadwal },
      ],
    },
    {
      label: 'Riwayat',
      items: [
        {
          key: 'terbaru',
          label: recentLabel ? `Terbaru: ${recentLabel}` : 'Terbaru Dibuka',
          icon: History,
          slug: recentSlug ?? 'dashboard',
          count: recent.length,
        },
        { key: 'arsip', label: 'Arsip Temuan', icon: Archive, slug: 'temuan', count: counts.closed },
      ],
    },
  ];

  /* Pohon folder modul */
  const activeGroup = NAV_MODULES.find((m) => m.slug === activeModule)?.group;
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const q = query.trim().toLowerCase();
  const tree = TREE_GROUPS.map((group) => ({
    group,
    items: NAV_MODULES.filter(
      (m) => m.group === group && (!q || m.label.toLowerCase().includes(q))
    ),
    total: NAV_MODULES.filter((m) => m.group === group).length,
  })).filter((g) => g.items.length > 0);
  const isGroupOpen = (group: string) =>
    q ? true : (openGroups[group] ?? (group === activeGroup || group === 'Operasional'));

  const initials = (user?.name || 'HSE')
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const spring = reduceMotion
    ? { duration: 0 }
    : { type: 'spring' as const, duration: 0.3, bounce: 0 };

  const renderSectionItem = (item: SectionItem) => {
    const Icon = item.icon;
    const active = activeModule === (item.activeWhen ?? item.slug) && item.key !== 'terbaru' && item.key !== 'arsip' && item.key !== 'pembaruan';
    return (
      <button
        key={item.key}
        type="button"
        onClick={() => onSelectModule(item.slug)}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'k3-nav-item relative flex h-9 w-full items-center gap-2.5 rounded-xl px-3 text-left text-[13px] cursor-pointer',
          active
            ? 'font-semibold text-[var(--text-primary)]'
            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
        )}
      >
        {active && (
          <motion.span
            layoutId="k3-nav-pill"
            transition={spring}
            className="absolute inset-0 rounded-xl border border-[var(--nav-pill-border)] bg-[var(--nav-pill-bg)] shadow-[var(--nav-pill-shadow)]"
          />
        )}
        <Icon className="relative z-10 h-4 w-4 shrink-0" strokeWidth={1.8} />
        <span className="relative z-10 min-w-0 flex-1 truncate">{item.label}</span>
        {item.count !== undefined && (
          <span
            className={cn(
              'relative z-10 flex h-5 min-w-6 shrink-0 items-center justify-center rounded-full px-1.5 font-mono text-[10.5px] tabular-nums',
              item.danger
                ? 'bg-[var(--status-danger)]/12 font-bold text-[var(--status-danger)]'
                : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
            )}
          >
            {item.count}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="no-print pointer-events-none fixed inset-y-0 left-0 z-40 hidden lg:flex">
      {/* ===== Rel kiri tersegmentasi dua potong ===== */}
      <div className="pointer-events-auto my-4 ml-4 flex w-16 flex-col gap-3">
        {/* Potong atas: gelap panjang */}
        <div className="flex min-h-0 flex-[2.7] flex-col items-center rounded-3xl bg-[var(--nav-rail-bg)] px-2.5 py-4 shadow-[var(--nav-shadow)] ring-1 ring-white/10">
          <button
            type="button"
            title="K3Tools — Dashboard"
            aria-label="K3Tools — Dashboard"
            onClick={() => onSelectModule('dashboard')}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white cursor-pointer transition-transform duration-200 hover:scale-105 active:scale-95"
          >
            <K3Logo className="h-7 w-7" />
          </button>
          <nav aria-label="Domain K3Tools" className="mt-6 flex flex-col items-center gap-2">
            {TOP_DOMAIN_NAV.map((domain) => {
              const Icon = domain.icon;
              const active = activeDomain.id === domain.id;
              return (
                <button
                  key={domain.id}
                  type="button"
                  title={domain.label}
                  aria-label={domain.label}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onSelectModule(domain.defaultSlug)}
                  className={cn(
                    'relative flex h-11 w-11 items-center justify-center rounded-2xl transition-colors duration-200 cursor-pointer active:scale-95',
                    active ? 'text-white' : 'text-white/50 hover:text-white'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="k3-rail-active"
                      transition={spring}
                      className="absolute inset-0 rounded-2xl bg-white/16 ring-1 ring-white/25"
                    />
                  )}
                  <Icon className="relative z-10 h-5 w-5" strokeWidth={1.8} />
                </button>
              );
            })}
          </nav>
          <span
            aria-hidden="true"
            className="mt-auto select-none font-mono text-[8.5px] uppercase tracking-[0.32em] text-white/35 [writing-mode:vertical-rl]"
          >
            K3Tools · HSE OS
          </span>
        </div>

        {/* Potong bawah: terang pendek, label vertikal + pengaturan gelap */}
        <div className="flex min-h-[188px] flex-1 flex-col items-center rounded-3xl border border-[var(--border-default)] bg-[var(--nav-panel-bg)] px-2.5 py-3 shadow-[var(--nav-shadow)]">
          <button
            type="button"
            title={collapsed ? 'Bentangkan sidebar' : 'Ciutkan sidebar'}
            aria-label={collapsed ? 'Bentangkan sidebar' : 'Ciutkan sidebar'}
            onClick={onToggleCollapsed}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] text-[var(--text-muted)] transition-colors duration-200 hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer active:scale-95"
          >
            <PanelLeft className="h-[18px] w-[18px]" strokeWidth={1.8} />
          </button>
          <span
            aria-hidden="true"
            className="my-auto select-none font-mono text-[8.5px] uppercase tracking-[0.32em] text-[var(--text-muted)] [writing-mode:vertical-rl]"
          >
            Pengaturan
          </span>
          <button
            type="button"
            title="Pengaturan & Backup"
            aria-label="Pengaturan & Backup"
            aria-current={activeModule === 'pengaturan' ? 'page' : undefined}
            onClick={() => onSelectModule('pengaturan')}
            className={cn(
              'flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--nav-rail-bg)] text-white/85 shadow-[0_12px_24px_-10px_rgba(0,0,0,0.6)] transition-all duration-200 hover:text-white cursor-pointer active:scale-95',
              activeModule === 'pengaturan' && 'ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--nav-panel-bg)]'
            )}
          >
            <Settings2 className="h-5 w-5" strokeWidth={1.8} />
          </button>
        </div>
      </div>

      {/* ===== Panel sidebar model jendela aplikasi ===== */}
      <motion.aside
        aria-label="Menu modul K3Tools"
        animate={{ width: collapsed ? 0 : 300, opacity: collapsed ? 0 : 1 }}
        transition={spring}
        className="pointer-events-auto my-4 ml-3 overflow-hidden rounded-3xl border border-[var(--border-default)] bg-[var(--nav-panel-bg)] shadow-[var(--nav-shadow)]"
        style={{ pointerEvents: collapsed ? 'none' : 'auto' }}
      >
        <div className="flex h-full w-[300px] flex-col px-3 py-4">
          {/* Bar jendela: tiga titik + ikon panel */}
          <div className="flex items-center px-1">
            <span aria-hidden="true" className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#e8a09a]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#ecd29a]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#a9d3b8]" />
            </span>
            <button
              type="button"
              title="Ciutkan sidebar"
              aria-label="Ciutkan sidebar"
              onClick={onToggleCollapsed}
              className="ml-auto flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <PanelLeft className="h-4 w-4" strokeWidth={1.8} />
            </button>
          </div>

          {/* Profil */}
          <button
            type="button"
            onClick={() => onSelectModule('pengaturan')}
            title="Profil & Pengaturan"
            className="mt-4 flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left cursor-pointer transition-colors hover:bg-[var(--bg-elevated)]/60"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--nav-rail-bg)] text-[12px] font-bold text-white ring-1 ring-white/15">
              {initials}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1 text-[14px] font-semibold leading-tight text-[var(--text-primary)]">
                <span className="truncate">{user?.name || 'Petugas HSE'}</span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
              </span>
              <span className="block truncate text-[11.5px] leading-tight text-[var(--text-muted)]">
                {user?.email || 'K3Tools · 18 modul'}
              </span>
            </span>
          </button>

          {/* Seksi Utama / Status / Riwayat */}
          <div className="k3-scroll-contain k3-nav-scroll mt-4 min-h-0 flex-1 overflow-y-auto">
            {!q &&
              sections.map((section, si) => (
                <div
                  key={section.label}
                  className={cn(si > 0 && 'mt-4 border-t border-[var(--border-subtle)] pt-4')}
                >
                  <div className="px-3 pb-2 text-[11px] font-medium text-[var(--text-secondary)]">
                    {section.label}
                  </div>
                  <div className="space-y-0.5">{section.items.map(renderSectionItem)}</div>
                </div>
              ))}

            {/* Dokumen: pencarian + pohon folder modul */}
            <div className={cn(!q && 'mt-4 border-t border-[var(--border-subtle)] pt-4')}>
              <div className="flex items-center px-3 pb-2">
                <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Modul K3
                </span>
                <button
                  type="button"
                  title="Cari modul"
                  aria-label="Cari modul"
                  onClick={() => searchRef.current?.focus()}
                  className="ml-auto flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <Plus className="h-4 w-4" strokeWidth={1.8} />
                </button>
              </div>
              <label className="flex h-10 items-center gap-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/70 px-3 transition-colors focus-within:border-[var(--border-strong)]">
                <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                <input
                  ref={searchRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari modul…"
                  aria-label="Cari modul"
                  className="w-full min-w-0 bg-transparent text-[13px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
                />
              </label>

              <div className="mt-3 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/45 p-1.5">
                {tree.map(({ group, items, total }) => {
                  const open = isGroupOpen(group);
                  return (
                    <div key={group} className="mb-1 last:mb-0">
                      <button
                        type="button"
                        aria-expanded={open}
                        onClick={() =>
                          setOpenGroups((prev) => ({ ...prev, [group]: !open }))
                        }
                        className="flex h-9 w-full items-center gap-2.5 rounded-xl px-2.5 text-left text-[13px] font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        {open ? (
                          <FolderOpen className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.8} />
                        ) : (
                          <Folder className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.8} />
                        )}
                        <span className="min-w-0 flex-1 truncate">{group}</span>
                        <span className="flex h-5 min-w-6 shrink-0 items-center justify-center rounded-full bg-[var(--bg-elevated)] px-1.5 font-mono text-[10.5px] tabular-nums text-[var(--text-muted)]">
                          {total}
                        </span>
                      </button>
                      {open && (
                        <div className="relative ml-[17px] border-l border-[var(--border-strong)]/50 pl-1.5">
                          {items.map((item) => {
                            const Icon = item.icon;
                            const active = activeModule === item.slug;
                            const count = counts.perModule[item.slug];
                            return (
                              <button
                                key={item.slug}
                                type="button"
                                onClick={() => onSelectModule(item.slug)}
                                aria-current={active ? 'page' : undefined}
                                className={cn(
                                  'k3-nav-item relative flex h-9 w-full items-center gap-2.5 rounded-xl px-2.5 text-left text-[13px] cursor-pointer',
                                  active
                                    ? 'font-semibold text-[var(--text-primary)]'
                                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                )}
                              >
                                {active && (
                                  <motion.span
                                    layoutId="k3-nav-pill"
                                    transition={spring}
                                    className="absolute inset-0 rounded-xl border border-[var(--nav-pill-border)] bg-[var(--nav-pill-bg)] shadow-[var(--nav-pill-shadow)]"
                                  />
                                )}
                                <Icon className="relative z-10 h-4 w-4 shrink-0" strokeWidth={1.8} />
                                <span className="relative z-10 min-w-0 flex-1 truncate">
                                  {item.label}
                                </span>
                                {count !== undefined && count > 0 && (
                                  <span
                                    className={cn(
                                      'relative z-10 flex h-5 min-w-6 shrink-0 items-center justify-center rounded-full px-1.5 font-mono text-[10.5px] tabular-nums',
                                      item.slug === 'temuan' || item.slug === 'apar'
                                        ? 'bg-[var(--status-danger)]/12 font-bold text-[var(--status-danger)]'
                                        : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                                    )}
                                  >
                                    {count}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
                {tree.length === 0 && (
                  <p className="px-2 py-1 text-[12.5px] text-[var(--text-muted)]">
                    Tidak ada modul cocok dengan “{query}”.
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="mt-2 border-t border-[var(--border-subtle)] px-3 pt-3 text-[11px] text-[var(--text-muted)]">
            K3Tools · 18 modul HSE
          </div>
        </div>
      </motion.aside>
    </div>
  );
}
