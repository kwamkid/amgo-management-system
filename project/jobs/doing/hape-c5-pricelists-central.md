# Hape container 5 (INV-2626583) — price lists, aoo products, Central forecast — 2026-12-01

> AGD work run from amgo. Notes/rules: `01-AGD/.claude/rules/brand-system.md` §10 (price-list template, URL layout `/<brand>/<who>/<page>`), log rows in `01-AGD/02-hape/.ai/log.md` (2026-12-01).
> Commits (amgo, all pushed): 5c8d9b4 b80216f e4f2c6a 260cf38 9c71370 187286f 6692267 dd855e6 ef556e4 9b2106e 9deac3b 86e490a 4152eab 21ca3e6.

<!-- toc -->
**Contents** (3)
- Done
- Open
- Resume note
<!-- /toc -->

## Done
- [x] J'adore price file (34 SKUs, barcodes all confirmed by Alina) + Hape new items (51) + combined staff page → https://app.amgovenger.com/hape/team/new-items-c5
- [x] One price-list template `01-AGD/.ai/system/tools/pricelist/build.py` (brand logos/colours, media strip, Excel export, amgo font/type scale) · lists: hape/all/pricelist (670) · hape/b2s/pricelist-toys (57) · hape/b2s/pricelist-stationery (42) — 9deac3b
- [x] URL layout /<brand>/<who>/ + old links redirected via `PAGE_MOVES` in next.config.ts — verified live 9deac3b
- [x] Central forecast page (20 stores, tiers A 5 · B 8 · C 7, J'adore 10/4/1 pcs/day) with lifestyle photos, 2 clips, motion → https://app.amgovenger.com/hape/central/forecast-2026-12.html — 86e490a
- [x] J'adore media strip in price lists = lifestyle photos + clips only — 21ca3e6 (live)
- [x] J'adore S1+S2 master data merged (`03-brand-material/01-pricelist/jadore/2026-12-jadore-master-data-S1+S2-merged.xlsx`)
- [x] J'adore logo_purple_bg.jpg redone as full purple square (overwritten; original in session scratchpad only)
- [x] 2026-12-03 Flower Monaco B2S list (hape/b2s/pricelist-stationery): Excel = 3 sheets (1 chosen+ready 6 · 2 chosen+Feb 25 · 3 not chosen+ready 9; 2 out-of-stock suggestions FM600153/FM600106 dropped), page = tabs + explanation box; build.py options `xlsx_sheets` · `tabs` · `intro` — 298332d 4d96a01 (pushed)

## Open
- [x] Central terms (P' Chat 2026-12-02): GP 37% + DC 2% on selling price, no-PC 7% waived (pending approval), ฿199 OK → profit at FOB×35: J'adore ฿44/pc · PM ฿52/pc, in `02-hape/.ai/5-partners/central/central-cost.md`
- [ ] รอคุณแอม: confirm Pocket Money pcs/day on the forecast page (A 1.5 · B 1 · C 0.5 — Claude's guess) and which second clip he meant (now Spiky Orb; Cloud Dino & Unicorn clips exist in `02-hape/media/jadore/852458…/clips/`)
- [ ] รอคุณแอม: Pocket Money has no lifestyle photos anywhere locally — ask Hape (Brandfolder) or generate; then swap into forecast page + price lists
- [ ] รอคุณแอม: confirm Claude-proposed prices — Hape new items 33 · Flower Monaco 20 · Pocket Money marketplace 169/199/249/399 · no price yet E7590, 849472
- [x] 2026-12-04 aoo checked (DB): 78 new products exist, barcode + price match the CSV; Pocket Money shop prices done (E8399 129 · E66xx/E1061/E1712 189 · E8397 149 · E1466 289)
- [ ] Marketplace prices NOT applied in aoo: Pocket Money links still old (Kaleidoscope E8399 140 on Lazada/Shopee/TikTok · E66xx 190 · E1712 199 · E1466 290, last change Nov); new J'adore + Pocket Money items have no marketplace listing yet. Blocked on owner confirming 169/199/249/399 (item above) → then message aoocommerce-a9 again
- [ ] รอ Alina: barcodes for E6622, E3874, E3434, E3607, E0706, E0150 · tell her 854535 UPC has 11 digits
- [ ] 106 Hape items in hape/all/pricelist have no picture — source from Hape Brandfolder and rebuild
- [ ] รอคุณแอม: J'adore SKU structure in aoo · B2S themes (roll paper / doodle book / foldable) · TISI check (T13) · drop "B2S" name from B2S pages too?
- [ ] Flower Monaco group C (25 SKUs B2S picked, not in stock) — order so it lands Feb 2570
- [x] Email to คุณแชมป์ (The Mall) sent by owner (2026-12-02)

- [ ] รอคุณแอม: J'adore reorder for the next container (leaves ~9 Dec): internal page at 1M scenario says container-5 J'adore runs out Jan, ~9,400 pcs needed (T/T in Dec), ~฿3.1M of orders to Jun across all accounts
- [x] /push 3c607d4 e7d346e b0b2577 5a6afcd 8f270a6 — live; logged-out /internal/hape/central-forecast.html → 307 /login (checked 2026-12-03)
- [ ] รอคุณแอม: send the forecast link to P' Chat
- [ ] รอพี่ชัช: card/CRM 5% or not · PC waiver + cashier placement approval in writing · credit term (days) · return of unsold stock
- [ ] รอคุณแอม: real numbers for the other accounts on the internal page (B2S stores taking J'adore · The Mall stores + GP · Paragon/Emporium GP · Be Trend DC · credit terms · start months) → put them in `DEF` of `02-hape/2026/07-partner-plans/central/2026-12-central-forecast-internal-cost.html`, copy to amgo `public/internal/hape/jadore-pocketmoney-forecast.html`
- [x] Internal forecast page: tabs Central · B2S · The Mall · Siam Paragon · Emporium · Be Trend + combined dashboard, 4 scenarios, stock/store, money held at store, orders, cash, charts, logos; only แอม + กอล์ฟ (`lib/auth/internalPages.ts` + proxy.ts) — e7d346e b0b2577 5a6afcd 8f270a6

- [x] 2026-12-04 Internal forecast page renamed `/internal/hape/central-forecast.html` → `/internal/hape/jadore-pocketmoney-forecast.html` (old URL redirects, next.config.ts) — 1142c6a
- [x] 2026-12-04 Forecast page v2 (pushed 1159e36, live): tab "Phase 1 — ของตู้ 5" = pcs/sales/charge+VAT (tooltip)/cost/profit/profit per store per tier A/B/C per chain + summary, view month/3 months/1 year · tab "Forecast รายปี" Dec 69–Nov 70 with store roll-out (start month → all stores by Mar; Central full from 15 Dec) · Tier A pcs/day per chain + B/C = % of A (40/10) + preset buttons · B2S 20 stores, Tier A in-mall 10/day (owner) · Emporium 1 store (EmQuartier dropped) · seasonality Mar 95 → Aug 70% (owner) · J'adore dark theme, logos, underline tabs · shared state in DB — 9cc9911…1159e36
- [x] 2026-12-04 Shared saved choices: table `internal_page_state` (migration 20261204100000, owner ran it) + `app/api/internal/state/route.ts` (users from lib/auth/internalPages.ts); verified saving as แอม on localhost
- [x] 2026-12-04 Forecast page: "Stock ตู้ 5 · ต้องสั่งเท่าไหร่" on the Phase 1 tab — run-out date, next order J'adore/PM up to a chosen month (default Apr), transfer-by = run-out − 30 days, monthly sold / added to shelves / left / to order — 1ddab3a (pushed dbd05a6, live)
- [ ] รอคุณแอม: B2S tier split 5/8/7 (which of the 20 stores are in malls?) and B/C step 40%/10% per chain — Claude's guesses on the forecast page
- [ ] รอคุณแอม: seasonality Sep 75 · Oct 85 · Nov 95% recovery is Claude's guess (owner gave only "falls ~30% by Aug")
- [x] 2026-12-04 Cost FOB×35×1.13 excludes import VAT (1.13 = logistics 6–8% + duty 5.2%, `02-hape/.ai/2-order/shipping-costs.md`); import VAT is reclaimable input VAT → page profit is right, no change
- [ ] Regenerate `types/database.ts` for `internal_page_state`, then drop the untyped `db()` cast in `app/api/internal/state/route.ts` (types file currently has another session's uncommitted edits — wait until it is committed)
- [ ] Optional (offered, owner not answered): rename AGD master `02-hape/2026/07-partner-plans/central/2026-12-central-forecast-internal-cost.html` to match the new name

- [ ] รอคุณแอม: forecast stock block assumes order/T/T 30 days before run-out — confirm Hape's real lead time; at current picks J'adore runs out ~14 Jan 70 → transfer by ~15 Dec 69, next order ~27.9k J'adore + ~2.3k PM to end Apr (≈ ฿2.0M cost)

- [x] 2026-12-04 Pushed c19790f (transfer-now flag uses today) + d2cf723 (stores selling per month in the roll-out table) — live

## Resume note
Resume at: owner answers (tier split, seasonality Sep–Nov, Hape lead time, J'adore reorder) — or, without the owner, item "106 Hape items have no picture".
### State
Pushed to dbd05a6 (2026-12-04, Vercel success); pushed to d2cf723. Forecast page = amgo `public/internal/hape/jadore-pocketmoney-forecast.html`, AGD master kept identical by `cp`; shared state key `jadore-pm-forecast` in `internal_page_state`.
### Gotchas
Owner wants one small step at a time. Saved state merges over `DEF` (corrections via `rev` in `merge()`), call `norm()` after merges, `model(a,MO)` must not be passed to `.map` directly. Stock block uses YEAR model (roll-out + seasonality); No pills, no blue, underline tabs.
### Read first
`public/internal/hape/jadore-pocketmoney-forecast.html` (stockBlock(), phase1(), yearTab(), model(), merge())
