// Ingest side of the retail feed (POST /api/bot/retail-feed, Hermes VPS) — owner 25 Dec 2569.
// Rows arrive as the chain exports them (brand code, store no, SKU); brand code → our slug here, so the
// mapping lives in one place (lib/constants/retailBrands.ts). Unknown brand codes are skipped and counted.
import type { SupabaseClient } from '@supabase/supabase-js'
import { retailBrandFromCode, type RetailChain } from '@/lib/constants/retailBrands'

const CHUNK = 500
const num = (v: unknown) => (typeof v === 'number' ? v : Number(String(v ?? '').replace(/,/g, '')) || 0)
const str = (v: unknown) => (v == null ? null : String(v).trim() || null)

async function upsertAll(sb: SupabaseClient, table: string, rows: Record<string, unknown>[], onConflict: string) {
  for (let i = 0; i < rows.length; i += CHUNK) {
    const { error } = await sb.from(table).upsert(rows.slice(i, i + CHUNK), { onConflict })
    if (error) throw new Error(`${table}: ${error.message}`)
  }
}

async function insertAll(sb: SupabaseClient, table: string, rows: Record<string, unknown>[]) {
  for (let i = 0; i < rows.length; i += CHUNK) {
    const { error } = await sb.from(table).insert(rows.slice(i, i + CHUNK))
    if (error) throw new Error(`${table}: ${error.message}`)
  }
}

/** every row of a query, past the 1,000-row API cap */
export async function selectAll<T>(build: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>) {
  const out: T[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await build(from, from + 999)
    if (error) throw new Error(error.message)
    out.push(...(data ?? []))
    if (!data || data.length < 1000) return out
  }
}

type Row = Record<string, unknown>

function mapBrand(chain: RetailChain, rows: Row[]) {
  const known: (Row & { brand: string })[] = []
  let skipped = 0
  for (const r of rows) {
    const brand = retailBrandFromCode(chain, String(r.brandCode ?? ''), r.sku == null ? undefined : String(r.sku))
    if (brand) known.push({ ...r, brand })
    else skipped++
  }
  return { known, skipped }
}

async function saveMasters(sb: SupabaseClient, chain: RetailChain, rows: (Row & { brand: string })[]) {
  const now = new Date().toISOString()
  const stores = new Map<string, Row>()
  const products = new Map<string, Row>()
  for (const r of rows) {
    const no = str(r.storeNo)
    if (no && str(r.storeName)) stores.set(no, { chain, store_no: no, name: str(r.storeName), updated_at: now })
    const sku = str(r.sku)
    if (sku) {
      const prev = products.get(sku) ?? {}
      products.set(sku, {
        chain, sku, brand: r.brand, brand_code: str(r.brandCode)?.split('-')[0] ?? null,
        name: str(r.name) ?? prev.name ?? null, barcode: str(r.barcode) ?? prev.barcode ?? null,
        model: str(r.model) ?? prev.model ?? null, color: str(r.color) ?? prev.color ?? null,
        size: str(r.size) ?? prev.size ?? null, price: r.price != null && r.price !== '' ? num(r.price) : prev.price ?? null,
        updated_at: now,
      })
    }
  }
  await upsertAll(sb, 'retail_stores', [...stores.values()], 'chain,store_no')
  await upsertAll(sb, 'retail_products', [...products.values()], 'chain,sku')
}

/** stock: part 0 clears the chain's latest stock; the last part rebuilds that day's per-store totals */
export async function ingestStock(sb: SupabaseClient, chain: RetailChain, date: string, rows: Row[], part: number, last: boolean) {
  const { known, skipped } = mapBrand(chain, rows)
  if (part === 0) {
    const { error } = await sb.from('retail_stock_latest').delete().eq('chain', chain)
    if (error) throw new Error(error.message)
  }
  await saveMasters(sb, chain, known)
  const agg = new Map<string, Row>()
  for (const r of known) {
    const k = `${r.storeNo}|${r.sku}`
    const prev = agg.get(k)
    agg.set(k, { chain, snapshot_date: date, brand: r.brand, store_no: str(r.storeNo), sku: str(r.sku), qty: num(r.qty) + (prev ? num(prev.qty) : 0) })
  }
  await upsertAll(sb, 'retail_stock_latest', [...agg.values()], 'chain,store_no,sku')
  if (last) {
    const all = await selectAll<{ brand: string; store_no: string; qty: number }>((f, t) =>
      sb.from('retail_stock_latest').select('brand, store_no, qty').eq('chain', chain).range(f, t))
    const tot = new Map<string, Row>()
    for (const r of all) {
      const k = `${r.brand}|${r.store_no}`
      const t = (tot.get(k) ?? { chain, snapshot_date: date, brand: r.brand, store_no: r.store_no, qty: 0, qty_raw: 0 }) as { qty: number; qty_raw: number }
      t.qty += Math.max(0, Number(r.qty))
      t.qty_raw += Number(r.qty)
      tot.set(k, t as unknown as Row)
    }
    await upsertAll(sb, 'retail_stock_daily', [...tot.values()], 'chain,snapshot_date,brand,store_no')
    await sb.from('retail_feed_runs').insert({ chain, kind: 'stock', ok: true, rows: all.length, note: date })
  }
  return { saved: agg.size, skipped }
}

/** sales: upsert by (date, store, sku) — rows with the same key in one call are summed */
export async function ingestSales(sb: SupabaseClient, chain: RetailChain, rows: Row[], last: boolean) {
  const { known, skipped } = mapBrand(chain, rows)
  await saveMasters(sb, chain, known)
  const agg = new Map<string, { chain: string; sale_date: string; brand: string; store_no: string; sku: string; qty: number; gross: number; discount: number }>()
  for (const r of known) {
    const date = String(r.date ?? '').slice(0, 10)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue
    const k = `${date}|${r.storeNo}|${r.sku}`
    const a = agg.get(k) ?? { chain, sale_date: date, brand: r.brand, store_no: String(r.storeNo), sku: String(r.sku), qty: 0, gross: 0, discount: 0 }
    a.qty += num(r.qty)
    a.gross += num(r.gross)
    a.discount += num(r.discount)
    agg.set(k, a)
  }
  await upsertAll(sb, 'retail_sales', [...agg.values()], 'chain,sale_date,store_no,sku')
  if (last) await sb.from('retail_feed_runs').insert({ chain, kind: 'sales', ok: true, rows: agg.size })
  return { saved: agg.size, skipped }
}

/** billing: part 0 clears that period, then rows are inserted as they come */
export async function ingestBilling(sb: SupabaseClient, chain: RetailChain, from: string, to: string, rows: Row[], part: number, last: boolean) {
  const { known, skipped } = mapBrand(chain, rows)
  if (part === 0) {
    const { error } = await sb.from('retail_billing').delete().eq('chain', chain).eq('period_from', from)
    if (error) throw new Error(error.message)
  }
  const out = known.map((r) => ({
    chain, period_from: from, period_to: to, brand: r.brand, brand_code: str(r.brandCode)?.split('-')[0] ?? null,
    store_no: str(r.storeNo), store_name: str(r.storeName), upc: str(r.upc), product_name: str(r.name), reference: str(r.reference),
    gp_regular_pct: num(r.gpRegularPct), gp_special_pct: num(r.gpSpecialPct), qty: num(r.qty), gross: num(r.gross),
    disc_promotion: num(r.discPromotion), disc_vip: num(r.discVip), disc_coupon: num(r.discCoupon), gp_amount: num(r.gpAmount),
    share_disc: num(r.shareDisc), net_payment: num(r.netPayment), trade_disc: num(r.tradeDisc),
  }))
  await insertAll(sb, 'retail_billing', out)
  if (last) await sb.from('retail_feed_runs').insert({ chain, kind: 'billing', ok: true, rows: out.length, note: `${from}..${to}` })
  return { saved: out.length, skipped }
}

/** receipt lines: part 0 clears every line from `from` to `to` (the dates the export covers), then rows are inserted */
export async function ingestTickets(sb: SupabaseClient, chain: RetailChain, from: string, to: string, rows: Row[], part: number, last: boolean) {
  const { known, skipped } = mapBrand(chain, rows)
  if (part === 0) {
    const { error } = await sb.from('retail_ticket_lines').delete().eq('chain', chain).gte('sale_date', from).lte('sale_date', to)
    if (error) throw new Error(error.message)
  }
  const out = known
    .filter((r) => /^\d{4}-\d{2}-\d{2}/.test(String(r.date ?? '')) && str(r.ticket) && str(r.storeNo))
    .map((r) => ({
      chain, sale_date: String(r.date).slice(0, 10), store_no: String(r.storeNo).trim(), ticket: String(r.ticket).trim(),
      brand: r.brand, brand_code: str(r.brandCode)?.split('-')[0] ?? null, sku: str(r.sku), barcode: str(r.barcode), name: str(r.name),
      sales_type: str(r.salesType), qty: num(r.qty), unit_price: r.unitPrice != null && r.unitPrice !== '' ? num(r.unitPrice) : null,
      gross: num(r.gross), discount: num(r.discount), discount_share: num(r.discountShare), tender: num(r.tender), net: num(r.net),
      discounts: r.discounts && typeof r.discounts === 'object' ? r.discounts : null,
    }))
  await insertAll(sb, 'retail_ticket_lines', out)
  if (last) await sb.from('retail_feed_runs').insert({ chain, kind: 'tickets', ok: true, rows: out.length, note: `${from}..${to}` })
  return { saved: out.length, skipped }
}
