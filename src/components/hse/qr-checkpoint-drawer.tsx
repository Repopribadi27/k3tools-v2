'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import QRCode from 'qrcode';
import {
  Camera,
  Check,
  Copy,
  Download,
  MapPin,
  QrCode,
  ScanLine,
} from 'lucide-react';
import { toast } from 'sonner';
import { useHse } from '@/lib/store/hse-store';
import { cn, useIsMounted } from '@/lib/utils';
import { Button, fieldInputClass, fieldLabelClass } from '@/components/ui/primitives';
import { SlideDrawer } from '@/components/ui/slide-drawer';

interface DetectedBarcode {
  rawValue?: string;
}

interface BarcodeDetectorInstance {
  detect: (source: ImageBitmapSource) => Promise<DetectedBarcode[]>;
}

interface WindowWithBarcodeDetector extends Window {
  BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorInstance;
}

interface QrCheckpointDrawerProps {
  open: boolean;
  onClose: () => void;
  availableAreas: string[];
  currentArea: string;
  onSelectArea: (areaName: string) => void;
}

export function QrCheckpointDrawer({
  open,
  onClose,
  availableAreas,
  currentArea,
  onSelectArea,
}: QrCheckpointDrawerProps) {
  const { palette } = useHse();
  const mounted = useIsMounted();
  const bannerBg = palette === 'garnet' ? '#7A1027' : palette === 'bordeaux' ? '#59202F' : '#15434C';
  const bannerHighlight = palette === 'garnet' ? '#FBE6E8' : palette === 'bordeaux' ? '#F6ECEE' : '#8EE6DC';
  const inkDark = palette === 'garnet' ? '#330511' : palette === 'bordeaux' ? '#2A0E16' : '#102A30';
  const [tab, setTab] = useState<'generate' | 'scan'>('generate');
  const [targetArea, setTargetArea] = useState(
    currentArea.trim() || availableAreas[0] || 'Lantai Produksi'
  );
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [scanning, setScanning] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanLoopRef = useRef<number | null>(null);

  const cleanArea = targetArea.trim() || 'Area Kerja';

  const deepLinkUrl = useMemo(() => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://k3tools.app';
    return `${origin}/?modul=harian&area=${encodeURIComponent(cleanArea)}`;
  }, [cleanArea]);

  useEffect(() => {
    if (!open || !mounted) return;
    let cancelled = false;
    QRCode.toDataURL(deepLinkUrl, {
      width: 320,
      margin: 2,
      color: {
        dark: inkDark,
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [deepLinkUrl, open, mounted, inkDark]);

  const stopCameraScan = () => {
    if (scanLoopRef.current !== null) {
      cancelAnimationFrame(scanLoopRef.current);
      scanLoopRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setScanning(false);
  };

  useEffect(() => {
    if (!open || tab !== 'scan') {
      return () => {
        stopCameraScan();
      };
    }
    return () => {
      stopCameraScan();
    };
  }, [open, tab]);

  const applyScannedValue = (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    let parsedArea = clean;
    try {
      const u = new URL(clean);
      const areaParam = u.searchParams.get('area');
      if (areaParam) parsedArea = areaParam;
    } catch {
      // Plain text area label QR supported directly
    }
    stopCameraScan();
    onSelectArea(parsedArea);
    toast.success(`Checkpoint QR terbaca: Area "${parsedArea}" dipilih`);
    onClose();
  };

  const handleStartLiveScan = async () => {
    if (typeof window === 'undefined') return;
    const w = window as WindowWithBarcodeDetector;
    if (!w.BarcodeDetector || !navigator.mediaDevices?.getUserMedia) {
      toast.error(
        'Pemindai kamera langsung tidak didukung browser ini — gunakan pilih area atau foto QR.'
      );
      return;
    }

    try {
      const detector = new w.BarcodeDetector({ formats: ['qr_code'] });
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setScanning(true);

      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });

      const scanFrame = async () => {
        if (!streamRef.current || !videoRef.current) return;
        if (videoRef.current.readyState >= 2) {
          try {
            const found = await detector.detect(videoRef.current);
            if (found.length > 0 && found[0].rawValue) {
              applyScannedValue(found[0].rawValue);
              return;
            }
          } catch {
            // Continue frame scanning
          }
        }
        scanLoopRef.current = requestAnimationFrame(() => {
          void scanFrame();
        });
      };

      scanLoopRef.current = requestAnimationFrame(() => {
        void scanFrame();
      });
    } catch {
      stopCameraScan();
      toast.error('Tidak dapat mengakses kamera belakang.');
    }
  };

  const handleDownloadSticker = () => {
    if (!qrDataUrl) return;
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 600;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Top banner matching active palette
    ctx.fillStyle = bannerBg;
    ctx.fillRect(0, 0, canvas.width, 108);

    ctx.fillStyle = bannerHighlight;
    ctx.font = 'bold 14px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('K3TOOLS · CHECKPOINT INSPEKSI HARIAN', 240, 38);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 24px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(cleanArea.slice(0, 32), 240, 78);

    const qrImg = new window.Image();
    qrImg.onload = () => {
      ctx.drawImage(qrImg, 90, 145, 300, 300);

      ctx.fillStyle = inkDark;
      ctx.font = 'bold 16px ui-sans-serif, system-ui, sans-serif';
      ctx.fillText('Pindai QR untuk Mulai Patroli Area Ini', 240, 488);

      ctx.fillStyle = '#486369';
      ctx.font = '12px ui-monospace, monospace';
      ctx.fillText('Otomatis membuka Form Harian K3Tools', 240, 518);

      const link = document.createElement('a');
      link.download = `qr-k3-${cleanArea.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      toast.success(`Stiker QR "${cleanArea}" diunduh`);
    };
    qrImg.src = qrDataUrl;
  };

  const handleCopyDeepLink = async () => {
    try {
      await navigator.clipboard.writeText(deepLinkUrl);
      setCopied(true);
      toast.success('Tautan QR Checkpoint disalin');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Gagal menyalin tautan');
    }
  };

  return (
    <SlideDrawer
      open={open}
      onClose={() => {
        stopCameraScan();
        onClose();
      }}
      title="QR Checkpoint Area Kerja"
      description="Buat stiker QR tempel per area atau pindai kode di pos lapangan agar area terisi otomatis."
      widthClass="max-w-lg"
    >
      <div className="space-y-4">
        {/* Tabs */}
        <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[var(--bg-subtle)] p-1 border border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => {
              stopCameraScan();
              setTab('generate');
            }}
            className={cn(
              'flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-colors cursor-pointer',
              tab === 'generate'
                ? 'bg-[var(--pill-active-ink)] dark:bg-[var(--accent)] text-white dark:text-[var(--accent-fg)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            )}
          >
            <QrCode className="h-3.5 w-3.5" />
            <span>Buat Stiker QR</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('scan')}
            className={cn(
              'flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-colors cursor-pointer',
              tab === 'scan'
                ? 'bg-[var(--pill-active-ink)] dark:bg-[var(--accent)] text-white dark:text-[var(--accent-fg)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            )}
          >
            <ScanLine className="h-3.5 w-3.5" />
            <span>Pindai QR Kamera</span>
          </button>
        </div>

        {tab === 'generate' ? (
          <div className="space-y-4">
            <div>
              <label htmlFor="qr-area-input" className={fieldLabelClass}>
                Nama Area / Pos Checkpoint
              </label>
              <input
                id="qr-area-input"
                type="text"
                value={targetArea}
                onChange={(e) => setTargetArea(e.target.value)}
                placeholder="mis. Gudang Logistik / Area Crane 1"
                className={fieldInputClass}
              />
              {availableAreas.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {availableAreas.slice(0, 8).map((ar) => (
                    <button
                      key={ar}
                      type="button"
                      onClick={() => setTargetArea(ar)}
                      className={cn(
                        'rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer',
                        cleanArea === ar
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)] font-semibold'
                          : 'border-[var(--border-default)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      )}
                    >
                      {ar}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Printable QR Card Preview */}
            <div className="overflow-hidden rounded-[22px] border border-[var(--border-default)] bg-white text-[var(--pill-active-ink)] shadow-[var(--shadow-card)]">
              <div className="bg-[var(--hero-bg)] px-4 py-3 text-center text-white">
                <span className="block font-mono text-[10px] tracking-[0.14em] text-[var(--hood-highlight)] uppercase">
                  K3Tools · Checkpoint Harian
                </span>
                <h3 className="mt-0.5 font-heading text-base font-bold truncate">
                  {cleanArea}
                </h3>
              </div>
              <div className="flex flex-col items-center justify-center p-5 text-center">
                {qrDataUrl ? (
                  <Image
                    src={qrDataUrl}
                    alt={`QR Code untuk ${cleanArea}`}
                    width={184}
                    height={184}
                    unoptimized
                    className="h-44 w-44 rounded-xl border border-[#e0eaec] p-1.5"
                  />
                ) : (
                  <div className="flex h-44 w-44 items-center justify-center rounded-xl bg-[#f3f6f7] text-xs text-[#708a90]">
                    Menghasilkan QR...
                  </div>
                )}
                <p className="mt-2.5 text-xs font-semibold" style={{ color: inkDark }}>
                  Scan dengan kamera HP untuk langsung patroli
                </p>
                <p className="mt-0.5 max-w-full truncate font-mono text-[10px] text-[#708a90]">
                  {deepLinkUrl}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Button
                type="button"
                variant="primary"
                onClick={handleDownloadSticker}
                disabled={!qrDataUrl}
              >
                <Download className="h-4 w-4" />
                <span>Unduh Stiker PNG</span>
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={handleCopyDeepLink}
              >
                {copied ? (
                  <Check className="h-4 w-4 text-[var(--status-ok)]" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                <span>{copied ? 'Tautan Disalin' : 'Salin Link Area'}</span>
              </Button>
            </div>

            <Button
              type="button"
              variant="ghost"
              className="w-full"
              onClick={() => {
                onSelectArea(cleanArea);
                toast.success(`Area "${cleanArea}" siap diinspeksi`);
                onClose();
              }}
            >
              <MapPin className="h-4 w-4 text-[var(--accent)]" />
              <span>Pakai Area &ldquo;{cleanArea}&rdquo; Sekarang</span>
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-canvas)] p-4 text-center space-y-3">
              {scanning ? (
                <div className="space-y-2">
                  <div className="relative mx-auto aspect-square w-full max-w-[280px] overflow-hidden rounded-2xl bg-black">
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      className="h-full w-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-6 rounded-2xl border-2 border-[#34D399]/80 shadow-[0_0_0_999px_rgba(0,0,0,0.35)]" />
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Arahkan kamera ke stiker QR Checkpoint area...
                  </p>
                  <Button type="button" variant="ghost" size="sm" onClick={stopCameraScan}>
                    Hentikan Kamera
                  </Button>
                </div>
              ) : (
                <>
                  <ScanLine className="mx-auto h-10 w-10 text-[var(--accent)]" />
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      Pindai QR Area di Lapangan
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      Anda juga bisa langsung menyorot stiker QR dengan kamera bawaan ponsel untuk membuka tautan patroli otomatis.
                    </p>
                  </div>
                  <Button type="button" onClick={handleStartLiveScan}>
                    <Camera className="h-4 w-4" />
                    <span>Aktifkan Kamera Pemindai</span>
                  </Button>
                </>
              )}
            </div>

            {availableAreas.length > 0 && (
              <div className="space-y-2">
                <span className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--text-muted)]">
                  Atau Pilih Pos Area Cepat:
                </span>
                <div className="grid grid-cols-1 gap-1.5">
                  {availableAreas.slice(0, 6).map((ar) => (
                    <button
                      key={ar}
                      type="button"
                      onClick={() => {
                        onSelectArea(ar);
                        toast.success(`Area "${ar}" dipilih`);
                        onClose();
                      }}
                      className="flex items-center justify-between rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-left text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 text-[var(--accent)]" />
                        <span>{ar}</span>
                      </span>
                      <span className="font-mono text-[10px] text-[var(--accent)]">
                        Pilih →
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </SlideDrawer>
  );
}
