'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Plus, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { FREQ_LEVELS, SEV_LEVELS, createUid } from '@/lib/hse/constants';
import { calcRiskCategory, todayIso } from '@/lib/hse/calculations';
import { useHse } from '@/lib/store/hse-store';
import {
  Button,
  RiskBadge,
  fieldInputClass,
  fieldLabelClass,
} from '@/components/ui/primitives';
import { SlideDrawer } from '@/components/ui/slide-drawer';
import type { FrequencyLevel, SeverityLevel } from '@/types/hse';

interface QuickCaptureDrawerProps {
  open: boolean;
  onClose: () => void;
  onCreated?: () => void;
}

/**
 * Lapor Temuan Cepat dari modul mana saja (shortcut keyboard N atau navbar).
 * Menghitung kategori risiko IBPR 5x5 secara otomatis sebelum disimpan ke store.
 */
export function QuickCaptureDrawer({
  open,
  onClose,
  onCreated,
}: QuickCaptureDrawerProps) {
  const { updateDb } = useHse();
  const [location, setLocation] = useState('');
  const [desc, setDesc] = useState('');
  const [pic, setPic] = useState('');
  const [freq, setFreq] = useState<FrequencyLevel>('Sedang');
  const [sev, setSev] = useState<SeverityLevel>('Sedang');
  const [deadline, setDeadline] = useState('');

  const riskCat = calcRiskCategory(freq, sev);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!desc.trim()) {
      toast.error('Isi deskripsi temuan atau kondisi tidak aman.');
      return;
    }

    const today = todayIso();
    updateDb((prev) => ({
      ...prev,
      findings: [
        {
          id: createUid(),
          date: today,
          location: location.trim() || 'Area Kerja Umum',
          desc: desc.trim(),
          freq,
          sev,
          cat: riskCat,
          pic: pic.trim(),
          deadline,
          status: 'Open',
          source: 'Lapor Cepat',
        },
        ...prev.findings,
      ],
    }));

    toast.success(`Temuan cepat (${riskCat}) masuk ke antrean CAPA.`);
    setLocation('');
    setDesc('');
    setPic('');
    setFreq('Sedang');
    setSev('Sedang');
    setDeadline('');
    onClose();
    onCreated?.();
  };

  return (
    <SlideDrawer
      open={open}
      onClose={onClose}
      title="Lapor Temuan Cepat"
      description="Catat bahaya, kondisi tidak aman, atau near-miss dari modul mana pun tanpa berpindah halaman."
      widthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center justify-between rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 px-3.5 py-2.5">
          <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <ShieldAlert className="h-4 w-4 text-[var(--accent)]" />
            <span>Kategori Matriks IBPR</span>
          </div>
          <motion.div
            key={riskCat}
            initial={{ scale: 0.9, opacity: 0.6 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
          >
            <RiskBadge category={riskCat} />
          </motion.div>
        </div>

        <div>
          <label htmlFor="qc-desc" className={fieldLabelClass}>
            Deskripsi Temuan / Bahaya *
          </label>
          <textarea
            id="qc-desc"
            rows={3}
            required
            autoFocus
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="mis. Kabel power panel pompa terjepit tanpa pelindung karet di jalur pejalan kaki"
            className={fieldInputClass}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="qc-loc" className={fieldLabelClass}>
              Area / Lokasi
            </label>
            <input
              id="qc-loc"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="mis. Workshop B / Lini 2"
              className={fieldInputClass}
            />
          </div>
          <div>
            <label htmlFor="qc-pic" className={fieldLabelClass}>
              PIC Tindak Lanjut
            </label>
            <input
              id="qc-pic"
              type="text"
              value={pic}
              onChange={(e) => setPic(e.target.value)}
              placeholder="Nama penanggung jawab"
              className={fieldInputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="qc-freq" className={fieldLabelClass}>
              Frekuensi
            </label>
            <select
              id="qc-freq"
              value={freq}
              onChange={(e) => setFreq(e.target.value as FrequencyLevel)}
              className={fieldInputClass}
            >
              {FREQ_LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="qc-sev" className={fieldLabelClass}>
              Keparahan
            </label>
            <select
              id="qc-sev"
              value={sev}
              onChange={(e) => setSev(e.target.value as SeverityLevel)}
              className={fieldInputClass}
            >
              {SEV_LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="qc-due" className={fieldLabelClass}>
              Tenggat CAPA
            </label>
            <input
              id="qc-due"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className={fieldInputClass}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-[var(--border-default)] pt-3">
          <Button type="button" variant="ghost" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit">
            <Plus className="h-4 w-4" />
            <span>Simpan Temuan</span>
          </Button>
        </div>
      </form>
    </SlideDrawer>
  );
}
