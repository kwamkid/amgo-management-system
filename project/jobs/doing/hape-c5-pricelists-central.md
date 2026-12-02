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

## Open
- [ ] รอคุณแอม: Central terms complete → then compute Target + Min guarantee (base = selling price; GP 32% asked + 7% no-PC + DC 2% + ~5% card/CRM; promotions extra) and draft LINE reply to P' Chat. Rewrite `02-hape/.ai/5-partners/central/central-cost.md` — its current figures were premature (wrong base)
- [ ] รอคุณแอม: confirm Pocket Money pcs/day on the forecast page (A 1.5 · B 1 · C 0.5 — Claude's guess) and which second clip he meant (now Spiky Orb; Cloud Dino & Unicorn clips exist in `02-hape/media/jadore/852458…/clips/`)
- [ ] รอคุณแอม: Pocket Money has no lifestyle photos anywhere locally — ask Hape (Brandfolder) or generate; then swap into forecast page + price lists
- [ ] รอคุณแอม: confirm Claude-proposed prices — Hape new items 33 · Flower Monaco 20 · Pocket Money marketplace 169/199/249/399 · no price yet E7590, 849472
- [ ] รอ aoocommerce-a9: 4 messages sent (shop price changes · create 78 products from `02-hape/2026/05-our-pricelist/2026-12-container5-new-products-for-aoo.csv` · marketplace prices · J'adore barcodes) — no confirmation it applied them
- [ ] รอ Alina: barcodes for E6622, E3874, E3434, E3607, E0706, E0150 · tell her 854535 UPC has 11 digits
- [ ] 106 Hape items in hape/all/pricelist have no picture — source from Hape Brandfolder and rebuild
- [ ] รอคุณแอม: J'adore SKU structure in aoo · B2S themes (roll paper / doodle book / foldable) · TISI check (T13) · drop "B2S" name from B2S pages too?
- [ ] Stock: Pocket Money ~1,128 pcs vs Central (~19/day) + B2S + The Mall — plan reorder; J'adore ~8,640 pcs lasts ~3 months at Central forecast alone; Flower Monaco group C (25 SKUs) order for Feb 2570
- [x] Email to คุณแชมป์ (The Mall) sent by owner (2026-12-02)

- [ ] Stock vs new forecast: J'adore at Central x2.5 (222 pcs/day ≈ 6,675/month) — container-5 J'adore ~8,640 pcs covers Central ~5 weeks only, B2S/The Mall not counted; owner says next container leaves in ~1 week → decide J'adore reorder qty for it
- [ ] รอคุณแอม: /push forecast x2.5 commit, then send link to P' Chat

## Resume note
Resume at: Central plan — wait for the owner to say the terms are complete; ask only unclear points (VAT-inclusive tag price? how MG shortfall is charged, on-shelf date, store list per tier), then compute.
### State
All amgo commits pushed. Forecast master copy `01-AGD/02-hape/2026/07-partner-plans/central/2026-12-central-forecast-revenue.html` (+img/); amgo copy `public/hape/central/forecast-2026-12.html` is a hand copy (add robots meta when re-copying).
### Gotchas
Owner said "อย่าเพิ่งคิด" — don't calculate Central money before he finishes the terms. Never put GP/cost on brand- or Central-facing pages. Price lists: edit JSON in `05-our-pricelist/customer/` then run build.py, never hand-edit HTML.
### Read first
`01-AGD/.claude/rules/brand-system.md` §10 · `02-hape/.ai/5-partners/central/central-cost.md`
