-- Weekend Quest! accounts, progress and search history.
-- Run once in the Supabase SQL editor (or `supabase db push`). Only the server (service-role key) touches these tables.

create extension if not exists pgcrypto;

create table if not exists public.wq_accounts (
  id            uuid primary key default gen_random_uuid(),
  kind          text not null check (kind in ('google', 'email', 'phone', 'guest')),
  login_id      text not null,
  display       text not null,
  password_hash text,
  created_at    timestamptz not null default now(),
  last_login_at timestamptz not null default now(),
  expires_at    timestamptz not null,
  unique (kind, login_id)
);
create index if not exists wq_accounts_expires_idx on public.wq_accounts (expires_at);

create table if not exists public.wq_snapshots (
  account_id uuid primary key references public.wq_accounts (id) on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.wq_searches (
  id         uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.wq_accounts (id) on delete cascade,
  created_at timestamptz not null default now(),
  category   text not null,
  timeframe  text not null,
  energy     integer not null,
  source     text not null,
  quests     jsonb not null
);
create index if not exists wq_searches_account_idx on public.wq_searches (account_id, created_at desc);

-- Row level security on with no policies: the anon / authenticated keys can read nothing.
-- The app server uses the service-role key, which bypasses RLS.
alter table public.wq_accounts  enable row level security;
alter table public.wq_snapshots enable row level security;
alter table public.wq_searches  enable row level security;
