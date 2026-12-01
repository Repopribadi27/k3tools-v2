'use client';

import React, { useEffect } from 'react';
import { Command } from 'cmdk';
import {
  BookOpen,
  ClipboardCopy,
  CloudUpload,
  ExternalLink,
  Keyboard,
  Layers,
  Megaphone,
  Moon,
  Plus,
  Search,
  ShieldAlert,
  Sun,
  Users,
} from 'lucide-react';
import { REGULATIONS } from '@/lib/hse/constants';
import { NAV_MODULES } from '@/lib/hse/navigation';
import { useHse } from '@/lib/store/hse-store';
import type { ModuleSlug } from '@/types/hse';

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectModule: (slug: ModuleSlug) => void;
  onOpenShortcuts: () => void;
  onQuickCapture?: () => void;
  onOpenHandover?: () => void;
}

export function CommandPalette({
  open,
  onOpenChange,
  onSelectModule,
  onOpenShortcuts,
  onQuickCapture,
  onOpenHandover,
}: CommandPaletteProps) {
  const { db, theme, outdoor, toggleTheme, toggleDensity, toggleOutdoor, forceCloudSync } = useHse();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      } else if (e.key === 'Escape' && open) {
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  if (!open) return null;

  const navigate = (slug: ModuleSlug) => {
    onSelectModule(slug);
    onOpenChange(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 backdrop-blur-[2px] px-3 pt-[max(1rem,env(safe-area-inset-top,0px))] sm:px-4 sm:pt-[12vh]"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Pencarian global K3Tools" className="w-full">
          <div className="flex items-center gap-2.5 sm:gap-3 border-b border-[var(--border-default)] px-3.5 sm:px-4">
            <Search className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
            <Command.Input
              autoFocus
              enterKeyHint="search"
              placeholder="Cari modul, temuan, IBPR, regulasi..."
              className="w-full bg-transparent py-3.5 text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2 py-1 font-mono text-[10px] text-[var(--text-muted)] sm:hidden"
            >
              Tutup
            </button>
            <kbd className="hidden sm:inline-flex rounded border border-[var(--border-default)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
              ESC
            </kbd>
          </div>

          <Command.List className="k3-scroll-contain max-h-[60dvh] sm:max-h-[55vh] overflow-y-auto p-2">
            <Command.Empty className="py-8 text-center text-xs text-[var(--text-muted)]">
              Tidak ditemukan hasil yang cocok.
            </Command.Empty>

            <Command.Group
              heading="Modul HSE"
              className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[var(--text-muted)]"
            >
              {NAV_MODULES.map((m) => {
                const Icon = m.icon;
                return (
                  <Command.Item
                    key={m.slug}
                    value={`modul ${m.code} ${m.label}`}
                    onSelect={() => navigate(m.slug)}
                    className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm text-[var(--text-secondary)] aria-selected:bg-[var(--accent-soft)] aria-selected:text-[var(--text-primary)]"
                  >
                    <Icon className="h-4 w-4 text-[var(--accent)] shrink-0" />
                    <span className="flex-1 truncate">{m.label}</span>
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">
                      {m.code}
                    </span>
                  </Command.Item>
                );
              })}
            </Command.Group>

            {db.findings.length > 0 && (
              <Command.Group
                heading="Temuan Terkini"
                className="mt-2 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[var(--text-muted)]"
              >
                {db.findings.slice(0, 8).map((f) => (
                  <Command.Item
                    key={f.id}
                    value={`temuan ${f.desc} ${f.location} ${f.pic}`}
                    onSelect={() => navigate('temuan')}
                    className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm text-[var(--text-secondary)] aria-selected:bg-[var(--accent-soft)] aria-selected:text-[var(--text-primary)]"
                  >
                    <ShieldAlert className="h-4 w-4 text-[var(--status-high)] shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-medium text-[var(--text-primary)]">
                        {f.desc}
                      </div>
                      <div className="truncate text-[11px] text-[var(--text-muted)]">
                        {f.location || 'Lokasi belum diisi'} · {f.status}
                      </div>
                    </div>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {db.ibpr.length > 0 && (
              <Command.Group
                heading="Register IBPR"
                className="mt-2 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[var(--text-muted)]"
              >
                {db.ibpr.slice(0, 8).map((r) => (
                  <Command.Item
                    key={r.id}
                    value={`ibpr ${r.area} ${r.bahaya} ${r.risiko}`}
                    onSelect={() => navigate('ibpr')}
                    className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm text-[var(--text-secondary)] aria-selected:bg-[var(--accent-soft)] aria-selected:text-[var(--text-primary)]"
                  >
                    <Layers className="h-4 w-4 text-[var(--status-warn)] shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-medium text-[var(--text-primary)]">
                        {r.bahaya}
                      </div>
                      <div className="truncate text-[11px] text-[var(--text-muted)]">
                        {r.area}
                      </div>
                    </div>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {db.tbm.length > 0 && (
              <Command.Group
                heading="Toolbox Meeting (TBM)"
                className="mt-2 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[var(--text-muted)]"
              >
                {db.tbm.slice(0, 6).map((t) => (
                  <Command.Item
                    key={t.id}
                    value={`tbm briefing ${t.topic} ${t.area} ${t.speaker} ${t.hazards}`}
                    onSelect={() => navigate('tbm')}
                    className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm text-[var(--text-secondary)] aria-selected:bg-[var(--accent-soft)] aria-selected:text-[var(--text-primary)]"
                  >
                    <Megaphone className="h-4 w-4 text-[var(--accent)] shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-medium text-[var(--text-primary)]">
                        {t.topic}
                      </div>
                      <div className="truncate text-[11px] text-[var(--text-muted)]">
                        {t.area} · {t.participants} peserta
                      </div>
                    </div>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            <Command.Group
              heading="Regulasi K3"
              className="mt-2 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[var(--text-muted)]"
            >
              {REGULATIONS.slice(0, 10).map((reg) => (
                <Command.Item
                  key={reg.nomor}
                  value={`regulasi ${reg.kategori} ${reg.nomor} ${reg.judul}`}
                  onSelect={() => navigate('regulasi')}
                  className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm text-[var(--text-secondary)] aria-selected:bg-[var(--accent-soft)] aria-selected:text-[var(--text-primary)]"
                >
                  <BookOpen className="h-4 w-4 text-[var(--status-info)] shrink-0" />
                  <span className="flex-1 truncate text-xs">
                    <strong className="text-[var(--text-primary)]">{reg.nomor}</strong> —{' '}
                    {reg.judul}
                  </span>
                  <ExternalLink className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group
              heading="Aksi Cepat"
              className="mt-2 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[var(--text-muted)]"
            >
              {onQuickCapture && (
                <Command.Item
                  value="aksi lapor temuan cepat bahaya nearmiss"
                  onSelect={() => {
                    onOpenChange(false);
                    onQuickCapture();
                  }}
                  className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-primary)] aria-selected:bg-[var(--accent-soft)]"
                >
                  <Plus className="h-4 w-4 text-[var(--accent)]" />
                  <span className="flex-1">Lapor Temuan Cepat dari Sini</span>
                  <kbd className="rounded border border-[var(--border-default)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                    N
                  </kbd>
                </Command.Item>
              )}
              {onOpenHandover && (
                <Command.Item
                  value="aksi serah terima shift handover logbook laporan whatsapp"
                  onSelect={() => {
                    onOpenChange(false);
                    onOpenHandover();
                  }}
                  className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-primary)] aria-selected:bg-[var(--accent-soft)]"
                >
                  <Users className="h-4 w-4 text-[var(--accent)]" />
                  <span className="flex-1">Serah Terima Shift &amp; Salin Ringkasan WA</span>
                  <kbd className="rounded border border-[var(--border-default)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                    H
                  </kbd>
                </Command.Item>
              )}
              <Command.Item
                value="aksi kontras tinggi lapangan outdoor sunlight mode"
                onSelect={() => {
                  toggleOutdoor();
                  onOpenChange(false);
                }}
                className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-xs text-[var(--text-secondary)] aria-selected:bg-[var(--accent-soft)] aria-selected:text-[var(--text-primary)]"
              >
                <ClipboardCopy className="h-4 w-4 text-[var(--accent)]" />
                <span>
                  {outdoor ? 'Matikan' : 'Aktifkan'} Mode Kontras Lapangan (Outdoor)
                </span>
              </Command.Item>
              <Command.Item
                value="aksi tema terang gelap toggle theme"
                onSelect={() => {
                  toggleTheme();
                  onOpenChange(false);
                }}
                className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-xs text-[var(--text-secondary)] aria-selected:bg-[var(--accent-soft)] aria-selected:text-[var(--text-primary)]"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4 text-[var(--accent)]" />
                ) : (
                  <Moon className="h-4 w-4 text-[var(--accent)]" />
                )}
                <span>Ganti Tema ({theme === 'dark' ? 'Terang' : 'Gelap'})</span>
              </Command.Item>
              <Command.Item
                value="aksi mode padat nyaman density"
                onSelect={() => {
                  toggleDensity();
                  onOpenChange(false);
                }}
                className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-xs text-[var(--text-secondary)] aria-selected:bg-[var(--accent-soft)] aria-selected:text-[var(--text-primary)]"
              >
                <Layers className="h-4 w-4 text-[var(--accent)]" />
                <span>Ubah Kepadatan Tampilan (Padat / Nyaman)</span>
              </Command.Item>
              <Command.Item
                value="aksi sinkron supabase sync cloud"
                onSelect={() => {
                  void forceCloudSync();
                  onOpenChange(false);
                }}
                className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-xs text-[var(--text-secondary)] aria-selected:bg-[var(--accent-soft)] aria-selected:text-[var(--text-primary)]"
              >
                <CloudUpload className="h-4 w-4 text-[var(--accent)]" />
                <span>Sinkronkan Sekarang ke Supabase</span>
              </Command.Item>
              <Command.Item
                value="aksi pintasan keyboard shortcuts"
                onSelect={() => {
                  onOpenChange(false);
                  onOpenShortcuts();
                }}
                className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-xs text-[var(--text-secondary)] aria-selected:bg-[var(--accent-soft)] aria-selected:text-[var(--text-primary)]"
              >
                <Keyboard className="h-4 w-4 text-[var(--accent)]" />
                <span>Lihat Daftar Pintasan Keyboard</span>
              </Command.Item>
            </Command.Group>
          </Command.List>

          <div className="flex items-center justify-between border-t border-[var(--border-default)] bg-[var(--bg-elevated)]/60 px-4 py-2 font-mono text-[10px] text-[var(--text-muted)]">
            <span>↑↓ Navigasi · Enter Buka</span>
            <span>/ atau Ctrl+K</span>
          </div>
        </Command>
      </div>
    </div>
  );
}
