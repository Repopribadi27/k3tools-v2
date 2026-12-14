'use client';

/**
 * Studio shell (mode palet 'studio', referensi Rizki 14 Des 2026):
 * rel ikon gelap melayang di kiri + panel sidebar terang membulat besar
 * berisi profil, pencarian modul, menu berkelompok berlabel kecil,
 * item aktif pill terang berborder yang bergeser (layout animation),
 * hitungan nyata di kanan, dan pohon folder bertingkat bergaris pemandu.
 * Hanya desktop (lg+); mobile tetap dock + drawer.
 */
import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ChevronsLeft, ChevronsRight, Folder, Search, Settings2 } from 'lucide-react';
import { NAV_GROUPS, NAV_MODULES, TOP_DOMAIN_NAV } from '@/lib/hse/navigation';
import { daysUntil, todayIso } from '@/lib/hse/calculations';
import { useHse } from '@/lib/store/hse-store';
import { cn } from '@/lib/utils';
import { K3Logo } from '@/components/ui/primitives';
import type { ModuleSlug } from '@/types/hse';

interface StudioSidebarProps {
  activeModule: ModuleSlug;
  onSelectModule: (slug: ModuleSlug) => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

export function StudioSidebar({
  activeModule,
  onSelectModule,
  collapsed,
  onToggleCollapsed,
}: StudioSidebarProps) {
  const { user, db } = useHse();
  const [query, setQuery] = useState('');
  const today = todayIso();

  const activeDomain =
    TOP_DOMAIN_NAV.find((d) => d.slugs.includes(activeModule)) || TOP_DOMAIN_NAV[0];

  /* Hitungan nyata per modul (hanya yang bermakna; sisanya tanpa angka) */
  const counts = useMemo<Partial<Record<ModuleSlug, number>>>(() => {
    const open = db.findings.filter((f) => f.status !== 'Close').length;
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
    return {
      temuan: open,
      apar: aparBad,
      izin: izinAktif,
      kepatuhan: kepDue,
      ibpr: db.ibpr.length,
      inspeksi: db.inspections.length,
      kecelakaan: db.incidents.length,
    };
  }, [db, today]);

  const initials = (user?.name || 'HSE')
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const q = query.trim().toLowerCase();
  const visibleGroups = NAV_GROUPS.map((group) => ({
    group,
    items: NAV_MODULES.filter(
      (m) => m.group === group && (!q || m.label.toLowerCase().includes(q))
    ),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="no-print pointer-events-none fixed inset-y-0 left-0 z-40 hidden lg:flex">
      {/* Rel ikon gelap melayang */}
      <div className="pointer-events-auto my-4 ml-4 flex w-[60px] flex-col items-center rounded-[28px] bg-[#26272e] py-4 shadow-[0_24px_48px_-20px_rgba(23,24,28,0.55)]">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white">
          <K3Logo className="h-7 w-7" />
        </span>
        <nav aria-label="Domain K3Tools" className="mt-5 flex flex-col items-center gap-1.5">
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
                  active ? 'text-white' : 'text-white/55 hover:text-white'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="studio-rail-active"
                    transition={{ type: 'spring', duration: 0.35, bounce: 0 }}
                    className="absolute inset-0 rounded-2xl bg-white/16 ring-1 ring-white/25"
                  />
                )}
                <Icon className="relative z-10 h-5 w-5" strokeWidth={1.8} />
              </button>
            );
          })}
        </nav>
        <div className="mt-auto flex flex-col items-center gap-1.5">
          <button
            type="button"
            title={collapsed ? 'Bentangkan sidebar' : 'Ciutkan sidebar'}
            aria-label={collapsed ? 'Bentangkan sidebar' : 'Ciutkan sidebar'}
            onClick={onToggleCollapsed}
            className="flex h-11 w-11 items-center justify-center rounded-2xl text-white/55 transition-colors duration-200 hover:text-white cursor-pointer active:scale-95"
          >
            {collapsed ? (
              <ChevronsRight className="h-5 w-5" strokeWidth={1.8} />
            ) : (
              <ChevronsLeft className="h-5 w-5" strokeWidth={1.8} />
            )}
          </button>
          <button
            type="button"
            title="Pengaturan & Backup"
            aria-label="Pengaturan & Backup"
            onClick={() => onSelectModule('pengaturan')}
            className={cn(
              'flex h-11 w-11 items-center justify-center rounded-2xl transition-colors duration-200 cursor-pointer active:scale-95',
              activeModule === 'pengaturan'
                ? 'bg-white/16 text-white ring-1 ring-white/25'
                : 'text-white/55 hover:text-white'
            )}
          >
            <Settings2 className="h-5 w-5" strokeWidth={1.8} />
          </button>
        </div>
      </div>

      {/* Panel sidebar terang membulat */}
      <motion.aside
        aria-label="Menu modul K3Tools"
        animate={{ width: collapsed ? 0 : 292, opacity: collapsed ? 0 : 1 }}
        transition={{ type: 'spring', duration: 0.35, bounce: 0 }}
        className="pointer-events-auto my-4 ml-3 overflow-hidden rounded-[28px] border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-[var(--shadow-elevated)]"
        style={{ pointerEvents: collapsed ? 'none' : 'auto' }}
      >
        <div className="flex h-full w-[292px] flex-col px-4 py-5">
          {/* Profil */}
          <div className="flex items-center gap-3 px-1">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#26272e] text-[12px] font-bold text-white">
              {initials}
            </span>
            <div className="min-w-0">
              <div className="truncate text-[14px] font-semibold leading-tight text-[var(--text-primary)]">
                {user?.name || 'Petugas HSE'}
              </div>
              <div className="truncate text-[11.5px] leading-tight text-[var(--text-muted)]">
                {user?.email || 'K3Tools · 18 modul'}
              </div>
            </div>
          </div>

          {/* Pencarian modul */}
          <label className="mt-5 flex items-center gap-2 rounded-full border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3.5 py-2">
            <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari modul…"
              aria-label="Cari modul"
              className="w-full min-w-0 bg-transparent text-[13px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
            />
          </label>

          {/* Menu berkelompok + pohon folder */}
          <div className="k3-scroll-contain mt-4 min-h-0 flex-1 overflow-y-auto pr-0.5">
            {visibleGroups.map(({ group, items }) => (
              <div key={group} className="mb-4">
                <div className="flex items-center gap-1.5 px-2 pb-1.5 text-[11px] font-medium text-[var(--text-muted)]">
                  <Folder className="h-3.5 w-3.5" strokeWidth={1.8} />
                  <span>{group}</span>
                  <span className="ml-auto font-mono text-[10px] tabular-nums">
                    {items.length}
                  </span>
                </div>
                <div className="relative ml-[13px] border-l border-[var(--border-strong)]/60 pl-2.5">
                  {items.map((item) => {
                    const Icon = item.icon;
                    const active = activeModule === item.slug;
                    const count = counts[item.slug];
                    return (
                      <button
                        key={item.slug}
                        type="button"
                        onClick={() => onSelectModule(item.slug)}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'k3-studio-item relative flex w-full items-center gap-2.5 rounded-full px-3 py-[7px] text-left text-[13px] cursor-pointer',
                          active
                            ? 'font-semibold text-[var(--text-primary)]'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        )}
                      >
                        {active && (
                          <motion.span
                            layoutId="studio-module-pill"
                            transition={{ type: 'spring', duration: 0.35, bounce: 0 }}
                            className="absolute inset-0 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-[0_6px_16px_-8px_rgba(23,24,28,0.35)]"
                          />
                        )}
                        <Icon className="relative z-10 h-4 w-4 shrink-0" strokeWidth={1.8} />
                        <span className="relative z-10 min-w-0 flex-1 truncate">
                          {item.label}
                        </span>
                        {count !== undefined && count > 0 && (
                          <span
                            className={cn(
                              'relative z-10 shrink-0 font-mono text-[10.5px] tabular-nums',
                              item.slug === 'temuan' || item.slug === 'apar'
                                ? 'font-bold text-[var(--status-danger)]'
                                : 'text-[var(--text-muted)]'
                            )}
                          >
                            {count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            {visibleGroups.length === 0 && (
              <p className="px-2 text-[12.5px] text-[var(--text-muted)]">
                Tidak ada modul cocok dengan “{query}”.
              </p>
            )}
          </div>

          <div className="border-t border-[var(--border-subtle)] px-2 pt-3 text-[11px] text-[var(--text-muted)]">
            K3Tools Studio · 18 modul HSE
          </div>
        </div>
      </motion.aside>
    </div>
  );
}
