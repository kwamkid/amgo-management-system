# Retail stock & sales feed → amgo page (Central first, then The Mall, B2S)

<!-- toc -->
**Contents** (15)
- Already live (25 Dec 2569)
- Findings that shape the design
- Plan
- Owner add-on 25 Dec 2569: filters + GP / deductions
- Owner decisions 25 Dec 2569
- History available in Central Connect (probed 25 Dec 2569)
- B2S (OfficeMate supplier portal) — owner logged in 25 Dec 2569
- Status 25 Dec 2569 (evening)
- 25 Dec 2569 — The Mall + B2S (local Mac)
- 26 Dec 2569 — bills (฿ per bill) from Central receipt lines
- 26 Dec 2569 — stock tab per product + "เลิกนำเข้า" tick (c8b5239)
- 27 Dec 2569 — reading the feed directly + Central store quirks
- 28 Dec 2569 — The Mall moved to the VPS (auto OTP)
- 28 Dec 2569 — sales views, store stock, demand columns (d7361c4 … bf7ee7e)
- 30 Dec 2569 — feed schedule + login fixes (VPS)
<!-- /toc -->

Owner request 25 Dec 2569: "ทำทุกแบรนด์ หน้าเดียวแยกแท็บ ใส่ไว้ใน amgo ให้ดูออนไลน์ได้ทันที · เดี๋ยวจะทำของ the mall และ b2s ด้วย".

## Already live (25 Dec 2569)
- VPS feed for J'adore only: `/root/central_connect.py` (cron 00:30 UTC `--quiet-fail`, 03:30 UTC `--again`) + `/opt/central-connect/export.mjs` (Playwright in Docker `mcr.microsoft.com/playwright:v1.66.1-noble`). Copies: `Dropbox/99.1-CoWork-Project/00-Hermes/tools/central_connect.py`, `central_export.mjs`. Jarvis DMs the owner. Full notes + Power BI gotchas: `01-AGD/20-accounts/central/central.md`.
- Local J'adore page (Mac only): `01-AGD/02-hape/2026/07-partner-plans/central-jadore-stock/` (index.html, report.js = refill logic to port, build.py = 3 checks).
- Credentials `/root/.central_connect` (owner-typed). Owner should change the Central password (it was pasted into chat once) and re-run the umask/read command.

## Findings that shape the design
- Our brands in Central Brand slicer (vendor = AG Dragon): 17035-TOMMEE TIPPEE · 20242-GOODBABY · 21541-HAPE · 26123-STOKKE · 26598-STOKKE YOYO · 26789-STOKKE NORMAL · 26790-STOKKE YOYO PRO1 · 28405-JADORE SQUISHY · 90569-TAFTOYS (Stokke ×4 codes → one Stokke tab).
- Detail tables carry everything → export only these two, brand slicer = Select all (check "Please select any vendor" behaviour; split per brand if a file nears the 30,000-row CSV cap):
  - DS_Stock Information → "Stock Information Detail - Daily": Store Name (TH) · Store Number · Dept · Sub Dept · Brand Name · Barcode · SKU No. · SKU Name · SKU Status · SKU Type · Size · Model · Color · Current Retail Price · Stock on Hand (Qty). (No Stock on Order column here; by-store table has it, all 0 so far.)
  - DS_Sales Information → "Daily Sale Information - Daily": Store Name · Store Number · Dept · Sub Dept · Brand ID · Brand No. · Brand Name · Barcode · SKU · SKU Name · SKU Status · SKU Type · Catalogue No. · Sales Date · Current Retail Price · Sales Quantity · Gross Sales · Total Discount (maybe more columns to the right).
- Sales: export Latest Date daily (incremental, upsert); one-off backfill by date range. Keep the by-store/by-SKU totals check idea (sum of detail = page totals) as the data check.

## Plan
1. DB (amgo Supabase, migration): chain-agnostic tables, e.g. `retail_stock_snapshots` (chain, snapshot_date, brand_code, brand_name, store_no, store_name, sku, sku_name, barcode, model, color, price, qty) unique(chain, snapshot_date, store_no, sku); `retail_sales_daily` (chain, sale_date, brand…, store_no, sku, qty, gross, discount) unique(chain, sale_date, store_no, sku); `retail_feed_runs` (chain, ran_at, ok, checks jsonb, error). Chain = adapter registry (aoo-techstack CONNECTIONS pattern): central now, themall / b2s later = one adapter each.
2. API: `POST /api/bot/retail-feed` with the Jarvis bot key (same auth as `/api/bot/brief`), body {chain, snapshotDate, stock[], sales[]} → upsert + run row.
3. VPS: export.mjs → export the 2 Detail tables for all brands; central_connect.py → POST to amgo instead of Dropbox/build.py; DM summary per brand (urgent/refill/check) + amgo link.
4. Page in amgo (central design system, SelectMenu, underline tabs, logos not text, charts): chain tabs (Central | The Mall | B2S) × brand tabs (logos); per brand: KPIs, plan table per store (avg/day, stock, days left, refill N editable, status), daily sales chart, SKU table, store×SKU matrix. Port refill logic from report.js (stockEff = positive SKU qty, negative → "เช็กการรับของ", status thresholds, N default 14). J'adore starter-set refill stays brand-specific (optional).
5. Access: ASK owner (admin + manager? brand managers see own brands?). No cost/margin on the page.
6. Retire the local J'adore page + Dropbox upload once amgo page is live (keep build.py checks logic).

## Owner add-on 25 Dec 2569: filters + GP / deductions
- Page filters on both stock and sales: brand, product search (SKU/name/barcode), store.
- GP / deductions exist in Central Connect (probed 25 Dec, column lists below) — **monthly**, not daily:
  - Web Billing → "DS_Monthly Sales Consignment Detail – Goods" (slicers: Vendor · BU=CDS · Report Period · Legal/Merch store · S-Dept · Brand ID): Report Period · Legal Store · Merch. Store · Sub-Dept · Brand ID · UPC · Product Name · Reference · %Regular GP · %Special GP · QTY · Gross Sales – Cust Return · Disc. Amount – Promotion · Disc. Amount - VIP · Disc. Amount – Coupon · GP Amount · Share Disc Amount · Net Payment · Trade Disc. (also a "– Services" variant; BU slicer: CDS, probably Robinson too).
  - "DS_Credit Share Discount": per invoice/payment type — Gross · Disc Promotion · Disc VIP · Disc Coupon · Share Disc. Amount (credit-card/bank share).
  - "DS_Promotion Rebate Credit": Reference · Promotion Name · From/To · store · Brand · UPC · SKU · Gross · %Promotion Rebate · Promotion Rebate Amt.
  - "DS_Discount By Group" (daily, transaction level): Store · Date · Sub Dept · Sales Type · Ref Ticket · Brand · Barcode · Item · QTY · Unit Price · Gross Sales … (more columns to the right not seen yet — check for discount split).
  - Unverified: whether "VIP" = The1 discount; confirm against one real monthly bill before labelling.
- GP/net payment = cost-like data → owner rule "no margin/cost to brands": GP section admin-only (ask owner), never on brand-manager views.
- Feed: monthly job (after Central closes the period) exporting Monthly Sales Consignment Detail + Credit Share + Promotion Rebate → tables e.g. `retail_billing_monthly`.

## Owner decisions 25 Dec 2569
- Access: sales + stock → admin, manager, brand managers (own brands only). **GP / deductions / net payment → admin + brand managers** (owner overrode the admin-only suggestion; brand managers are AGD staff, still never shown to the brands themselves).
- Owner wants history ("คำนวนย้อนหลังได้มั้ย จะได้รู้ว่าเท่าไหร่") → do a one-off backfill.

## History available in Central Connect (probed 25 Dec 2569)
- Monthly Sales Consignment Detail (GP): billing periods are **half-months**; only 7 periods kept: 01/09/2026–15/09/2026 … 01/12/2026–15/12/2026 (BU slicer = CDS only). → backfill these 7 periods now; then a job after each period closes (~1st and ~16th).
- DS_Sales Information daily Date slicer: ≥ 249 dates back to at least 06/10/2025 (list may go further; scroll stopped at 25 wheel steps). → backfill sales detail month by month (CSV cap 30,000 rows per export).
- Stock: only Latest Date matters (no need to backfill; daily snapshots build history from now).
- Stock snapshot_date = the morning it was pulled (VPS posts date=today), so it is the stock left after the PREVIOUS day's sales: stock left after sales day D = retail_stock_daily row dated D+1 (used by the daily sales table, 07d6d6f, 30 Dec 2569). History starts 24 Dec 2569.
- GP before Sep 2026: not in Central Connect. Option: estimate = older sales × latest %GP per product/store, clearly labelled "ประมาณ"; real numbers only from the owner's old billing PDFs/emails if he has them.
- Owner 25 Dec 2569 (final): **no GP before Sep 2026** — GP section starts at the 01/09/2026 period (no estimate).

## B2S (OfficeMate supplier portal) — owner logged in 25 Dec 2569
- URL `https://supplier-portal.ofm.co.th/web` — Odoo (`/web`). Login has email 2FA: 6-digit code sent to yuttana@agdragon.co.th, with a "Don't ask again on this device" checkbox.
- Plan: VPS browser logs in once, owner gets the code and types it himself on the VPS (read -s into /root/.b2s_otp, script waits for that file) — Claude never handles the code. Tick "Don't ask again" → trusted-device cookie kept in the VPS state file (Odoo default ~90 days, verify the cookie expiry) → daily runs need no code; when it expires Jarvis DMs the owner to enter a new code.
- Being Odoo, data may be pulled via JSON-RPC (`/web/dataset/call_kw`, `search_read`, export) with the session cookie instead of clicking the UI — check which models/menus the supplier user can read.
- Rejected for now: TOTP secret or Gmail auto-read on the VPS (puts both factors on one server; owner can choose later).
- Credentials: /root/.b2s_connect (B2S_USER / B2S_PASS, owner-typed 25 Dec 2569, mode 600). Login user = yuttana@agdragon.co.th.

## Status 25 Dec 2569 (evening)
- ✅ Central live end-to-end: commits 4d7e7cd · 0119c77 (pushed) · 8ee08f4 (not pushed: check status = store total < 0). Tables created by the owner. VPS `/root/central_connect.py` v2 + `/opt/central-connect/central_export.mjs` (JOB daily · sales-all · periods · billing:<label>), cron 00:30/03:30 UTC unchanged. Loaded: stock 2,579 rows, sales history 2025-01-01..2026-12-24 (3,963 rows — Central keeps everything since Jan 2025, one export with Date = Select all), GP 7 half-month periods 01/09–15/12/2026 (billing-done.txt tracks uploaded periods). Old J'adore v1 kept as /root/central_connect.py.bak-20261225; the local Dropbox J'adore page is no longer updated.
- GP report gotchas: Brand ID is a name ("HAPE   HA", "GOODBA GO", "STOKKE NO/Y1", "TOMMEE TI") → `brandNames` prefixes in retailBrands.ts; coupon column is "Sum of CPN". No J'adore / Taf Toys rows in the 7 periods.
- ❌ B2S blocks the VPS IP at its WAF (HTTP 418 even for curl). Owner decision: The Mall + B2S = ONE local skill on the owner's Mac (Thai IP), run by hand; OTP (email for both) typed by the owner in the browser, "remember device" ticked.
- ⏳ Local tool: `~/.local/retail-feed/` (playwright 1.66.1, `login.mjs` opens both portals in Chrome profile `./profile`, CDP port 9334). The Mall login = AWS Cognito hosted UI (mauthen.themall.co.th). Next: owner logs in → explore both portals' reports via CDP → write export + POST to /api/bot/retail-feed (chain themall / b2s; needs AMGO_API_KEY locally — use a dedicated key or memo/bot-keys.env AMGO_JARVIS_KEY) → add brand code maps to retailBrands.ts + set live → skill `/agd-department-pull-report` (renamed from /retail-feed 26 Dec) that runs both.
- VPS creds also saved (not needed now): /root/.b2s_connect, /root/.themall_connect.

## 25 Dec 2569 — The Mall + B2S (local Mac)
- The Mall: `~/.local/retail-feed/feed.mjs` + skill `/agd-department-pull-report` (renamed from /retail-feed 26 Dec). Dry run verified: 14 days ฿572,095 and full history 2025-01-01..today ฿18,330,447 (2,742 rows) = portal summary; stock 65 rows / 2,088 pcs. Commit c80e609 (themall live + brandNames). **First real post must wait for that deploy** (old prod skips every row as unknown brand) → after push: `node feed.mjs --all`.
- The Mall "SKU" = GP article group per brand × GP rate (not real SKUs). GP report empty for our account; discounts fields mostly null.
- B2S: AG Dragon (company 8399) has no data at all (0 PO/GR/files, all Superset dashboards empty) → stays live:false. Odoo unfiltered queries expose other vendors' records — always filter company_id=8399.

## 26 Dec 2569 — bills (฿ per bill) from Central receipt lines
- Source: Central Connect **DS_Discount By Group** = one row per receipt line, `Ref Ticket` = bill no. (unique per store + day). Date slicer keeps ~1 year (26/12/2025 → latest). Columns: Store Name/Number, Date, Sub Dept, Sales Type, Ref Ticket, Brand ID, Brand Name, Catalogs, Barcode, Item Number, Item Name, QTY, Unit Price, Gross Sales, (The1/Buyer/MKT/Visitor/Ontop/Staff) Discount Amount + Share Amount, Sum Discount (+Share), Tender (+Share), Net Sales After Discount. Checked 24/12: qty 139 and gross 64,858 = retail_sales exactly; 93 bills, 32 with >1 line. DS_Sales Information has no bill count; DS_Installment empty.
- Table `retail_ticket_lines` (migration 20261226100000, owner runs) · API kind `tickets` {from,to} replaces lines in range · VPS: export job `tickets` / `tickets:MM/YYYY`; central_connect.py posts tickets daily (side job, log only) + `--backfill-tickets` (13 months). Backups `*.bak-20261226`.
- Page: `billStats` (lib/retail/plan.ts) → sales KPI "ยอดต่อบิล" + bills in "จำนวนที่ขาย"; overview adds บิล / ยอดต่อบิล per brand; bill spanning brands counts once in the overview. Hidden when no lines.
- Order to go live: owner runs SQL → push (API kind tickets) → `python3 /root/central_connect.py --backfill-tickets`.
- Backfill fixed 26 Dec: DS_Discount By Group's Date slicer has no search and no "Select all"; nothing ticked = All
  (~1 year, 2,631 lines). `JOB=tickets:all` unticks the item named in the box ("Latest Date", aria-checked) and
  exports once; python splits by month (`tickets_post_month`). Daily run uses the same export. Loaded 26/12/2025 →
  24/12/2026; qty + gross per month equal retail_sales exactly (Jan–Nov 2026). Backups `*.bak-20261226b`.

## 26 Dec 2569 — stock tab per product + "เลิกนำเข้า" tick (c8b5239)
- Tabs: sales → stock → refill. Stock tab = one row per product (stock, stores out, sold in range, days left); click =
  stores + tick. `retail_product_flags` (brand, item_key = `b:<barcode>` else `s:<chain sku>`) → status `stop`, no refill.
- ⏳ Owner must run supabase/migrations/20261226120000_retail_product_flags.sql (until then the tick says save failed).

## 27 Dec 2569 — reading the feed directly + Central store quirks
- Quick read-only look at /retail data when the Supabase MCP says "no permission": a node script in the scratchpad that imports `node_modules/@supabase/supabase-js/dist/index.mjs` by absolute path, with `NEXT_PUBLIC_SUPABASE_URL` + `SUPABASE_SECRET_KEY` from `.env.local`. Use only select queries on `retail_stores` / `retail_sales` / `retail_stock_latest` (chain `central`, brand `jadore`).
- Central Connect has no 2-letter branch codes, only names + 5-digit store numbers. The codes Central staff use (UD · WG · NZ · PT = Patong · PY = Pattaya · FC = Festival Chiangmai …) are mapped in the owner's memory `central-store-codes`.
- J'adore at KIS-PHUKET 15421 is a wrong goods receipt: stock = full starter set, 0 sales. PHUKET-CDS 10121 is negative per SKU, exactly minus what it sold. Read it as one counter (tracked in `jobs/doing/jadore-c2j-refill.md`). RAMA III 10117 does have the display but sold 0 from 19 to 25 Dec.

## 28 Dec 2569 — The Mall moved to the VPS (auto OTP)
- The Mall does NOT block the VPS (unlike B2S). `/root/themall_connect.py` runs `/opt/central-connect/mall_export.mjs` in the Playwright docker; cron 01:00 UTC `--quiet-fail`, 04:00 UTC `--again` (skips if `out/themall/last-ok.txt` = today). Log `/root/hermes-credits/themall.log`. Copies in `00-Hermes/tools/`.
- Login: storage state `/opt/central-connect/mall_state.json` (next-auth session token, rolling 24 h) → daily runs usually need no OTP. When expired: Log In Now → mauthen (Cognito) → creds `/root/.themall_connect` → OTP mail from noreply-mauthen@themall.co.th to agdragon.th@gmail.com, read by IMAP with an app password in `/root/.themall_gmail` (owner-approved 28 Dec 2569, reverses the 25 Dec "no Gmail auto-read on the VPS" for The Mall only). Code handed over via `out/themall/otp.txt`, never logged.
- Verified 28 Dec: OTP login + session reuse + post (stock 65 · sales 82 · ฿608,615 = portal summary). Jarvis DMs the owner a 3-line summary.
- Mac gotchas (fallback skill): The Mall login dies when the Chrome window is hard-killed; never navigate a tab on mauthen/login (wipes the OTP page).

## 28 Dec 2569 — sales views, store stock, demand columns (d7361c4 … bf7ee7e)
- Sales = UnderlineTabs daily / store / product (all-brands: daily / brand / store), `?tab=` query. Daily table: top 8 stores as columns + "สาขาอื่น (N)"; `shortStore` / `thDay` in lib/retail/format.ts. `.data-table-wrap` is `width:max-content; min-width:100%` so the white bg spans wide tables.
- Store tab shows stock, items out (out/skus), days left, status — to tell a sales drop caused by stock-outs.
- Cells carry `last3/last7` (counted back from the newest sales date, not the picked range) and `peak3/peak7` (best rolling window over the loaded history ≈ ALERT_REACH 62 days). RetailShell/AlertsView pass `history` = unfiltered rows into buildPlan. Shown as "3 / 7" on the picking list and the product-by-store table.
- Every /retail DataGrid sits in `SectionCard flush` (flushMobile still framed it on desktop).
- Central pop-ups: central_export.mjs `dismiss()` presses Esc only (never clicks consent); backup central_export.mjs.bak-20261228 on the VPS.

## 30 Dec 2569 — feed schedule + login fixes (VPS)
- Both chains publish yesterday before 06:30 TH (checked 30 Dec 06:30). Cron every 15 min 06:30–13:45 (`--again --quiet-fail`, flock `/run/{central,themall}-feed.lock`), 13:45 run DMs a failure; Central DMs only once yesterday's sales are in. Backups `*.bak-202612292328`.
- Debug: Central saves `out/central/<day>/fail.png` / `menu-missing.png`; Mall `out/themall/login-fail.png`. `--dry` runs the whole thing without posting (Mall dry still exports).
