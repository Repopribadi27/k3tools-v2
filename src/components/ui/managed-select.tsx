'use client';

import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useHse } from '@/lib/store/hse-store';

interface ManagedSelectProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  /** Kunci penyimpanan pilihan custom, mis. 'jenis-inspeksi'. */
  optionsKey: string;
  /** Pilihan bawaan (tidak bisa dihapus). */
  defaults: string[];
  className?: string;
  'aria-label'?: string;
}

const ADD = '__k3_add__';
const MANAGE = '__k3_manage__';

/**
 * Select dengan pilihan yang bisa ditambah & dihapus sendiri oleh pengguna.
 * Pilihan custom tersimpan di database dan ikut tersinkron ke Supabase,
 * sehingga daftar (jenis inspeksi, izin kerja, APAR, dst.) berlaku
 * universal untuk semua industri — bukan hanya satu jenis tempat kerja.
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
  const { db, addCustomOption, removeCustomOption } = useHse();
  const custom = (db.customOptions?.[optionsKey] ?? []).filter(
    (c) => !defaults.includes(c)
  );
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
    if (!defaults.includes(v) && !custom.includes(v)) {
      addCustomOption(optionsKey, v);
    }
    onChange(v);
    setDraft('');
    setMode(null);
  };

  const remove = (v: string) => {
    removeCustomOption(optionsKey, v);
    if (value === v) onChange(defaults[0] ?? '');
  };

  return (
    <div>
      <select
        id={id}
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => handleSelect(e.target.value)}
        className={className}
      >
        {defaults.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
        {custom.map((o) => (
          <option key={o} value={o}>
            {o} (pilihan sendiri)
          </option>
        ))}
        <option value={ADD}>＋ Tambah pilihan sendiri…</option>
        {custom.length > 0 && (
          <option value={MANAGE}>Kelola pilihan sendiri…</option>
        )}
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
            placeholder="Tulis pilihan baru…"
            aria-label="Pilihan baru"
            className={cn(className, 'min-w-0 flex-1')}
          />
          <button
            type="button"
            onClick={submitAdd}
            aria-label="Simpan pilihan baru"
            className="k3-sheen flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-[var(--accent)] text-[var(--accent-fg)]"
          >
            <Check className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setMode(null)}
            aria-label="Batal"
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-default)] text-[var(--text-secondary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {mode === 'manage' && (
        <div className="mt-2 space-y-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-2.5">
          <div className="text-[11px] font-medium text-[var(--text-muted)]">
            Pilihan sendiri — ketuk × untuk menghapus:
          </div>
          <div className="flex flex-wrap gap-1.5">
            {custom.map((o) => (
              <span
                key={o}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] py-1 pl-2.5 pr-1.5 text-[11.5px] font-medium text-[var(--text-primary)]"
              >
                {o}
                <button
                  type="button"
                  onClick={() => remove(o)}
                  aria-label={`Hapus pilihan ${o}`}
                  className="flex h-4.5 w-4.5 cursor-pointer items-center justify-center rounded-full text-[var(--text-muted)] transition-colors hover:text-[var(--status-danger)]"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setMode(null)}
            className="cursor-pointer text-[11.5px] font-semibold text-[var(--accent-ink)]"
          >
            Selesai
          </button>
        </div>
      )}
    </div>
  );
}
