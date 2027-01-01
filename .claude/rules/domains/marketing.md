---
paths:
  - "app/(admin)/marketing/**"
  - "components/marketing/**"
  - "lib/marketing/**"
  - "lib/services/marketingService.ts"
---
# Marketing plans (/marketing) — owner 2026-11-21
- Access = RLS `marketing_can(brand)`: admin or srp_brand_access of that brand (`brand_slug(srp_brands.name)`, "J'adore" → jadore); menu roles admin + srp.
- Action plan = ordinary `tasks` rows with `plan_id` + `phase` — never a separate task table; /tasks, Edith chase and reminders must keep working.
- KPI tab/cards read only `marketing_metric_daily` (sync writes source aoo/aoosocial with service role; people write only source='manual').
- Never put `showToast` from `useToast()` in effect deps (new fn each render → infinite reload); use a ref.
- aoo sales = aoo MCP `sales_summary` (AOO_MCP_KEY, `lib/aoo/mcp.ts`) — counts flows r_retail + m_marketplace + pc_counter, no legacy; drops channels matching /spons/ (influencer/hospital gifts entered as orders); source → channel map in `aooChannel()`. Sync replaces the brand's source='aoo' rows in the range (delete + insert), so cancelled orders drop out.
- Brand → aoo name: `marketing_brand_links.aoo_brand_names`, else the BRANDS label if aoo has it. `aoo_channel_ids` holds marketplace SHOP NAMES (whitelist, marketplace rows only; empty = all shops).
- Sync runs only through the queue (`marketing.aoo.sales`); client follows it ≤ every 30 s after the first 5/15 s checks (`useAooSync`).
- aoosocial = its Supabase via `lib/aoosocial/db.ts` (service key, READ ONLY — never write there from amgo). Calendar reads live; only the post count is cached (metric posts, source aoosocial). Followers/reach/views: aoosocial `account_insights_daily` (1 row/account/Bangkok day, its cron sync-account-insights 06:00 via its tick, aoosocial cf2dd90) → amgo queue kind `marketing.social.insights` (`lib/marketing/socialInsights.ts`) sums per platform per day; amgo cron marketing-sales runs 06:30 so yesterday's snapshot is in. FB = followers+reach+views · IG = followers only (Meta (#10) no IG insights permission on the aoosocial app) · TikTok = followers · YouTube = subscribers+views. History starts the day the snapshot went live (no backfill possible for followers).
- Plan: project/jobs/plans/marketing-plan.md
- Brand book + marketing plan pages (5 Dec): table `brand_docs` (one per brand × kind, RLS marketing_can), page `/marketing/<brand>/doc/<kind>` (rendered in-app by `components/marketing/BrandDocView.tsx`, no iframe since 15 Dec — `lib/marketing/brandDocHtml.ts` takes the doc's `<main>`, sanitises it, prefixes ids `doc-`, builds the TOC from `<h2>` and the brand colours from its `:root` as `--doc-*`; every component class of the skill's page.css is ported to globals.css under `.aoo-doc__body` — a new class in the skill's page.css must be added there too), written only by `scripts/brand-doc-push.mjs` from the global `/brand-book` + `/marketing-plan` skills (Markdown lives in the CoWork Dropbox). The script refuses cost words.
- Brand docs export (1 Jan 2570): `lib/marketing/brandDocMarkdown.ts` = Markdown + picture list, used by the "ส่งออก" button and MCP amgo-dev `brand_doc_list`/`brand_doc_get` (`lib/mcp/brandDocTools.ts`). Other companies' brands (Joolz/Alpha Fresh) = `COMPANY_GROUPS` in brands.ts, never BRANDS.
