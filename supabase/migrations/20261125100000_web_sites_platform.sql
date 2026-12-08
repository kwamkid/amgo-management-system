-- Web fleet: sites that moved off WordPress to aoosite (Next.js on Vercel).
-- aoosite sites keep uptime / domain / SSL monitoring but get no WP jobs
-- (plugin update · scan · backup · discover) and drop out of the fleet KPIs.

alter table public.web_sites
  add column if not exists platform text not null default 'wordpress';

alter table public.web_sites drop constraint if exists web_sites_platform_check;
alter table public.web_sites
  add constraint web_sites_platform_check check (platform in ('wordpress', 'aoosite'));

-- The 5 own-business sites already live on aoosite (checked 2026-11-25: _next/static, no wp-content).
-- Unlink the old WP install so no job can reach it; clear WP-only counters.
update public.web_sites
set platform = 'aoosite',
    host_id = null,
    public_html_path = null,
    pending_plugin_count = 0,
    plugin_count = 0,
    blocked_plugin_count = 0,
    last_scan_status = 'unknown',
    page_issue = null,
    hosting_provider = 'Vercel',
    updated_at = now()
where site_name in (
  'abcthebaby.com', 'adayfresh.com', 'codelabthailand.com', 'joolzjuice.com', 'zummothailand.com'
);

-- alphafreshthailand.com was never in the fleet.
insert into public.web_sites (site_name, platform, is_own_business, hosting_provider, is_active)
select 'alphafreshthailand.com', 'aoosite', true, 'Vercel', true
where not exists (select 1 from public.web_sites where site_name = 'alphafreshthailand.com');

-- Any WP job still waiting for these sites is pointless now.
update public.web_jobs
set status = 'failed', finished_at = now(), raw_log = coalesce(raw_log, '') || E'\nยกเลิก: เว็บย้ายไป aoosite แล้ว'
where status = 'queued'
  and site_id in (select id from public.web_sites where platform = 'aoosite');
