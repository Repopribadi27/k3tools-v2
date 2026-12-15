// Akses K3Tools bersifat terbatas (aktivasi). Nomor WhatsApp pemilik
// default nomor publik Rizki (sama dengan porto rizkisyah.my.id);
// dapat ditimpa lewat env NEXT_PUBLIC_WA_NUMBER (format 628xxxxxxxxxx).
const waNumber = (process.env.NEXT_PUBLIC_WA_NUMBER || '6289523651632').replace(
  /[^0-9]/g,
  ''
);

const waText = encodeURIComponent(
  'Halo, saya ingin meminta akses aktivasi K3Tools. Nama: ... Keperluan: ...'
);

export const WA_ACCESS_URL = waNumber
  ? `https://wa.me/${waNumber}?text=${waText}`
  : `https://wa.me/?text=${waText}`;

export const WA_NUMBER_CONFIGURED = waNumber.length > 0;

/** Validasi secret key aktivasi di server. Mengembalikan pesan error bila ditolak. */
export async function verifyActivationKey(
  key: string
): Promise<{ ok: boolean; message?: string }> {
  try {
    const res = await fetch('/api/aktivasi', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: key.trim().toUpperCase() }),
    });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      message?: string;
    } | null;
    if (res.ok && data?.ok) return { ok: true };
    return {
      ok: false,
      message:
        data?.message ||
        'Secret key aktivasi tidak valid. Minta akses kepada pemilik K3Tools.',
    };
  } catch {
    return {
      ok: false,
      message: 'Tidak dapat memverifikasi secret key. Periksa koneksi lalu coba lagi.',
    };
  }
}
