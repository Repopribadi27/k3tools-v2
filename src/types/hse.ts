export type FrequencyLevel =
  | 'Sangat Jarang'
  | 'Jarang'
  | 'Sedang'
  | 'Sering'
  | 'Sangat Sering';

export type SeverityLevel =
  | 'Sangat Ringan'
  | 'Ringan'
  | 'Sedang'
  | 'Berat'
  | 'Sangat Berat';

export type RiskCategory = 'Rendah' | 'Sedang' | 'Tinggi' | 'Ekstrim';

export type FindingStatus = 'Open' | 'Proses' | 'Close';

export type IncidentType =
  | 'Kecelakaan Kerja'
  | 'Near Miss'
  | 'Kondisi Tidak Aman'
  | 'Tindakan Tidak Aman'
  | (string & {});

export type InjuryCategory =
  | 'Ringan'
  | 'Sedang'
  | 'Berat'
  | 'Fatal'
  | (string & {});

export type PermitStatus = 'Aktif' | 'Selesai' | 'Ditutup';

export type AparCondition = 'Baik' | 'Perlu Servis' | 'Rusak';

export type ComplianceStatus = 'Terjadwal' | 'Selesai';

export type ProgramStatus = 'Belum' | 'Berjalan' | 'Selesai';

export interface InspectionItem {
  label: string;
  ok: boolean;
}

export interface InspectionRecord {
  id: string;
  date: string;
  area: string;
  type: string;
  by: string;
  note: string;
  items: InspectionItem[];
}

export interface DailyCheckItem {
  t: string;
  ok: 0 | 1 | 2; // 1 = OK, 0 = NG, 2 = N/A
  ngNote?: string;
  ngCat?: RiskCategory;
  ngFoto?: string;
}

export interface DailyInspectionRecord {
  id: string;
  date: string;
  shift: 'Pagi' | 'Siang' | 'Malam';
  area: string;
  by: string;
  items: DailyCheckItem[];
  note: string;
  foto?: string;
}

export interface FindingRecord {
  id: string;
  date: string;
  location: string;
  desc: string;
  freq: FrequencyLevel;
  sev: SeverityLevel;
  cat: RiskCategory;
  pic: string;
  deadline: string;
  status: FindingStatus;
  source: string;
  foto?: string;
  actionNote?: string;
  closedFoto?: string;
  closedAt?: string;
}

export interface IncidentRecord {
  id: string;
  date: string;
  jenis: IncidentType;
  victim: string;
  cat: InjuryCategory;
  ltDays: number;
  lti: boolean;
  loc: string;
  desc: string;
}

export interface YearHoursRecord {
  hours: number;
  exposed: number;
}

export interface IbprRecord {
  id: string;
  contoh?: boolean;
  area: string;
  bahaya: string;
  risiko: string;
  frekuensi: FrequencyLevel;
  keparahan: SeverityLevel;
  pengendalian?: string;
  // Fine-Kinney (template Form IBPR resmi) — opsional, data lama tetap terbaca
  aktivitas?: string;
  rutin?: 'Rutin' | 'Non-rutin';
  pengendalianAda?: string;
  pengendalianTambahan?: string;
  pAwal?: number;
  fAwal?: number;
  sAwal?: number;
  pSisa?: number;
  fSisa?: number;
  sSisa?: number;
}

export interface ApdItem {
  id: string;
  name: string;
  stock: number;
}

export interface ApdLog {
  id: string;
  date: string;
  worker: string;
  apdId: string;
  qty: number;
}

export interface WorkPermit {
  id: string;
  no: string;
  jenis: string;
  lokasi: string;
  pic: string;
  date: string;
  expiry: string;
  status: PermitStatus;
  precautions?: string[];
  notes?: string;
}

export interface AparUnit {
  id: string;
  kode: string;
  lokasi: string;
  jenis: string;
  ukuran: string;
  exp: string;
  kondisi: AparCondition;
}

export interface ManpowerLog {
  id: string;
  date: string;
  area: string;
  hadir: number;
  absen: number;
  note: string;
}

export interface ComplianceItem {
  id: string;
  jenis: string;
  nama: string;
  objek: string;
  due: string;
  ket: string;
  status: ComplianceStatus;
}

export interface AuditRecord {
  id: string;
  date: string;
  area: string;
  auditor: string;
  jenis: 'Internal' | 'Eksternal' | (string & {});
  status: 'Terjadwal' | 'Selesai';
  temuan: number;
  note: string;
}

export interface WorkProgram {
  id: string;
  name: string;
  pic: string;
  month: string;
  status: ProgramStatus;
}

export interface TbmRecord {
  id: string;
  date: string;
  area: string;
  speaker: string;
  topic: string;
  participants: number;
  hazards: string;
  notes?: string;
}

export interface EmergencyContact {
  id: string;
  name: string;
  role: string;
  phone: string;
}

export interface HseDatabase {
  inspections: InspectionRecord[];
  daily: DailyInspectionRecord[];
  findings: FindingRecord[];
  incidents: IncidentRecord[];
  yearHours: Record<string, YearHoursRecord>;
  ibpr: IbprRecord[];
  apd: ApdItem[];
  apdLog: ApdLog[];
  permits: WorkPermit[];
  apar: AparUnit[];
  manpower: ManpowerLog[];
  compliance: ComplianceItem[];
  audits: AuditRecord[];
  programs: WorkProgram[];
  tbm: TbmRecord[];
  emergencyContacts: EmergencyContact[];
  customOptions: Record<string, string[]>;
}

export interface RegulationItem {
  kategori: 'UU' | 'PP' | 'Permenaker' | 'Kepmenaker' | 'Lainnya';
  nomor: string;
  judul: string;
  url: string;
}

export type ModuleSlug =
  | 'dashboard'
  | 'inspeksi'
  | 'harian'
  | 'temuan'
  | 'kecelakaan'
  | 'ibpr'
  | 'tbm'
  | 'apd'
  | 'izin'
  | 'apar'
  | 'manpower'
  | 'kepatuhan'
  | 'audit'
  | 'program'
  | 'regulasi'
  | 'laporan'
  | 'pengaturan'
  | 'analitik';

export type SyncState = 'lokal' | 'antre' | 'sinkron' | 'gagal' | 'offline';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  cloud: boolean;
}
