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
- Data comes only from feeders → POST /api/bot/retail-feed (Central = Hermes VPS cron /root/central_connect.py; The Mall = owner's Mac skill /agd-department-pull-report). New chain = 1 RETAIL_CHAINS row + exporter + same API.
- Refill logic lives only in lib/retail/plan.ts buildPlan; status `check` (stock < 0 in the chain's books) never gets a refill number, `stop` (ticked เลิกนำเข้า, retail_product_flags key = barcode else chain sku) never refills.
- Cost/profit/PC (srpCostPct, pcShare) are sent by the server to admins only; never to brands. Profit = net/1.07 − gross × costPct − PC share.
- Ranges end at the chain's newest sales date (latestSale); chains publish yesterday's sales in the morning.
