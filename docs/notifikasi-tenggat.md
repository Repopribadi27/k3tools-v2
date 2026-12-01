# Notifikasi Tenggat K3Tools (Backend Minimal)

Satu route server + satu cron harian. Tidak ada server terpisah: route ini
jalan sebagai serverless function di Vercel, membaca data dari Supabase
(tabel `k3_data`), dan mengirim ringkasan tenggat via email.

## Cara kerja

- Vercel Cron memanggil `GET /api/cron/tenggat` setiap hari pukul 00:00 UTC
  (07:00 WIB), sesuai `vercel.json`.
- Route memeriksa, untuk setiap pengguna di `k3_data`:
  - **Temuan** belum Close: tenggat sudah lewat, atau ≤ 3 hari lagi.
  - **APAR**: masa berlaku sudah lewat, atau ≤ 30 hari lagi.
  - **Kepatuhan** berstatus Terjadwal: sudah lewat, atau ≤ 14 hari lagi.
  - **Audit** Terjadwal: ≤ 14 hari lagi.
  - **Izin Kerja** Aktif: berakhir hari ini atau sudah lewat.
- Bila ada item, ringkasan dikirim via email (Resend). Bila tidak ada item,
  tidak ada email yang dikirim.
- Route membalas JSON berisi ringkasan hasil — berguna untuk verifikasi di
  log Vercel.

## Keamanan

- Route hanya melayani panggilan dengan header
  `Authorization: Bearer <CRON_SECRET>`. Vercel Cron mengirim header ini
  otomatis bila env `CRON_SECRET` terpasang. Tanpa itu: HTTP 401.
- Route membaca database memakai **service role key** Supabase (melewati
  RLS). Kunci ini HANYA boleh ada di environment variable server Vercel —
  jangan pernah ditaruh di kode, di repo, atau di variabel `NEXT_PUBLIC_*`.

## Environment variable yang harus dipasang (Vercel → Project k3tools-v2 → Settings → Environment Variables)

| Nama | Isi | Wajib |
| --- | --- | --- |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Dashboard → Project Settings → API Keys → `service_role` (secret) | Ya |
| `CRON_SECRET` | String acak panjang (bebas, buat sendiri, min. 16 karakter) | Ya |
| `RESEND_API_KEY` | API key dari resend.com (untuk kirim email) | Untuk email |
| `NOTIF_EMAIL_TO` | Alamat email tujuan ringkasan | Untuk email |
| `NOTIF_EMAIL_FROM` | Pengirim, mis. `K3Tools <onboarding@resend.dev>` | Tidak (ada bawaan) |

`SUPABASE_URL` tidak perlu dipasang — route memakai
`NEXT_PUBLIC_SUPABASE_URL` yang sudah ada.

Setelah env ditambah/diubah, deployment harus dibuat ulang agar env baru
terbaca (Vercel → Deployments → Redeploy), kecuali env ditambah sebelum
deployment pertama yang memuat route ini.

## Uji manual

- Vercel → Project k3tools-v2 → Settings → Cron Jobs → pilih
  `/api/cron/tenggat` → Run. Hasilnya terlihat di log fungsi.
- Atau tunggu jadwal harian 07:00 WIB.

## Catatan

- Proyek Supabase free tier tertidur setelah ±7 hari tanpa aktivitas;
  panggilan cron harian ini ikut membantu menjaganya tetap bangun.
- Ambang hari (3/14/30) diatur di `collectDigest()` pada
  `src/app/api/cron/tenggat/route.ts`.
