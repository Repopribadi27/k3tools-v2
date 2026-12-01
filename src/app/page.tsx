'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useHse } from '@/lib/store/hse-store';
import { useSmoothScroll } from '@/components/providers/smooth-scroll-provider';
import { LoginScreen } from '@/components/auth/login-screen';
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
  const [activeModule, setActiveModule] = useState<ModuleSlug>('dashboard');
  const [handoverOpen, setHandoverOpen] = useState(false);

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
    return <LoginScreen />;
  }

  const handleSelectModule = (slug: ModuleSlug) => {
    setActiveModule(slug);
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
        return <HarianView />;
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
          initial={{ opacity: 0, y: 18, scale: 0.995 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10 }}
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
