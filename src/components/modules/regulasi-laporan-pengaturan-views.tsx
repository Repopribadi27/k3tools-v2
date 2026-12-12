'use client';

import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Building2,
  Check,
  CloudUpload,
  Database,
  Download,
  ExternalLink,
  FileBarChart2,
  Printer,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { INDUSTRY_PROFILES, REGULATIONS, createUid } from '@/lib/hse/constants';
import {
  calcRiskCategory,
  dailyScore,
  exportCsv,
  formatDateId,
  formatNumberId,
  statsForYear,
  todayIso,
} from '@/lib/hse/calculations';
import { useHse } from '@/lib/store/hse-store';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';
import {
  Button,
  EmptyState,
  PageHeader,
  Panel,
  PanelHeader,
  StatusPill,
  fieldInputClass,
  fieldLabelClass,
} from '@/components/ui/primitives';
import { PaletteSwitcher } from '@/components/ui/palette-switcher';
import type { HseDatabase } from '@/types/hse';

/* ===================== MODUL 14: PERPUSTAKAAN REGULASI ===================== */
export function RegulasiView() {
  const [query, setQuery] = useState('');
  const [katFilter, setKatFilter] = useState<string>('Semua');

  const categories = ['Semua', 'UU', 'PP', 'Permenaker', 'Kepmenaker', 'Lainnya'];

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return REGULATIONS.filter((r) => {
      if (katFilter !== 'Semua' && r.kategori !== katFilter) return false;
      if (!q) return true;
      return `${r.kategori} ${r.nomor} ${r.judul}`.toLowerCase().includes(q);
    });
  }, [query, katFilter]);

  return (
    <div className="space-y-6">
      <PageHeader
        icon={BookOpen}
        eyebrow="Modul 14 — Perpustakaan Regulasi"
        title="Regulasi K3 Terverifikasi (27 Dasar Hukum)"
        description="Akses cepat ke teks resmi peraturan K3 di JDIH Kemnaker beserta referensi pendukungnya."
      />

      <Panel>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setKatFilter(c)}
                className={cn(
                  'rounded-full border px-3 py-1 font-mono text-xs font-medium transition-colors cursor-pointer',
                  katFilter === c
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                )}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari APAR, P2K3, konstruksi, SMK3..."
              className={cn(fieldInputClass, 'pl-9 py-1.5')}
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="Tidak ada regulasi yang cocok"
            description="Coba kata kunci atau kategori lain."
          />
        ) : (
          <>
            {/* Mobile Regulations Cards */}
            <div className="space-y-2.5 md:hidden">
              {filtered.map((r) => (
                <div
                  key={r.nomor}
                  className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <StatusPill label={r.kategori} tone="info" />
                    <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
                      {r.nomor}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {r.judul}
                  </p>
                  <div className="pt-1">
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--accent)]"
                    >
                      <span>Buka Teks Resmi</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-default)] font-mono text-[10.5px] uppercase tracking-wider text-[var(--text-muted)]">
                    <th className="py-2.5 pr-3">Jenis</th>
                    <th className="py-2.5 pr-3">Nomor Peraturan</th>
                    <th className="py-2.5 pr-3">Judul</th>
                    <th className="py-2.5 text-right">Tautan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-default)]">
                  {filtered.map((r) => (
                    <tr key={r.nomor} className="hover:bg-[var(--bg-elevated)]/50">
                      <td className="py-3 pr-3">
                        <StatusPill label={r.kategori} tone="info" />
                      </td>
                      <td className="py-3 pr-3 font-mono text-xs font-bold text-[var(--text-primary)] whitespace-nowrap">
                        {r.nomor}
                      </td>
                      <td className="py-3 pr-3 text-sm text-[var(--text-secondary)]">
                        {r.judul}
                      </td>
                      <td className="py-3 text-right">
                        <a
                          href={r.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors whitespace-nowrap"
                        >
                          <span>Teks Resmi</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Panel>
    </div>
  );
}

/* ===================== MODUL 15: LAPORAN K3 ===================== */
export function LaporanView() {
  const { db, user } = useHse();
  const [reportYear, setReportYear] = useState(new Date().getFullYear());

  const years = useMemo(() => {
    const set = new Set<string>([
      String(new Date().getFullYear()),
      ...db.incidents.map((i) => (i.date || '').slice(0, 4)).filter(Boolean),
      ...db.inspections.map((i) => (i.date || '').slice(0, 4)).filter(Boolean),
    ]);
    return [...set].sort().reverse();
  }, [db.incidents, db.inspections]);

  const st = useMemo(() => statsForYear(db, reportYear), [db, reportYear]);
  const inspYear = db.inspections.filter((i) =>
    (i.date || '').startsWith(String(reportYear))
  );
  const findingsYear = db.findings.filter((f) =>
    (f.date || '').startsWith(String(reportYear))
  );
  const openFindings = db.findings.filter((f) => f.status !== 'Close');
  const ibprEkstrim = db.ibpr.filter(
    (r) => calcRiskCategory(r.frekuensi, r.keparahan) === 'Ekstrim'
  ).length;
  const ibprTinggi = db.ibpr.filter(
    (r) => calcRiskCategory(r.frekuensi, r.keparahan) === 'Tinggi'
  ).length;

  const byInjury = (c: string) =>
    db.incidents.filter(
      (i) =>
        (i.date || '').startsWith(String(reportYear)) &&
        (i.jenis || 'Kecelakaan Kerja') === 'Kecelakaan Kerja' &&
        i.cat === c
    ).length;

  return (
    <div className="space-y-6">
      <div className="no-print">
        <PageHeader
          icon={FileBarChart2}
          eyebrow="Modul 15 — Laporan Resmi"
          title="Laporan K3 Siap Cetak"
          description="Ringkasan tahunan terstruktur untuk rapat P2K3 atau pelaporan manajemen. Klik Cetak / Simpan PDF untuk menyimpan dokumen formal bersih."
          actions={
            <>
              <select
                aria-label="Tahun laporan"
                value={String(reportYear)}
                onChange={(e) => setReportYear(Number(e.target.value))}
                className="h-10 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    Tahun {y}
                  </option>
                ))}
              </select>
              <Button
                variant="ghost"
                size="md"
                onClick={() => {
                  exportCsv(
                    `laporan-k3-${reportYear}`,
                    ['Indikator', 'Nilai'],
                    [
                      ['Tahun', reportYear],
                      ['Total kasus kecelakaan kerja', st.incCount],
                      ['Kasus LTI', st.ltiCount],
                      ['Total hari hilang', st.lostDays],
                      ['Total jam kerja', st.hours],
                      ['Pekerja terpapar', st.exposed],
                      ['Frequency Rate (FR)', formatNumberId(st.fr)],
                      ['Severity Rate (SR)', formatNumberId(st.sr)],
                      ['ALTR', formatNumberId(st.altr)],
                      ['Incidence Rate %', formatNumberId(st.ir)],
                      ['Total inspeksi tahun ini', inspYear.length],
                      ['Temuan terbuka saat ini', openFindings.length],
                    ]
                  );
                  toast.success(`Ringkasan laporan ${reportYear} diunduh`);
                }}
              >
                <Download className="h-4 w-4" />
                <span>Ekspor Excel</span>
              </Button>
              <Button size="md" onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                <span>Cetak / Simpan PDF</span>
              </Button>
            </>
          }
        />
      </div>

      {/* Formal White-Paper Report Container */}
      <div className="print-only-container rounded-2xl border border-[var(--border-default)] bg-white p-8 text-neutral-900 shadow-sm">
        <div className="border-b border-neutral-300 pb-4">
          <h2 className="font-display text-2xl font-bold text-neutral-950">
            Laporan Keselamatan dan Kesehatan Kerja (K3) — Tahun {reportYear}
          </h2>
          <p className="mt-1 text-xs text-neutral-600">
            Disusun oleh {user?.name || 'Petugas K3'} · Dicetak pada{' '}
            {new Date().toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}{' '}
            dari K3Tools
          </p>
        </div>

        <div className="mt-6 space-y-6 text-sm">
          <section>
            <h3 className="font-display text-base font-bold text-neutral-950 mb-2">
              1. Statistik Kecelakaan (PER.03/MEN/1998)
            </h3>
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-neutral-300 text-neutral-600">
                  <th className="py-2 pr-4">Indikator</th>
                  <th className="py-2">Nilai</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                <tr>
                  <td className="py-2 pr-4">Total kasus kecelakaan kerja</td>
                  <td className="py-2 font-semibold">
                    {st.incCount} (Ringan {byInjury('Ringan')}, Sedang{' '}
                    {byInjury('Sedang')}, Berat {byInjury('Berat')}, Fatal{' '}
                    {byInjury('Fatal')})
                  </td>
                </tr>
                <tr>
                  <td className="py-2 pr-4">Kasus LTI / Total hari hilang</td>
                  <td className="py-2">
                    {st.ltiCount} kasus / {st.lostDays} hari
                  </td>
                </tr>
                <tr>
                  <td className="py-2 pr-4">Basis jam kerja / pekerja terpapar</td>
                  <td className="py-2">
                    {st.hours.toLocaleString('id-ID')} jam / {st.exposed} orang
                  </td>
                </tr>
                <tr>
                  <td className="py-2 pr-4">Frequency Rate (FR)</td>
                  <td className="py-2 font-mono">{formatNumberId(st.fr)}</td>
                </tr>
                <tr>
                  <td className="py-2 pr-4">Severity Rate (SR)</td>
                  <td className="py-2 font-mono">{formatNumberId(st.sr)}</td>
                </tr>
                <tr>
                  <td className="py-2 pr-4">ALTR</td>
                  <td className="py-2 font-mono">{formatNumberId(st.altr)}</td>
                </tr>
                <tr>
                  <td className="py-2 pr-4">Incidence Rate (%)</td>
                  <td className="py-2 font-mono">{formatNumberId(st.ir)}%</td>
                </tr>
              </tbody>
            </table>
          </section>

          <section>
            <h3 className="font-display text-base font-bold text-neutral-950 mb-1">
              2. Inspeksi &amp; Temuan Lapangan
            </h3>
            <p className="text-xs text-neutral-700 mb-3">
              Total inspeksi terstruktur tahun {reportYear}:{' '}
              <strong>{inspYear.length} kali</strong> · Temuan tercatat tahun{' '}
              {reportYear}: <strong>{findingsYear.length}</strong> · Masih terbuka
              saat ini: <strong>{openFindings.length}</strong>.
            </p>
            {openFindings.length > 0 && (
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-neutral-300 text-neutral-600">
                    <th className="py-2 pr-3">Tanggal</th>
                    <th className="py-2 pr-3">Temuan &amp; Lokasi</th>
                    <th className="py-2 pr-3">Risiko</th>
                    <th className="py-2 pr-3">PIC</th>
                    <th className="py-2 pr-3">Tenggat</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {openFindings.map((f) => (
                    <tr key={f.id}>
                      <td className="py-2 pr-3">{formatDateId(f.date)}</td>
                      <td className="py-2 pr-3">
                        {f.desc} ({f.location})
                      </td>
                      <td className="py-2 pr-3">{f.cat}</td>
                      <td className="py-2 pr-3">{f.pic || '–'}</td>
                      <td className="py-2 pr-3">{formatDateId(f.deadline)}</td>
                      <td className="py-2">{f.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <section>
            <h3 className="font-display text-base font-bold text-neutral-950 mb-1">
              3. Ringkasan Register IBPR
            </h3>
            <p className="text-xs text-neutral-700">
              Total baris terpetakan: <strong>{db.ibpr.length}</strong> — Kategori
              Ekstrim: <strong>{ibprEkstrim}</strong>, Kategori Tinggi:{' '}
              <strong>{ibprTinggi}</strong>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

/* ===================== MODUL 16: PENGATURAN & BACKUP ===================== */
export function PengaturanView() {
  const {
    db,
    user,
    syncState,
    schemaMode,
    lastSavedAt,
    supabaseEnabled,
    updateDb,
    forceCloudSync,
    resetToSeed,
    wipeAllData,
    importDatabase,
  } = useHse();

  const [newPass, setNewPass] = useState('');
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [replaceSampleIbpr, setReplaceSampleIbpr] = useState(true);
  const activeSectorId =
    db.customOptions?.['__k3_industry_profile__']?.[0] ||
    INDUSTRY_PROFILES[0]?.id ||
    'universal-manufaktur';

  const handleApplyIndustryProfile = (profileId: string) => {
    const profile = INDUSTRY_PROFILES.find((p) => p.id === profileId);
    if (!profile) return;

    updateDb((prev) => {
      const nextCustom: Record<string, string[]> = {
        ...(prev.customOptions || {}),
        __k3_industry_profile__: [profile.id],
        __k3_daily_groups__: [JSON.stringify(profile.dailyGroups)],
        __k3_tbm_topics__: [...profile.tbmTopics],
        __k3_ptw_precautions__: [...profile.ptwPrecautions],
      };

      const nextIbpr = replaceSampleIbpr
        ? [
            ...prev.ibpr.filter((r) => !r.contoh),
            ...profile.ibprStarters.map((item) => ({
              id: createUid(),
              area: item.area,
              bahaya: item.bahaya,
              risiko: item.risiko,
              frekuensi: item.frekuensi,
              keparahan: item.keparahan,
              cat: calcRiskCategory(item.frekuensi, item.keparahan),
              pengendalian: item.pengendalian,
              contoh: true,
            })),
          ]
        : prev.ibpr;

      return {
        ...prev,
        customOptions: nextCustom,
        ibpr: nextIbpr,
      };
    });

    toast.success(`Profil sektor "${profile.label}" diterapkan ke Inspeksi Harian, TBM, PTW${replaceSampleIbpr ? ' & IBPR' : ''}`);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-hse-${todayIso()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    toast.success('Berkas backup JSON berhasil diunduh');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '')) as Partial<HseDatabase>;
        if (!parsed || !Array.isArray(parsed.findings) || !Array.isArray(parsed.ibpr)) {
          throw new Error('Format JSON tidak dikenali');
        }
        importDatabase(parsed);
      } catch {
        toast.error('Berkas JSON tidak valid atau rusak.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleChangeSupabasePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPass.length < 6) {
      toast.error('Kata sandi baru minimal 6 karakter.');
      return;
    }
    const sb = getSupabaseBrowserClient();
    if (!sb || !user?.cloud) {
      toast.info('Ganti kata sandi hanya tersedia untuk akun Supabase Cloud.');
      return;
    }
    const { error } = await sb.auth.updateUser({ password: newPass });
    if (error) {
      toast.error(`Gagal memperbarui sandi: ${error.message}`);
      return;
    }
    setNewPass('');
    toast.success('Kata sandi Supabase berhasil diperbarui');
  };

  const excelExports: Array<{ label: string; run: () => void }> = [
    {
      label: 'Temuan',
      run: () =>
        exportCsv(
          `temuan-${todayIso()}`,
          ['Tanggal', 'Lokasi', 'Temuan', 'Frekuensi', 'Keparahan', 'Kategori', 'PIC', 'Tenggat', 'Status', 'Sumber'],
          db.findings.map((f) => [f.date, f.location, f.desc, f.freq, f.sev, f.cat, f.pic, f.deadline, f.status, f.source])
        ),
    },
    {
      label: 'Inspeksi K3',
      run: () =>
        exportCsv(
          `inspeksi-${todayIso()}`,
          ['Tanggal', 'Area', 'Jenis', 'Pemeriksa', 'Jumlah Temuan', 'Catatan'],
          db.inspections.map((r) => [r.date, r.area, r.type, r.by, r.items.filter((i) => !i.ok).length, r.note])
        ),
    },
    {
      label: 'Inspeksi Harian',
      run: () =>
        exportCsv(
          `inspeksi-harian-${todayIso()}`,
          ['Tanggal', 'Shift', 'Area', 'Inspektur', 'Skor %', 'Catatan'],
          db.daily.map((r) => [r.date, r.shift, r.area, r.by, dailyScore(r), r.note])
        ),
    },
    {
      label: 'Kecelakaan',
      run: () =>
        exportCsv(
          `kecelakaan-${todayIso()}`,
          ['Tanggal', 'Jenis', 'Korban', 'Kategori', 'LTI', 'Hari Hilang', 'Lokasi', 'Keterangan'],
          db.incidents.map((i) => [i.date, i.jenis, i.victim, i.cat, i.lti ? 'Ya' : 'Tidak', i.ltDays, i.loc, i.desc])
        ),
    },
    {
      label: 'Register IBPR',
      run: () =>
        exportCsv(
          `register-ibpr-${todayIso()}`,
          ['Area', 'Bahaya', 'Risiko', 'Frekuensi', 'Keparahan', 'Kategori'],
          db.ibpr.map((r) => [r.area, r.bahaya, r.risiko, r.frekuensi, r.keparahan, calcRiskCategory(r.frekuensi, r.keparahan)])
        ),
    },
    {
      label: 'Stok APD',
      run: () =>
        exportCsv(
          `stok-apd-${todayIso()}`,
          ['APD', 'Stok Awal'],
          db.apd.map((a) => [a.name, a.stock])
        ),
    },
    {
      label: 'Izin Kerja',
      run: () =>
        exportCsv(
          `izin-kerja-${todayIso()}`,
          ['Nomor', 'Jenis', 'Lokasi', 'PIC', 'Terbit', 'Berlaku Sampai', 'Status'],
          db.permits.map((p) => [p.no, p.jenis, p.lokasi, p.pic, p.date, p.expiry, p.status])
        ),
    },
    {
      label: 'Register APAR',
      run: () =>
        exportCsv(
          `register-apar-${todayIso()}`,
          ['Kode', 'Lokasi', 'Jenis', 'Ukuran', 'Isi Ulang', 'Kondisi'],
          db.apar.map((a) => [a.kode, a.lokasi, a.jenis, a.ukuran, a.exp, a.kondisi])
        ),
    },
    {
      label: 'Kepatuhan',
      run: () =>
        exportCsv(
          `kepatuhan-${todayIso()}`,
          ['Jenis', 'Kewajiban', 'Objek', 'Dasar Regulasi', 'Jatuh Tempo', 'Status'],
          db.compliance.map((c) => [c.jenis, c.nama, c.objek, c.ket, c.due, c.status])
        ),
    },
    {
      label: 'Program Kerja',
      run: () =>
        exportCsv(
          `program-kerja-${todayIso()}`,
          ['Program', 'PIC', 'Jadwal', 'Status'],
          db.programs.map((p) => [p.name, p.pic, p.month, p.status])
        ),
    },
    {
      label: 'Toolbox Meeting',
      run: () =>
        exportCsv(
          `toolbox-meeting-${todayIso()}`,
          ['Tanggal', 'Area', 'Pemateri', 'Topik', 'Peserta', 'Bahaya Utama', 'Catatan'],
          db.tbm.map((t) => [
            t.date,
            t.area,
            t.speaker,
            t.topic,
            t.participants,
            t.hazards,
            t.notes || '',
          ])
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        icon={SlidersHorizontal}
        eyebrow="Modul 16 — Pengaturan & Backup"
        title="Pengaturan Sektor, Supabase & Backup"
        description="Sesuaikan profil sektor industri universal (Inspeksi Harian, TBM, PTW, IBPR), ganti palet warna antarmuka, kelola sinkronisasi cloud Supabase, serta backup JSON & ekspor Excel."
      />

      {/* Mode Palet Warna & Tampilan */}
      <Panel>
        <PanelHeader
          icon={Sparkles}
          title="Palet Warna & Tampilan Sistem"
          subtitle="Ubah tema warna utama antara Coastal Petrol Teal, Garnet Crimson Rose, atau Carbon Graphite dengan gradasi lembut di seluruh modul."
        />
        <PaletteSwitcher variant="card" className="max-w-lg" />
      </Panel>

      {/* Profil Sektor Industri Universal */}
      <Panel>
        <PanelHeader
          icon={Building2}
          title="Profil Sektor & Template K3 Universal"
          subtitle="Terapkan paket checklist Inspeksi Harian, topik TBM, syarat PTW, dan contoh bahaya IBPR sesuai bidang usaha Anda."
          right={
            <label className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[11px] text-[var(--text-secondary)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={replaceSampleIbpr}
                onChange={(e) => setReplaceSampleIbpr(e.target.checked)}
                className="accent-[var(--accent)] h-3.5 w-3.5 rounded"
              />
              <span>Sertakan contoh IBPR sektor</span>
            </label>
          }
        />
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {INDUSTRY_PROFILES.map((profile) => {
            const isActive = activeSectorId === profile.id;
            return (
              <button
                key={profile.id}
                type="button"
                onClick={() => handleApplyIndustryProfile(profile.id)}
                className={cn(
                  'group relative flex flex-col justify-between rounded-xl border p-4 text-left transition-all cursor-pointer',
                  isActive
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]/70 shadow-sm'
                    : 'border-[var(--border-default)] bg-[var(--bg-canvas)]/60 hover:border-[var(--accent-border)] hover:bg-[var(--bg-elevated)]/70'
                )}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-[var(--text-primary)]">
                      <Sparkles
                        className={cn(
                          'h-3.5 w-3.5 shrink-0',
                          isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                        )}
                      />
                      <span>{profile.label}</span>
                    </span>
                    {isActive && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent-fg)]">
                        <Check className="h-3 w-3" />
                        <span>Aktif</span>
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {profile.desc}
                  </p>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5 font-mono text-[10px] text-[var(--text-muted)]">
                  <span className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5 border border-[var(--border-default)]">
                    {profile.dailyGroups.length} grup harian
                  </span>
                  <span className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5 border border-[var(--border-default)]">
                    {profile.tbmTopics.length} topik TBM
                  </span>
                  <span className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5 border border-[var(--border-default)]">
                    {profile.ptwPrecautions.length} syarat PTW
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </Panel>

      {/* Supabase Sync Panel */}
      <Panel>
        <PanelHeader
          title="Status Koneksi & Skema Supabase"
          subtitle={
            supabaseEnabled
              ? 'Variabel lingkungan Supabase aktif dan siap dipakai di Vercel'
              : 'Variabel Supabase belum dikonfigurasi'
          }
          right={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void forceCloudSync()}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Sinkronkan Sekarang</span>
            </Button>
          }
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-xs">
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/60 p-3.5">
            <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
              Mode Sesi
            </div>
            <div className="mt-1 flex items-center gap-2 font-semibold text-[var(--text-primary)]">
              <CloudUpload className="h-4 w-4 text-[var(--accent)]" />
              <span>{user?.cloud ? 'Supabase Cloud + Offline Cache' : 'Lokal Offline'}</span>
            </div>
          </div>
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/60 p-3.5">
            <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
              Mode Tabel Database
            </div>
            <div className="mt-1 flex items-center gap-2 font-semibold text-[var(--text-primary)]">
              <Database className="h-4 w-4 text-[var(--accent)]" />
              <span>
                {schemaMode === 'normalized'
                  ? 'Tabel Relasional v2 (RLS Aktif)'
                  : schemaMode === 'legacy_json'
                    ? 'Kompatibilitas k3_data (v1)'
                    : 'Penyimpanan Browser Lokal'}
              </span>
            </div>
          </div>
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/60 p-3.5">
            <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
              Status Terakhir
            </div>
            <div className="mt-1 font-semibold text-[var(--text-primary)]">
              {syncState}
              {lastSavedAt
                ? ` · ${new Date(lastSavedAt).toLocaleTimeString('id-ID')}`
                : ''}
            </div>
          </div>
        </div>
        {schemaMode === 'legacy_json' && (
          <p className="mt-3 text-xs text-[var(--status-warn)]">
            Saat ini Supabase menggunakan tabel snapshot <code>k3_data</code>. Untuk mengaktifkan tabel relasional &amp; Storage foto, jalankan file migrasi{' '}
            <code>supabase/migrations/001_k3tools_schema.sql</code> di Supabase SQL Editor.
          </p>
        )}
      </Panel>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel>
          <PanelHeader
            title="Backup & Pulihkan JSON"
            subtitle="Unduh seluruh data sebagai JSON atau impor cadangan dari K3Tools v1/v2"
          />
          <div className="flex flex-wrap gap-3">
            <Button onClick={handleExportJson}>
              <Download className="h-4 w-4" />
              <span>Ekspor Data (JSON)</span>
            </Button>
            <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]">
              <Upload className="h-4 w-4" />
              <span>Impor JSON</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleImportJson}
                className="hidden"
              />
            </label>
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            title="Keamanan Akun Supabase"
            subtitle="Perbarui kata sandi login cloud Anda"
          />
          <form onSubmit={handleChangeSupabasePassword} className="flex gap-3 items-end">
            <div className="flex-1">
              <label htmlFor="set-newpw" className={fieldLabelClass}>
                Kata Sandi Baru (min. 6 karakter)
              </label>
              <input
                id="set-newpw"
                type="password"
                minLength={6}
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="••••••••"
                className={fieldInputClass}
              />
            </div>
            <Button type="submit" variant="secondary" disabled={!user?.cloud}>
              Simpan Sandi
            </Button>
          </form>
        </Panel>
      </div>

      <Panel>
        <PanelHeader
          title="Ekspor Excel per Modul"
          subtitle="Unduh CSV berformat pemisah titik koma (;) agar kolom langsung rapi di Excel Indonesia"
        />
        <div className="flex flex-wrap gap-2">
          {excelExports.map((ex) => (
            <Button
              key={ex.label}
              variant="ghost"
              size="sm"
              onClick={() => {
                ex.run();
                toast.success(`File Excel ${ex.label} diunduh`);
              }}
            >
              <Download className="h-3.5 w-3.5" />
              <span>{ex.label}</span>
            </Button>
          ))}
        </div>
      </Panel>

      <Panel className="border-[var(--status-danger)]/35">
        <PanelHeader
          title="Zona Berbahaya"
          subtitle="Tindakan di bawah ini menimpa seluruh data saat ini. Ekspor JSON terlebih dahulu bila ragu."
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="secondary" onClick={resetToSeed}>
            <RefreshCw className="h-4 w-4" />
            <span>Muat Ulang Data Contoh</span>
          </Button>
          {!confirmWipe ? (
            <Button variant="danger" onClick={() => setConfirmWipe(true)}>
              <Trash2 className="h-4 w-4" />
              <span>Kosongkan Semua Data</span>
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              <Button
                variant="danger"
                onClick={() => {
                  wipeAllData();
                  setConfirmWipe(false);
                }}
              >
                Ya, Hapus Permanen
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmWipe(false)}
              >
                Batal
              </Button>
            </div>
          )}
        </div>
      </Panel>
    </div>
  );
}
