'use client';

import React from 'react';
import {
  ArrowRight,
  BellRing,
  FileSpreadsheet,
  KeyRound,
  MessageCircle,
  ScanLine,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { NAV_GROUPS, NAV_MODULES } from '@/lib/hse/navigation';
import { WA_ACCESS_URL } from '@/lib/access';
import { useHse } from '@/lib/store/hse-store';
import { Button, K3Logo } from '@/components/ui/primitives';
import { AnimatedThemeToggler } from '@/components/ui/animated-theme-toggler';
import { PaletteSwitcher } from '@/components/ui/palette-switcher';
import { BlurFade } from '@/components/ui/blur-fade';
import { cn } from '@/lib/utils';

const FEATURES = [
  {
    icon: FileSpreadsheet,
    title: 'IBPR Fine-Kinney, siap ekspor',
    desc: 'Register identifikasi bahaya dan penilaian risiko dengan skala P×F×S, tingkat risiko otomatis, dan ekspor Excel mengikuti format form IBPR — nilai tampil langsung, rumus tetap hidup.',
  },
  {
    icon: BellRing,
    title: 'Temuan, CAPA, dan tenggat',
    desc: 'Temuan inspeksi dilacak sampai tindak lanjut selesai, lengkap dengan penanggung jawab dan tenggat. APAR, izin kerja, audit, dan kepatuhan regulasi ikut terpantau masa berlakunya.',
  },
  {
    icon: ScanLine,
    title: 'Patroli dan izin kerja ber-bukti',
    desc: 'Inspeksi harian, APD, APAR, dan Permit to Work tercatat rapi per area dan shift — serah terima shift tinggal salin ringkasannya.',
  },
  {
    icon: Sparkles,
    title: 'Asisten K3 di dalam aplikasi',
    desc: 'Panel tanya-jawab yang membaca ringkasan data modulmu — temuan kritis, APAR kedaluwarsa, izin aktif — untuk membantu membaca keadaan, bukan menggantikan penilaian Ahli K3.',
  },
];

const STEPS = [
  {
    title: 'Minta akses',
    desc: 'Hubungi pemilik K3Tools lewat WhatsApp dan sampaikan keperluanmu.',
  },
  {
    title: 'Terima secret key',
    desc: 'Bila disetujui, kamu menerima secret key aktivasi pribadi.',
  },
  {
    title: 'Daftar dan masuk',
    desc: 'Buat akun dengan secret key itu, lalu workspace terbuka penuh.',
  },
];

export function LandingPage({
  onLogin,
  onSignup,
}: {
  onLogin: () => void;
  onSignup: () => void;
}) {
  const { theme, toggleTheme } = useHse();

  return (
    <div className="min-h-dvh w-full bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-default)] bg-[var(--bg-canvas)]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-md">
              <K3Logo className="h-7 w-7" />
            </span>
            <div className="leading-tight">
              <div className="font-heading text-lg font-bold tracking-tight">
                K3<span className="text-[var(--accent)]">Tools</span>
              </div>
              <div className="whitespace-nowrap font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--text-muted)] sm:text-[10px]">
                HSE Command Platform
              </div>
            </div>
          </div>
          <nav className="flex items-center gap-2">
            <span className="hidden sm:inline-flex"><PaletteSwitcher variant="floating" /></span>
            <span className="hidden min-[420px]:inline-flex">
              <AnimatedThemeToggler
                theme={theme}
                onToggleTheme={toggleTheme}
                className="h-10 w-10 rounded-xl shadow-md"
              />
            </span>
            <Button type="button" variant="ghost" onClick={onLogin} className="hidden sm:inline-flex">
              Masuk
            </Button>
            <Button type="button" onClick={onSignup}>
              <KeyRound className="h-4 w-4" />
              <span className="hidden sm:inline">Aktivasi</span>
              <span className="sm:hidden">Masuk</span>
            </Button>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section
        className="relative overflow-hidden text-white"
        style={{ background: 'var(--showcase-grad)' }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[var(--hood-highlight-strong)]/20 blur-3xl"
        />
        <div className="relative mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:py-24">
          <BlurFade delay={0.02} direction="up">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/12 px-3 py-1 font-mono text-[11px] text-white/95 backdrop-blur-md">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--hood-highlight)]" />
              Workspace pribadi · akses dengan aktivasi
            </p>
          </BlurFade>
          <BlurFade delay={0.08} direction="up">
            <h1 className="mt-6 max-w-3xl font-heading text-4xl font-bold leading-[1.08] tracking-[-0.025em] text-balance sm:text-5xl lg:text-6xl">
              Keselamatan kerja, terkelola dengan presisi operasional.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/80">
              K3Tools adalah instrumen HSE yang dibangun dan dijalankan sendiri:
              18 modul untuk inspeksi, register risiko IBPR, temuan dan tindak
              lanjut, APAR, izin kerja, sampai analitik tren — dalam satu
              workspace yang sinkron ke cloud dan tetap jalan tanpa sinyal.
            </p>
          </BlurFade>
          <BlurFade delay={0.14} direction="up">
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button type="button" size="lg" onClick={onLogin}>
                Masuk ke Workspace
                <ArrowRight className="h-4 w-4" />
              </Button>
              <a
                href={WA_ACCESS_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20"
              >
                <MessageCircle className="h-4 w-4" />
                Minta akses via WhatsApp
              </a>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-white/65">
              Belum punya akun? Pendaftaran memerlukan secret key aktivasi dari
              pemilik K3Tools.
            </p>
          </BlurFade>

          <BlurFade delay={0.2} direction="up">
            <dl className="mt-12 grid grid-cols-3 gap-px overflow-hidden rounded-2xl border border-white/15 bg-white/15 backdrop-blur-md">
              {[
                { k: '18', v: 'modul terintegrasi' },
                { k: '27', v: 'regulasi terindeks' },
                { k: 'P×F×S', v: 'IBPR Fine-Kinney' },
              ].map((s) => (
                <div key={s.v} className="bg-black/15 px-4 py-4 sm:px-6">
                  <dt className="sr-only">{s.v}</dt>
                  <dd className="font-heading text-2xl font-bold tabular-nums sm:text-3xl">
                    {s.k}
                  </dd>
                  <dd className="mt-1 text-[11px] uppercase tracking-wide text-white/70">
                    {s.v}
                  </dd>
                </div>
              ))}
            </dl>
          </BlurFade>
        </div>
      </section>

      {/* Fitur nyata */}
      <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
        <BlurFade direction="up">
          <h2 className="max-w-2xl font-heading text-3xl font-bold tracking-tight text-balance">
            Dibangun dari pekerjaan HSE yang sebenarnya
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
            Bukan etalase fitur: setiap modul menjawab tugas lapangan yang
            berulang — mencatat, menilai risiko, mengejar tenggat, membuktikan
            tindak lanjut.
          </p>
        </BlurFade>
        <div className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--border-default)] sm:grid-cols-2">
          {FEATURES.map((f, i) => (
            <BlurFade key={f.title} delay={0.05 * i} direction="up" className="bg-[var(--bg-surface)]">
              <article className="h-full p-6 sm:p-7">
                <f.icon className="h-6 w-6 text-[var(--accent)]" aria-hidden="true" />
                <h3 className="mt-4 font-heading text-lg font-bold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {f.desc}
                </p>
              </article>
            </BlurFade>
          ))}
        </div>
      </section>

      {/* Indeks modul */}
      <section className="border-y border-[var(--border-default)] bg-[var(--bg-surface)]">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
          <BlurFade direction="up">
            <h2 className="font-heading text-3xl font-bold tracking-tight">
              Delapan belas modul, satu workspace
            </h2>
          </BlurFade>
          <div className="mt-10 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {NAV_GROUPS.map((group) => (
              <div key={group}>
                <h3 className="border-b border-[var(--border-default)] pb-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                  {group}
                </h3>
                <ul className="mt-2">
                  {NAV_MODULES.filter((m) => m.group === group).map((m) => (
                    <li
                      key={m.slug}
                      className="flex items-baseline gap-3 border-b border-[var(--border-default)]/60 py-2.5 last:border-0"
                    >
                      <span className="font-mono text-[11px] tabular-nums text-[var(--accent)]">
                        {m.code}
                      </span>
                      <span className="text-sm font-medium">{m.label}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Aktivasi */}
      <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
          <BlurFade direction="up">
            <h2 className="font-heading text-3xl font-bold tracking-tight text-balance">
              Akses terbatas, dengan aktivasi
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
              K3Tools adalah workspace pribadi, bukan layanan publik. Akun baru
              hanya dapat dibuat dengan secret key aktivasi, supaya data dan
              instrumen di dalamnya tetap berada di tangan yang berhak.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={WA_ACCESS_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-fg)] transition-transform active:scale-[0.97]"
              >
                <MessageCircle className="h-4 w-4" />
                Minta akses via WhatsApp
              </a>
              <Button type="button" variant="secondary" size="lg" onClick={onSignup}>
                Sudah punya secret key
              </Button>
            </div>
          </BlurFade>
          <ol className="divide-y divide-[var(--border-default)] border-y border-[var(--border-default)]">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-5 py-5">
                <span className="font-heading text-2xl font-bold tabular-nums text-[var(--accent)]">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div>
                  <h3 className="font-heading text-base font-bold">{s.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {s.desc}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <footer className="border-t border-[var(--border-default)]">
        <div
          className={cn(
            'mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 sm:px-6',
            'font-mono text-[11px] text-[var(--text-muted)]'
          )}
        >
          <span className="inline-flex items-center gap-2">
            <K3Logo className="h-5 w-5" />
            K3Tools — HSE Command Platform
          </span>
          <span>Workspace pribadi · aktivasi diperlukan</span>
        </div>
      </footer>
    </div>
  );
}
