-- Per-person bot memory (owner 4 Dec 2569): every night /root/hermes_memory.py on the Hermes VPS
-- summarises each person's chats with Jarvis / Friday / Edith for one Thai day and POSTs them to
-- /api/bot/memory. A bot reads back ONLY the rows of the person it is talking to (the API checks
-- X-Discord-User-Id server-side). Kept 90 days. No cost and no salary in summaries.
create table if not exists public.bot_memories (
  id uuid primary key default gen_random_uuid(),
  bot text not null check (bot in ('jarvis', 'friday', 'edith')),
  discord_user_id text not null,
  user_id uuid references public.users(id) on delete set null,
  display_name text,
  day date not null,
  summary text not null,
  open_items text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (bot, discord_user_id, day)
);

create index if not exists bot_memories_person_day on public.bot_memories (discord_user_id, day desc);

alter table public.bot_memories enable row level security;

drop policy if exists bot_memories_admin_read on public.bot_memories;
create policy bot_memories_admin_read on public.bot_memories
  for select to authenticated using (public.is_admin());
-- writes only through the bot API (service role)
