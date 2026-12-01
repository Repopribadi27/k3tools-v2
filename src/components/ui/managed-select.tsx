'use client';

import React, { useState } from 'react';
import { Check, Plus, RotateCcw, Settings2, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useHse } from '@/lib/store/hse-store';

interface ManagedSelectProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  /** Kunci penyimpanan pilihan custom, mis. 'jenis-inspeksi'. */
  optionsKey: string;
  /** Pilihan bawaan awal (kini juga dapat disembunyikan/dihapus & dipulihkan). */
  defaults: string[];
  className?: string;
  'aria-label'?: string;
}

const ADD = '__k3_add__';
const MANAGE = '__k3_manage__';

/**
 * Select universal dengan opsi tambah & hapus penuh untuk pilihan bawaan maupun kustom.
 * Pilihan tersimpan di db.customOptions sehingga berlaku di seluruh sektor industri.
 */
export function ManagedSelect({
  id,
  value,
  onChange,
  optionsKey,
  defaults,
  className,
  'aria-label': ariaLabel,
}: ManagedSelectProps) {
  const { db, addCustomOption, removeCustomOption, updateDb } = useHse();
  const hiddenKey = `__hidden__${optionsKey}`;
  const hiddenDefaults = db.customOptions?.[hiddenKey] ?? [];
  const visibleDefaults = defaults.filter((d) => !hiddenDefaults.includes(d));
  const custom = (db.customOptions?.[optionsKey] ?? []).filter(
    (c) => !defaults.includes(c)
  );
  const allOptions = [...visibleDefaults, ...custom];

  const [mode, setMode] = useState<'add' | 'manage' | null>(null);
  const [draft, setDraft] = useState('');

  const handleSelect = (v: string) => {
    if (v === ADD) {
      setMode('add');
      return;
    }
    if (v === MANAGE) {
      setMode('manage');
      return;
    }
    onChange(v);
  };

  const submitAdd = () => {
    const v = draft.trim();
    if (!v) return;
    if (hiddenDefaults.includes(v)) {
      updateDb((prev) => ({
        ...prev,
        customOptions: {
          ...prev.customOptions,
          [hiddenKey]: (prev.customOptions?.[hiddenKey] ?? []).filter((x) => x !== v),
        },
      }));
    } else if (!defaults.includes(v) && !custom.includes(v)) {
      addCustomOption(optionsKey, v);
    }
    onChange(v);
    setDraft('');
    setMode(null);
  };

  const removeOption = (v: string) => {
    if (allOptions.length <= 1) return;
    if (custom.includes(v)) {
      removeCustomOption(optionsKey, v);
    } else {
      updateDb((prev) => {
        const cur = prev.customOptions?.[hiddenKey] ?? [];
        if (cur.includes(v)) return prev;
        return {
          ...prev,
          customOptions: {
            ...prev.customOptions,
            [hiddenKey]: [...cur, v],
          },
        };
      });
    }
    if (value === v) {
      const nextFallback = allOptions.find((o) => o !== v) ?? '';
      onChange(nextFallback);
    }
  };

  const restoreDefaults = () => {
    updateDb((prev) => ({
      ...prev,
      customOptions: {
        ...prev.customOptions,
        [hiddenKey]: [],
      },
    }));
    if (!allOptions.includes(value) && defaults[0]) {
      onChange(defaults[0]);
    }
  };

  return (
    <div>
      <select
        id={id}
        aria-label={ariaLabel}
        value={allOptions.includes(value) ? value : value || allOptions[0] || ''}
        onChange={(e) => handleSelect(e.target.value)}
        className={className}
      >
        {!allOptions.includes(value) && value && (
          <option value={value}>{value}</option>
        )}
        {visibleDefaults.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
        {custom.map((o) => (
          <option key={o} value={o}>
            {o} ★
          </option>
        ))}
        <option value={ADD}>＋ Tambah pilihan baru…</option>
        <option value={MANAGE}>⚙ Kelola / Hapus pilihan…</option>
      </select>

      {mode === 'add' && (
        <div className="mt-2 flex items-center gap-2">
          <input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                submitAdd();
              }
            }}
            placeholder="Tulis pilihan baru (bebas sektor)…"
            aria-label="Pilihan baru"
            className={cn(className, 'min-w-0 flex-1')}
          />
          <button
            type="button"
            onClick={submitAdd}
            aria-label="Simpan pilihan baru"
            className="k3-sheen flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[image:var(--btn-grad)] text-[var(--accent-fg)]"
          >
            <Check className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setMode(null)}
            aria-label="Batal"
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-default)] text-[var(--text-secondary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {mode === 'manage' && (
        <div className="mt-2 space-y-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider text-[var(--text-muted)]">
              <Settings2 className="h-3.5 w-3.5 text-[var(--accent)]" />
              Kelola Daftar ({allOptions.length} aktif)
            </span>
            <button
              type="button"
              onClick={() => setMode('add')}
              className="inline-flex items-center gap-1 font-mono text-[10.5px] font-semibold text-[var(--accent-ink)] hover:underline cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              Tambah
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {allOptions.map((o) => {
              const isCustom = custom.includes(o);
              return (
                <span
                  key={o}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full border py-1 pl-2.5 pr-1.5 text-[11.5px] font-medium',
                    isCustom
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  )}
                >
                  <span>{o}</span>
                  {allOptions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeOption(o)}
                      aria-label={`Hapus pilihan ${o}`}
                      title={`Hapus ${o}`}
                      className="flex h-4 w-4 cursor-pointer items-center justify-center rounded-full text-[var(--text-muted)] transition-colors hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger)]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </span>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--border-subtle)]">
            {hiddenDefaults.length > 0 ? (
              <button
                type="button"
                onClick={restoreDefaults}
                className="inline-flex items-center gap-1 cursor-pointer text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Pulihkan bawaan ({hiddenDefaults.length})</span>
              </button>
            ) : (
              <span className="text-[10.5px] text-[var(--text-muted)]">
                Ketuk × untuk menghapus opsi yang tidak relevan
              </span>
            )}
            <button
              type="button"
              onClick={() => setMode(null)}
              className="cursor-pointer rounded-lg bg-[var(--bg-surface)] border border-[var(--border-default)] px-2.5 py-1 text-[11.5px] font-semibold text-[var(--accent-ink)]"
            >
              Selesai
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
