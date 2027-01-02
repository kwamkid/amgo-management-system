-- Brand docs sharing (owner 2 Jan 2570): the admin picks who may open a brand book / marketing plan.
--   internal = admin + that brand's managers (RLS marketing_can, as before)
--   staff    = anyone signed in to amgo
--   public   = anyone with the link /b/<share_token> (served by /api/brand-docs/share with the service role)
-- A new link (rotate) replaces share_token, so the old public link stops working.
alter table public.brand_docs
  add column if not exists share_mode text not null default 'internal' check (share_mode in ('internal', 'staff', 'public')),
  add column if not exists share_token text unique,
  add column if not exists shared_at timestamptz,
  add column if not exists shared_by uuid references public.users(id) on delete set null;

drop policy if exists brand_docs_read on public.brand_docs;
create policy brand_docs_read on public.brand_docs
  for select to authenticated using (public.marketing_can(brand) or share_mode in ('staff', 'public'));
-- writes: scripts/brand-doc-push.mjs + /api/brand-docs/share (service role, admin checked in the route)
