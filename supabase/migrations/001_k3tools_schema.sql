-- ============================================================================
-- K3Tools v2 — Skema Database PostgreSQL & Supabase (RLS + Storage)
-- Jalankan script ini di Supabase Dashboard -> SQL Editor
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Tabel Profil Pengguna
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  company_name text not null default '',
  role_title text not null default 'Ahli K3 / HSE Officer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users can manage own profile" on public.profiles;
create policy "Users can manage own profile"
  on public.profiles for all
  using (auth.uid() = id)
  with check (auth.uid() = id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Tabel Snapshot Sinkronisasi & Kompatibilitas v1 (k3_data)
create table if not exists public.k3_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.k3_data enable row level security;

drop policy if exists "Users can manage own k3_data" on public.k3_data;
create policy "Users can manage own k3_data"
  on public.k3_data for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. Tabel Relasional Ternormalisasi untuk Semua Modul K3Tools v2
create table if not exists public.inspections (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  area text not null,
  type text not null,
  inspector text not null default '',
  note text not null default '',
  items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.inspections enable row level security;
drop policy if exists "Users manage own inspections" on public.inspections;
create policy "Users manage own inspections" on public.inspections
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.daily_inspections (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  shift text not null,
  area text not null,
  inspector text not null default '',
  items jsonb not null default '[]'::jsonb,
  note text not null default '',
  photo_url text not null default '',
  created_at timestamptz not null default now()
);
alter table public.daily_inspections enable row level security;
drop policy if exists "Users manage own daily_inspections" on public.daily_inspections;
create policy "Users manage own daily_inspections" on public.daily_inspections
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.findings (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  location text not null default '',
  description text not null,
  freq text not null default 'Sedang',
  sev text not null default 'Sedang',
  category text not null default 'Sedang',
  pic text not null default '',
  deadline date,
  status text not null default 'Open',
  source text not null default 'Manual',
  photo_url text not null default '',
  action_note text not null default '',
  closed_photo_url text not null default '',
  closed_at date,
  created_at timestamptz not null default now()
);
alter table public.findings enable row level security;
drop policy if exists "Users manage own findings" on public.findings;
create policy "Users manage own findings" on public.findings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.incidents (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  jenis text not null default 'Kecelakaan Kerja',
  victim text not null default '',
  category text not null default 'Ringan',
  lt_days integer not null default 0,
  lti boolean not null default false,
  location text not null default '',
  description text not null default '',
  created_at timestamptz not null default now()
);
alter table public.incidents enable row level security;
drop policy if exists "Users manage own incidents" on public.incidents;
create policy "Users manage own incidents" on public.incidents
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.year_hours (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  year integer not null,
  hours bigint not null default 0,
  exposed integer not null default 0,
  unique (user_id, year)
);
alter table public.year_hours enable row level security;
drop policy if exists "Users manage own year_hours" on public.year_hours;
create policy "Users manage own year_hours" on public.year_hours
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.ibpr_items (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  area text not null,
  bahaya text not null,
  risiko text not null,
  frekuensi text not null default 'Sedang',
  keparahan text not null default 'Sedang',
  pengendalian text not null default '',
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.ibpr_items enable row level security;
drop policy if exists "Users manage own ibpr_items" on public.ibpr_items;
create policy "Users manage own ibpr_items" on public.ibpr_items
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.apd_items (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  stock integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.apd_items enable row level security;
drop policy if exists "Users manage own apd_items" on public.apd_items;
create policy "Users manage own apd_items" on public.apd_items
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.apd_logs (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  apd_id text not null,
  date date not null,
  worker text not null,
  qty integer not null default 1,
  created_at timestamptz not null default now()
);
alter table public.apd_logs enable row level security;
drop policy if exists "Users manage own apd_logs" on public.apd_logs;
create policy "Users manage own apd_logs" on public.apd_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.work_permits (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  permit_no text not null,
  jenis text not null,
  lokasi text not null default '',
  pic text not null default '',
  issued_date date not null,
  expiry_date date,
  status text not null default 'Aktif',
  precautions jsonb not null default '[]'::jsonb,
  notes text not null default '',
  created_at timestamptz not null default now()
);
alter table public.work_permits enable row level security;
drop policy if exists "Users manage own work_permits" on public.work_permits;
create policy "Users manage own work_permits" on public.work_permits
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.apar_units (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kode text not null,
  lokasi text not null default '',
  jenis text not null default 'Serbuk Kimia (Powder)',
  ukuran text not null default '',
  exp_date date,
  kondisi text not null default 'Baik',
  created_at timestamptz not null default now()
);
alter table public.apar_units enable row level security;
drop policy if exists "Users manage own apar_units" on public.apar_units;
create policy "Users manage own apar_units" on public.apar_units
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.manpower_logs (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  area text not null,
  hadir integer not null default 0,
  absen integer not null default 0,
  note text not null default '',
  created_at timestamptz not null default now()
);
alter table public.manpower_logs enable row level security;
drop policy if exists "Users manage own manpower_logs" on public.manpower_logs;
create policy "Users manage own manpower_logs" on public.manpower_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.compliance_items (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  jenis text not null,
  nama text not null,
  objek text not null default '',
  due_date date,
  regulasi text not null default '',
  status text not null default 'Terjadwal',
  created_at timestamptz not null default now()
);
alter table public.compliance_items enable row level security;
drop policy if exists "Users manage own compliance_items" on public.compliance_items;
create policy "Users manage own compliance_items" on public.compliance_items
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.audits (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  area text not null,
  auditor text not null default '',
  jenis text not null default 'Internal',
  status text not null default 'Terjadwal',
  temuan_count integer not null default 0,
  note text not null default '',
  created_at timestamptz not null default now()
);
alter table public.audits enable row level security;
drop policy if exists "Users manage own audits" on public.audits;
create policy "Users manage own audits" on public.audits
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.work_programs (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  pic text not null default '',
  schedule text not null default '',
  status text not null default 'Belum',
  created_at timestamptz not null default now()
);
alter table public.work_programs enable row level security;
drop policy if exists "Users manage own work_programs" on public.work_programs;
create policy "Users manage own work_programs" on public.work_programs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.tbm_logs (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  area text not null,
  speaker text not null default '',
  topic text not null,
  participants integer not null default 0,
  hazards text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now()
);
alter table public.tbm_logs enable row level security;
drop policy if exists "Users manage own tbm_logs" on public.tbm_logs;
create policy "Users manage own tbm_logs" on public.tbm_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 4. Storage Bucket untuk Foto Bukti Inspeksi & Temuan
insert into storage.buckets (id, name, public)
values ('hse-evidence', 'hse-evidence', true)
on conflict (id) do nothing;

drop policy if exists "Authenticated users can upload own evidence" on storage.objects;
create policy "Authenticated users can upload own evidence"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'hse-evidence'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Authenticated users can delete own evidence" on storage.objects;
create policy "Authenticated users can delete own evidence"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'hse-evidence'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Public read evidence" on storage.objects;
create policy "Public read evidence"
  on storage.objects for select
  using (bucket_id = 'hse-evidence');
