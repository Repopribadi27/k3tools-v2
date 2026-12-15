import { createHash, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';

// Hash SHA-256 dari secret key aktivasi K3Tools. Plaintext key TIDAK
// disimpan di repo — hanya hash ini. Ganti key = ganti hash ini
// (printf %s 'KEY-BARU' | sha256sum).
const ACTIVATION_KEY_SHA256 =
  '3846bff1be6a3f477e30a1e955aa222c036572ab1013dc136f39a0d3362870c9';

// Rate limit per IP+UA (in-memory per-instance serverless; cukup untuk
// gerbang aktivasi pribadi, bukan pengganti proteksi Supabase/Vercel).
// Hanya percobaan GAGAL yang dihitung; jeda progresif setelah 3 kegagalan.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 8;
const failures = new Map<string, { count: number; resetAt: number; blockedUntil: number }>();

function prune(now: number) {
  if (failures.size < 500) return;
  for (const [k, v] of failures) {
    if (v.resetAt <= now && v.blockedUntil <= now) failures.delete(k);
  }
}

function retryAfterSeconds(id: string): number {
  const now = Date.now();
  const entry = failures.get(id);
  if (!entry) return 0;
  if (entry.count >= MAX_FAILURES && entry.resetAt > now) {
    return Math.ceil((entry.resetAt - now) / 1000);
  }
  if (entry.blockedUntil > now) {
    return Math.ceil((entry.blockedUntil - now) / 1000);
  }
  return 0;
}

function recordFailure(id: string) {
  const now = Date.now();
  prune(now);
  const entry = failures.get(id);
  if (!entry || entry.resetAt <= now) {
    failures.set(id, { count: 1, resetAt: now + WINDOW_MS, blockedUntil: 0 });
    return;
  }
  entry.count += 1;
  // backoff progresif: 2s, 4s, 8s, ... maks 60s setelah kegagalan ke-3
  if (entry.count >= 3) {
    const delay = Math.min(2 ** (entry.count - 2), 60) * 1000;
    entry.blockedUntil = now + delay;
  }
}

export async function POST(request: Request) {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown';
  const clientId = `${ip}|${(request.headers.get('user-agent') || '').slice(0, 80)}`;

  const retryAfter = retryAfterSeconds(clientId);
  if (retryAfter > 0) {
    return NextResponse.json(
      {
        ok: false,
        message: 'Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.',
      },
      { status: 429, headers: { 'Retry-After': String(retryAfter) } }
    );
  }

  let key = '';
  try {
    const body = (await request.json()) as { key?: unknown };
    if (typeof body.key === 'string') key = body.key;
  } catch {
    // body tidak valid -> key kosong -> ditolak di bawah
  }

  const normalized = key.trim().toUpperCase().slice(0, 128);
  const digest = createHash('sha256').update(normalized).digest();
  const expected = Buffer.from(ACTIVATION_KEY_SHA256, 'hex');
  const valid =
    normalized.length > 0 &&
    digest.length === expected.length &&
    timingSafeEqual(digest, expected);

  if (!valid) {
    recordFailure(clientId);
    return NextResponse.json(
      {
        ok: false,
        message:
          'Secret key aktivasi tidak valid. K3Tools adalah workspace pribadi — minta akses kepada pemiliknya.',
      },
      { status: 403 }
    );
  }

  failures.delete(clientId);
  return NextResponse.json({ ok: true });
}
