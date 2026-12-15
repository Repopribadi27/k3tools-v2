'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useHse } from '@/lib/store/hse-store';
import { NAV_MODULES } from '@/lib/hse/navigation';
import { useSmoothScroll } from '@/components/providers/smooth-scroll-provider';
import { LoginScreen } from '@/components/auth/login-screen';
import { LandingPage } from '@/components/landing/landing-page';
import { AppShell } from '@/components/shell/app-shell';
import { ShiftHandoverDrawer } from '@/components/shell/shift-handover-drawer';
import { K3Logo } from '@/components/ui/primitives';
import { DashboardView } from '@/components/modules/dashboard-view';
import { InspeksiView } from '@/components/modules/inspeksi-view';
import { HarianView } from '@/components/modules/harian-view';
import { TemuanView } from '@/components/modules/temuan-view';
import { KecelakaanView } from '@/components/modules/kecelakaan-view';
import { IbprView } from '@/components/modules/ibpr-view';
import { TbmView } from '@/components/modules/tbm-view';
import { ApdView, AparView, IzinView } from '@/components/modules/sarana-views';
import {
  AuditView,
  KepatuhanView,
  ManpowerView,
  ProgramView,
} from '@/components/modules/kepatuhan-audit-views';
import {
  LaporanView,
  PengaturanView,
  RegulasiView,
} from '@/components/modules/regulasi-laporan-pengaturan-views';
import { AnalitikView } from '@/components/modules/analitik-view';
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
