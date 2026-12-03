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

## Resume note
Resume at: wait for P' Chat's answers and the owner's real numbers for the other accounts; meanwhile item "106 Hape items have no picture" can be done without the owner.
### State
All code pushed (4d96a01, 2026-12-03). Forecast master files in `01-AGD/02-hape/2026/07-partner-plans/central/` (public page `…-revenue.html`, internal `…-internal-cost.html` + `logos/`); amgo copies are hand copies (public copy needs the robots meta re-added).
### Gotchas
Owner: don't compute money before he gives all terms. Never put GP/cost on Central/brand pages — cost pages only under amgo `public/internal/`. No pill shapes on any page (8px corners). Internal page saves edits in each browser's localStorage (key agd-forecast-jadore-pm-v1) — changing `DEF` needs "คืนค่าเริ่มต้น" or a new key. Our working number = ฿1M/month at Central; ฿1.43M is only the figure shown to Central.
### Read first
`02-hape/.ai/5-partners/central/central-cost.md` · `01-AGD/.claude/rules/brand-system.md` §10
