import type {
  FrequencyLevel,
  HseDatabase,
  RegulationItem,
  RiskCategory,
  SeverityLevel,
} from '@/types/hse';

export const FREQ_LEVELS: FrequencyLevel[] = [
  'Sangat Jarang',
  'Jarang',
  'Sedang',
  'Sering',
  'Sangat Sering',
];

export const SEV_LEVELS: SeverityLevel[] = [
  'Sangat Ringan',
  'Ringan',
  'Sedang',
  'Berat',
  'Sangat Berat',
];

export const RISK_MATRIX: Record<FrequencyLevel, Record<SeverityLevel, RiskCategory>> = {
  'Sangat Jarang': {
    'Sangat Ringan': 'Rendah',
    Ringan: 'Rendah',
    Sedang: 'Sedang',
    Berat: 'Sedang',
    'Sangat Berat': 'Tinggi',
  },
  Jarang: {
    'Sangat Ringan': 'Rendah',
    Ringan: 'Sedang',
    Sedang: 'Sedang',
    Berat: 'Tinggi',
    'Sangat Berat': 'Tinggi',
  },
  Sedang: {
    'Sangat Ringan': 'Rendah',
    Ringan: 'Sedang',
    Sedang: 'Sedang',
    Berat: 'Tinggi',
    'Sangat Berat': 'Ekstrim',
  },
  Sering: {
    'Sangat Ringan': 'Sedang',
    Ringan: 'Sedang',
    Sedang: 'Tinggi',
    Berat: 'Tinggi',
    'Sangat Berat': 'Ekstrim',
  },
  'Sangat Sering': {
    'Sangat Ringan': 'Sedang',
    Ringan: 'Tinggi',
    Sedang: 'Tinggi',
    Berat: 'Ekstrim',
    'Sangat Berat': 'Ekstrim',
  },
};

export const CHECKLIST_TEMPLATES: Record<string, string[]> = {
  Umum: [
    'Jalur evakuasi bebas hambatan',
    'Rambu K3 terpasang dan terbaca',
    'Penerangan area kerja memadai',
    'Housekeeping area kerja rapi (5R)',
    'Panel listrik tertutup dan berlabel',
    'Jalur pejalan kaki bebas hambatan',
  ],
  APAR: [
    'APAR tersedia di titik yang ditentukan',
    'Jarum tekanan pada zona hijau',
    'Segel dan pin pengaman utuh',
    'Selang dan nozzle tidak rusak',
    'Kartu inspeksi terisi bulan berjalan',
    'Akses APAR tidak terhalang',
  ],
  APD: [
    'Helm safety tersedia dan layak',
    'Pelindung telinga tersedia',
    'Kacamata safety tersedia',
    'Masker / respirator tersedia',
    'Sarung tangan sesuai pekerjaan',
    'Safety shoes dipakai pekerja',
  ],
  'Mesin & Peralatan': [
    'Pelindung mesin (guard) terpasang',
    'Tombol emergency stop berfungsi',
    'Kabel dan sambungan listrik aman',
    'Riving knife / anti-kickback terpasang (mesin gergaji)',
    'Area mesin bersih dari serbuk menumpuk',
    'SOP terpasang di dekat mesin',
  ],
  Ketinggian: [
    'Perancah stabil dan berlabel layak',
    'Body harness tersedia dan layak',
    'Lifeline / anchor point tersedia',
    'Area bawah diberi barikade',
    'Izin kerja ketinggian diterbitkan',
    'Pengawasan pekerjaan berjalan',
  ],
};

export const DAILY_GROUPS: Array<{ group: string; items: string[] }> = [
  {
    group: 'Area & Housekeeping',
    items: [
      'Lantai dan jalur pejalan bersih, tidak licin atau terhalang',
      'Material dan produk tertata, tidak menumpuk sembarangan',
      'Jalur evakuasi dan akses darurat bebas hambatan',
      'Penerangan area kerja cukup',
    ],
  },
  {
    group: 'Mesin & Peralatan',
    items: [
      'Pelindung mesin (guard) terpasang dan berfungsi',
      'Kabel dan panel listrik tidak rusak atau terbuka',
      'Alat kerja dalam kondisi layak pakai',
      'Tombol darurat (E-stop) terjangkau dan berfungsi',
    ],
  },
  {
    group: 'APD & Perilaku Kerja',
    items: [
      'Pekerja memakai APD sesuai area kerja',
      'Tidak ada perilaku berisiko (bercanda, berlari, main HP saat mengoperasikan mesin)',
      'Rambu dan marka K3 terbaca jelas',
    ],
  },
  {
    group: 'Kebakaran & Kesiapsiagaan Darurat',
    items: [
      'APAR tersedia, tekanan normal, akses tidak terhalang',
      'Kotak P3K tersedia dan isi lengkap',
      'Pekerja shift ini tahu titik kumpul darurat',
    ],
  },
  {
    group: 'Lingkungan Kerja',
    items: [
      'Tidak ada kebocoran oli atau bahan kimia',
      'Limbah terpilah dan di tempat yang disediakan',
      'Saluran drainase tidak tersumbat',
    ],
  },
];

export const COMPLIANCE_PRESETS: Record<string, string> = {
  'Riksa Uji Peralatan':
    'Riksa uji berkala — Permenaker 8/2020 (angkat angkut), 38/2016 (tenaga & produksi), 37/2016 (bejana tekanan)',
  'MCU Pekerja': 'Pemeriksaan kesehatan awal / berkala / khusus — PER.03/MEN/1982',
  'Pengukuran Lingkungan Kerja':
    'Kebisingan, debu, pencahayaan, iklim kerja — Permenaker 5/2018',
  'Lisensi & SKP': 'SKP Ahli K3 (3 tahun), SIO operator, lisensi P3K — PER.02/MEN/1992',
  'Rapat & Laporan P2K3': 'Rapat P2K3 & laporan triwulan ke Disnaker — Permenaker 13/2025',
  Lainnya: 'Kewajiban berkala lain dari Himpunan Peraturan K3',
};

export const IBPR_PRELOAD: Array<{
  area: string;
  bahaya: string;
  risiko: string;
  frekuensi: FrequencyLevel;
  keparahan: SeverityLevel;
  pengendalian: string;
}> = [
  {
    area: 'Pemotongan Kayu (Mesin Gergaji Sirkel & Band Saw)',
    bahaya: 'Pisau gergaji berputar tanpa pelindung',
    risiko: 'Terpotong anggota tubuh / amputasi jari',
    frekuensi: 'Sedang',
    keparahan: 'Berat',
    pengendalian: 'Pasang blade guard permanen & push stick',
  },
  {
    area: 'Pemotongan Kayu (Mesin Gergaji Sirkel & Band Saw)',
    bahaya: 'Kebisingan mesin gergaji di atas NAB (85 dBA)',
    risiko: 'Gangguan pendengaran / tuli akibat bising',
    frekuensi: 'Sangat Sering',
    keparahan: 'Sedang',
    pengendalian: 'Wajib ear muff/ear plug + rotasi shift',
  },
  {
    area: 'Pemotongan Kayu (Mesin Gergaji Sirkel & Band Saw)',
    bahaya: 'Debu dan serbuk kayu beterbangan',
    risiko: 'Iritasi mata dan saluran pernapasan',
    frekuensi: 'Sering',
    keparahan: 'Ringan',
    pengendalian: 'Local exhaust dust collector + masker N95 & kacamata safety',
  },
  {
    area: 'Pemotongan Kayu (Mesin Gergaji Sirkel & Band Saw)',
    bahaya: 'Serpihan kayu terpental (kickback)',
    risiko: 'Luka berat hingga kematian akibat serpihan kayu terpental',
    frekuensi: 'Sedang',
    keparahan: 'Sangat Berat',
    pengendalian: 'Pasang riving knife & anti-kickback pawls, dilarang berdiri searah bilah',
  },
  {
    area: 'Pengamplasan Kayu (Mesin Amplas & Manual)',
    bahaya: 'Debu kayu halus dengan konsentrasi tinggi',
    risiko: 'ISPA dan gangguan paru jangka panjang',
    frekuensi: 'Sangat Sering',
    keparahan: 'Sedang',
    pengendalian: 'Sistem vakum debu terpusat + respirator P2',
  },
  {
    area: 'Pengamplasan Kayu (Mesin Amplas & Manual)',
    bahaya: 'Kebisingan mesin amplas',
    risiko: 'Gangguan pendengaran',
    frekuensi: 'Sering',
    keparahan: 'Sedang',
    pengendalian: 'Ear plug standar & uji kebisingan berkala',
  },
  {
    area: 'Pengamplasan Kayu (Mesin Amplas & Manual)',
    bahaya: 'Getaran mesin amplas genggam',
    risiko: 'Kesemutan dan gangguan saraf tangan (HAVS)',
    frekuensi: 'Sering',
    keparahan: 'Ringan',
    pengendalian: 'Sarung tangan anti-vibrasi & jeda kerja tiap 45 menit',
  },
  {
    area: 'Pengamplasan Kayu (Mesin Amplas & Manual)',
    bahaya: 'Postur membungkuk dan gerakan berulang (ergonomi)',
    risiko: 'Low back pain / gangguan otot rangka',
    frekuensi: 'Sangat Sering',
    keparahan: 'Ringan',
    pengendalian: 'Meja kerja ergonomis setinggi siku & peregangan',
  },
  {
    area: 'Perakitan (Paku Tembak, Palu & Lem Kayu)',
    bahaya: 'Paku tembak (nail gun)',
    risiko: 'Tertusuk / tertembak paku',
    frekuensi: 'Sedang',
    keparahan: 'Berat',
    pengendalian: 'Sequential safety trigger + kacamata safety wajib',
  },
  {
    area: 'Perakitan (Paku Tembak, Palu & Lem Kayu)',
    bahaya: 'Pengangkatan komponen mebel secara manual',
    risiko: 'Cedera otot dan low back pain',
    frekuensi: 'Sering',
    keparahan: 'Sedang',
    pengendalian: 'Gunakan troli angkut & teknik manual handling 2 orang',
  },
  {
    area: 'Perakitan (Paku Tembak, Palu & Lem Kayu)',
    bahaya: 'Uap lem kayu (formaldehida)',
    risiko: 'Iritasi mata dan saluran pernapasan',
    frekuensi: 'Sering',
    keparahan: 'Ringan',
    pengendalian: 'Ventilasi silang memadai & masker karbon aktif',
  },
  {
    area: 'Perakitan (Paku Tembak, Palu & Lem Kayu)',
    bahaya: 'Komponen mebel terjatuh saat dipindahkan',
    risiko: 'Kaki tertimpa benda berat',
    frekuensi: 'Jarang',
    keparahan: 'Sedang',
    pengendalian: 'Safety shoes steel toe & pengikatan muatan',
  },
  {
    area: 'Pengecatan Semprot (Spray Painting)',
    bahaya: 'Uap pelarut cat dan thinner',
    risiko: 'Iritasi pernapasan dan dermatitis kulit',
    frekuensi: 'Sangat Sering',
    keparahan: 'Sedang',
    pengendalian: 'Spray booth dengan exhaust fan + respirator cartridge organik',
  },
  {
    area: 'Pengecatan Semprot (Spray Painting)',
    bahaya: 'Bahan mudah terbakar dan percikan api',
    risiko: 'Kebakaran — luka bakar',
    frekuensi: 'Sedang',
    keparahan: 'Berat',
    pengendalian: 'Zona bebas api, grounding listrik, APAR CO2/Powder siap pakai',
  },
  {
    area: 'Pengecatan Semprot (Spray Painting)',
    bahaya: 'Bahan mudah terbakar dan percikan api',
    risiko: 'Kebakaran — kematian',
    frekuensi: 'Jarang',
    keparahan: 'Sangat Berat',
    pengendalian: 'Instalasi listrik explosion-proof & prosedur tanggap darurat',
  },
  {
    area: 'Pengecatan Semprot (Spray Painting)',
    bahaya: 'Kabut cat (overspray)',
    risiko: 'Iritasi mata',
    frekuensi: 'Sering',
    keparahan: 'Ringan',
    pengendalian: 'Goggles kimia & water curtain booth',
  },
  {
    area: 'Pengeringan Kayu (Kiln Dry) & Penumpukan Kayu',
    bahaya: 'Suhu tinggi ruang pengering (kiln)',
    risiko: 'Heat stress dan dehidrasi',
    frekuensi: 'Sedang',
    keparahan: 'Sedang',
    pengendalian: 'Cooling down sebelum masuk & air minum elektrolit',
  },
  {
    area: 'Pengeringan Kayu (Kiln Dry) & Penumpukan Kayu',
    bahaya: 'Tumpukan kayu tidak stabil',
    risiko: 'Tertimpa kayu roboh',
    frekuensi: 'Jarang',
    keparahan: 'Berat',
    pengendalian: 'Batas tinggi tumpukan maksimal 2,5 m + pengganjal silang',
  },
  {
    area: 'Pengeringan Kayu (Kiln Dry) & Penumpukan Kayu',
    bahaya: 'Jamur dan mikroorganisme pada kayu lembab',
    risiko: 'Infeksi kulit dan saluran pernapasan',
    frekuensi: 'Sedang',
    keparahan: 'Ringan',
    pengendalian: 'Sarung tangan nitril & masker debu',
  },
  {
    area: 'Penyimpanan Produk Jadi & Pengiriman (Forklift & Manual)',
    bahaya: 'Lalu lintas forklift di area gudang',
    risiko: 'Tertabrak forklift — luka berat / kematian',
    frekuensi: 'Jarang',
    keparahan: 'Sangat Berat',
    pengendalian: 'Marka jalur forklift terpisah, klakson, lampu rotari & SIO aktif',
  },
  {
    area: 'Penyimpanan Produk Jadi & Pengiriman (Forklift & Manual)',
    bahaya: 'Pengangkatan mebel secara manual dan berulang',
    risiko: 'Low back pain dan cedera otot',
    frekuensi: 'Sangat Sering',
    keparahan: 'Sedang',
    pengendalian: 'Hand pallet / lift table & buddy system',
  },
  {
    area: 'Penyimpanan Produk Jadi & Pengiriman (Forklift & Manual)',
    bahaya: 'Tumpukan produk jadi tidak stabil',
    risiko: 'Tertimpa produk jadi',
    frekuensi: 'Jarang',
    keparahan: 'Berat',
    pengendalian: 'Wrapping palet & rak bersertifikat beban',
  },
  {
    area: 'Penyimpanan Produk Jadi & Pengiriman (Forklift & Manual)',
    bahaya: 'Lantai licin dan jalur berserakan',
    risiko: 'Terpeleset dan terjatuh',
    frekuensi: 'Sering',
    keparahan: 'Ringan',
    pengendalian: '5R harian tiap akhir shift & tanda lantai basah',
  },
];

export const REGULATIONS: RegulationItem[] = [
  { kategori: 'UU', nomor: 'UU No. 1 Tahun 1970', judul: 'Keselamatan Kerja', url: 'https://jdih.kemnaker.go.id/peraturan/detail/49' },
  { kategori: 'UU', nomor: 'UU No. 13 Tahun 2003', judul: 'Ketenagakerjaan', url: 'https://jdih.kemnaker.go.id/peraturan/detail/27' },
  { kategori: 'PP', nomor: 'PP No. 50 Tahun 2012', judul: 'Penerapan SMK3', url: 'https://jdih.kemnaker.go.id/peraturan/detail/58' },
  { kategori: 'PP', nomor: 'PP No. 88 Tahun 2019', judul: 'Kesehatan Kerja', url: 'https://jdih.kemnaker.go.id/peraturan/detail/1638' },
  { kategori: 'Permenaker', nomor: 'PER.02/MEN/1992', judul: 'Tata Cara Penunjukan, Kewajiban, dan Wewenang Ahli K3', url: 'https://jdih.kemnaker.go.id/peraturan/detail/242' },
  { kategori: 'Permenaker', nomor: 'Permenaker No. 13 Tahun 2025', judul: 'Panitia Pembina K3 (P2K3)', url: 'https://jdih.kemnaker.go.id/peraturan/detail/2788' },
  { kategori: 'Permenaker', nomor: 'PER.01/MEN/1980', judul: 'K3 pada Konstruksi Bangunan', url: 'https://jdih.kemnaker.go.id/peraturan/detail/3121' },
  { kategori: 'Permenaker', nomor: 'PER.04/MEN/1980', judul: 'Syarat Pemasangan dan Pemeliharaan APAR', url: 'https://tmi.um.ac.id/wp-content/uploads/2026/03/Per-Men-Naker-No.4-thn-1980-ttg-Syarat2-pemasangan-_-pemeliharaan-APAR_E.pdf' },
  { kategori: 'Permenaker', nomor: 'PER.02/MEN/1983', judul: 'Instalasi Alarm Kebakaran Otomatik', url: 'https://jdih.kemnaker.go.id/peraturan/detail/2779' },
  { kategori: 'Permenaker', nomor: 'Permenaker No. 9 Tahun 2016', judul: 'K3 dalam Pekerjaan pada Ketinggian', url: 'https://jdih.kemnaker.go.id/peraturan/detail/1210' },
  { kategori: 'Permenaker', nomor: 'Permenaker No. 8 Tahun 2020', judul: 'K3 Pesawat Angkat dan Pesawat Angkut', url: 'https://jdih.kemnaker.go.id/peraturan/detail/1668' },
  { kategori: 'Permenaker', nomor: 'Permenaker No. 38 Tahun 2016', judul: 'K3 Pesawat Tenaga dan Produksi', url: 'https://jdih.kemnaker.go.id/peraturan/detail/1430' },
  { kategori: 'Permenaker', nomor: 'Permenaker No. 5 Tahun 2018', judul: 'K3 Lingkungan Kerja', url: 'https://jdih.kemnaker.go.id/peraturan/detail/1546' },
  { kategori: 'Permenaker', nomor: 'PER.03/MEN/1998', judul: 'Tata Cara Pelaporan dan Pemeriksaan Kecelakaan', url: 'https://jdih.kemnaker.go.id/peraturan/detail/2214' },
  { kategori: 'Permenaker', nomor: 'Permenaker No. 37 Tahun 2016', judul: 'K3 Bejana Tekanan dan Tangki Timbun', url: 'https://jdih.kemnaker.go.id/peraturan/detail/1429' },
  { kategori: 'Permenaker', nomor: 'Permenaker No. 6 Tahun 2017', judul: 'K3 Elevator dan Eskalator', url: 'https://jdih.kemnaker.go.id/peraturan/detail/1498' },
  { kategori: 'Permenaker', nomor: 'Permenaker No. 15 Tahun 2008', judul: 'Pertolongan Pertama pada Kecelakaan (P3K)', url: 'https://jdih.kemnaker.go.id/peraturan/detail/193' },
  { kategori: 'Permenaker', nomor: 'PER.03/MEN/1982', judul: 'Pelayanan Kesehatan Tenaga Kerja', url: 'https://jdih.kemnaker.go.id/peraturan/detail/2404' },
  { kategori: 'Permenaker', nomor: 'Permenaker No. 26 Tahun 2014', judul: 'Penilaian Penerapan SMK3', url: 'https://jdih.kemnaker.go.id/peraturan/detail/577' },
  { kategori: 'Permenaker', nomor: 'Permenaker No. 33 Tahun 2016', judul: 'Tata Cara Pengawasan Ketenagakerjaan', url: 'https://jdih.kemnaker.go.id/peraturan/detail/1358' },
  { kategori: 'Kepmenaker', nomor: 'KEP.239/MEN/2003', judul: 'Sertifikasi Kompetensi Calon Ahli K3 Umum', url: 'https://jdih.kemnaker.go.id/asset/data_puu/KEP_239.pdf' },
  { kategori: 'Kepmenaker', nomor: 'KEP.186/MEN/1999', judul: 'Unit Penanggulangan Kebakaran di Tempat Kerja', url: 'https://jdih.kemnaker.go.id/peraturan/detail/3122' },
  { kategori: 'Kepmenaker', nomor: 'KEP.187/MEN/1999', judul: 'Pengendalian Bahan Kimia Berbahaya', url: 'https://jdih.kemnaker.go.id/peraturan/detail/2608' },
  { kategori: 'Kepmenaker', nomor: 'SKB 174/1986 & 104/KPTS/1986', judul: 'K3 pada Tempat Kegiatan Konstruksi', url: 'https://jdih.kemnaker.go.id/peraturan/detail/3120' },
  { kategori: 'Lainnya', nomor: 'Inmenaker INS.11/M/BW/1997', judul: 'Pengawasan Khusus K3 Penanggulangan Kebakaran', url: 'https://gudang-k3.web.app/MATERI-MANAJEMEN-KEBAKARAN/Instruksi%20Menaker%20nomor%2011%20tahun%201997%20Tentang%20Pengawasan%20Kebakaran.pdf' },
  { kategori: 'Lainnya', nomor: 'Kepdirjen No. 134 Tahun 2017', judul: 'Penanganan Tindak Pidana Ringan Ketenagakerjaan', url: 'https://jdih.kemnaker.go.id/peraturan/detail/2304' },
  { kategori: 'Permenaker', nomor: 'PER.04/MEN/1987', judul: 'P2K3 versi lama (dicabut Permenaker 13/2025) — referensi', url: 'https://jdih.kemnaker.go.id/asset/data_puu/1987PERMENAKER04.pdf' },
];

export const createUid = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
};

export const PTW_PRECAUTION_TEMPLATES: string[] = [
  'LOTO / Isolasi energi listrik & mekanik terpasang',
  'Area bebas bahan mudah terbakar (jarak aman >= 11 m)',
  'APAR standby dan mudah dijangkau di lokasi kerja',
  'Pengukuran gas / ventilasi mekanik memadai',
  'Pekerja menggunakan APD wajib sesuai jenis pekerjaan',
  'Pengawas K3 / Fire Watcher ditunjuk selama pekerjaan',
];

export const DEFAULT_EMERGENCY_CONTACTS = [
  { id: 'ec-1', name: 'Pemadam Kebakaran (Damkar)', role: 'Darurat Kebakaran', phone: '113' },
  { id: 'ec-2', name: 'Ambulans & Gawat Darurat', role: 'Medis / P3K Darurat', phone: '118 / 119' },
  { id: 'ec-3', name: 'Kepolisian RI', role: 'Keamanan & Kecelakaan', phone: '110' },
  { id: 'ec-4', name: 'Koordinator P2K3 / Ahli K3', role: 'Internal Site Command', phone: 'Ext. 101 / 0812-0000-0000' },
];

export function createEmptyDatabase(): HseDatabase {
  return {
    inspections: [],
    daily: [],
    findings: [],
    incidents: [],
    yearHours: {},
    ibpr: [],
    apd: [],
    apdLog: [],
    permits: [],
    apar: [],
    manpower: [],
    compliance: [],
    audits: [],
    programs: [],
    tbm: [],
    emergencyContacts: DEFAULT_EMERGENCY_CONTACTS,
    customOptions: {},
  };
}

export function createSeedDatabase(): HseDatabase {
  const now = new Date();
  const y = now.getFullYear();
  const ym = `${y}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const addDays = (offset: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + offset);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  return {
    inspections: [
      {
        id: createUid(),
        date: addDays(-3),
        area: 'Area Produksi — Pemotongan Kayu',
        type: 'Mesin & Peralatan',
        by: 'Koordinator HSE',
        note: 'Riving knife terpasang baik, exhaust debu perlu pembersihan filter rutin.',
        items: CHECKLIST_TEMPLATES['Mesin & Peralatan'].map((label, idx) => ({
          label,
          ok: idx !== 4,
        })),
      },
    ],
    daily: [
      {
        id: createUid(),
        date: addDays(-2),
        shift: 'Pagi',
        area: 'Area Produksi & Finishing',
        by: 'Petugas K3 Shift 1',
        items: DAILY_GROUPS.flatMap((g) => g.items.map((t) => ({ t, ok: 1 as const }))),
        note: 'Kondisi jalur evakuasi & APD terkendali.',
      },
      {
        id: createUid(),
        date: addDays(-1),
        shift: 'Pagi',
        area: 'Gudang Produk Jadi',
        by: 'Petugas K3 Shift 1',
        items: DAILY_GROUPS.flatMap((g) => g.items.map((t) => ({ t, ok: 1 as const }))),
        note: 'Jalur forklift bersih.',
      },
    ],
    findings: [
      {
        id: createUid(),
        date: addDays(-5),
        location: 'Area Finishing — Spray Booth 2',
        desc: 'Kabel exhaust fan terkelupas dekat sumber thinner',
        freq: 'Sedang',
        sev: 'Berat',
        cat: 'Tinggi',
        pic: 'Tim Maintenance Listrik',
        deadline: addDays(4),
        status: 'Proses',
        source: 'Inspeksi',
      },
      {
        id: createUid(),
        date: addDays(-3),
        location: 'Area Produksi — Pemotongan Kayu',
        desc: 'Area mesin gergaji terdapat serbuk kayu menumpuk di bawah motor',
        freq: 'Sering',
        sev: 'Sedang',
        cat: 'Tinggi',
        pic: 'Supervisor Produksi',
        deadline: addDays(-1),
        status: 'Open',
        source: 'Inspeksi',
      },
      {
        id: createUid(),
        date: addDays(-10),
        location: 'Gudang Bahan Baku',
        desc: 'Rambu batas ketinggian tumpukan kayu pudar',
        freq: 'Jarang',
        sev: 'Ringan',
        cat: 'Sedang',
        pic: 'Tim Logistik',
        deadline: addDays(-2),
        status: 'Close',
        source: 'Manual',
      },
    ],
    incidents: [
      {
        id: createUid(),
        date: `${y}-02-14`,
        jenis: 'Near Miss',
        victim: 'Operator Forklift (Pelapor: Budi)',
        cat: 'Ringan',
        ltDays: 0,
        lti: false,
        loc: 'Loading Dock Gudang',
        desc: 'Palet nyaris terjatuh saat manuver karena ikatan wrapping kurang kencang.',
      },
    ],
    yearHours: {
      [String(y)]: { hours: 480000, exposed: 120 },
      [String(y - 1)]: { hours: 460000, exposed: 115 },
    },
    permits: [
      {
        id: createUid(),
        no: 'PTW-001',
        jenis: 'Pekerjaan Panas',
        lokasi: 'Area Finishing — Perbaikan Ducting',
        pic: 'Supervisor Maintenance',
        date: addDays(-1),
        expiry: addDays(6),
        status: 'Aktif',
        precautions: [
          'Area bebas bahan mudah terbakar (jarak aman >= 11 m)',
          'APAR standby dan mudah dijangkau di lokasi kerja',
          'Pengawas K3 / Fire Watcher ditunjuk selama pekerjaan',
        ],
        notes: 'Area semprot cat dikosongkan sementara selama pengelasan ducting.',
      },
    ],
    apar: [
      {
        id: createUid(),
        kode: 'APAR-01',
        lokasi: 'Area Produksi — Pemotongan Kayu',
        jenis: 'Serbuk Kimia (Powder)',
        ukuran: '6 kg',
        exp: addDays(95),
        kondisi: 'Baik',
      },
      {
        id: createUid(),
        kode: 'APAR-02',
        lokasi: 'Area Finishing — Pengecatan',
        jenis: 'CO2',
        ukuran: '5 kg',
        exp: addDays(20),
        kondisi: 'Baik',
      },
      {
        id: createUid(),
        kode: 'APAR-03',
        lokasi: 'Gudang Produk Jadi',
        jenis: 'Serbuk Kimia (Powder)',
        ukuran: '6 kg',
        exp: addDays(-12),
        kondisi: 'Perlu Servis',
      },
    ],
    manpower: [
      {
        id: createUid(),
        date: addDays(-1),
        area: 'Area Produksi & Finishing',
        hadir: 84,
        absen: 3,
        note: '2 sakit, 1 izin keluarga',
      },
      {
        id: createUid(),
        date: addDays(-1),
        area: 'Gudang & Pengiriman',
        hadir: 32,
        absen: 1,
        note: 'Cuti tahunan',
      },
    ],
    audits: [
      {
        id: createUid(),
        date: `${ym}-28`,
        area: 'Audit Kepatuhan 5R & Proteksi Kebakaran',
        auditor: 'Tim Audit Internal P2K3',
        jenis: 'Internal',
        status: 'Terjadwal',
        temuan: 0,
        note: 'Persiapan audit triwulan',
      },
    ],
    compliance: [
      {
        id: createUid(),
        jenis: 'Riksa Uji Peralatan',
        nama: 'Riksa uji berkala forklift 3 ton',
        objek: 'Forklift 3 ton — Gudang',
        due: addDays(72),
        ket: 'Permenaker No. 8 Tahun 2020',
        status: 'Terjadwal',
      },
      {
        id: createUid(),
        jenis: 'MCU Pekerja',
        nama: 'Pemeriksaan kesehatan berkala pekerja finishing',
        objek: '12 pekerja area finishing',
        due: addDays(19),
        ket: 'PER.03/MEN/1982 — pelayanan kesehatan kerja',
        status: 'Terjadwal',
      },
      {
        id: createUid(),
        jenis: 'Pengukuran Lingkungan Kerja',
        nama: 'Pengukuran kebisingan area produksi',
        objek: 'Gergaji sirkel & mesin amplas',
        due: addDays(54),
        ket: 'Permenaker No. 5 Tahun 2018 — NAB 85 dBA',
        status: 'Terjadwal',
      },
      {
        id: createUid(),
        jenis: 'Rapat & Laporan P2K3',
        nama: 'Rapat P2K3 triwulan & laporan ke Disnaker',
        objek: 'Sekretaris P2K3 = Ahli K3',
        due: addDays(31),
        ket: 'Permenaker No. 13 Tahun 2025',
        status: 'Terjadwal',
      },
      {
        id: createUid(),
        jenis: 'Lisensi & SKP',
        nama: 'Perpanjangan SKP Ahli K3 Umum',
        objek: 'SKP berlaku 3 tahun',
        due: addDays(540),
        ket: 'PER.02/MEN/1992',
        status: 'Terjadwal',
      },
    ],
    ibpr: IBPR_PRELOAD.map((p) => ({
      id: createUid(),
      contoh: true,
      ...p,
    })),
    apd: [
      { id: createUid(), name: 'Helm safety', stock: 25 },
      { id: createUid(), name: 'Ear muff', stock: 15 },
      { id: createUid(), name: 'Ear plug (pasang)', stock: 100 },
      { id: createUid(), name: 'Kacamata safety', stock: 30 },
      { id: createUid(), name: 'Masker debu', stock: 200 },
      { id: createUid(), name: 'Respirator N95/P2', stock: 80 },
      { id: createUid(), name: 'Sarung tangan', stock: 50 },
      { id: createUid(), name: 'Safety shoes (pasang)', stock: 20 },
      { id: createUid(), name: 'Apron', stock: 10 },
      { id: createUid(), name: 'Rompi reflektif', stock: 15 },
    ],
    apdLog: [],
    programs: [
      { id: createUid(), name: 'Inspeksi K3 rutin area kerja', pic: 'Koordinator HSE', month: 'Setiap bulan', status: 'Berjalan' },
      { id: createUid(), name: 'Pemeriksaan & penandaan APAR', pic: 'Petugas K3', month: 'Setiap bulan', status: 'Berjalan' },
      { id: createUid(), name: 'Toolbox meeting / safety talk', pic: 'Supervisor Area', month: 'Setiap minggu', status: 'Berjalan' },
      { id: createUid(), name: 'Pelatihan P3K & tanggap darurat', pic: 'Koordinator HSE', month: 'Maret', status: 'Belum' },
      { id: createUid(), name: 'Medical check-up (MCU) tahunan pekerja', pic: 'HRD & Klinik', month: 'Juni', status: 'Belum' },
      { id: createUid(), name: 'Audit internal SMK3', pic: 'Tim Audit Internal', month: 'September', status: 'Belum' },
    ],
    tbm: [
      {
        id: createUid(),
        date: addDays(-1),
        area: 'Area Produksi — Pemotongan Kayu',
        speaker: 'Koordinator HSE',
        topic: 'Pencegahan Kickback Gergaji Sirkel & Wajib Kacamata Safety',
        participants: 28,
        hazards: 'Serpihan kayu terpental, debu halus & bising >85 dBA',
        notes: 'Semua operator diingatkan untuk memeriksa riving knife sebelum shift.',
      },
      {
        id: createUid(),
        date: addDays(-3),
        area: 'Area Finishing — Spray Booth',
        speaker: 'Supervisor Finishing',
        topic: 'Penanganan Thinner Mudah Terbakar & Respirator Organik',
        participants: 14,
        hazards: 'Uap pelarut mudah terbakar, iritasi pernapasan',
        notes: 'Cek ulang grounding kaleng solvent dan kesiapan APAR CO2.',
      },
    ],
    emergencyContacts: DEFAULT_EMERGENCY_CONTACTS,
    customOptions: {},
  };
}
