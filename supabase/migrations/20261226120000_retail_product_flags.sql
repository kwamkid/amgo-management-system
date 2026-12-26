-- /retail "เลิกนำเข้าแล้ว" tick (owner 26 Dec 2569): a product we no longer import gets no refill warning.
-- One row per brand + item: item_key = 'b:' + barcode without leading zeros (same product in every chain),
-- else 's:' + the chain's sku (The Mall article groups carry no product barcode). Un-tick = delete the row.
create table if not exists public.retail_product_flags (
  brand text not null,
  item_key text not null,
  discontinued boolean not null default true,
  updated_by uuid,
  updated_at timestamptz not null default now(),
  primary key (brand, item_key)
);

-- RLS on, no policies: read/written only by the server (service role) after retailGuard
alter table public.retail_product_flags enable row level security;
