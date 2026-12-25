-- Retail chain feed (owner 25 Dec 2569): daily stock + sales and half-month GP billing of our brands
-- at department-store chains (central now; themall, b2s later). Written by the Hermes VPS through
-- POST /api/bot/retail-feed (Jarvis superadmin key); read by /retail through /api/retail (server, service role).
-- RLS on with no policies = only the service role reads/writes; the API checks role + brand access.

create table if not exists public.retail_stores (
  chain text not null,
  store_no text not null,
  name text not null,
  updated_at timestamptz not null default now(),
  primary key (chain, store_no)
);

create table if not exists public.retail_products (
  chain text not null,
  sku text not null,
  brand text not null,            -- our brand slug (lib/constants/retailBrands.ts)
  brand_code text,                -- chain's brand code, e.g. 21541
  name text,
  barcode text,
  model text,
  color text,
  size text,
  price numeric,
  updated_at timestamptz not null default now(),
  primary key (chain, sku)
);
create index if not exists retail_products_brand on public.retail_products (chain, brand);

-- latest stock only (replaced every run) — history lives in retail_stock_daily
create table if not exists public.retail_stock_latest (
  chain text not null,
  snapshot_date date not null,
  brand text not null,
  store_no text not null,
  sku text not null,
  qty numeric not null,
  primary key (chain, store_no, sku)
);
create index if not exists retail_stock_latest_brand on public.retail_stock_latest (chain, brand);

create table if not exists public.retail_stock_daily (
  chain text not null,
  snapshot_date date not null,
  brand text not null,
  store_no text not null,
  qty numeric not null,           -- sum of positive SKU qty (what can be sold)
  qty_raw numeric not null,       -- chain's own total (negatives included)
  primary key (chain, snapshot_date, brand, store_no)
);

create table if not exists public.retail_sales (
  chain text not null,
  sale_date date not null,
  brand text not null,
  store_no text not null,
  sku text not null,
  qty numeric not null default 0,
  gross numeric not null default 0,
  discount numeric not null default 0,
  primary key (chain, sale_date, store_no, sku)
);
create index if not exists retail_sales_brand_date on public.retail_sales (chain, brand, sale_date);

-- GP / deductions per billing period (Central: half-month "Monthly Sales Consignment Detail")
create table if not exists public.retail_billing (
  id bigint generated always as identity primary key,
  chain text not null,
  period_from date not null,
  period_to date not null,
  brand text not null,
  brand_code text,
  store_no text,
  store_name text,
  upc text,
  product_name text,
  reference text,
  gp_regular_pct numeric,
  gp_special_pct numeric,
  qty numeric,
  gross numeric,                  -- gross sales − customer returns
  disc_promotion numeric,
  disc_vip numeric,
  disc_coupon numeric,
  gp_amount numeric,
  share_disc numeric,
  net_payment numeric,
  trade_disc numeric
);
create index if not exists retail_billing_period on public.retail_billing (chain, brand, period_from);

create table if not exists public.retail_feed_runs (
  id bigint generated always as identity primary key,
  chain text not null,
  kind text not null,             -- stock | sales | billing
  ran_at timestamptz not null default now(),
  ok boolean not null,
  rows integer,
  note text
);
create index if not exists retail_feed_runs_chain on public.retail_feed_runs (chain, ran_at desc);

alter table public.retail_stores enable row level security;
alter table public.retail_products enable row level security;
alter table public.retail_stock_latest enable row level security;
alter table public.retail_stock_daily enable row level security;
alter table public.retail_sales enable row level security;
alter table public.retail_billing enable row level security;
alter table public.retail_feed_runs enable row level security;
