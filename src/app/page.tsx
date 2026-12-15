'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useHse } from '@/lib/store/hse-store';
import { NAV_MODULES } from '@/lib/hse/navigation';
import { useSmoothScroll } from '@/components/providers/smooth-scroll-provider';
import dynamic from 'next/dynamic';
import { AppShell } from '@/components/shell/app-shell';
import { ShiftHandoverDrawer } from '@/components/shell/shift-handover-drawer';
import { K3Logo } from '@/components/ui/primitives';

// Lazy-load: landing/login/modul berat (recharts, exceljs) tidak ikut
// bundle awal — hanya dimuat saat benar-benar dibuka.
const moduleLoading = () => (
  <div className="flex min-h-[40dvh] items-center justify-center text-sm text-[var(--text-secondary)]">
    Memuat modul…
  </div>
);
const LoginScreen = dynamic(
  () => import('@/components/auth/login-screen').then((m) => m.LoginScreen),
  { loading: moduleLoading }
);
const LandingPage = dynamic(
  () => import('@/components/landing/landing-page').then((m) => m.LandingPage),
  { loading: moduleLoading }
);
const DashboardView = dynamic(
  () => import('@/components/modules/dashboard-view').then((m) => m.DashboardView),
  { loading: moduleLoading }
);
const InspeksiView = dynamic(
  () => import('@/components/modules/inspeksi-view').then((m) => m.InspeksiView),
  { loading: moduleLoading }
);
const HarianView = dynamic(
  () => import('@/components/modules/harian-view').then((m) => m.HarianView),
  { loading: moduleLoading }
);
const TemuanView = dynamic(
  () => import('@/components/modules/temuan-view').then((m) => m.TemuanView),
  { loading: moduleLoading }
);
const KecelakaanView = dynamic(
  () => import('@/components/modules/kecelakaan-view').then((m) => m.KecelakaanView),
  { loading: moduleLoading }
);
const IbprView = dynamic(
  () => import('@/components/modules/ibpr-view').then((m) => m.IbprView),
  { loading: moduleLoading }
);
const TbmView = dynamic(
  () => import('@/components/modules/tbm-view').then((m) => m.TbmView),
  { loading: moduleLoading }
);
const ApdView = dynamic(
  () => import('@/components/modules/sarana-views').then((m) => m.ApdView),
  { loading: moduleLoading }
);
const AparView = dynamic(
  () => import('@/components/modules/sarana-views').then((m) => m.AparView),
  { loading: moduleLoading }
);
const IzinView = dynamic(
  () => import('@/components/modules/sarana-views').then((m) => m.IzinView),
  { loading: moduleLoading }
);
const AuditView = dynamic(
  () => import('@/components/modules/kepatuhan-audit-views').then((m) => m.AuditView),
  { loading: moduleLoading }
);
const KepatuhanView = dynamic(
  () => import('@/components/modules/kepatuhan-audit-views').then((m) => m.KepatuhanView),
  { loading: moduleLoading }
);
const ManpowerView = dynamic(
  () => import('@/components/modules/kepatuhan-audit-views').then((m) => m.ManpowerView),
  { loading: moduleLoading }
);
const ProgramView = dynamic(
  () => import('@/components/modules/kepatuhan-audit-views').then((m) => m.ProgramView),
  { loading: moduleLoading }
);
const LaporanView = dynamic(
  () => import('@/components/modules/regulasi-laporan-pengaturan-views').then((m) => m.LaporanView),
  { loading: moduleLoading }
);
const PengaturanView = dynamic(
  () => import('@/components/modules/regulasi-laporan-pengaturan-views').then((m) => m.PengaturanView),
  { loading: moduleLoading }
);
const RegulasiView = dynamic(
  () => import('@/components/modules/regulasi-laporan-pengaturan-views').then((m) => m.RegulasiView),
  { loading: moduleLoading }
);
const AnalitikView = dynamic(
  () => import('@/components/modules/analitik-view').then((m) => m.AnalitikView),
  { loading: moduleLoading }
);
import type { ModuleSlug } from '@/types/hse';

export default function HomePage() {
  const { user, authReady } = useHse();
  const { scrollToTop } = useSmoothScroll();
  const [activeModule, setActiveModule] = useState<ModuleSlug>(() => {
    if (typeof window === 'undefined') return 'dashboard';
    const param = new URLSearchParams(window.location.search).get('modul');
    return NAV_MODULES.some((m) => m.slug === param)
      ? (param as ModuleSlug)
      : 'dashboard';
  });
  const [deepLinkArea, setDeepLinkArea] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('area') || '';
  });
  const [deepLinkShift, setDeepLinkShift] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('shift') || '';
  });
  const [handoverOpen, setHandoverOpen] = useState(false);
  const [publicView, setPublicView] = useState<'landing' | 'login' | 'signup'>(() => {
    if (typeof window === 'undefined') return 'landing';
    const params = new URLSearchParams(window.location.search);
    if (params.has('daftar')) return 'signup';
    if (params.has('masuk')) return 'login';
    return 'landing';
  });

  if (!authReady) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-[var(--bg-canvas)] text-[var(--text-secondary)]">
        <K3Logo className="h-12 w-12 animate-pulse" />
        <span className="font-mono text-xs tracking-wider uppercase">
          Memuat Workspace K3Tools...
        </span>
      </div>
    );
  }

  if (!user) {
    if (publicView === 'landing') {
      return (
        <LandingPage
          onLogin={() => setPublicView('login')}
          onSignup={() => setPublicView('signup')}
        />
      );
    }
    return (
      <LoginScreen
        key={publicView}
        initialMode={publicView}
        onBackToLanding={() => setPublicView('landing')}
      />
    );
  }

  const clearDeepLinkUrl = () => {
    setDeepLinkArea('');
    setDeepLinkShift('');
    if (typeof window !== 'undefined' && window.location.search) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  };

  const handleSelectModule = (slug: ModuleSlug) => {
    setActiveModule(slug);
    if (slug !== 'harian') {
      clearDeepLinkUrl();
    }
    scrollToTop();
  };

  const renderModule = () => {
    switch (activeModule) {
      case 'dashboard':
        return (
          <DashboardView
            onNavigate={handleSelectModule}
            onOpenHandover={() => setHandoverOpen(true)}
          />
        );
      case 'inspeksi':
        return <InspeksiView />;
      case 'harian':
        return (
          <HarianView
            initialArea={deepLinkArea}
            initialShift={deepLinkShift}
            onConsumeDeepLink={clearDeepLinkUrl}
          />
        );
      case 'temuan':
        return <TemuanView />;
      case 'kecelakaan':
        return <KecelakaanView />;
      case 'ibpr':
        return <IbprView />;
      case 'tbm':
        return <TbmView />;
      case 'apd':
        return <ApdView />;
      case 'izin':
        return <IzinView />;
      case 'apar':
        return <AparView />;
      case 'manpower':
        return <ManpowerView />;
      case 'kepatuhan':
        return <KepatuhanView />;
      case 'audit':
        return <AuditView />;
      case 'program':
        return <ProgramView />;
      case 'regulasi':
        return <RegulasiView />;
      case 'laporan':
        return <LaporanView />;
      case 'analitik':
        return <AnalitikView />;
      case 'pengaturan':
        return <PengaturanView />;
    }
  };

  return (
    <AppShell
      activeModule={activeModule}
      onSelectModule={handleSelectModule}
      onOpenHandover={() => setHandoverOpen(true)}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={activeModule}
          initial={{ opacity: 0, y: 14, scale: 0.997, filter: 'blur(3px)' }}
          animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -8, filter: 'blur(2px)' }}
          transition={{ type: 'spring', duration: 0.38, bounce: 0 }}
        >
          {renderModule()}
        </motion.div>
      </AnimatePresence>
      <ShiftHandoverDrawer
        open={handoverOpen}
        onClose={() => setHandoverOpen(false)}
      />
    </AppShell>
  );
}
