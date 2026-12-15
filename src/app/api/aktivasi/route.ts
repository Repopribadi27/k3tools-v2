import { createHash, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';

// Hash SHA-256 dari secret key aktivasi K3Tools. Plaintext key TIDAK
// disimpan di repo — hanya hash ini. Ganti key = ganti hash ini
// (printf %s 'KEY-BARU' | sha256sum).
const ACTIVATION_KEY_SHA256 =
  '3846bff1be6a3f477e30a1e955aa222c036572ab1013dc136f39a0d3362870c9';

// Rate limit sederhana per IP (in-memory; cukup untuk gerbang aktivasi,
// bukan pengganti proteksi di level Supabase/Vercel).
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 8;
const attempts = new Map<string, { count: number; resetAt: number }>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = attempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    attempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_ATTEMPTS;
}

export async function POST(request: Request) {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown';

  if (rateLimited(ip)) {
    return NextResponse.json(
      {
        ok: false,
        message: 'Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.',
      },
      { status: 429 }
    );
  }

  let key = '';
  try {
    const body = (await request.json()) as { key?: unknown };
    if (typeof body.key === 'string') key = body.key;
  } catch {
    // body tidak valid -> key kosong -> ditolak di bawah
  }

  const normalized = key.trim().toUpperCase();
  const digest = createHash('sha256').update(normalized).digest();
  const expected = Buffer.from(ACTIVATION_KEY_SHA256, 'hex');
  const valid =
    normalized.length > 0 &&
    digest.length === expected.length &&
    timingSafeEqual(digest, expected);

  if (!valid) {
    return NextResponse.json(
      {
        ok: false,
        message:
          'Secret key aktivasi tidak valid. K3Tools adalah workspace pribadi — minta akses kepada pemiliknya.',
      },
      { status: 403 }
    );
  }

  return NextResponse.json({ ok: true });
}
