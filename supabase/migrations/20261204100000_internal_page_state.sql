-- Shared saved choices for the private static pages under public/internal/**
-- (owner 2026-12-04: the J'adore forecast page must show the same numbers on every
-- device and to everyone allowed in). One row per page key; only the API route
-- /api/internal/state touches it with the service role, after checking the
-- user list in lib/auth/internalPages.ts — so RLS is on with no policies.

create table if not exists public.internal_page_state (
  key text primary key check (key ~ '^[a-z0-9-]{1,64}$'),
  state jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.users(id) on delete set null
);
alter table public.internal_page_state enable row level security;
