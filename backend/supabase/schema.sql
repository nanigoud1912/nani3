-- supabase/schema.sql
-- Supabase SQL schema for Disaster Education backend
-- Run this in the Supabase SQL editor

-- Extensions
create extension if not exists "pgcrypto" with schema public;

-- ENUMS
do $$ begin
  if not exists (select 1 from pg_type where typname = 'user_role') then
    create type user_role as enum ('student', 'teacher', 'admin');
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_type where typname = 'module_difficulty') then
    create type module_difficulty as enum ('beginner', 'intermediate', 'advanced');
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_type where typname = 'progress_status') then
    create type progress_status as enum ('not_started', 'in_progress', 'completed');
  end if;
end $$;

-- TABLES
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null unique,
  password_hash text not null,
  role user_role not null default 'student',
  created_at timestamptz not null default now()
);

create table if not exists public.modules (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  difficulty module_difficulty not null default 'beginner',
  region text not null default 'IN',
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_progress (
  user_id uuid not null references public.users(id) on delete cascade,
  module_id uuid not null references public.modules(id) on delete cascade,
  progress_percent integer not null check (progress_percent between 0 and 100),
  score integer null check (score between 0 and 100),
  status progress_status not null default 'in_progress',
  last_accessed_at timestamptz not null default now(),
  completed_at timestamptz null,
  primary key (user_id, module_id)
);

-- TRIGGERS
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists set_modules_updated_at on public.modules;
create trigger set_modules_updated_at
before update on public.modules
for each row execute function public.set_updated_at();

-- INDEXES
create index if not exists idx_users_email on public.users (email);
create index if not exists idx_modules_published on public.modules (is_published);
create index if not exists idx_user_progress_user on public.user_progress (user_id);
create index if not exists idx_user_progress_module on public.user_progress (module_id);

-- RLS (optional for direct Supabase client access; backend typically uses service role)
alter table public.users enable row level security;
alter table public.modules enable row level security;
alter table public.user_progress enable row level security;

-- Allow public read of published modules
drop policy if exists "Read published modules" on public.modules;
create policy "Read published modules" on public.modules
  for select using (is_published = true);

-- Allow admins full access to modules (works when using Supabase Auth JWT; not needed for server-side superuser)
drop policy if exists "Admins manage modules" on public.modules;
create policy "Admins manage modules" on public.modules
  for all using (exists (
    select 1 from public.users u
    where u.id = auth.uid() and u.role = 'admin'
  )) with check (exists (
    select 1 from public.users u
    where u.id = auth.uid() and u.role = 'admin'
  ));

-- Users can read/write their own progress
drop policy if exists "Users read own progress" on public.user_progress;
create policy "Users read own progress" on public.user_progress
  for select using (user_id = auth.uid());

drop policy if exists "Users write own progress" on public.user_progress;
create policy "Users write own progress" on public.user_progress
  for insert with check (user_id = auth.uid());

drop policy if exists "Users update own progress" on public.user_progress;
create policy "Users update own progress" on public.user_progress
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Note: When connecting via server-side Postgres user, RLS may be bypassed (superuser).