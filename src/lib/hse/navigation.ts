import type { ModuleSlug } from '@/types/hse';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  CalendarCheck2,
  ClipboardCheck,
  FileBarChart2,
  FileKey2,
  Flame,
  HardHat,
  LayoutDashboard,
  ListChecks,
  Megaphone,
  Scale,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface NavModuleItem {
  slug: ModuleSlug;
  code: string;
  label: string;
  group: 'Utama' | 'Operasional' | 'Sarana & Kepatuhan' | 'Laporan & Sistem';
  icon: LucideIcon;
}

export type TopDomainId = 'beranda' | 'operasional' | 'sarana' | 'kepatuhan' | 'sistem';

export interface TopDomainItem {
  id: TopDomainId;
  label: string;
  icon: LucideIcon;
  defaultSlug: ModuleSlug;
  slugs: ModuleSlug[];
}

export const TOP_DOMAIN_NAV: TopDomainItem[] = [
  {
    id: 'beranda',
    label: 'Beranda',
    icon: LayoutDashboard,
    defaultSlug: 'dashboard',
    slugs: ['dashboard'],
  },
  {
    id: 'operasional',
    label: 'Operasional',
    icon: ClipboardCheck,
    defaultSlug: 'harian',
    slugs: ['inspeksi', 'harian', 'temuan', 'kecelakaan', 'ibpr', 'tbm'],
  },
  {
    id: 'sarana',
    label: 'Sarana',
    icon: HardHat,
    defaultSlug: 'izin',
    slugs: ['apd', 'izin', 'apar'],
  },
  {
    id: 'kepatuhan',
    label: 'Kepatuhan',
    icon: ShieldCheck,
    defaultSlug: 'kepatuhan',
    slugs: ['manpower', 'kepatuhan', 'audit', 'program'],
  },
  {
    id: 'sistem',
    label: 'Sistem',
    icon: TrendingUp,
    defaultSlug: 'analitik',
    slugs: ['regulasi', 'analitik', 'laporan', 'pengaturan'],
  },
];

export const NAV_MODULES: NavModuleItem[] = [
  { slug: 'dashboard', code: '01', label: 'Dashboard', group: 'Utama', icon: LayoutDashboard },
  { slug: 'inspeksi', code: '02', label: 'Inspeksi K3', group: 'Operasional', icon: ClipboardCheck },
  { slug: 'harian', code: '03', label: 'Inspeksi Harian', group: 'Operasional', icon: ListChecks },
  { slug: 'temuan', code: '04', label: 'Temuan & Tindak Lanjut', group: 'Operasional', icon: AlertTriangle },
  { slug: 'kecelakaan', code: '05', label: 'Kecelakaan & Statistik', group: 'Operasional', icon: Activity },
  { slug: 'ibpr', code: '06', label: 'Register IBPR', group: 'Operasional', icon: ShieldAlert },
  { slug: 'tbm', code: '07', label: 'Toolbox Meeting (TBM)', group: 'Operasional', icon: Megaphone },
  { slug: 'apd', code: '08', label: 'APD — Stok & Distribusi', group: 'Sarana & Kepatuhan', icon: HardHat },
  { slug: 'izin', code: '09', label: 'Izin Kerja (PTW)', group: 'Sarana & Kepatuhan', icon: FileKey2 },
  { slug: 'apar', code: '10', label: 'Register APAR', group: 'Sarana & Kepatuhan', icon: Flame },
  { slug: 'manpower', code: '11', label: 'Man Power', group: 'Sarana & Kepatuhan', icon: Users },
  { slug: 'kepatuhan', code: '12', label: 'Kepatuhan Regulasi', group: 'Sarana & Kepatuhan', icon: Scale },
  { slug: 'audit', code: '13', label: 'Audit Internal', group: 'Sarana & Kepatuhan', icon: ShieldCheck },
  { slug: 'program', code: '14', label: 'Program Kerja K3', group: 'Laporan & Sistem', icon: CalendarCheck2 },
  { slug: 'regulasi', code: '15', label: 'Perpustakaan Regulasi', group: 'Laporan & Sistem', icon: BookOpen },
  { slug: 'analitik', code: '16', label: 'Analitik & Tren', group: 'Laporan & Sistem', icon: TrendingUp },
  { slug: 'laporan', code: '17', label: 'Laporan K3', group: 'Laporan & Sistem', icon: FileBarChart2 },
  { slug: 'pengaturan', code: '18', label: 'Pengaturan & Backup', group: 'Laporan & Sistem', icon: Settings2 },
];

export const NAV_GROUPS: NavModuleItem['group'][] = [
  'Utama',
  'Operasional',
  'Sarana & Kepatuhan',
  'Laporan & Sistem',
];
