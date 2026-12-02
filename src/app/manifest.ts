import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'K3Tools — Universal HSE Command OS',
    short_name: 'K3Tools',
    description:
      'Aplikasi K3 / HSE lapangan terintegrasi untuk inspeksi harian, temuan bahaya Kanban, matriks risiko IBPR 5x5, izin kerja, APAR, dan analitik.',
    start_url: '/?modul=harian',
    display: 'standalone',
    orientation: 'portrait-primary',
    background_color: '#f3f6f7',
    theme_color: '#15434c',
    lang: 'id',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'maskable',
      },
    ],
  };
}
