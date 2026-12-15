import { ImageResponse } from 'next/og';

export const alt = 'K3Tools — Sistem Manajemen K3 & HSE Indonesia';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Lambang K3 paten: roda gigi 11 gerigi #2FBF71 + cakram putih + palang hijau
// (geometri sama persis dengan src/app/icon.svg, jangan diubah).
const TEETH = Array.from({ length: 11 }, (_, i) => (i * 360) / 11);

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 64,
          padding: '0 96px',
          background: 'linear-gradient(135deg, #0c1117 0%, #101a22 58%, #0d2b1d 100%)',
          color: '#ffffff',
          fontFamily: 'sans-serif',
        }}
      >
        <svg width="300" height="300" viewBox="0 0 48 48">
          <circle cx="24" cy="24" r="18.4" fill="#2FBF71" />
          {TEETH.map((deg) => (
            <rect
              key={deg}
              x="22.05"
              y="1.1"
              width="3.9"
              height="6.6"
              rx="0.9"
              fill="#2FBF71"
              transform={`rotate(${deg.toFixed(2)} 24 24)`}
            />
          ))}
          <circle cx="24" cy="24" r="12.2" fill="#FFFFFF" />
          <path
            d="M21 14.8h6v6.2h6.2v6H27v6.2h-6V27h-6.2v-6H21z"
            fill="#2FBF71"
          />
        </svg>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ fontSize: 92, fontWeight: 800, letterSpacing: -2 }}>
            K3Tools
          </div>
          <div style={{ fontSize: 36, lineHeight: 1.3, color: '#c4d2ca', maxWidth: 640 }}>
            Sistem Manajemen K3 &amp; HSE Indonesia — 18 modul, akses aktivasi
            lewat pemilik.
          </div>
          <div style={{ fontSize: 26, color: '#2FBF71', fontWeight: 700 }}>
            k3tools.my.id
          </div>
        </div>
      </div>
    ),
    size
  );
}
