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
    'Pelindung mesin (guard) terpasang baik',
    'Tombol emergency stop berfungsi',
    'Kabel dan sambungan listrik aman',
    'Pengaman titik jepit & bagian berputar berfungsi baik',
    'Area mesin bebas tumpukan material, serpihan & ceceran',
    'SOP / instruksi kerja aman terpasang di dekat mesin',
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
    area: 'Operasional Mesin & Lini Produksi',
    bahaya: 'Bagian mesin berputar atau titik jepit tanpa pengaman permanen',
    risiko: 'Terjepit, tersayat, atau amputasi jari',
    frekuensi: 'Sedang',
    keparahan: 'Berat',
    pengendalian: 'Machine guard permanen, interlock pengaman & prosedur LOTO',
  },
  {
    area: 'Operasional Mesin & Lini Produksi',
    bahaya: 'Kebisingan peralatan produksi di atas NAB (85 dBA)',
    risiko: 'Penurunan fungsi pendengaran akibat bising (NIHL)',
    frekuensi: 'Sangat Sering',
    keparahan: 'Sedang',
    pengendalian: 'Wajib ear muff / ear plug & rotasi jam paparan pekerja',
  },
  {
    area: 'Operasional Mesin & Lini Produksi',
    bahaya: 'Lontaran material atau partikel saat proses pemesinan',
    risiko: 'Cedera mata hingga luka berat akibat benturan material',
    frekuensi: 'Sedang',
    keparahan: 'Sangat Berat',
    pengendalian: 'Perisai pelindung transparan, kacamata safety / face shield & zona aman',
  },
  {
    area: 'Area Listrik, Panel & Utilitas',
    bahaya: 'Panel listrik terbuka, kabel terkelupas, atau tanpa LOTO saat servis',
    risiko: 'Tersengat arus listrik, arc flash, hingga kebakaran',
    frekuensi: 'Jarang',
    keparahan: 'Sangat Berat',
    pengendalian: 'Penerapan LOTO ketat, ELCB aktif, APD isolasi & inspeksi termal',
  },
  {
    area: 'Penyimpanan Bahan Kimia & Finishing (B3)',
    bahaya: 'Uap pelarut / bahan kimia mudah terbakar & iritan',
    risiko: 'Iritasi pernapasan, dermatitis & potensi kebakaran / ledakan',
    frekuensi: 'Sering',
    keparahan: 'Berat',
    pengendalian: 'Exhaust ventilasi lokal, respirator cartridge, MSDS/SDS, grounding & APAR CO2',
  },
  {
    area: 'Penyimpanan Bahan Kimia & Finishing (B3)',
    bahaya: 'Kebocoran kemasan bahan kimia tanpa secondary containment',
    risiko: 'Tumpahan B3 mencemari lantai dan drainase',
    frekuensi: 'Jarang',
    keparahan: 'Sedang',
    pengendalian: 'Spill pallet, label GHS lengkap & spill kit darurat siap pakai',
  },
  {
    area: 'Pekerjaan Maintenance & Ketinggian',
    bahaya: 'Bekerja di atas perancah / tangga > 1,8 m tanpa pengaman jatuh',
    risiko: 'Jatuh dari ketinggian menyebabkan patah tulang atau fatal',
    frekuensi: 'Sedang',
    keparahan: 'Sangat Berat',
    pengendalian: 'Full body harness, lifeline, inspeksi tag perancah & PTW Ketinggian',
  },
  {
    area: 'Pekerjaan Maintenance & Ketinggian',
    bahaya: 'Postur kerja membungkuk & pengangkatan beban berat manual berulang',
    risiko: 'Low back pain dan cedera otot rangka (ergonomi)',
    frekuensi: 'Sering',
    keparahan: 'Ringan',
    pengendalian: 'Gunakan troli / hoist, teknik angkat aman & peregangan berkala',
  },
  {
    area: 'Gudang, Loading Dock & Logistik',
    bahaya: 'Lalu lintas forklift / alat angkut bersamaan dengan pejalan kaki',
    risiko: 'Tertabrak alat angkut — luka berat hingga fatal',
    frekuensi: 'Jarang',
    keparahan: 'Sangat Berat',
    pengendalian: 'Marka jalur terpisah, cermin cembung, lampu rotari & operator ber-SIO',
  },
  {
    area: 'Gudang, Loading Dock & Logistik',
    bahaya: 'Penumpukan palet / material tidak stabil pada rak',
    risiko: 'Tertimpa material jatuh & lantai licin menghambat evakuasi',
    frekuensi: 'Sedang',
    keparahan: 'Berat',
    pengendalian: 'Wrapping palet penuh, batas beban rak & housekeeping 5R setiap akhir shift',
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

export const TBM_DEFAULT_TOPICS: string[] = [
  'Penggunaan APD Wajib & Kesiapan Area Kerja',
  'Prosedur LOTO & Isolasi Energi Mesin / Panel',
  'Pekerjaan Panas (Hot Work) & Kesiapan APAR',
  'Keselamatan Lalu Lintas Area Kerja & Forklift',
  'Pengendalian Debu, Kebisingan & Bahan Kimia (B3)',
  'Tanggap Darurat, Evakuasi & P3K Lapangan',
];

export interface IndustryProfile {
  id: string;
  label: string;
  desc: string;
  dailyGroups: Array<{ group: string; items: string[] }>;
  tbmTopics: string[];
  ptwPrecautions: string[];
  ibprStarters: Array<{
    area: string;
    bahaya: string;
    risiko: string;
    frekuensi: FrequencyLevel;
    keparahan: SeverityLevel;
    pengendalian: string;
  }>;
}

export const INDUSTRY_PROFILES: IndustryProfile[] = [
  {
    id: 'universal-manufaktur',
    label: 'Umum & Manufaktur',
    desc: 'Lantai produksi, peralatan mekanik, kelistrikan, 5R & gudang.',
    dailyGroups: DAILY_GROUPS,
    tbmTopics: TBM_DEFAULT_TOPICS,
    ptwPrecautions: [
      'LOTO / Isolasi energi listrik & mekanik terpasang',
      'Area bebas bahan mudah terbakar (jarak aman >= 11 m)',
      'APAR standby dan mudah dijangkau di lokasi kerja',
      'Pengukuran gas / ventilasi mekanik memadai',
      'Pekerja menggunakan APD wajib sesuai jenis pekerjaan',
      'Pengawas K3 / Fire Watcher ditunjuk selama pekerjaan',
    ],
    ibprStarters: [
      {
        area: 'Lantai Produksi & Mesin Operasi',
        bahaya: 'Bagian mesin berputar / titik jepit tanpa pengaman',
        risiko: 'Terjepit, terpotong atau cedera berat',
        frekuensi: 'Sedang',
        keparahan: 'Berat',
        pengendalian: 'Machine guard permanen, sensor safety & prosedur LOTO',
      },
      {
        area: 'Panel & Instalasi Listrik',
        bahaya: 'Kabel terkelupas atau panel terbuka tanpa pengaman',
        risiko: 'Tersengat listrik (arc flash / kesetrum) & kebakaran',
        frekuensi: 'Jarang',
        keparahan: 'Sangat Berat',
        pengendalian: 'LOTO, sarung tangan isolasi, ELCB & inspeksi berkala',
      },
      {
        area: 'Gudang & Logistik',
        bahaya: 'Lalu lintas forklift / MHE bersamaan dengan pejalan kaki',
        risiko: 'Tertabrak atau tertimpa muatan jatuh',
        frekuensi: 'Jarang',
        keparahan: 'Sangat Berat',
        pengendalian: 'Marka jalur terpisah, cermin cembung & operator ber-SIO',
      },
    ],
  },
  {
    id: 'konstruksi',
    label: 'Konstruksi & Proyek Sipil',
    desc: 'Pekerjaan ketinggian, perancah, penggalian, crane & alat berat.',
    dailyGroups: [
      {
        group: 'Perancah & Ketinggian',
        items: [
          'Scaffolding terpasang stabil dengan green tag layak pakai',
          'Full body harness & double lanyard dikaitkan di anchor point',
          'Guardrail, midrail, dan toe-board terpasang lengkap',
        ],
      },
      {
        group: 'Alat Berat & Pengangkatan',
        items: [
          'Radius ayun crane / excavator diberi barikade aman',
          'Sling, shackle, dan hook lolos pemeriksaan pra-pakai',
          'Operator memiliki SIO & rigger menggunakan sinyal standar',
        ],
      },
      {
        group: 'Area Galian & Lingkungan Site',
        items: [
          'Tepi galian diberi shoring / barikade dan tangga akses aman',
          'Instalasi kabel kerja tahan air (IP65) dan aman dari genangan',
          'Kotak P3K, tandu darurat, dan APAR tersedia di pos proyek',
        ],
      },
    ],
    tbmTopics: [
      'Keselamatan Kerja di Ketinggian & Pemeriksaan Harness',
      'Prosedur Lifting & Rigging Aman Dekat Jalur Kabel',
      'Proteksi Dinding Galian & Bahaya Longsor Tanah',
      'Pekerjaan Panas & Pemotongan Logam di Area Proyek',
      'Manajemen Kelelahan (Fatigue) & Dehidrasi Cuaca Panas',
    ],
    ptwPrecautions: [
      'Scaffolding / platform memiliki tag inspeksi hijau',
      'Area di bawah pekerjaan ketinggian diberi barikade',
      'Anchor point bersertifikat & harness kondisi baik',
      'Uji kelayakan tanah & utilitas bawah tanah sebelum gali',
      'Fire watcher & APAR standby untuk pekerjaan panas',
    ],
    ibprStarters: [
      {
        area: 'Pekerjaan Ketinggian (> 1,8 m)',
        bahaya: 'Bekerja di tepi terbuka tanpa pelindung jatuh',
        risiko: 'Jatuh dari ketinggian menyebabkan cedera fatal',
        frekuensi: 'Sedang',
        keparahan: 'Sangat Berat',
        pengendalian: 'Full body harness, lifeline, guardrail & PTW Ketinggian',
      },
      {
        area: 'Operasional Crane & Rigging',
        bahaya: 'Beban terlepas akibat sling aus atau angin kencang',
        risiko: 'Tertimpa material konstruksi berat',
        frekuensi: 'Jarang',
        keparahan: 'Sangat Berat',
        pengendalian: 'Inspeksi rigging harian, anemometer, tagline & zona larangan',
      },
    ],
  },
  {
    id: 'migas-kimia',
    label: 'Energi, Migas & Laboratorium B3',
    desc: 'Gas berbahaya, ruang terbatas (confined space), tekanan tinggi & B3.',
    dailyGroups: [
      {
        group: 'Kontrol Gas, Tekanan & LOTO',
        items: [
          'Detektor gas portable terkalibrasi dan aktif saat masuk zona berisiko',
          'Isolasi energi (LOTO) & blind flange terverifikasi sesuai logbook',
          'Manometer bejana tekan / pipa berada dalam rentang kerja aman',
        ],
      },
      {
        group: 'Penanganan Bahan Kimia (B3)',
        items: [
          'Wadah B3 berlabel GHS dan memiliki lembar data keselamatan (SDS)',
          'Secondary containment (bund wall / spill pallet) bersih & tidak bocor',
          'Eyewash & emergency shower berfungsi normal dengan aliran bersih',
        ],
      },
      {
        group: 'Kesiapsiagaan Darurat & APD Khusus',
        items: [
          'Respirator cartridge kimia / SCBA siap pakai di titik darurat',
          'Spill kit bahan kimia lengkap dan mudah diakses',
          'Sistem alarm kebocoran gas & detektor asap berfungsi baik',
        ],
      },
    ],
    tbmTopics: [
      'Pengukuran Gas O2/LEL/H2S Sebelum Masuk Confined Space',
      'Penerapan LOTO Multi-Gembok pada Peralatan Proses',
      'Penanganan Tumpahan B3 & Penggunaan Spill Kit',
      'Pencegahan Listrik Statis saat Transfer Pelarut Mudah Terbakar',
    ],
    ptwPrecautions: [
      'Sertifikat Gas Test (O2 19.5–23.5%, LEL 0%) terverifikasi',
      'Standby person (hole watch) bersiaga di pintu masuk ruang terbatas',
      'LOTO & positive isolation terpasang di seluruh sumber energi',
      'Blower ventilasi mekanik & komunikasi radio dua arah aktif',
      'Spill kit, eyewash, & APAR/hydrant standby',
    ],
    ibprStarters: [
      {
        area: 'Ruang Terbatas (Confined Space)',
        bahaya: 'Kekurangan oksigen atau akumulasi gas beracun/flammable',
        risiko: 'Asfiksia, keracunan akut atau ledakan',
        frekuensi: 'Jarang',
        keparahan: 'Sangat Berat',
        pengendalian: 'Gas test kontinyu, ventilasi paksa, PTW & tim penyelamat',
      },
      {
        area: 'Penyimpanan Bahan Kimia (B3)',
        bahaya: 'Kebocoran pelarut korosif atau mudah menyala',
        risiko: 'Luka bakar kimia, pencemaran lingkungan & kebakaran',
        frekuensi: 'Sedang',
        keparahan: 'Berat',
        pengendalian: 'Spill pallet, MSDS/SDS aktif, PPE kimia & zona anti-percikan',
      },
    ],
  },
  {
    id: 'logistik-gudang',
    label: 'Gudang, Ritel & Logistik',
    desc: 'Loading dock, racking beban, cold storage & transportasi MHE.',
    dailyGroups: [
      {
        group: 'Area Racking & Penyimpanan',
        items: [
          'Tinggi tumpukan barang dan berat beban sesuai label kapasitas rak',
          'Pelindung kaki rak (upright protector) utuh dan tidak penyok',
          'Palet kayu/plastik bebas paku menonjol atau retak struktural',
        ],
      },
      {
        group: 'Forklift, Hand Pallet & Loading Dock',
        items: [
          'Klaksons, lampu rotari, dan rem forklift berfungsi normal sebelum shift',
          'Wheel chock / pengganjal roda truk terpasang selama bongkar muat',
          'Jalur pejalan kaki jelas dan bebas halangan barang transit',
        ],
      },
      {
        group: 'Proteksi Kebakaran & Ergonomi',
        items: [
          'APAR, hydrant box, dan sprinkler bebas terhalang tumpukan kardus',
          'Teknik angkat manual / penggunaan hand pallet diterapkan dengan benar',
        ],
      },
    ],
    tbmTopics: [
      'Jarak Aman Pejalan Kaki & Aturan Kecepatan Forklift di Gudang',
      'Teknik Pengikatan Muatan (Wrapping) & Keseimbangan Racking',
      'Ergonomi Mengangkat Beban & Pencegahan Nyeri Punggung',
      'Pencegahan Titik Buta (Blind Spot) saat Bongkar Muat di Loading Dock',
    ],
    ptwPrecautions: [
      'Jalur loading dock diisolasi selama perbaikan dock leveler',
      'Rak di atas area kerja dikosongkan sebelum pekerjaan ketinggian',
      'Pengawasan baterai charging / pengisian ulang MHE bebas percikan',
      'APAR CO2 & Powder siap pakai di area pengemasan',
    ],
    ibprStarters: [
      {
        area: 'Loading Dock & Bongkar Muat',
        bahaya: 'Truk bergeser saat forklift melintas di dock plate',
        risiko: 'Forklift terjatuh bersama operator dari tepi loading dock',
        frekuensi: 'Jarang',
        keparahan: 'Sangat Berat',
        pengendalian: 'Wajib pasang wheel chock, dock lock & lampu indikator komunikasi',
      },
      {
        area: 'Area High-Bay Racking',
        bahaya: 'Palet tidak stabil jatuh dari rak ketinggian',
        risiko: 'Tertimpa muatan dari atas rak',
        frekuensi: 'Sedang',
        keparahan: 'Berat',
        pengendalian: 'Stretch wrap penuh, inspeksi balok rak & larangan memanjat rak',
      },
    ],
  },
  {
    id: 'perkantoran-fasilitas',
    label: 'Perkantoran, Klinik & Fasilitas',
    desc: 'Ergonomi stasiun kerja, keselamatan gedung, lift & kelistrikan kantor.',
    dailyGroups: [
      {
        group: 'Gedung, Tangga & Jalur Evakuasi',
        items: [
          'Koridor, tangga darurat, dan pintu keluar bebas dari barang/kardus',
          'Lampu darurat (emergency exit light) dan tanda arah menyala baik',
          'Lantai lobi/toilet kering atau dipasang rambu lantai licin saat basah',
        ],
      },
      {
        group: 'Kelistrikan, Pantry & Ergonomi',
        items: [
          'Stop kontak tidak kelebihan beban (no daisy-chain kabel roll bertumpuk)',
          'Kabel komputer dan perangkat kerja tertata rapi, tidak melintas jalur jalan',
          'Suhu ruangan dan pencahayaan area kerja nyaman (sesuai Permenaker 5/2018)',
        ],
      },
      {
        group: 'P3K & Tanggap Darurat Gedung',
        items: [
          'Kotak P3K terisi lengkap dan tidak ada obat kedaluwarsa',
          'APAR dan detektor asap di setiap lantai dalam kondisi siap pakai',
        ],
      },
    ],
    tbmTopics: [
      'Ergonomi Duduk & Pencegahan Kelelahan Mata di Depan Layar',
      'Prosedur Evakuasi Gedung Bertingkat & Peran Tim Tanggap Darurat',
      'Keamanan Kabel Listrik Kantor & Pencegahan Korsleting Malam Hari',
      'Kebersihan Ruang Kerja & Penanganan Sampah Tajam/Medis (jika ada)',
    ],
    ptwPrecautions: [
      'Pekerjaan plafon/listrik di atas area umum diberi penandaan & barikade',
      'Isolasi MCB panel terkait sebelum perbaikan kelistrikan gedung',
      'Koordinasi dengan pengelola gedung & sistem alarm kebakaran',
      'Pekerja memakai tangga lipat standar atau perancah ringan aman',
    ],
    ibprStarters: [
      {
        area: 'Ruang Kerja & Stasiun Komputer',
        bahaya: 'Kabel bertumpuk pada satu stop kontak & postur kerja statis',
        risiko: 'Korsleting listrik ringan & gangguan otot rangka (ergonomi)',
        frekuensi: 'Sering',
        keparahan: 'Ringan',
        pengendalian: 'Power strip berstandar SNI dengan breaker, kursi ergonomis & peregangan',
      },
      {
        area: 'Tangga Akses & Lobi',
        bahaya: 'Permukaan basah saat pembersihan tanpa rambu peringatan',
        risiko: 'Terpeleset dan terjatuh',
        frekuensi: 'Sedang',
        keparahan: 'Sedang',
        pengendalian: 'Rambu wet floor wajib, alas anti-slip & handrail kokoh',
      },
    ],
  },
];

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
        area: 'Area Operasional Utama — Lini 1',
        type: 'Mesin & Peralatan',
        by: 'Koordinator HSE',
        note: 'Guard terpasang baik, area panel listrik perlu pembersihan rutin.',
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
        area: 'Area Operasional Utama',
        by: 'Petugas K3 Shift 1',
        items: DAILY_GROUPS.flatMap((g) => g.items.map((t) => ({ t, ok: 1 as const }))),
        note: 'Kondisi jalur evakuasi & APD terkendali.',
      },
      {
        id: createUid(),
        date: addDays(-1),
        shift: 'Pagi',
        area: 'Gudang & Logistik',
        by: 'Petugas K3 Shift 1',
        items: DAILY_GROUPS.flatMap((g) => g.items.map((t) => ({ t, ok: 1 as const }))),
        note: 'Jalur alat angkut bersih.',
      },
    ],
    findings: [
      {
        id: createUid(),
        date: addDays(-5),
        location: 'Area Utilitas & Panel B',
        desc: 'Kabel exhaust fan terkelupas dekat penyimpanan bahan kimia',
        freq: 'Sedang',
        sev: 'Berat',
        cat: 'Tinggi',
        pic: 'Tim Maintenance Listrik',
        deadline: addDays(4),
        status: 'Proses',
        source: 'Inspeksi K3',
      },
      {
        id: createUid(),
        date: addDays(-3),
        location: 'Area Operasional Utama — Lini 1',
        desc: 'Ceceran oli / pelumas di sekitar mesin penggerak belum dibersihkan',
        freq: 'Sering',
        sev: 'Sedang',
        cat: 'Tinggi',
        pic: 'Supervisor Area',
        deadline: addDays(-1),
        status: 'Open',
        source: 'Inspeksi K3',
      },
      {
        id: createUid(),
        date: addDays(-10),
        location: 'Gudang & Logistik',
        desc: 'Rambu batas ketinggian tumpukan palet & jalur evakuasi mulai pudar',
        freq: 'Jarang',
        sev: 'Ringan',
        cat: 'Sedang',
        pic: 'Tim Logistik',
        deadline: addDays(-2),
        status: 'Close',
        source: 'Observasi Lapangan',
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
        lokasi: 'Area Operasional Utama — Lini 1',
        jenis: 'Serbuk Kimia (Powder)',
        ukuran: '6 kg',
        exp: addDays(95),
        kondisi: 'Baik',
      },
      {
        id: createUid(),
        kode: 'APAR-02',
        lokasi: 'Area Utilitas & Panel B',
        jenis: 'CO2',
        ukuran: '5 kg',
        exp: addDays(20),
        kondisi: 'Baik',
      },
      {
        id: createUid(),
        kode: 'APAR-03',
        lokasi: 'Gudang & Logistik',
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
        area: 'Area Operasional Utama',
        hadir: 84,
        absen: 3,
        note: '2 sakit, 1 izin keluarga',
      },
      {
        id: createUid(),
        date: addDays(-1),
        area: 'Gudang & Logistik',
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
        nama: 'Riksa uji berkala alat angkat & forklift',
        objek: 'Forklift / Pesawat Angkat — Gudang',
        due: addDays(72),
        ket: 'Permenaker No. 8 Tahun 2020',
        status: 'Terjadwal',
      },
      {
        id: createUid(),
        jenis: 'MCU Pekerja',
        nama: 'Pemeriksaan kesehatan berkala pekerja area berisiko',
        objek: '12 pekerja paparan bahan kimia / kebisingan',
        due: addDays(19),
        ket: 'PER.03/MEN/1982 — pelayanan kesehatan kerja',
        status: 'Terjadwal',
      },
      {
        id: createUid(),
        jenis: 'Pengukuran Lingkungan Kerja',
        nama: 'Pengukuran kebisingan & pencahayaan area kerja',
        objek: 'Lantai produksi & area mesin',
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
        area: 'Area Operasional Utama — Lini 1',
        speaker: 'Koordinator HSE',
        topic: 'Penerapan LOTO & Pemeriksaan Guarding Sebelum Shift',
        participants: 28,
        hazards: 'Titik jepit mesin, energi listrik tersisa & bising >85 dBA',
        notes: 'Semua operator diingatkan melakukan pengecekan tombol E-stop sebelum mulai.',
      },
      {
        id: createUid(),
        date: addDays(-3),
        area: 'Area Utilitas & B3',
        speaker: 'Supervisor Area',
        topic: 'Penanganan Bahan Kimia Mudah Terbakar & Kesiapan APAR',
        participants: 14,
        hazards: 'Uap pelarut mudah terbakar, paparan iritan & listrik statis',
        notes: 'Cek ulang grounding wadah pelarut dan kesiapan APAR CO2.',
      },
    ],
    emergencyContacts: DEFAULT_EMERGENCY_CONTACTS,
    customOptions: {},
  };
}
