'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Cloud,
  HardDrive,
  KeyRound,
  Lock,
  Mail,
  MessageCircle,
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
import { AnimatedThemeToggler } from '@/components/ui/animated-theme-toggler';
import { PaletteSwitcher } from '@/components/ui/palette-switcher';
import { BlurFade } from '@/components/ui/blur-fade';
import { cn } from '@/lib/utils';
import { WA_ACCESS_URL, verifyActivationKey } from '@/lib/access';

export function LoginScreen({
  initialMode = 'login',
  onBackToLanding,
}: {
  initialMode?: 'login' | 'signup';
  onBackToLanding?: () => void;
} = {}) {
  const {
    theme,
    toggleTheme,
    supabaseEnabled,
    signInWithSupabase,
    signUpWithSupabase,
    enterLocalDemo,
  } = useHse();

  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [demoOpen, setDemoOpen] = useState(false);
  const [demoKey, setDemoKey] = useState('');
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
        const gate = await verifyActivationKey(secretKey);
        if (!gate.ok) {
          setErrorMsg(gate.message || 'Secret key aktivasi tidak valid.');
          return;
        }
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

  async function handleDemo() {
    setErrorMsg('');
    setOkMsg('');
    setLoading(true);
    try {
      const gate = await verifyActivationKey(demoKey);
      if (!gate.ok) {
        setErrorMsg(gate.message || 'Secret key aktivasi tidak valid.');
        return;
      }
      enterLocalDemo();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-dvh w-full bg-[var(--bg-canvas)] flex flex-col lg:flex-row overflow-hidden">
      <div className="fixed right-4 top-4 z-30 flex items-center gap-2">
        <PaletteSwitcher variant="floating" />
        <AnimatedThemeToggler
          theme={theme}
          onToggleTheme={toggleTheme}
          className="h-10 w-10 rounded-xl shadow-md"
        />
      </div>

      {/* Left Column: Dynamic Palette Showcase matching Velora OS */}
      <div
        className="relative z-10 hidden lg:flex lg:w-[49%] lg:max-w-[660px] flex-col justify-between px-12 py-11 text-white overflow-hidden"
        style={{ background: 'var(--showcase-grad)' }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[var(--hood-highlight-strong)]/20 blur-3xl"
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-md">
            <K3Logo className="h-7 w-7" />
          </div>
          <div>
            <div className="font-heading text-lg font-bold tracking-tight text-white">
              K3<span className="text-[var(--hood-highlight)]">Tools</span>
            </div>
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/70">
              Safety Command OS v2.0
            </div>
          </div>
        </div>

        <div className="relative z-10 my-auto py-8 space-y-6">
          <BlurFade delay={0.02} direction="up">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/12 px-3 py-1 font-mono text-[11px] text-white/95 backdrop-blur-md">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--hood-highlight)]" />
              <span>Standar PER.03/MEN/1998 &amp; SMK3 PP 50/2012</span>
            </div>
          </BlurFade>

          <BlurFade delay={0.08} direction="up">
            <h1 className="font-heading text-5xl font-bold tracking-[-0.025em] text-balance text-white leading-[1.08]">
              Keselamatan kerja, terkelola dengan presisi operasional.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-white/78 max-w-md">
              Platform HSE dinamis untuk inspeksi harian, pelacakan temuan
              Kanban, matriks risiko IBPR 5×5 interaktif, dan kepatuhan regulasi
              dalam satu instrumen real-time.
            </p>
          </BlurFade>

          {/* Live Mini Telemetry Card */}
          <BlurFade delay={0.14} direction="up">
            <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md shadow-xl">
              <div className="flex items-center justify-between text-xs mb-3 pt-0.5">
                <span className="inline-flex items-center gap-2 font-mono text-[11px] text-[var(--hood-highlight)]">
                  <span className="k3-breathe h-2 w-2 rounded-full bg-[#34D399]" />
                  LIVE TELEMETRY PREVIEW
                </span>
                <span className="font-mono text-[10.5px] text-white/70">
                  FR 0.00 · SR 0.00
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { label: 'Skor K3', val: '94/100', tone: 'text-[var(--hood-highlight-strong)]' },
                  { label: 'IBPR Terpetakan', val: '23 Risiko', tone: 'text-white' },
                  { label: 'Regulasi JDIH', val: '27 Aktif', tone: 'text-white/90' },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-white/12 bg-white/10 p-2.5"
                  >
                    <div className="font-mono text-[9.5px] uppercase text-white/65">
                      {stat.label}
                    </div>
                    <div className={cn('mt-1 font-heading text-sm font-bold', stat.tone)}>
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
                  title: '18 Modul Terintegrasi',
                  desc: 'Inspeksi, Kanban Temuan, IBPR, APD, PTW, APAR & Analitik',
                },
                {
                  title: 'Supabase + Offline-First',
                  desc: 'Sinkronisasi cloud otomatis + mode lapangan tanpa sinyal',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-white/14 bg-white/8 p-3 backdrop-blur-sm"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[var(--hood-highlight-strong)] shrink-0" />
                    <span>{item.title}</span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-white/70">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </BlurFade>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-white/15 pt-5 font-mono text-[11px] text-white/70">
          <span className="inline-flex items-center gap-1.5">
            <Activity className="h-3.5 w-3.5 text-[var(--hood-highlight)]" />
            Workspace HSE Pribadi &amp; Tim
          </span>
          <span>Siap Deploy Vercel + Supabase</span>
        </div>
      </div>

      {/* Right Column: Auth Form */}
      <div className="relative z-10 flex flex-1 items-center justify-center p-6 sm:p-10">
        <div className="k3-dotgrid pointer-events-none absolute inset-0 -z-10 opacity-70" />
        <BlurFade delay={0.05} direction="up" className="w-full max-w-[425px]">
          <div className="mb-8 flex flex-col items-center gap-3 text-center lg:hidden">
            <K3Logo className="h-14 w-14" />
            <div>
              <div className="font-display text-2xl font-bold text-[var(--text-primary)]">
                K3<span className="text-[var(--accent)]">Tools</span>
              </div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
                HSE Command Platform
              </div>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 sm:p-8 shadow-[var(--shadow-elevated)] k3-panel-in">
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[var(--accent)] to-transparent opacity-70" />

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


              <AnimatePresence initial={false}>
                {mode === 'signup' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                    className="overflow-hidden"
                  >
                    <label htmlFor="auth-secret" className={fieldLabelClass}>
                      Secret Key Aktivasi
                    </label>
                    <div className="relative">
                      <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                      <input
                        id="auth-secret"
                        type="text"
                        required
                        autoComplete="off"
                        spellCheck={false}
                        value={secretKey}
                        onChange={(e) => setSecretKey(e.target.value.toUpperCase())}
                        placeholder="K3T-XXXX-XXXX-XXXX-XXXX"
                        className={cn(fieldInputClass, 'pl-9 font-mono uppercase tracking-wide')}
                      />
                    </div>
                    <p className="mt-2 text-[11.5px] leading-relaxed text-[var(--text-muted)]">
                      K3Tools adalah workspace pribadi. Pendaftaran memerlukan
                      secret key dari pemiliknya.{' '}
                      <a
                        href={WA_ACCESS_URL}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[var(--accent)] underline-offset-2 hover:underline"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Minta akses via WhatsApp
                      </a>
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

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

            {!demoOpen ? (
              <Button
                type="button"
                variant="secondary"
                size="lg"
                onClick={() => setDemoOpen(true)}
                className="w-full"
              >
                <HardDrive className="h-4 w-4 text-[var(--accent)]" />
                <span>Mode Offline (perlu secret key)</span>
              </Button>
            ) : (
              <div className="space-y-3">
                <div>
                  <label htmlFor="demo-secret" className={fieldLabelClass}>
                    Secret Key Aktivasi untuk Mode Offline
                  </label>
                  <div className="relative">
                    <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                    <input
                      id="demo-secret"
                      type="text"
                      autoComplete="off"
                      spellCheck={false}
                      value={demoKey}
                      onChange={(e) => setDemoKey(e.target.value.toUpperCase())}
                      placeholder="K3T-XXXX-XXXX-XXXX-XXXX"
                      className={cn(fieldInputClass, 'pl-9 font-mono uppercase tracking-wide')}
                    />
                  </div>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  disabled={loading || !demoKey.trim()}
                  onClick={handleDemo}
                  className="w-full"
                >
                  <HardDrive className="h-4 w-4 text-[var(--accent)]" />
                  <span>{loading ? 'Memverifikasi...' : 'Aktifkan & Masuk Mode Offline'}</span>
                </Button>
              </div>
            )}

            <p className="mt-4 text-[11.5px] leading-relaxed text-[var(--text-muted)]">
              Mode Offline menyimpan data lokal di browser Anda (cocok untuk area
              pabrik tanpa sinyal) dan tetap memerlukan secret key aktivasi.
              Anda dapat mengekspor backup JSON kapan saja.
            </p>
          </div>
          {onBackToLanding && (
            <p className="mt-5 text-center text-xs text-[var(--text-muted)]">
              <button
                type="button"
                onClick={onBackToLanding}
                className="font-semibold text-[var(--accent)] underline-offset-2 hover:underline cursor-pointer"
              >
                ← Kembali ke halaman utama
              </button>
            </p>
          )}
        </BlurFade>
      </div>
    </div>
  );
}
