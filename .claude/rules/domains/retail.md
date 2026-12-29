---
paths:
  - "app/(admin)/retail/**"
  - "app/api/retail/**"
  - "app/api/bot/retail-feed/**"
  - "lib/retail/**"
  - "lib/services/retail/**"
  - "lib/constants/retailBrands.ts"
---
# Retail feed (/retail: Central · The Mall · B2S) — full reference project/knowledge/retail-feed.md
- Data comes only from feeders → POST /api/bot/retail-feed (Central = Hermes VPS cron /root/central_connect.py; The Mall = Hermes VPS cron /root/themall_connect.py, auto OTP from Gmail IMAP; Mac skill /agd-department-pull-report = manual fallback). Both run every 15 min 06:30–13:45 TH under flock, skip once the day is done; only the 13:45 run DMs a failure (owner 30 Dec 2569: data must be in by morning — both chains publish yesterday before 06:30). Central marks the day done only when yesterday's sales are in. Fixed 30 Dec: Central login wait matched b2clogin's redirect_uri (wait on hostname), Mall silent SSO (no OTP page) after Log In Now; Central retries an export once after 60 s. Sources + copies: 00-Hermes/tools/. New chain = 1 RETAIL_CHAINS row + exporter + same API.
- Refill logic lives only in lib/retail/plan.ts buildPlan; status `check` (stock < 0 in the chain's books) never gets a refill number, `stop` (ticked เลิกนำเข้า, retail_product_flags key = barcode else chain sku) never refills.
- Cost/profit/PC (srpCostPct, pcShare) are sent by the server to admins only; never to brands. Profit = net/1.07 − gross × costPct − PC share.
- Ranges end at the chain's newest sales date (latestSale); chains publish yesterday's sales in the morning.
- The Mall barcodes are GROUP barcodes (one article per brand × price step NORMAL/10/15/20/30, e.g. J'adore 205001044236 for every item) — no per-product sales/stock; known articles = lib/constants/retailArticles.json (feed maps sku first; add new ones there) · barcode book 01-AGD/20-accounts/store-barcodes.xlsx = `node scripts/retail-barcodes.mjs`. Central = real product barcodes.
- /retail = sidebar set ห้างสรรพสินค้า (alerts · sales · stock · refill · gp · barcodes), one shell app/(admin)/retail/layout.tsx → RetailShell; view = path, chain/brand/focus = query (sticky across menu clicks). Alerts = lib/retail/alerts.ts (6 kinds; "out" only if that store sold it within deadDays; brands newer than deadDays get no dead kinds); morning push = cron 'retail-alerts' 08:00 → queue 'retail.alerts' per chain → admins + srp_brand_access managers.
