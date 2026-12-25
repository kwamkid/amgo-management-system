-- Retail receipt lines (owner 26 Dec 2569): one row per product line of a customer bill, so /retail can show
-- bills, ฿ per bill and pieces per bill. Central: DS_Discount By Group (Ref Ticket = bill number), ~1 year kept.
-- Fed by POST /api/bot/retail-feed kind 'tickets' (Hermes VPS); a call replaces every line of the dates it covers.
-- Same access model as the other retail_* tables: RLS on, no policies, read with the service role after retailGuard.

create table if not exists public.retail_ticket_lines (
  id bigint generated always as identity primary key,
  chain text not null,
  sale_date date not null,
  store_no text not null,
  ticket text not null,            -- bill number; unique per store + day, not across stores
  brand text not null,
  brand_code text,
  sku text,
  barcode text,
  name text,
  sales_type text,                 -- e.g. Regular Sale
  qty numeric not null default 0,
  unit_price numeric,
  gross numeric not null default 0,
  discount numeric not null default 0,        -- Sum Discount Amount (all discount types)
  discount_share numeric not null default 0,  -- Sum Discount Share Amount (our part)
  tender numeric not null default 0,          -- Tender Amount (payment-type discounts)
  net numeric not null default 0,             -- Net Sales After Discount
  discounts jsonb                             -- per type: {the1, buyer, mkt, visitor, ontop, staff} → [amount, share]
);
create index if not exists retail_ticket_lines_brand_date on public.retail_ticket_lines (chain, brand, sale_date);
create index if not exists retail_ticket_lines_date on public.retail_ticket_lines (chain, sale_date);

alter table public.retail_ticket_lines enable row level security;
