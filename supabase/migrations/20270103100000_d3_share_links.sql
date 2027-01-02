-- Amgo 3D step 4 — public links + embed (owner 3 Jan 2027, spec §7 "แชร์ให้คนนอก" + "Embed").
-- New table only; no existing table is changed.
--
-- One row per project or per folder. Nobody outside reads this table directly: the public
-- pages (/3d/share/<token>, /3d/embed/<token>) ask the server, which checks the token with
-- the secret key and sends back only the parts the row allows (spec rule 3).
--
-- token   = 64 random hex characters from two v4 UUIDs (244 random bits), never a project id.
--           "เปลี่ยนลิงก์ใหม่" writes a new token, so the old link stops at once.
-- show    = what the public sees: {"model":true,"plan":false,"photos":false,"furniture":false,
--           "prices":false,"tasks":false} — default 3D only. Photos marked has_people /
--           has_private are never sent, whatever this says.
-- embed   = iframe settings: {"view":"all","autoRotate":false,"bg":"#cfc8bf","hideButtons":false}
-- shown_projects (folder links) = projects the owner confirmed for the public list. A project
--           added to the folder later stays off the list until the owner ticks it, and
--           unticking hides one.
-- Only managers of the project/folder (level 4: owner, folder owner, or shared as "จัดการ")
-- may read or change the row.

create table public.d3_share_links (
  id             uuid primary key default gen_random_uuid(),
  project_id     uuid references public.d3_projects(id) on delete cascade,
  folder_id      uuid references public.d3_folders(id) on delete cascade,
  token          text not null unique
                 default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  enabled        boolean not null default false,
  show           jsonb not null default '{"model": true}'::jsonb,
  embed          jsonb not null default '{}'::jsonb,
  shown_projects uuid[] not null default '{}',
  expires_at     timestamptz,
  views          int not null default 0,
  last_viewed_at timestamptz,
  created_by     uuid references public.users(id),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  check ((project_id is null) <> (folder_id is null)),
  check (length(token) >= 48)
);
create unique index d3_share_links_project on public.d3_share_links(project_id) where project_id is not null;
create unique index d3_share_links_folder on public.d3_share_links(folder_id) where folder_id is not null;

alter table public.d3_share_links enable row level security;

create policy d3_share_links_read on public.d3_share_links for select to authenticated
  using (coalesce(public.d3_project_level(project_id), public.d3_folder_level(folder_id), 0) >= 4);
create policy d3_share_links_insert on public.d3_share_links for insert to authenticated
  with check (coalesce(public.d3_project_level(project_id), public.d3_folder_level(folder_id), 0) >= 4);
create policy d3_share_links_update on public.d3_share_links for update to authenticated
  using (coalesce(public.d3_project_level(project_id), public.d3_folder_level(folder_id), 0) >= 4)
  with check (coalesce(public.d3_project_level(project_id), public.d3_folder_level(folder_id), 0) >= 4);
create policy d3_share_links_delete on public.d3_share_links for delete to authenticated
  using (coalesce(public.d3_project_level(project_id), public.d3_folder_level(folder_id), 0) >= 4);

-- view counter for the public pages (called by the server with the secret key only)
create or replace function public.d3_share_link_viewed(p_token text)
returns void language sql security definer set search_path to 'public'
as $$
  update public.d3_share_links set views = views + 1, last_viewed_at = now() where token = p_token;
$$;
revoke all on function public.d3_share_link_viewed(text) from public, anon, authenticated;

-- Undo: drop function public.d3_share_link_viewed(text); drop table public.d3_share_links;
