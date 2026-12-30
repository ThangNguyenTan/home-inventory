-- Home Shelf: Optional Supabase schema for zero-ops cloud sync.
-- Run this once in your Supabase project's SQL Editor.

create table if not exists public.households (
  token text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Enable RLS so direct anonymous browser access is blocked.
-- All reads/writes go through the server API routes using SUPABASE_SERVICE_ROLE_KEY.
alter table public.households enable row level security;
