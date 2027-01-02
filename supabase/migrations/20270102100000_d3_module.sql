-- Amgo 3D — round 1 (owner 2 Jan 2027). Spec: Dropbox Amgo_3D/01_FEATURES.md, "ลำดับทำ" step 1
-- + a rotatable, recolourable 3D view from the first round.
--
-- Access (owner): only admins and people in d3_access (position "ออกแบบภาพ 3D") create folders/projects.
-- Everyone else sees ONLY what is shared with them. No admin bypass for reading — a project is private
-- to its owner until shared (the house project holds family photos).
--
-- Levels: 1 view · 2 comment · 3 edit · 4 manage (owner of the project or of any folder above it).
-- A share on a folder covers every sub-folder and project inside, including ones added later.
-- Highest level wins when a person gets rights from several places.
-- "แผนก" in the spec = job_functions (ตำแหน่ง); the app has no departments table.
--
-- Existing tables are NOT altered. Only public.my_profile() is replaced (adds has_3d_access).
-- Later rounds add: d3_assets, d3_placements, d3_comments, d3_share_links.

-- ── who may create ─────────────────────────────────────────────────────────
create table public.d3_access (
  user_id  uuid primary key references public.users(id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table public.d3_access enable row level security;
create policy d3_access_self on public.d3_access for select to authenticated using (user_id = auth.uid());
-- writes: admin via service role / SQL

create or replace function public.d3_can_create()
returns boolean language sql stable security definer set search_path to 'public'
as $$
  select exists (select 1 from public.users u where u.id = auth.uid() and u.is_active
                 and (u.role = 'admin' or exists (select 1 from public.d3_access a where a.user_id = u.id)));
$$;

-- ── folders ────────────────────────────────────────────────────────────────
create table public.d3_folders (
  id         uuid primary key default gen_random_uuid(),
  parent_id  uuid references public.d3_folders(id) on delete set null,
  name       text not null check (length(trim(name)) > 0),
  color      text not null default 'accent',          -- a StatTone key, not a hex
  owner_id   uuid not null references public.users(id),
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (parent_id is distinct from id)
);
create index d3_folders_parent on public.d3_folders(parent_id);

-- ── projects ───────────────────────────────────────────────────────────────
create table public.d3_projects (
  id          uuid primary key default gen_random_uuid(),
  folder_id   uuid references public.d3_folders(id) on delete set null,   -- null = home page
  name        text not null check (length(trim(name)) > 0),
  type        text not null check (type in ('house', 'booth', 'furniture')),
  status      text not null default 'idea'
              check (status in ('idea', 'plan', 'model', 'approved', 'build', 'done')),
  owner_id    uuid not null references public.users(id),
  assignee_id uuid references public.users(id),
  client      text,                  -- ลูกค้าหรือแบรนด์
  location    text,
  budget      numeric(14,2),
  due_date    date,
  description text not null default '',
  cover_path  text,                  -- d3-media object path
  details     jsonb not null default '{}'::jsonb,   -- decisions[], estimates[], style[] …
  archived_at timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index d3_projects_folder on public.d3_projects(folder_id);
create index d3_projects_owner on public.d3_projects(owner_id);

-- ── sharing to staff ───────────────────────────────────────────────────────
create table public.d3_members (
  id              uuid primary key default gen_random_uuid(),
  folder_id       uuid references public.d3_folders(id) on delete cascade,
  project_id      uuid references public.d3_projects(id) on delete cascade,
  user_id         uuid references public.users(id) on delete cascade,
  job_function_id uuid references public.job_functions(id) on delete cascade,
  all_staff       boolean not null default false,
  level           smallint not null check (level between 1 and 3),   -- 1 view · 2 comment · 3 edit
  added_by        uuid references public.users(id),
  created_at      timestamptz not null default now(),
  check (num_nonnulls(folder_id, project_id) = 1),
  check (num_nonnulls(user_id, job_function_id) + all_staff::int = 1)
);
create unique index d3_members_uniq on public.d3_members (
  coalesce(folder_id, project_id), coalesce(user_id, job_function_id, '00000000-0000-0000-0000-000000000000'::uuid));
create index d3_members_user on public.d3_members(user_id);

-- ── access helpers (security definer: no RLS recursion) ────────────────────
create or replace function public.d3_folder_chain(p_folder uuid)
returns table (id uuid) language sql stable security definer set search_path to 'public'
as $$
  with recursive c(id, parent_id, depth) as (
    select f.id, f.parent_id, 0 from public.d3_folders f where f.id = p_folder
    union all
    select f.id, f.parent_id, c.depth + 1 from public.d3_folders f join c on f.id = c.parent_id
    where c.depth < 50
  )
  select c.id from c;
$$;

-- level from share rows on the given folders/project for the signed-in, active user
create or replace function public.d3_share_level(p_folders uuid[], p_project uuid)
returns smallint language sql stable security definer set search_path to 'public'
as $$
  select max(m.level)::smallint
  from public.d3_members m
  join public.users u on u.id = auth.uid() and u.is_active
  where (m.project_id = p_project or m.folder_id = any(p_folders))
    and (m.user_id = u.id or m.all_staff or m.job_function_id = u.job_function_id);
$$;

create or replace function public.d3_folder_level(p_folder uuid)
returns smallint language plpgsql stable security definer set search_path to 'public'
as $$
declare chain uuid[];
begin
  if p_folder is null or auth.uid() is null then return null; end if;
  if not exists (select 1 from public.users where id = auth.uid() and is_active) then return null; end if;
  select array_agg(id) into chain from public.d3_folder_chain(p_folder);
  if exists (select 1 from public.d3_folders where id = any(chain) and owner_id = auth.uid()) then return 4; end if;
  return public.d3_share_level(chain, null);
end $$;

create or replace function public.d3_project_level(p_project uuid)
returns smallint language plpgsql stable security definer set search_path to 'public'
as $$
declare p record; chain uuid[];
begin
  if p_project is null or auth.uid() is null then return null; end if;
  if not exists (select 1 from public.users where id = auth.uid() and is_active) then return null; end if;
  select id, folder_id, owner_id into p from public.d3_projects where id = p_project;
  if not found then return null; end if;
  if p.owner_id = auth.uid() then return 4; end if;
  select coalesce(array_agg(id), '{}') into chain from public.d3_folder_chain(p.folder_id);
  if exists (select 1 from public.d3_folders where id = any(chain) and owner_id = auth.uid()) then return 4; end if;
  return public.d3_share_level(chain, p.id);
end $$;

create or replace function public.d3_has_access()
returns boolean language sql stable security definer set search_path to 'public'
as $$
  select public.d3_can_create() or exists (
    select 1 from public.d3_members m join public.users u on u.id = auth.uid() and u.is_active
    where m.user_id = u.id or m.all_staff or m.job_function_id = u.job_function_id);
$$;

revoke all on function public.d3_can_create(), public.d3_folder_chain(uuid), public.d3_share_level(uuid[], uuid),
  public.d3_folder_level(uuid), public.d3_project_level(uuid), public.d3_has_access() from public, anon;
grant execute on function public.d3_can_create(), public.d3_folder_chain(uuid), public.d3_share_level(uuid[], uuid),
  public.d3_folder_level(uuid), public.d3_project_level(uuid), public.d3_has_access() to authenticated;

-- ── move rules: no folder cycles · target folder must be editable · owner never changes ─
create or replace function public.d3_folders_guard()
returns trigger language plpgsql security definer set search_path to 'public'
as $$
begin
  new.updated_at := now();
  if auth.uid() is null then return new; end if;   -- service role (seed / import scripts)
  if tg_op = 'UPDATE' and new.owner_id <> old.owner_id then
    raise exception 'เปลี่ยนเจ้าของโฟลเดอร์ไม่ได้';
  end if;
  if new.parent_id is not null and (tg_op = 'INSERT' or new.parent_id is distinct from old.parent_id)
     and coalesce(current_setting('d3.moving_up', true), 'off') <> 'on' then
    if tg_op = 'UPDATE' and exists (select 1 from public.d3_folder_chain(new.parent_id) c where c.id = new.id) then
      raise exception 'ย้ายโฟลเดอร์ไปไว้ในโฟลเดอร์ลูกของตัวเองไม่ได้';
    end if;
    if coalesce(public.d3_folder_level(new.parent_id), 0) < 3 then
      raise exception 'ไม่มีสิทธิ์แก้ไขโฟลเดอร์ปลายทาง';
    end if;
  end if;
  return new;
end $$;
create trigger d3_folders_guard before insert or update on public.d3_folders
  for each row execute function public.d3_folders_guard();

create or replace function public.d3_projects_guard()
returns trigger language plpgsql security definer set search_path to 'public'
as $$
begin
  new.updated_at := now();
  if auth.uid() is null then return new; end if;   -- service role (seed / import scripts)
  if tg_op = 'UPDATE' and new.owner_id <> old.owner_id then
    raise exception 'เปลี่ยนเจ้าของโปรเจกต์ไม่ได้';
  end if;
  if new.folder_id is not null and (tg_op = 'INSERT' or new.folder_id is distinct from old.folder_id)
     and coalesce(current_setting('d3.moving_up', true), 'off') <> 'on'
     and coalesce(public.d3_folder_level(new.folder_id), 0) < 3 then
    raise exception 'ไม่มีสิทธิ์แก้ไขโฟลเดอร์ปลายทาง';
  end if;
  return new;
end $$;
create trigger d3_projects_guard before insert or update on public.d3_projects
  for each row execute function public.d3_projects_guard();

-- delete a folder: its sub-folders and projects move up one level, nothing else is deleted
create or replace function public.d3_delete_folder(p_folder uuid)
returns void language plpgsql security definer set search_path to 'public'
as $$
declare parent uuid;
begin
  if coalesce(public.d3_folder_level(p_folder), 0) < 4 then raise exception 'ลบได้เฉพาะเจ้าของโฟลเดอร์'; end if;
  select parent_id into parent from public.d3_folders where id = p_folder;
  perform set_config('d3.moving_up', 'on', true);   -- children keep their rights; skip target check
  update public.d3_folders set parent_id = parent where parent_id = p_folder;
  update public.d3_projects set folder_id = parent where folder_id = p_folder;
  perform set_config('d3.moving_up', 'off', true);
  delete from public.d3_folders where id = p_folder;
end $$;
revoke all on function public.d3_delete_folder(uuid) from public, anon;
grant execute on function public.d3_delete_folder(uuid) to authenticated;

-- ── inside a project ───────────────────────────────────────────────────────
-- house: building → floor → room · booth: event → zone → wall/shelf/counter
create table public.d3_spaces (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.d3_projects(id) on delete cascade,
  parent_id   uuid references public.d3_spaces(id) on delete cascade,
  kind        text not null check (kind in ('building', 'floor', 'room', 'event', 'zone', 'fixture')),
  name        text not null,
  width_m     numeric(8,3),
  depth_m     numeric(8,3),
  height_m    numeric(8,3),
  is_estimate boolean not null default false,       -- "ประมาณ" vs "วัดจริง"
  usage       text not null default '',
  idea        text not null default '',
  status      text not null default 'thinking' check (status in ('thinking', 'decided', 'done')),
  sort_order  int not null default 0,
  data        jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);
create index d3_spaces_project on public.d3_spaces(project_id);

-- one plan per floor: walls / openings / columns / stairs in metres, with a version for autosave
create table public.d3_plans (
  id         uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.d3_projects(id) on delete cascade,
  space_id   uuid references public.d3_spaces(id) on delete set null,
  name       text not null default '',
  data       jsonb not null default '{}'::jsonb,
  version    int not null default 1,
  updated_by uuid references public.users(id),
  updated_at timestamptz not null default now()
);
create index d3_plans_project on public.d3_plans(project_id);

-- option A / B: demolished walls, wall/floor colours, materials, furniture placed (until d3_placements)
create table public.d3_variants (
  id         uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.d3_projects(id) on delete cascade,
  name       text not null default 'แบบ A',
  is_active  boolean not null default true,
  data       jsonb not null default '{}'::jsonb,
  updated_by uuid references public.users(id),
  updated_at timestamptz not null default now()
);
create index d3_variants_project on public.d3_variants(project_id);

create table public.d3_media (
  id           uuid primary key default gen_random_uuid(),
  project_id   uuid not null references public.d3_projects(id) on delete cascade,
  space_id     uuid references public.d3_spaces(id) on delete set null,
  path         text not null,                     -- d3-media: <project id>/<file>
  kind         text not null default 'image' check (kind in ('image', 'video', 'plan', 'sketch', 'render')),
  caption      text not null default '',
  has_people   boolean not null default false,    -- never on a public link
  has_private  boolean not null default false,    -- house number / plate / neighbours — never public
  width        int,
  height       int,
  sort_order   int not null default 0,
  uploaded_by  uuid references public.users(id),
  created_at   timestamptz not null default now()
);
create index d3_media_project on public.d3_media(project_id);

create table public.d3_tasks (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.d3_projects(id) on delete cascade,
  space_id    uuid references public.d3_spaces(id) on delete set null,
  kind        text not null default 'task' check (kind in ('task', 'measure')),
  title       text not null,
  assignee_id uuid references public.users(id),
  due_date    date,
  status      text not null default 'todo' check (status in ('todo', 'doing', 'done')),
  value       numeric(10,3),                      -- measured value for kind = measure
  note        text not null default '',
  sort_order  int not null default 0,
  created_by  uuid references public.users(id),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index d3_tasks_project on public.d3_tasks(project_id);

-- ── RLS ────────────────────────────────────────────────────────────────────
alter table public.d3_folders  enable row level security;
alter table public.d3_projects enable row level security;
alter table public.d3_members  enable row level security;
alter table public.d3_spaces   enable row level security;
alter table public.d3_plans    enable row level security;
alter table public.d3_variants enable row level security;
alter table public.d3_media    enable row level security;
alter table public.d3_tasks    enable row level security;

create policy d3_folders_read on public.d3_folders for select to authenticated
  using (public.d3_folder_level(id) >= 1);
create policy d3_folders_insert on public.d3_folders for insert to authenticated
  with check (owner_id = auth.uid() and public.d3_can_create());
create policy d3_folders_update on public.d3_folders for update to authenticated
  using (public.d3_folder_level(id) >= 3);
-- delete only through d3_delete_folder()

create policy d3_projects_read on public.d3_projects for select to authenticated
  using (public.d3_project_level(id) >= 1);
create policy d3_projects_insert on public.d3_projects for insert to authenticated
  with check (owner_id = auth.uid() and public.d3_can_create());
create policy d3_projects_update on public.d3_projects for update to authenticated
  using (public.d3_project_level(id) >= 3);
create policy d3_projects_delete on public.d3_projects for delete to authenticated
  using (public.d3_project_level(id) = 4);

-- who it is shared with: visible to anyone who can see the target · changed only by its manager
create policy d3_members_read on public.d3_members for select to authenticated
  using (coalesce(public.d3_project_level(project_id), public.d3_folder_level(folder_id)) >= 1);
create policy d3_members_write on public.d3_members for all to authenticated
  using (coalesce(public.d3_project_level(project_id), public.d3_folder_level(folder_id)) = 4)
  with check (coalesce(public.d3_project_level(project_id), public.d3_folder_level(folder_id)) = 4);

do $$
declare t text;
begin
  foreach t in array array['d3_spaces', 'd3_plans', 'd3_variants', 'd3_media', 'd3_tasks'] loop
    execute format('create policy %1$s_read on public.%1$s for select to authenticated
                      using (public.d3_project_level(project_id) >= 1)', t);
    execute format('create policy %1$s_write on public.%1$s for all to authenticated
                      using (public.d3_project_level(project_id) >= 3)
                      with check (public.d3_project_level(project_id) >= 3)', t);
  end loop;
end $$;

-- ── files: private bucket, path <project id>/<file>, served by signed URLs ─
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('d3-media', 'd3-media', false, 52428800,
        array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime'])
on conflict (id) do update set public = false;

create policy "d3-media read" on storage.objects for select to authenticated
  using (bucket_id = 'd3-media' and public.d3_project_level(((storage.foldername(name))[1])::uuid) >= 1);
create policy "d3-media insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'd3-media' and public.d3_project_level(((storage.foldername(name))[1])::uuid) >= 3);
create policy "d3-media delete" on storage.objects for delete to authenticated
  using (bucket_id = 'd3-media' and public.d3_project_level(((storage.foldername(name))[1])::uuid) >= 3);

-- ── menu flag: my_profile().has_3d_access (copy of 20261203100000_label_access.sql + one key) ─
create or replace function public.my_profile()
 returns jsonb
 language sql
 stable
 set search_path to ''
as $function$
  select jsonb_build_object(
    'user', to_jsonb(u),
    'location_ids', coalesce(
      (select jsonb_agg(l.location_id) from public.user_allowed_locations l where l.user_id = u.id),
      '[]'::jsonb),
    'job_function', (
      select jsonb_build_object(
        'sees_delivery', jf.sees_delivery, 'code', jf.code, 'schedule_type', jf.schedule_type,
        'work_start_time', jf.work_start_time, 'work_end_time', jf.work_end_time)
      from public.job_functions jf where jf.id = u.job_function_id),
    'has_srp_access', u.role = 'admin'
      or exists (select 1 from public.srp_brand_access s where s.user_id = u.id),
    'has_web_access', exists (select 1 from public.web_owners w where w.user_id = u.id),
    'import_access', coalesce(
      (select jsonb_build_object('can_edit', a.can_edit, 'see_cost', a.see_cost)
       from public.import_access a where a.user_id = u.id),
      case when exists (select 1 from public.import_rounds) -- RLS: only rounds of the user's SRP brands
           then jsonb_build_object('can_edit', false, 'see_cost', false) end),
    'has_label_access', exists (select 1 from public.label_access la where la.user_id = u.id),
    'has_push', exists (select 1 from public.push_subscriptions p where p.user_id = u.id),
    'needs_day_off', public.is_six_day_worker(u.id) and public.weekly_off_days(u.id) <> 1,
    'has_dev_access', u.role = 'admin'
      or exists (select 1 from public.dev_project_members m where m.user_id = u.id),
    'has_vault_access', public.has_vault_access(),
    'has_3d_access', public.d3_has_access(),
    'can_create_3d', public.d3_can_create()
  )
  from public.users u
  where u.id = auth.uid();
$function$;

-- ── seed: everyone whose position is "ออกแบบภาพ 3D" may create ─────────────
insert into public.d3_access (user_id)
select u.id from public.users u join public.job_functions jf on jf.id = u.job_function_id
where jf.name_th ilike '%3D%' and u.is_active
on conflict do nothing;

-- ROLLBACK: restore my_profile from 20261203100000_label_access.sql; delete storage policies "d3-media *"
-- and bucket d3-media; drop table d3_tasks, d3_media, d3_variants, d3_plans, d3_spaces, d3_members,
-- d3_projects, d3_folders, d3_access cascade; drop functions d3_*.
