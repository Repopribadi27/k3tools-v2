import type { Metadata, Viewport } from 'next';
import {
  Bricolage_Grotesque,
  JetBrains_Mono,
  Manrope,
} from 'next/font/google';
import { MotionConfig } from 'motion/react';
import { Toaster } from 'sonner';
import { HseProvider } from '@/lib/store/hse-store';
import { SmoothScrollProvider } from '@/components/providers/smooth-scroll-provider';
import { AiChatPanel } from '@/components/shell/ai-chat-panel';
import './globals.css';

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-bricolage',
});

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-manrope',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://k3tools.my.id'),
  title: 'K3Tools — Sistem Manajemen & Telemetry HSE Indonesia',
  description:
    'Platform manajemen K3 & HSE modern: inspeksi lapangan, pelaporan temuan, statistik FR/SR/Safe-T PER.03/MEN/1998, matriks IBPR, stok APD, permit to work, APAR, dan kepatuhan regulasi dengan sinkronisasi Supabase.',
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    url: 'https://k3tools.my.id',
    siteName: 'K3Tools',
    title: 'K3Tools — Sistem Manajemen K3 & HSE Indonesia',
    description:
      '18 modul K3 dalam satu workspace: IBPR Fine-Kinney, temuan/CAPA, APAR, permit to work, inspeksi, dan analitik. Akses aktivasi lewat pemilik.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'K3Tools — Sistem Manajemen K3 & HSE Indonesia',
    description:
      '18 modul K3 dalam satu workspace. Akses aktivasi lewat pemilik.',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#15434c' },
    { media: '(prefers-color-scheme: dark)', color: '#071316' },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      data-palette="petrol"
      className={`${bricolage.variable} ${manrope.variable} ${jetbrainsMono.variable} light`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('k3_theme');var m=t==='dark'?'dark':'light';var sp=localStorage.getItem('k3_palette');var p=(sp==='garnet'||sp==='bordeaux'||sp==='studio')?sp:'petrol';var o=localStorage.getItem('k3_outdoor')==='1';var c=p==='garnet'?(m==='light'?'#330511':'#160308'):p==='bordeaux'?(m==='light'?'#171a21':'#060709'):p==='studio'?(m==='light'?'#d9dadc':'#17181c'):(m==='light'?'#15434c':'#071316');document.documentElement.classList.remove('dark','light');document.documentElement.classList.add(m);document.documentElement.setAttribute('data-palette',p);if(o)document.documentElement.classList.add('k3-outdoor');document.documentElement.style.colorScheme=m;var meta=document.querySelector('meta[data-k3-theme-color]');if(!meta){meta=document.createElement('meta');meta.name='theme-color';meta.setAttribute('data-k3-theme-color','1');document.head.appendChild(meta);}meta.content=c;}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-dvh antialiased">
        <MotionConfig reducedMotion="user">
          <HseProvider>
            <SmoothScrollProvider>
              {children}
              <AiChatPanel />
              <Toaster
                position="bottom-right"
                mobileOffset={{ bottom: 80, left: 12, right: 12 }}
                richColors
                toastOptions={{
                  className:
                    '!bg-[var(--bg-surface)] !text-[var(--text-primary)] !border !border-[var(--border-strong)] !rounded-2xl !font-sans',
                }}
              />
            </SmoothScrollProvider>
          </HseProvider>
        </MotionConfig>
      </body>
    </html>
  );
}
