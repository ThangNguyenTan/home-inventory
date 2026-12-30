-- Home Shelf: Neon Postgres schema for auth, RBAC, invitations, and synced households.
-- Also auto-applied idempotently on first API request by src/lib/db/neon-db.ts.

create table if not exists public.users (
  id text primary key,
  email text unique not null,
  display_name text not null,
  password_hash text not null,
  google_sub text unique,
  avatar_url text,
  created_at timestamptz not null default now()
);
alter table public.users add column if not exists google_sub text unique;
alter table public.users add column if not exists avatar_url text;

create table if not exists public.oauth_states (
  state text primary key,
  platform text not null,
  redirect_uri text,
  invite_code text,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists public.oauth_exchange_codes (
  code_hash text primary key,
  user_id text not null references public.users(id) on delete cascade,
  active_household_id text,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists public.sessions (
  id text primary key,
  token_hash text unique not null,
  user_id text not null references public.users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_sessions_token_hash on public.sessions(token_hash);

create table if not exists public.households_v2 (
  id text primary key,
  name text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.household_members (
  household_id text not null references public.households_v2(id) on delete cascade,
  user_id text not null references public.users(id) on delete cascade,
  role text not null check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (household_id, user_id)
);
create index if not exists idx_household_members_user on public.household_members(user_id);

create table if not exists public.household_invitations (
  id text primary key,
  household_id text not null references public.households_v2(id) on delete cascade,
  code text unique not null,
  invited_email text,
  role text not null check (role in ('owner', 'member')),
  created_by text not null references public.users(id) on delete cascade,
  accepted_by text references public.users(id) on delete set null,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists idx_invitations_code on public.household_invitations(code);
create index if not exists idx_invitations_email on public.household_invitations(invited_email);
