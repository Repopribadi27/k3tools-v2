import type { Metadata, Viewport } from 'next';
import {
  JetBrains_Mono,
  Plus_Jakarta_Sans,
  Space_Grotesk,
} from 'next/font/google';
import { MotionConfig } from 'motion/react';
import { Toaster } from 'sonner';
import { HseProvider } from '@/lib/store/hse-store';
import './globals.css';

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-space-grotesk',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains',
});

export const metadata: Metadata = {
  title: 'K3Tools — Sistem Manajemen & Telemetry HSE Indonesia',
  description:
    'Platform manajemen K3 & HSE modern: inspeksi lapangan, pelaporan temuan, statistik FR/SR/Safe-T PER.03/MEN/1998, matriks IBPR, stok APD, permit to work, APAR, dan kepatuhan regulasi dengan sinkronisasi Supabase.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f4f5f3' },
    { media: '(prefers-color-scheme: dark)', color: '#090b0e' },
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
      className={`${spaceGrotesk.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} dark`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('k3_theme');var m=t==='light'?'light':'dark';var c=m==='light'?'#f4f5f3':'#090b0e';document.documentElement.classList.remove('dark','light');document.documentElement.classList.add(m);document.documentElement.style.colorScheme=m;var meta=document.querySelector('meta[data-k3-theme-color]');if(!meta){meta=document.createElement('meta');meta.name='theme-color';meta.setAttribute('data-k3-theme-color','1');document.head.appendChild(meta);}meta.content=c;}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-dvh antialiased">
        <MotionConfig reducedMotion="user">
          <HseProvider>
            {children}
            <Toaster
              position="bottom-right"
              mobileOffset={{ bottom: 80, left: 12, right: 12 }}
              richColors
              toastOptions={{
                className:
                  '!bg-[var(--bg-elevated)] !text-[var(--text-primary)] !border !border-[var(--border-strong)] !rounded-xl !font-sans',
              }}
            />
          </HseProvider>
        </MotionConfig>
      </body>
    </html>
  );
}
