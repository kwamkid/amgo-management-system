// Read side of the retail feed for /retail (owner 25 Dec 2569).
// Access: admin = every brand + GP · manager = every brand, no GP · brand manager (srp_brand_access) = own brands + their GP.
// Tables have RLS with no policies → read with the service role after this check.
import { NextResponse } from 'next/server'
import { unstable_cache } from 'next/cache'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createServerSupabase, verifiedUser } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { BRANDS, brandLabel } from '@/lib/constants/brands'
import { aooMcp } from '@/lib/aoo/mcp'
import { calculateProduct, type SrpBrand, type SrpProduct } from '@/lib/services/srp/calculator'
import { RETAIL_CHAINS, RETAIL_PC, RETAIL_SRP_NAME, type RetailChain } from '@/lib/constants/retailBrands'
import { selectAll } from './retailFeed'

export interface RetailAccess {
  brands: string[]
  gpBrands: string[]
  /** estimated profit (cost data) — admin only, owner 25 Dec 2569 */
  profit: boolean
}

const ALL = BRANDS.map((b) => b.slug).filter((s) => RETAIL_SRP_NAME[s])

export async function retailGuard(): Promise<RetailAccess | NextResponse> {
  const sb = await createServerSupabase()
  const user = await verifiedUser(sb)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { data: mine } = await sb.rpc('import_my_brands')
  const own = ALL.filter((s) => ((mine as string[] | null) ?? []).includes(RETAIL_SRP_NAME[s]))
  if (user.role === 'admin') return { brands: ALL, gpBrands: ALL, profit: true }
  if (user.role === 'manager') return { brands: ALL, gpBrands: own, profit: false }
  if (own.length) return { brands: own, gpBrands: own, profit: false }
  return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
}

const db = () => createAdminClient() as unknown as SupabaseClient

export interface RetailBrandData {
  brand: string
  stockDate: string | null
  stores: { store_no: string; name: string }[]
  /** image = aoo product photo matched by barcode · price falls back to the aoo retail price */
  products: { sku: string; name: string | null; barcode: string | null; model: string | null; color: string | null; size: string | null; price: number | null; image: string | null }[]
  stock: { store_no: string; sku: string; qty: number }[]
  stockDaily: { snapshot_date: string; store_no: string; qty: number; qty_raw: number }[]
  sales: { sale_date: string; store_no: string; sku: string; qty: number; gross: number; discount: number }[]
  /** client-side only: every loaded sales row before the picked-range filter (demand columns: last/peak 3·7 days) */
  history?: RetailBrandData['sales']
  /** receipt lines (bill = sale_date + store_no + ticket) — empty when the chain sends none (Central only, ~1 year back) */
  tickets: { sale_date: string; store_no: string; ticket: string; sku: string | null; qty: number; gross: number; discount: number }[]
  billing: Record<string, unknown>[] | null
  /** newest sales date per chain (any brand) — chain tabs say "ถึง <date>", the picker stops there */
  latestSale: Partial<Record<RetailChain, string>>
  lastRuns: { kind: string; ran_at: string; ok: boolean; note: string | null }[]
  /** admin only: brand average landed cost ÷ selling price from the SRP calculator (null = hidden / no data) */
  cost: { pct: number; products: number } | null
  /** admin only: this brand's part of our PC cost per billing period (period_from → ฿), null = no PC for the brand */
  pc: { byPeriod: Record<string, number>; monthly: number; brands: string[] } | null
  /** retail_product_flags.item_key of products ticked เลิกนำเข้า (lib/retail/plan.ts flagKey) — no refill for them */
  stopped: string[]
  /** alert ticks ("ส่งของแล้ว") of the last 7 days — lib/retail/alerts.ts decides if each still applies */
  acks: AlertAck[]
}

export interface AlertAck { store_no: string; sku: string; kind: string; qty: number; acked_name: string | null; acked_at: string }

// aoo product photo + retail price by barcode (owner 25 Dec 2569: product lists show the picture).
// One aoo MCP stock call per brand (~0.5 s), kept 6 h per server instance; aoo down = no pictures, page still works.
type AooInfo = { image: string | null; price: number | null }
const aooCache = new Map<string, { at: number; map: Map<string, AooInfo> }>()
const normBar = (b: string | null | undefined) => (b ?? '').trim().replace(/^0+/, '')
async function aooInfo(brand: string): Promise<Map<string, AooInfo>> {
  const hit = aooCache.get(brand)
  if (hit && Date.now() - hit.at < 6 * 3600e3) return hit.map
  const map = new Map<string, AooInfo>()
  try {
    const rows = await aooMcp<{ barcode: string | null; sku: string | null; price: number | null; image_url?: string | null }[]>('stock', {
      brands: [brandLabel(brand)], include_zero: true, include_images: true, limit: 2000,
    })
    for (const r of rows) {
      const info = { image: r.image_url ?? null, price: r.price ? Number(r.price) : null }
      for (const k of [normBar(r.barcode), normBar(r.sku)]) if (k && !map.get(k)?.image) map.set(k, info)
    }
    aooCache.set(brand, { at: Date.now(), map })
  } catch {
    /* aoo unreachable → no pictures this time, retry next request */
  }
  return map
}

// Average cost share of a brand = Σ landed cost ÷ Σ selling price over its active SRP products, using the SRP calculator's
// own formula (calculateProduct). SRP products carry no barcode yet, so this is a brand average, not per item.
async function srpCostPct(sb: SupabaseClient, brand: string): Promise<RetailBrandData['cost']> {
  const name = RETAIL_SRP_NAME[brand]
  const { data: brands } = await sb.from('srp_brands').select('*')
  const b = (brands ?? []).find((x: { name: string }) => x.name.toLowerCase() === name)
  if (!b) return null
  const { data: rows } = await sb.from('srp_products').select('*').eq('brand_id', b.id).eq('is_active', true).limit(5000)
  const sb2: SrpBrand = {
    id: b.id, name: b.name, logoUrl: b.logo_url, usdToThb: Number(b.usd_to_thb), eurToThb: Number(b.eur_to_thb), sgdToThb: Number(b.sgd_to_thb),
    vat: Number(b.vat), defaultMultiplier: Number(b.default_multiplier), platformMarkupPct: Number(b.platform_markup_pct), isActive: b.is_active,
  }
  let cost = 0, price = 0, count = 0
  for (const r of rows ?? []) {
    const p = calculateProduct({
      id: r.id, brandId: r.brand_id, name: r.name, category: r.category, sku: r.sku, imageUrl: r.image_url,
      fobUsd: Number(r.fob_usd), fobEur: Number(r.fob_eur), freightDo: Number(r.freight_do), importTaxPct: Number(r.import_tax_pct),
      shippingCost: Number(r.shipping_cost), srpUsd: Number(r.srp_usd), srpEur: Number(r.srp_eur), srpSgd: Number(r.srp_sgd),
      multiplier: Number(r.multiplier), ourPriceThb: Number(r.our_price_thb), platformPriceThb: Number(r.platform_price_thb),
      platformMarkupPct: Number(r.platform_markup_pct), notes: r.notes, sortOrder: r.sort_order, isActive: r.is_active,
      lastEditedBy: r.last_edited_by, lastEditedAt: r.last_edited_at,
    } as SrpProduct, sb2)
    if (p.totalImportCost > 0 && p.effectivePrice > 0) { cost += p.totalImportCost; price += p.effectivePrice; count++ }
  }
  return price > 0 ? { pct: cost / price, products: count } : null
}

// PC cost of one brand per half-month billing period: monthly ÷ 2 × brand gross ÷ group gross (same period).
async function pcShare(sb: SupabaseClient, chain: RetailChain, brand: string): Promise<RetailBrandData['pc']> {
  const g = RETAIL_PC.find((x) => x.chain === chain && x.brands.includes(brand))
  if (!g) return null
  const rows = await selectAll<{ period_from: string; brand: string; gross: number }>((f, t) =>
    sb.from('retail_billing').select('period_from, brand, gross').eq('chain', chain).in('brand', g.brands).gte('period_from', g.since).range(f, t))
  const group = new Map<string, number>(), own = new Map<string, number>()
  for (const r of rows) {
    group.set(r.period_from, (group.get(r.period_from) ?? 0) + Number(r.gross))
    if (r.brand === brand) own.set(r.period_from, (own.get(r.period_from) ?? 0) + Number(r.gross))
  }
  const byPeriod: Record<string, number> = {}
  for (const [p, tot] of group) if (tot > 0) byPeriod[p] = (g.monthly / 2) * ((own.get(p) ?? 0) / tot)
  return { byPeriod, monthly: g.monthly, brands: g.brands }
}

/** cache tag of one chain's /retail data — the feed (POST /api/bot/retail-feed) clears it after each ingest */
export const retailTag = (chain: RetailChain) => `retail:${chain}`

/** one brand for /retail: the feed data is cached on the server per chain|brand|from|access (chains publish once a day,
 *  owner 26 Dec 2569 "ไม่ต้อง real time") and cleared by the feed; ticks (เลิกนำเข้า · ส่งของแล้ว) are read live. */
export async function loadRetailBrand(chain: RetailChain, brand: string, from: string, seeGp: boolean, seeProfit = false): Promise<RetailBrandData> {
  const sb = db()
  const cached = unstable_cache(loadFeedData, ['retail-brand-v1'], { tags: [retailTag(chain)], revalidate: 6 * 3600 })
  const [feed, flags, acks] = await Promise.all([
    cached(chain, brand, from, seeGp, seeProfit),
    // table may not exist before its migration runs → nothing ticked
    selectAll<{ item_key: string }>((f, t) => sb.from('retail_product_flags').select('item_key').eq('brand', brand).eq('discontinued', true).range(f, t))
      .catch(() => [] as { item_key: string }[]),
    selectAll<AlertAck>((f, t) => sb.from('retail_alert_acks').select('store_no, sku, kind, qty, acked_name, acked_at').eq('chain', chain).eq('brand', brand)
      .gte('acked_at', new Date(Date.now() - 7 * 864e5).toISOString()).range(f, t))
      .catch(() => [] as AlertAck[]),
  ])
  return { ...feed, stopped: flags.map((r) => r.item_key), acks: acks.map((a) => ({ ...a, qty: Number(a.qty) })) }
}

async function loadFeedData(chain: RetailChain, brand: string, from: string, seeGp: boolean, seeProfit: boolean): Promise<Omit<RetailBrandData, 'stopped' | 'acks'>> {
  const sb = db()
  const [pc, cost, aoo, stores, products, stock, stockDaily, sales, billing, runs, tickets, latest] = await Promise.all([
    seeProfit && seeGp ? pcShare(sb, chain, brand) : Promise.resolve(null),
    seeProfit && seeGp ? srpCostPct(sb, brand) : Promise.resolve(null),
    aooInfo(brand),
    selectAll<{ store_no: string; name: string }>((f, t) => sb.from('retail_stores').select('store_no, name').eq('chain', chain).range(f, t)),
    selectAll<Omit<RetailBrandData['products'][number], 'image'>>((f, t) =>
      sb.from('retail_products').select('sku, name, barcode, model, color, size, price').eq('chain', chain).eq('brand', brand).range(f, t)),
    selectAll<{ store_no: string; sku: string; qty: number; snapshot_date: string }>((f, t) =>
      sb.from('retail_stock_latest').select('store_no, sku, qty, snapshot_date').eq('chain', chain).eq('brand', brand).range(f, t)),
    selectAll<RetailBrandData['stockDaily'][number]>((f, t) =>
      sb.from('retail_stock_daily').select('snapshot_date, store_no, qty, qty_raw').eq('chain', chain).eq('brand', brand).gte('snapshot_date', from).order('snapshot_date').range(f, t)),
    selectAll<RetailBrandData['sales'][number]>((f, t) =>
      sb.from('retail_sales').select('sale_date, store_no, sku, qty, gross, discount').eq('chain', chain).eq('brand', brand).gte('sale_date', from).order('sale_date').range(f, t)),
    seeGp
      ? selectAll<Record<string, unknown>>((f, t) =>
          sb.from('retail_billing').select('period_from, period_to, store_no, store_name, upc, product_name, gp_regular_pct, gp_special_pct, qty, gross, disc_promotion, disc_vip, disc_coupon, gp_amount, share_disc, net_payment, trade_disc')
            .eq('chain', chain).eq('brand', brand).order('period_from').range(f, t))
      : Promise.resolve(null),
    sb.from('retail_feed_runs').select('kind, ran_at, ok, note').eq('chain', chain).order('ran_at', { ascending: false }).limit(6),
    // table may not exist yet / no lines for this chain → no bill numbers, the rest of the page still works
    selectAll<RetailBrandData['tickets'][number]>((f, t) =>
      sb.from('retail_ticket_lines').select('sale_date, store_no, ticket, sku, qty, gross, discount').eq('chain', chain).eq('brand', brand).gte('sale_date', from).order('sale_date').range(f, t))
      .catch(() => [] as RetailBrandData['tickets']),
    Promise.all(RETAIL_CHAINS.filter((c) => c.live).map(async (c) => {
      const { data } = await sb.from('retail_sales').select('sale_date').eq('chain', c.key).order('sale_date', { ascending: false }).limit(1)
      return [c.key, (data?.[0] as { sale_date: string } | undefined)?.sale_date] as const
    })),
  ])
  const num = <T extends Record<string, unknown>>(rows: T[], keys: (keyof T)[]) =>
    rows.map((r) => { const o = { ...r }; for (const k of keys) (o as Record<string, unknown>)[k as string] = Number(r[k] ?? 0); return o })
  return {
    brand,
    stockDate: stock[0]?.snapshot_date ?? null,
    stores,
    products: num(products, ['price']).map((p) => {
      const a = aoo.get(normBar(p.barcode)) ?? aoo.get(normBar(p.model)) ?? aoo.get(normBar(p.sku))
      return { ...p, price: p.price || a?.price || null, image: a?.image ?? null }
    }),
    stock: num(stock, ['qty']).map(({ store_no, sku, qty }) => ({ store_no, sku, qty })),
    stockDaily: num(stockDaily, ['qty', 'qty_raw']),
    sales: num(sales, ['qty', 'gross', 'discount']),
    tickets: num(tickets, ['qty', 'gross', 'discount']),
    billing: billing ? billing.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v) && !/_no$|upc/.test(k) ? Number(v) : v]))) : null,
    lastRuns: (runs.data ?? []) as RetailBrandData['lastRuns'],
    latestSale: Object.fromEntries(latest.filter(([, d]) => d)),
    cost,
    pc,
  }
}
