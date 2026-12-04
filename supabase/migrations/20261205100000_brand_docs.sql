-- Brand book + marketing strategy per brand (owner 5 Dec 2569). The /brand-book and /marketing-plan skills
-- write Markdown in the CoWork Dropbox, render one HTML page and push it here with scripts/brand-doc-push.mjs
-- (service role). Shown at /marketing/<brand>/doc/<kind>. Access = same as marketing plans:
-- admin every brand · brand manager (srp_brand_access) their own brand only. No costs in these documents.
create table if not exists public.brand_docs (
  id uuid primary key default gen_random_uuid(),
  brand text not null,
  kind text not null check (kind in ('brand_book', 'marketing_plan')),
  title text not null,
  status text not null default 'draft' check (status in ('draft', 'approved')),
  html text not null,
  source_path text,
  updated_at timestamptz not null default now(),
  unique (brand, kind)
);

alter table public.brand_docs enable row level security;

drop policy if exists brand_docs_read on public.brand_docs;
create policy brand_docs_read on public.brand_docs
  for select to authenticated using (public.marketing_can(brand));
-- writes only through scripts/brand-doc-push.mjs (service role)
