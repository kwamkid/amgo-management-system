-- OCPB labels: per-person access without opening the order plan / cost (owner 2026-12-03:
-- "ตัวให้ปริ้นฉลากสคบ ให้ไกด์เข้าได้ด้วย"). Guide is role employee → not covered by admin/manager.
-- label_access = one row per extra person; view + edit + print labels only (no import_access).

create table if not exists public.label_access (
  user_id uuid primary key references public.users(id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table public.label_access enable row level security;
create policy label_access_self on public.label_access for select using (user_id = auth.uid());

create or replace function public.label_can_edit()
returns boolean language sql stable security definer set search_path to 'public'
as $$ select public.import_can_edit() or exists (
  select 1 from public.users where id = auth.uid() and is_active and role in ('admin', 'manager')
) or exists (
  select 1 from public.label_access a join public.users u on u.id = a.user_id
  where a.user_id = auth.uid() and u.is_active
); $$;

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
    'has_vault_access', public.has_vault_access()
  )
  from public.users u
  where u.id = auth.uid();
$function$;

-- ไกด์ (ศุภฤกษ์)
insert into public.label_access (user_id) values ('014039e4-1e95-4af0-ae7f-32649ad4c71a')
on conflict do nothing;

-- ROLLBACK: restore label_can_edit from 20261030023507_label_access_managers.sql and
-- my_profile from 20261105100000_vault.sql, then drop table public.label_access;
