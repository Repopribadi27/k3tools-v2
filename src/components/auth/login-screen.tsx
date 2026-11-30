'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Cloud,
  HardDrive,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useHse } from '@/lib/store/hse-store';
import {
  Button,
  K3Logo,
  fieldInputClass,
  fieldLabelClass,
} from '@/components/ui/primitives';
import { AnimatedGridPattern } from '@/components/ui/animated-grid-pattern';
import { AnimatedThemeToggler } from '@/components/ui/animated-theme-toggler';
import { BlurFade } from '@/components/ui/blur-fade';
import { BorderBeam } from '@/components/ui/border-beam';
import { cn } from '@/lib/utils';

export function LoginScreen() {
  const {
    theme,
    toggleTheme,
    supabaseEnabled,
    signInWithSupabase,
    signUpWithSupabase,
    enterLocalDemo,
  } = useHse();

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [okMsg, setOkMsg] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setOkMsg('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await signInWithSupabase(email, password);
        if (!res.ok) {
          setErrorMsg(res.message || 'Gagal masuk ke akun Supabase.');
        }
      } else {
        const res = await signUpWithSupabase(name, email, password);
        if (!res.ok) {
          setErrorMsg(res.message || 'Gagal membuat akun baru.');
        } else if (res.needsEmailConfirm) {
          setOkMsg(res.message || 'Cek email untuk konfirmasi akun.');
          setMode('login');
        }
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen w-full bg-[var(--bg-canvas)] flex flex-col lg:flex-row overflow-hidden">
      <div className="fixed right-4 top-4 z-30">
        <AnimatedThemeToggler
          theme={theme}
          onToggleTheme={toggleTheme}
          className="h-10 w-10 rounded-xl shadow-md"
        />
      </div>

      {/* Left Column: Engineering & Live Telemetry Showcase */}
      <div className="relative z-10 hidden lg:flex lg:w-[49%] lg:max-w-[660px] flex-col justify-between border-r border-[var(--border-default)] bg-[var(--bg-surface)]/95 px-12 py-11 overflow-hidden">
        <AnimatedGridPattern
          numSquares={28}
          maxOpacity={0.18}
          duration={3.5}
          repeatDelay={0.8}
          className="[mask-image:radial-gradient(520px_circle_at_35%_35%,white,transparent)]"
        />

        <div className="relative z-10 flex items-center gap-3">
          <K3Logo className="h-10 w-10" />
          <div>
            <div className="font-display text-lg font-bold tracking-tight text-[var(--text-primary)]">
              K3<span className="text-[var(--accent)]">Tools</span>
            </div>
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
              Safety Command Instrument v2.0
            </div>
          </div>
        </div>

        <div className="relative z-10 my-auto py-8 space-y-6">
          <BlurFade delay={0.02} direction="up">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1 font-mono text-[11px] text-[var(--accent)]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Standar PER.03/MEN/1998 &amp; SMK3 PP 50/2012</span>
            </div>
          </BlurFade>

          <BlurFade delay={0.08} direction="up">
            <h1 className="font-display text-4xl font-bold tracking-tight text-[var(--text-primary)] leading-[1.1]">
              Keselamatan kerja, terkelola dengan presisi operasional.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)] max-w-md">
              Platform HSE dinamis untuk inspeksi harian, pelacakan temuan
              Kanban, matriks risiko IBPR 5×5 interaktif, dan kepatuhan regulasi
              dalam satu instrumen real-time.
            </p>
          </BlurFade>

          {/* Live Mini Telemetry Card */}
          <BlurFade delay={0.14} direction="up">
            <div className="relative overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)]/90 p-4 backdrop-blur-sm">
              <BorderBeam size={110} duration={7} colorFrom="#10b981" colorTo="#38bdf8" />
              <div className="flex items-center justify-between text-xs mb-3">
                <span className="inline-flex items-center gap-2 font-mono text-[11px] text-[var(--accent)]">
                  <span className="h-2 w-2 rounded-full bg-[var(--accent)] animate-pulse" />
                  LIVE TELEMETRY PREVIEW
                </span>
                <span className="font-mono text-[10.5px] text-[var(--text-muted)]">
                  FR 0.00 · SR 0.00
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { label: 'Skor K3', val: '94/100', tone: 'text-[var(--status-ok)]' },
                  { label: 'IBPR Terpetakan', val: '23 Risiko', tone: 'text-[var(--text-primary)]' },
                  { label: 'Regulasi JDIH', val: '27 Aktif', tone: 'text-[#38bdf8]' },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-2.5"
                  >
                    <div className="font-mono text-[9.5px] uppercase text-[var(--text-muted)]">
                      {stat.label}
                    </div>
                    <div className={cn('mt-1 font-display text-sm font-bold', stat.tone)}>
                      {stat.val}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </BlurFade>

          <BlurFade delay={0.18} direction="up">
            <div className="grid grid-cols-2 gap-2.5">
              {[
                {
                  title: '16 Modul Terintegrasi',
                  desc: 'Inspeksi, Kanban Temuan, IBPR, APD, PTW & APAR',
                },
                {
                  title: 'Supabase + Offline-First',
                  desc: 'Sinkronisasi cloud otomatis + mode lapangan tanpa sinyal',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 p-3"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent)] shrink-0" />
                    <span>{item.title}</span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </BlurFade>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-[var(--border-default)] pt-5 font-mono text-[11px] text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <Activity className="h-3.5 w-3.5 text-[var(--accent)]" />
            Workspace HSE Pribadi &amp; Tim
          </span>
          <span>Siap Deploy Vercel + Supabase</span>
        </div>
      </div>

      {/* Right Column: Auth Form */}
      <div className="relative z-10 flex flex-1 items-center justify-center p-6 sm:p-10">
        <div className="k3-grid-backdrop pointer-events-none absolute inset-0 -z-10" />
        <BlurFade delay={0.05} direction="up" className="w-full max-w-[425px]">
          <div className="mb-7 flex items-center gap-3 lg:hidden">
            <K3Logo className="h-10 w-10" />
            <div>
              <div className="font-display text-xl font-bold text-[var(--text-primary)]">
                K3<span className="text-[var(--accent)]">Tools</span>
              </div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
                HSE Command Platform
              </div>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)]/95 p-6 sm:p-8 shadow-2xl backdrop-blur-sm">
            <BorderBeam size={130} duration={9} colorFrom="#10b981" colorTo="#38bdf8" />

            <div className="flex items-center justify-between gap-2 mb-5">
              <div>
                <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                  {mode === 'login' ? 'Masuk ke Workspace' : 'Buat Akun Baru'}
                </h2>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  {supabaseEnabled
                    ? 'Sinkronisasi aman ke cloud Supabase Anda.'
                    : 'Mode lokal siap digunakan tanpa konfigurasi server.'}
                </p>
              </div>
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px]',
                  supabaseEnabled
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                )}
              >
                <Cloud className="h-3 w-3" />
                {supabaseEnabled ? 'Supabase' : 'Lokal'}
              </span>
            </div>

            <div className="grid grid-cols-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] p-1 mb-5">
              {(
                [
                  { id: 'login', label: 'Masuk' },
                  { id: 'signup', label: 'Daftar Akun' },
                ] as const
              ).map((tab) => {
                const active = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setMode(tab.id);
                      setErrorMsg('');
                      setOkMsg('');
                    }}
                    className={cn(
                      'relative rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer',
                      active
                        ? 'text-[var(--accent-fg)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="auth-mode-pill"
                        transition={{ type: 'spring', duration: 0.28, bounce: 0.12 }}
                        className="absolute inset-0 rounded-md bg-[var(--accent)]"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mb-4 rounded-lg border border-[var(--status-danger)]/35 bg-[var(--status-danger-bg)] px-3.5 py-2.5 text-xs text-[var(--status-danger)]"
              >
                {errorMsg}
              </div>
            )}

            {okMsg && (
              <div
                role="status"
                className="mb-4 rounded-lg border border-[var(--status-ok)]/35 bg-[var(--status-ok-bg)] px-3.5 py-2.5 text-xs text-[var(--status-ok)]"
              >
                {okMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <AnimatePresence initial={false}>
                {mode === 'signup' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                    className="overflow-hidden"
                  >
                    <label htmlFor="auth-name" className={fieldLabelClass}>
                      Nama Lengkap
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                      <input
                        id="auth-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Ahmad Rizki Syah Putra"
                        className={cn(fieldInputClass, 'pl-9')}
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div>
                <label htmlFor="auth-email" className={fieldLabelClass}>
                  Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@perusahaan.com"
                    className={cn(fieldInputClass, 'pl-9')}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="auth-pass" className={fieldLabelClass}>
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    id="auth-pass"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className={cn(fieldInputClass, 'pl-9')}
                  />
                </div>
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={loading || !supabaseEnabled}
                className="w-full"
              >
                <span>
                  {loading
                    ? 'Memproses...'
                    : mode === 'login'
                      ? 'Masuk ke Dashboard'
                      : 'Buat Akun Supabase'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <div className="relative my-5">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[var(--border-default)]" />
              </div>
              <div className="relative flex justify-center text-[11px] uppercase">
                <span className="bg-[var(--bg-surface)] px-2.5 font-mono text-[var(--text-muted)]">
                  atau tanpa akun cloud
                </span>
              </div>
            </div>

            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={() => enterLocalDemo()}
              className="w-full"
            >
              <HardDrive className="h-4 w-4 text-[var(--accent)]" />
              <span>Masuk Mode Offline / Demo Instan</span>
            </Button>

            <p className="mt-4 text-[11.5px] leading-relaxed text-[var(--text-muted)]">
              Mode Offline menyimpan data lokal di browser Anda (cocok untuk area
              pabrik tanpa sinyal). Anda tetap dapat mengekspor backup JSON kapan
              saja.
            </p>
          </div>
        </BlurFade>
      </div>
    </div>
  );
}
