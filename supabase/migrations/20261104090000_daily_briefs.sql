-- Morning brief snapshots (owner 4 Nov 2569): the Jarvis script on the Hermes VPS builds the numbers
-- at 04:00 TH (aoo sales/stock + amgo people/tasks) and POSTs them to /api/bot/brief; /brief renders them.
-- One row per day, replaced if the script runs again. No cost and no salary in here.
create table if not exists public.daily_briefs (
  brief_date date primary key,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.daily_briefs enable row level security;

drop policy if exists daily_briefs_admin_read on public.daily_briefs;
create policy daily_briefs_admin_read on public.daily_briefs
  for select to authenticated using (public.is_admin());
-- writes only through the bot API (service role)
