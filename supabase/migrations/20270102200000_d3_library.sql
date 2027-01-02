-- Amgo 3D — round 2: furniture library + 3D files (owner 2 Jan 2027, spec §5 / §5.1 / "ลำดับทำ" step 2).
--
-- d3_assets: one piece of furniture / booth item. project_id null = company library (usable in every
--   project); set = kept inside that project only. The 3D shape is either a GLB file (uploaded GLB,
--   or an STL converted to GLB in the browser) or a plain box from width × depth × height.
-- d3_asset_costs: cost price, readable only by people who may create (admins + "ออกแบบภาพ 3D"),
--   so a project shared with other staff never leaks cost.
-- d3_asset_favorites: per-person favourites.
-- d3_placements: a piece placed in a project option (variant): floor, x/y in plan metres, rotation,
--   colour, removed (เอาออก / ใส่คืน). Furniture totals are summed from these rows.
-- Files: private bucket d3-assets — library/<asset id>/… or <project id>/<asset id>/… · signed URLs.
--
-- Nothing existing is altered.

create table public.d3_assets (
  id           uuid primary key default gen_random_uuid(),
  project_id   uuid references public.d3_projects(id) on delete cascade,   -- null = company library
  code         text,
  name         text not null check (length(trim(name)) > 0),
  category     text not null default 'other',
  width_cm     numeric(8,1),
  depth_cm     numeric(8,1),
  height_cm    numeric(8,1),
  size_note    text not null default '',          -- "ปรับได้", "โป๊ะ 31.5" …
  material     text not null default '',
  color        text not null default '#f4f2ee',   -- colour for box shapes / STL
  price        numeric(12,2),
  vendor       text not null default '',
  url          text,
  note         text not null default '',
  model_kind   text not null default 'box' check (model_kind in ('box', 'glb')),
  model_path   text,                              -- GLB shown on the web
  source_path  text,                              -- original file kept as is (STL, DWG, SKP, MAX …)
  source_ext   text,
  plan_path    text,                              -- 2D drawing (DXF) kept with the item
  file_unit    text check (file_unit in ('mm', 'cm', 'm', 'in')),
  up_axis      text not null default 'y' check (up_axis in ('y', 'z')),
  thumb_path   text,
  owner_id     uuid not null references public.users(id),
  archived_at  timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index d3_assets_project on public.d3_assets(project_id);
create index d3_assets_category on public.d3_assets(category);

create table public.d3_asset_costs (
  asset_id   uuid primary key references public.d3_assets(id) on delete cascade,
  cost       numeric(12,2),
  updated_at timestamptz not null default now()
);

create table public.d3_asset_favorites (
  user_id  uuid not null references public.users(id) on delete cascade,
  asset_id uuid not null references public.d3_assets(id) on delete cascade,
  primary key (user_id, asset_id)
);

create table public.d3_placements (
  id         uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.d3_projects(id) on delete cascade,
  variant_id uuid not null references public.d3_variants(id) on delete cascade,
  asset_id   uuid not null references public.d3_assets(id) on delete restrict,
  floor      int not null default 1,
  x          numeric(8,3) not null default 0,
  y          numeric(8,3) not null default 0,
  rotation   numeric(6,1) not null default 0,     -- degrees
  color      text,                                -- override of the asset colour
  removed    boolean not null default false,
  created_by uuid references public.users(id),
  updated_at timestamptz not null default now()
);
create index d3_placements_variant on public.d3_placements(variant_id);

-- ── RLS ────────────────────────────────────────────────────────────────────
alter table public.d3_assets          enable row level security;
alter table public.d3_asset_costs     enable row level security;
alter table public.d3_asset_favorites enable row level security;
alter table public.d3_placements      enable row level security;

create policy d3_assets_read on public.d3_assets for select to authenticated
  using (case when project_id is null then public.d3_has_access() else public.d3_project_level(project_id) >= 1 end);
create policy d3_assets_insert on public.d3_assets for insert to authenticated
  with check (owner_id = auth.uid()
              and case when project_id is null then public.d3_can_create() else public.d3_project_level(project_id) >= 3 end);
create policy d3_assets_update on public.d3_assets for update to authenticated
  using (case when project_id is null then public.d3_can_create() else public.d3_project_level(project_id) >= 3 end)
  with check (case when project_id is null then public.d3_can_create() else public.d3_project_level(project_id) >= 3 end);
create policy d3_assets_delete on public.d3_assets for delete to authenticated
  using (case when project_id is null then public.d3_can_create() else public.d3_project_level(project_id) >= 3 end);

create policy d3_asset_costs_all on public.d3_asset_costs for all to authenticated
  using (public.d3_can_create()) with check (public.d3_can_create());

create policy d3_asset_favorites_own on public.d3_asset_favorites for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy d3_placements_read on public.d3_placements for select to authenticated
  using (public.d3_project_level(project_id) >= 1);
create policy d3_placements_write on public.d3_placements for all to authenticated
  using (public.d3_project_level(project_id) >= 3)
  with check (public.d3_project_level(project_id) >= 3);

-- ── files ──────────────────────────────────────────────────────────────────
-- 50 MB per file (Supabase limit on this plan). Browsers label STL/DXF/DWG as octet-stream.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('d3-assets', 'd3-assets', false, 52428800,
        array['model/gltf-binary', 'model/gltf+json', 'model/stl', 'application/octet-stream', 'application/sla',
              'application/dxf', 'image/vnd.dxf', 'image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update set public = false;

create or replace function public.d3_asset_path_level(p_name text)
returns smallint language sql stable security definer set search_path to 'public'
as $$
  select case
    when (storage.foldername(p_name))[1] = 'library'
      then case when public.d3_can_create() then 3 when public.d3_has_access() then 1 end
    else public.d3_project_level(((storage.foldername(p_name))[1])::uuid)
  end::smallint;
$$;
revoke all on function public.d3_asset_path_level(text) from public, anon;
grant execute on function public.d3_asset_path_level(text) to authenticated;

create policy "d3-assets read" on storage.objects for select to authenticated
  using (bucket_id = 'd3-assets' and public.d3_asset_path_level(name) >= 1);
create policy "d3-assets insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'd3-assets' and public.d3_asset_path_level(name) >= 3);
create policy "d3-assets update" on storage.objects for update to authenticated
  using (bucket_id = 'd3-assets' and public.d3_asset_path_level(name) >= 3);
create policy "d3-assets delete" on storage.objects for delete to authenticated
  using (bucket_id = 'd3-assets' and public.d3_asset_path_level(name) >= 3);

-- ROLLBACK: delete storage policies "d3-assets *" and bucket d3-assets; drop function d3_asset_path_level;
-- drop table d3_placements, d3_asset_favorites, d3_asset_costs, d3_assets.
