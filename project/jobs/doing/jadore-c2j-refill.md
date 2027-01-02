# J'adore × Central refill + C2J order (AGD)
> Work list for the J'adore stock/sales review, Central refill page and the C2J (Hape 2026 #6) order. AGD notes: `01-AGD/02-hape/.ai/jadore.md`, `.ai/2-order/orders.md`, `20-accounts/central/central.md`.

<!-- toc -->
**Contents** (2)
- 🟣 J'adore stock + refill + C2J order — 2026-12-25, commits 0b8f89a 136ba4d
- Resume note
<!-- /toc -->

---

## 🟣 J'adore stock + refill + C2J order — 2026-12-25, commits 0b8f89a 136ba4d

- [x] Central re-tier by real sales (T1 8 · T2 11 · T3 8; Phuket CDS+KIS = one counter) → central-jadore-stock/build.py, central.md
- [x] B2S branch list (portal store.master 123 active, 38 in Central/CPN malls) + 25-store first round → 20-accounts/b2s/
- [x] Refill page with bill tab + per-store Excel (urgent stores only, real stock = aoo shipped − Central sold) → public/hape/central/jadore-refill.html · 0b8f89a 136ba4d (pushed)
- [x] J'adore 2027 price list filed + sorted by season → 2027/03-brand-material/01-pricelist/jadore/2026-12-25-jadore-2027-items-by-season.xlsx (moved to the new 2027/ folders 2026-12-25)
- [x] C2J v2 in amgo: 9 J'adore models 988 ctn $43.6k + Hape 36 out-of-stock lines (C2J-hape, moved out of C2) ≈ 28.1 CBM · order files in 02-hape/2026/01-order-forms/C2-plan/2026-12-25-*-C2J-order-draft.xlsx · email sent by owner 2026-12-25
- [x] Hape replied (packing list 30 Dec) → update01 sent 2026-12-31: J'adore 7 lines + Glitter +60 ctn, Hedgehog/Combo out; Hape 6 OOS → C2-hape, 15 lines C2 → C2J; ≈27.4 CBM $42.7k; amgo C2J status sent (files C2-plan/update01/)
- [x] Lily asked for additions only → sent 2026-12-31 `C2-plan/update01/2026-12-31-C2J-addition-items.xlsx` (16 lines · 134 ctn · 5.1 CBM · $5,821 + removed sheet)
- [x] POSM shipping marks (INV-2626623, SKU 800145SG6) replied 2026-12-31: add consignee + C/No.; asked display CBM (5 ctn 0.23 vs ~1 cbm) + floor display #854598 ×5 → they-owe H18
- [x] Hape lines in C2J use the 2026 price (owner confirmed 2026-12-31)
- [x] Displays 151 ctns (~1 cbm, loaded first) · sent cut order if over: E3216 → E3213 → E3764 ctns → Glitter added ctns (2026-12-31)
- [x] Hape 2027 price list filed + compared (02-hape/2027/03-brand-material/01-pricelist/hape/2026-12-31-hape-fob-2026-vs-2027.xlsx); 2027 #1 draft switched to 2027 FOB 2026-12-31 ($7,707 → $8,244)
- [x] 2027 #1 draft: discontinued E3053 E3186 E3187 E8877 removed (owner 2026-12-31) → 58 lines · 447 pcs · $8,004
- [x] 2027 #1 rebuilt from live aoo (owner OK 2026-12-31): sales 22 Oct–31 Dec, own stock all locations, minus 2026 #6 incoming, landing ~1 Apr 2027, cover 2.5/2 mo, 2027 cartons → 195 lines 35.1 CBM $28.3k needed; filled to 27 CBM by priority = 123 lines · 2,033 pcs · 449 ctn · $21,766 (all 62 top sellers in; 72 slow lines suggested>0 qty 0; owner-edited qty replaced)
- [ ] รอ Hape: updated packing list + PI (next week, incl. floor display ×5) — check every line + fit · Alina resend test-report/image links (were missing) · Hedgehog test report for next order
- [ ] รอคุณแอม: staff open direct-delivery bills for the 6 urgent stores (499 pcs) from https://app.amgovenger.com/hape/central/jadore-refill.html#bill
- [ ] Refill scripts in `central-jadore-stock/refill/` (truestock.py · plan.py · page.py · xlout.cjs) read inputs from the session scratchpad (central.json, jd_stock.json) → make them standalone (pull aoo + amgo retail tables) so the page can be rebuilt weekly
- [ ] Build the 140/60/32 tier-par refill rule into the Central × J'adore monitor (report.js) + Jarvis morning DM — offered, owner has not said go; DC lead time (assumed 7 days) unverified
- [ ] รอคุณแอม: customer plan pages still on old data — /p/hape/central/jadore-plan (old tiers) and /p/hape/b2s/jadore-plan (20 stores, plan is now 25) — ask before editing
- [ ] รอคุณแอม: ask Central to move Phuket stock from KIS 15421 to CDS 10121; register the 2 missing Spiky colours (121 pcs in RAMA2 can't go to Central)
- [ ] Check the Hermes VPS copy of central-jadore-stock/build.py uses the new tiers
- [ ] C2 Hape = Hape 2027 #1 (slug C2-hape, container 2027-C1, renumbered 2026-12-25; order files → 01-AGD/02-hape/2027/01-order-forms/) remaining draft — re-check qty before sending (36 lines moved to C2J on 2026-12-25)

## Resume note
Resume at: wait for Hape's PI after update01 (sent 2026-12-31); compare PI line by line with C2-plan/update01/*-trim-sent.xlsx; then update C2J in amgo (`node scripts/import-sync.mjs push <C2J-jadore.json / C2J-hape.json>`; working copies were in the session scratchpad — pull from amgo first: `import-sync.mjs pull`).
### State
amgo repo: nothing of this topic uncommitted. AGD (not git): order files + notes written. Old refill sheet `refill/2026-12-25-central-jadore-refill-week1.xlsx` (898 pcs) is superseded by the page (499 pcs).
### Gotchas
Central books receipts days late (CW showed −41 while 190 pcs were stamped) → never refill from Central stock alone. Dino & Unicorn 852458 and 3PK 854970 are not on the 2027 list. Hape's J'adore form formats Order Qty as currency.
### Read first
01-AGD/02-hape/.ai/2-order/orders.md (C2J row) · project/knowledge/learning/xlsx-order-forms.md
- [x] amgo slugs renamed 2026-12-31 (owner): hape-2026-5 · hape-2026-6 · hape-2027-1
- [ ] ~Apr 2027 when Hape 2027 #1 lands: apply retail option B (owner 2026-12-31) from 01-AGD/02-hape/2027/03-brand-material/01-pricelist/hape/2026-12-31-hape-retail-price-2027-INTERNAL.xlsx sheet 1 (325 changes) → aoo shelf prices · SRP Calculator our_price_thb · The Mall price-step barcodes
- [x] 2026-12-31 aoo MCP tool marketplace_fees added (aoocommerce c4838f28a, live) → real Hape fees: Shopee Hape Thailand net 63.9% of gross (fees ≈34.5%; Shopee-funded vouchers not ours) · Lazada Hape TH 62.0%
- [x] Promo floor per model × channel (Shopee · Lazada · Central 39% · The Mall 35% · B2S 38.6%) → sheet "ราคาโปรต่ำสุดต่อช่องทาง" in the INTERNAL retail file; max discount ≈ online/The Mall 26–27%, Central/B2S 19–20%
- [x] The Mall GP per promo step found in AJD01 barcode file (9 Dec): normal–20% off 35%, 30% off 25% → floors redone (2026-12-31)
- [ ] Central: confirm when Central shares promo discount (≈50% in Sep–Dec billing) + when GP special +9% applies → add to Central floor
- [x] Lily confirmed 2026-12-31: J'adore + displays load first; E3216 · E3213 · E3764 load last if full (J'adore and Hape ship from different warehouses)
- [ ] The Mall: Hape −20% / −30% barcodes requested 2027-01-01 (Chayaphon) → when reply comes: add to 01-AGD/20-accounts/store-barcodes.xlsx (`node scripts/retail-barcodes.mjs`) + lib/constants/retailArticles.json + themall README
- [ ] Hape (Alina, 31 Dec) sent New Year window posters to check for our stores: https://file-share.hape-app.cn/s/1r97XlYmvZDpORc_UNKWGykYUYr9po9O4kqsGgmcXOo → owner/team to download + decide which stores, reply to Alina
- [x] 2027-01-01 Alina's test reports + 800109/855682 photos filed (see orders.md C2J row); Hape New Year window posters P-1…P-5 → 01-AGD/02-hape/media/hape/03-posm-display/2027-new-year-window-poster/; replied to Alina (we'll check with stores)
- [ ] Pick which stores use the New Year window posters, then tell Alina
- [x] 2027-01-01 Hape 2026 Christmas campaign (Brandfolder from Alina) → 01-AGD/02-hape/media/hape/05-campaigns/2026-christmas/; 9 posts scheduled on aoosocial Hape Thailand FB+IG, 1–9 Jan 19:00 (New Year + Children's Day 9 Jan). Gotcha: aoosocial rejects video uploads > ~50 MB (EntityTooLarge) → re-encode first
- [x] 2027-01-01 same Christmas/New Year posts scheduled on ABC the Baby FB+IG+TikTok (aoosocial API needs tiktok_options {acctId:{privacyLevel:'PUBLIC_TO_EVERYONE',…}} or it returns 422)
- [x] YouTube (ABC) Christmas videos: 9 posts scheduled 1–9 Jan 19:00 in the aoosocial app via Chrome (owner OK 2027-01-01; library pick by filename, refs via find)
- [ ] Hape 2027AW novelties: owner wants to trial E1234 Pixel Tilt Balance Board · E0093 Tick Tock Pixelz Clock · E0085 Galaxy Mission Rocket Ship → ask Alina pack size + ready date, add trial qty to the next Hape order (files: 01-AGD/02-hape/2027/03-brand-material/02-catalog/hape/README.md)

- 2027-01-01: Hape Brandfolder product media downloaded for 432/471 models → 01-AGD/02-hape/media/hape/02-products/<code name>/{photos/packshot,lifestyle,packaging,clips} (~12 GB, resized; clips for all 197 models with videos, 556 clips, EN/no-text only). README there lists 39 models missing (stationery 84xxxx, bird whistles, E8785/E8784/E8049/E4057/E7393/E4085/E4081) → ask Hape. 2027-01-01: emailed Alina asking packshots/lifestyle/videos for 36 of them (gift box/giveaway/cover left out); priority = whistles E0472/73/74, E8397 (arrived #5 Dec 2026, ~570 pcs stock, barely sold) + 84xxxx stationery (#2 2026, slow). Waiting reply → file into 02-products/<code name>/.
- 2027-01-02: Hape brand book (draft) → 01-AGD/02-hape/.ai/brand-book/hape.md + pushed to /marketing/hape/doc/brand_book. Brandfolder has no full Hape guideline (Brand Guides = TRIDO only); sources = logo usage guideline 2018 + new logo/strapline "Love play, learn." Owner approved: personality, ค่ะ/ค่า playful endings, play-moments pillar mix, "ปลอดภัย 100%" only with material reason (food-grade paint, FSC), genuine-vs-ordinary wooden toy section (no splinters, paint stays; grey imports = genuine, never "fake"). Not done: Higgsfield image-brief section (needs credits).
- 2027-01-02: Hape brand book v2 — logo usage (guideline p.7–8 images) · secondary palette from 2027 catalog (teal 00B0A8 · sky 00A8E8 · magenta B0086C · lime CCDA10 + 6 pastels) · proof: Hape Sustainability Report 2023 (FSC C004225, >72% FSC wood, 100% water-based paint) saved in 02-hape/2027/03-brand-material/04-sustainability/ · สคบ. labels on every piece (owner). "สีผสมอาหาร" not in Hape docs → use "สีสูตรน้ำ" until Hape confirms food-grade.
- 2027-01-02: brand book "playful" skin (render.mjs `<!-- skin: playful -->` → main[data-skin] → .aoo-doc[data-skin="playful"] in globals.css: big type, pastel cards rotating p1–p5, wavy h2 underline, do/dont bubbles, .mascot bob/jelly) + tap a swatch = copy hex (all brand docs). Hape book uses it with Pepe (public/hape/hotel/family-room/img/pepe.webp); logo usage redrawn from the current solid-red logo (no white border/black line = old); "สีผสมอาหาร" allowed (owner checked มอก.).
- 2027-01-02 Hape brand book v3: persona photo cards (AI, 5 credits), icons not emoji, content pillars, TH/EN switch (hape.en.md), section 10 removed, more Pepe. Viewer: lang switch + personas/pillars/icon CSS.
- 2027-01-02 Hape pillars: added How to play (30/20/20/20/10, owner). Swatches -> circles with ring (all books, globals + page.css); copy fixed for hex followed by Latin text.
- 2027-01-02 Hape personas v2 (studio pastel backdrops, less AI look, 5 credits, balance 5,127.74) · swatches = wobbly hand-drawn blobs (all books).
- 2027-01-02 Swatch outline only for colours that blend into the page (.edge from render.mjs) · Hape book 7.3 Pepe & Friends character section.
- 2027-01-02 Hape characters as separate PNG stickers (Pepe, owl, hedgehog; AI redraw 3.75 credits) with download links; push rewrites href + ?download=.
- 2027-01-02 Hape characters v2: 9 poses, Pepe hat logo, mid-tone square tiles (8.75 credits, balance 5,111.49).
- 2027-01-02 Brand docs share (internal/staff/public link /b/<token>, migration 20270102120000 waiting for owner to run) · logo downloads SVG/PNG · phone layout without card-in-card.
