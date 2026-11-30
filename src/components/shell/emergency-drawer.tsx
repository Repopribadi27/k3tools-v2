'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Flame,
  HeartPulse,
  PhoneCall,
  Plus,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { createUid } from '@/lib/hse/constants';
import { useHse } from '@/lib/store/hse-store';
import { cn } from '@/lib/utils';
import {
  Button,
  StatusPill,
  fieldInputClass,
  fieldLabelClass,
} from '@/components/ui/primitives';
import { SlideDrawer } from '@/components/ui/slide-drawer';

export function EmergencyDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { db, updateDb } = useHse();
  const [tab, setTab] = useState<'kontak' | 'apar' | 'p3k'>('kontak');
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [phone, setPhone] = useState('');

  const contacts = db.emergencyContacts || [];

  const handleAddContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      toast.error('Isi nama dan nomor telepon darurat.');
      return;
    }
    updateDb((prev) => ({
      ...prev,
      emergencyContacts: [
        ...(prev.emergencyContacts || []),
        {
          id: createUid(),
          name: name.trim(),
          role: role.trim() || 'Kontak Site',
          phone: phone.trim(),
        },
      ],
    }));
    setName('');
    setRole('');
    setPhone('');
    toast.success('Kontak darurat ditambahkan');
  };

  return (
    <SlideDrawer
      open={open}
      onClose={onClose}
      title="Tanggap Darurat & P3K Lapangan"
      description="Panduan cepat kondisi darurat, klasifikasi APAR, dan nomor kontak K3."
      widthClass="max-w-xl"
    >
      <div className="space-y-5">
        {/* Tabs */}
        <div className="grid grid-cols-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] p-1">
          {(
            [
              { id: 'kontak', label: 'Kontak Darurat', Icon: PhoneCall },
              { id: 'apar', label: 'Kelas APAR', Icon: Flame },
              { id: 'p3k', label: 'Protokol P3K', Icon: HeartPulse },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={cn(
                  'relative flex items-center justify-center gap-1 rounded-lg px-1.5 py-2 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer',
                  active
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="em-tab-pill"
                    transition={{ type: 'spring', duration: 0.28, bounce: 0.12 }}
                    className="absolute inset-0 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-strong)]"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5 shrink-0 text-[var(--status-danger)]" />
                <span className="relative z-10 truncate">{label}</span>
              </button>
            );
          })}
        </div>

        {tab === 'kontak' && (
          <div className="space-y-4">
            <div className="space-y-2.5">
              {contacts.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 p-3.5"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--text-primary)]">
                      {c.name}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {c.role}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={`tel:${c.phone.replace(/[^0-9+]/g, '')}`}
                      className="rounded-lg border border-[var(--status-danger)]/35 bg-[var(--status-danger-bg)] px-3 py-1.5 font-mono text-xs font-bold text-[var(--status-danger)] hover:brightness-110"
                    >
                      {c.phone}
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        updateDb((prev) => ({
                          ...prev,
                          emergencyContacts: (prev.emergencyContacts || []).filter(
                            (x) => x.id !== c.id
                          ),
                        }));
                        toast.success('Kontak dihapus');
                      }}
                      aria-label="Hapus kontak"
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-default)] text-[var(--text-muted)] hover:text-[var(--status-danger)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleAddContact}
              className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/40 p-4 space-y-3"
            >
              <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                Tambah Kontak Internal / Faskes Terdekat
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="ec-name" className={fieldLabelClass}>
                    Nama Instansi / Petugas *
                  </label>
                  <input
                    id="ec-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="mis. Klinik Mitra Sehat"
                    className={fieldInputClass}
                  />
                </div>
                <div>
                  <label htmlFor="ec-role" className={fieldLabelClass}>
                    Peran / Keterangan
                  </label>
                  <input
                    id="ec-role"
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="mis. Rujukan Kecelakaan Kerja"
                    className={fieldInputClass}
                  />
                </div>
              </div>
              <div className="flex gap-2 items-end">
                <div className="flex-1">
                  <label htmlFor="ec-phone" className={fieldLabelClass}>
                    Nomor Telepon / Ext *
                  </label>
                  <input
                    id="ec-phone"
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0812-xxxx-xxxx"
                    className={fieldInputClass}
                  />
                </div>
                <Button type="submit" size="md">
                  <Plus className="h-4 w-4" />
                  <span>Tambah</span>
                </Button>
              </div>
            </form>
          </div>
        )}

        {tab === 'apar' && (
          <div className="space-y-3 text-xs">
            <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3.5 text-[var(--text-primary)]">
              <strong className="block font-display text-sm mb-1">
                Metode T.A.T.A / P.A.S.S Penggunaan APAR:
              </strong>
              1. <strong>Pull</strong> (Tarik pin pengaman) · 2.{' '}
              <strong>Aim</strong> (Arahkan ke dasar api) · 3.{' '}
              <strong>Squeeze</strong> (Tekan tuas) · 4.{' '}
              <strong>Sweep</strong> (Sapukan merata searah angin).
            </div>

            {[
              {
                cls: 'Kelas A',
                material: 'Kayu, kertas, kain, plastik, serbuk gergaji',
                media: 'Air, Foam, Dry Chemical Powder',
                tone: 'ok' as const,
              },
              {
                cls: 'Kelas B',
                material: 'Thinner, cat pelarut, solar, oli, bahan cair mudah terbakar',
                media: 'CO2, Foam, Dry Chemical Powder',
                tone: 'warn' as const,
              },
              {
                cls: 'Kelas C',
                material: 'Panel listrik, motor mesin bertegangan, instalasi kabel',
                media: 'CO2 atau Clean Agent (Non-konduktif)',
                tone: 'high' as const,
              },
              {
                cls: 'Kelas D',
                material: 'Logam mudah terbakar (magnesium, natrium, titanium)',
                media: 'Powder Khusus Kelas D (Dilarang pakai air)',
                tone: 'danger' as const,
              },
            ].map((row) => (
              <div
                key={row.cls}
                className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 p-3.5 space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <StatusPill label={row.cls} tone={row.tone} />
                  <span className="font-mono text-[11px] font-semibold text-[var(--text-primary)]">
                    {row.media}
                  </span>
                </div>
                <p className="text-[var(--text-secondary)]">
                  Media terbakar: {row.material}
                </p>
              </div>
            ))}
          </div>
        )}

        {tab === 'p3k' && (
          <div className="space-y-3 text-xs">
            <div className="flex items-center gap-2 rounded-xl border border-[var(--status-danger)]/35 bg-[var(--status-danger-bg)] p-3 text-[var(--status-danger)]">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>
                Acuan Permenaker No. 15 Tahun 2008 tentang P3K di Tempat Kerja.
              </span>
            </div>

            {[
              {
                step: '1. Amankan Area & Matikan Sumber Energi',
                detail:
                  'Hentikan mesin (E-stop), isolasi sumber listrik (LOTO), dan pastikan penolong memakai APD.',
              },
              {
                step: '2. Evaluasi Kesadaran & Jalan Napas (DRABC)',
                detail:
                  'Cek respons korban, periksa napas, dan segera hubungi ambulans / tim medis bila tidak sadar.',
              },
              {
                step: '3. Kontrol Perdarahan & Luka Terbuka',
                detail:
                  'Tekan luka dengan kasa steril dari kotak P3K, posisikan lebih tinggi dari jantung bila memungkinkan.',
              },
              {
                step: '4. Kontaminasi Bahan Kimia / Thinner',
                detail:
                  'Bilas mata atau kulit di emergency eyewash / air mengalir minimal 15 menit tanpa menggosok.',
              },
              {
                step: '5. Evakuasi & Dokumentasi Insiden',
                detail:
                  'Rujuk ke klinik/RS rujukan dan catat kejadian beserta analisis penyebab ke modul Kecelakaan.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 p-3.5"
              >
                <div className="font-semibold text-[var(--text-primary)]">
                  {item.step}
                </div>
                <p className="mt-1 text-[var(--text-secondary)] leading-relaxed">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </SlideDrawer>
  );
}
