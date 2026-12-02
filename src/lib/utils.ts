import { useSyncExternalStore } from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

const emptySubscribe = () => () => {};

export function useIsMounted(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface PhotoStamp {
  line1: string;
  line2?: string;
}

export async function getOptionalGpsLabel(
  timeoutMs = 3500
): Promise<string | null> {
  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    return null;
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(4);
        const lon = pos.coords.longitude.toFixed(4);
        resolve(`GPS ${lat}, ${lon}`);
      },
      () => resolve(null),
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 60_000 }
    );
  });
}

export async function compressImageFile(
  file: File,
  maxDimension = 1280,
  quality = 0.78,
  stamp?: PhotoStamp
): Promise<{ blob: Blob; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      if (stamp && stamp.line1.trim()) {
        const fontSize = Math.max(12, Math.round(canvas.width * 0.022));
        const padX = Math.round(fontSize * 0.85);
        const lineHeight = Math.round(fontSize * 1.38);
        const hasLine2 = Boolean(stamp.line2?.trim());
        const boxHeight = lineHeight * (hasLine2 ? 2 : 1) + Math.round(fontSize * 0.9);
        const boxY = Math.max(0, canvas.height - boxHeight);

        ctx.fillStyle = 'rgba(10, 32, 38, 0.76)';
        ctx.fillRect(0, boxY, canvas.width, boxHeight);

        ctx.font = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        ctx.fillStyle = '#ffffff';
        ctx.textBaseline = 'top';
        ctx.fillText(stamp.line1, padX, boxY + Math.round(fontSize * 0.42), canvas.width - padX * 2);

        if (hasLine2 && stamp.line2) {
          ctx.font = `500 ${Math.round(fontSize * 0.9)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
          ctx.fillStyle = '#a7f3d0';
          ctx.fillText(
            stamp.line2,
            padX,
            boxY + Math.round(fontSize * 0.42) + lineHeight,
            canvas.width - padX * 2
          );
        }
      }

      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      canvas.toBlob(
        (blob) => {
          URL.revokeObjectURL(objectUrl);
          if (!blob) {
            reject(new Error('Failed to encode compressed image'));
            return;
          }
          resolve({ blob, dataUrl });
        },
        'image/jpeg',
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to load image'));
    };
    img.src = objectUrl;
  });
}
