import { createClient } from '@supabase/supabase-js';
import type { HseDatabase } from '@/types/hse';

// Route cron harian: cek tenggat di data K3Tools (tabel k3_data) lalu kirim
// ringkasan ke pemilik via email (Resend) bila ada item yang perlu perhatian.
// Dipanggil Vercel Cron (lihat vercel.json) — bukan untuk diakses publik.
export const dynamic = 'force-dynamic';

interface DigestItem {
  jenis: 'Temuan' | 'APAR' | 'Kepatuhan' | 'Audit' | 'Izin Kerja';
  label: string;
  tanggal: string;
  sisaHari: number; // negatif = sudah lewat
}

function todayJakarta(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function dayDiff(fromYmd: string, toYmd: string): number {
  const a = Date.parse(`${fromYmd}T00:00:00Z`);
  const b = Date.parse(`${toYmd}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return Number.POSITIVE_INFINITY;
  return Math.round((a - b) / 86_400_000);
}

function collectDigest(db: Partial<HseDatabase>, today: string): DigestItem[] {
  const items: DigestItem[] = [];
  const push = (jenis: DigestItem['jenis'], label: string, tanggal: string, maxHari: number) => {
    if (!tanggal) return;
    const sisa = dayDiff(tanggal, today);
    if (sisa <= maxHari) items.push({ jenis, label, tanggal, sisaHari: sisa });
  };

  for (const f of db.findings ?? []) {
    if (f.status !== 'Close') {
      push('Temuan', `${f.desc} (${f.location}) — ${f.cat}`, f.deadline, 3);
    }
  }
  for (const a of db.apar ?? []) {
    push('APAR', `${a.kode} — ${a.lokasi} (${a.jenis} ${a.ukuran})`, a.exp, 30);
  }
  for (const c of db.compliance ?? []) {
    if (c.status === 'Terjadwal') {
      push('Kepatuhan', `${c.nama} — ${c.objek}`, c.due, 14);
    }
  }
  for (const au of db.audits ?? []) {
    if (au.status === 'Terjadwal') {
      push('Audit', `Audit ${au.jenis} — ${au.area} (${au.auditor})`, au.date, 14);
    }
  }
  for (const p of db.permits ?? []) {
    if (p.status === 'Aktif') {
      push('Izin Kerja', `${p.no} — ${p.jenis} di ${p.lokasi}`, p.expiry, 0);
    }
  }
  return items.sort((x, y) => x.sisaHari - y.sisaHari);
}

function formatTanggal(ymd: string): string {
  const d = new Date(`${ymd}T00:00:00+07:00`);
  if (Number.isNaN(d.getTime())) return ymd;
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

function keteranganSisa(sisa: number): string {
  if (sisa < 0) return `lewat ${Math.abs(sisa)} hari`;
  if (sisa === 0) return 'hari ini';
  return `${sisa} hari lagi`;
}

async function sendEmail(items: DigestItem[], today: string): Promise<string> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.NOTIF_EMAIL_TO;
  if (!apiKey || !to) return 'dilewati (RESEND_API_KEY / NOTIF_EMAIL_TO belum dipasang)';
  const from = process.env.NOTIF_EMAIL_FROM || 'K3Tools <onboarding@resend.dev>';
  const baris = items.map(
    (it) => `- [${it.jenis}] ${it.label} — tenggat ${formatTanggal(it.tanggal)} (${keteranganSisa(it.sisaHari)})`
  );
  const text = [
    `Ringkasan tenggat K3Tools — ${formatTanggal(today)}`,
    '',
    `${items.length} item perlu perhatian:`,
    '',
    ...baris,
    '',
    'Buka dashboard: https://k3tools-v2-lopid.vercel.app',
  ].join('\n');
  const html = [
    `<h2>Ringkasan tenggat K3Tools — ${formatTanggal(today)}</h2>`,
    `<p>${items.length} item perlu perhatian:</p>`,
    '<ul>',
    ...items.map(
      (it) =>
        `<li><strong>[${it.jenis}]</strong> ${it.label} — tenggat ${formatTanggal(it.tanggal)} (<em>${keteranganSisa(it.sisaHari)}</em>)</li>`
    ),
    '</ul>',
    '<p><a href="https://k3tools-v2-lopid.vercel.app">Buka dashboard K3Tools</a></p>',
  ].join('\n');
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: `K3Tools — ${items.length} tenggat perlu perhatian (${formatTanggal(today)})`,
      text,
      html,
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    return `gagal (${res.status}): ${body.slice(0, 200)}`;
  }
  return 'terkirim';
}

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return Response.json(
      { ok: false, error: 'CRON_SECRET belum dipasang di environment Vercel.' },
      { status: 500 }
    );
  }
  const auth = request.headers.get('authorization');
  if (auth !== `Bearer ${cronSecret}`) {
    return Response.json({ ok: false, error: 'Tidak terotorisasi.' }, { status: 401 });
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return Response.json(
      { ok: false, error: 'SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY belum dipasang di environment Vercel.' },
      { status: 500 }
    );
  }

  const sb = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: rows, error } = await sb.from('k3_data').select('user_id, data, updated_at');
  if (error) {
    return Response.json({ ok: false, error: `Gagal membaca k3_data: ${error.message}` }, { status: 500 });
  }

  const today = todayJakarta();
  const allItems: DigestItem[] = [];
  for (const row of rows ?? []) {
    const db = (row?.data ?? {}) as Partial<HseDatabase>;
    try {
      allItems.push(...collectDigest(db, today));
    } catch {
      // Baris data tidak valid dilewati, baris lain tetap diproses.
    }
  }

  let email = 'dilewati (tidak ada item)';
  if (allItems.length > 0) {
    email = await sendEmail(allItems, today);
  }

  return Response.json({
    ok: true,
    tanggal: today,
    penggunaDicek: rows?.length ?? 0,
    jumlahItem: allItems.length,
    item: allItems,
    email,
  });
}
