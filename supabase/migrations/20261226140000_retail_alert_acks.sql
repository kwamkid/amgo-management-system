-- /retail alerts "ส่งของแล้ว / แจ้งห้างแล้ว / รับทราบ" (owner 26 Dec 2569): one row per chain + brand + store + product.
-- The row hides that alert while the store's stock is still `qty` (goods not arrived yet) and for at most 7 days;
-- once the stock changes or 7 days pass the alert is judged again (lib/retail/alerts.ts). Un-tick = delete the row.
create table if not exists public.retail_alert_acks (
  chain text not null,
  brand text not null,
  store_no text not null,
  sku text not null,
  kind text not null,
  qty numeric not null,
  acked_by uuid,
  acked_name text,
  acked_at timestamptz not null default now(),
  primary key (chain, brand, store_no, sku)
);

-- RLS on, no policies: read/written only by the server (service role) after retailGuard
alter table public.retail_alert_acks enable row level security;
