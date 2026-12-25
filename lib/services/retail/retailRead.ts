// Read side of the retail feed for /retail (owner 25 Dec 2569).
// Access: admin = every brand + GP · manager = every brand, no GP · brand manager (srp_brand_access) = own brands + their GP.
// Tables have RLS with no policies → read with the service role after this check.
import { NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createServerSupabase, verifiedUser } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { BRANDS, brandLabel } from '@/lib/constants/brands'
import { aooMcp } from '@/lib/aoo/mcp'
import { RETAIL_SRP_NAME, type RetailChain } from '@/lib/constants/retailBrands'
import { selectAll } from './retailFeed'

export interface RetailAccess {
  brands: string[]
  gpBrands: string[]
}

const ALL = BRANDS.map((b) => b.slug).filter((s) => RETAIL_SRP_NAME[s])

export async function retailGuard(): Promise<RetailAccess | NextResponse> {
  const sb = await createServerSupabase()
  const user = await verifiedUser(sb)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { data: mine } = await sb.rpc('import_my_brands')
  const own = ALL.filter((s) => ((mine as string[] | null) ?? []).includes(RETAIL_SRP_NAME[s]))
  if (user.role === 'admin') return { brands: ALL, gpBrands: ALL }
  if (user.role === 'manager') return { brands: ALL, gpBrands: own }
  if (own.length) return { brands: own, gpBrands: own }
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
  billing: Record<string, unknown>[] | null
  lastRuns: { kind: string; ran_at: string; ok: boolean; note: string | null }[]
}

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

export async function loadRetailBrand(chain: RetailChain, brand: string, from: string, seeGp: boolean): Promise<RetailBrandData> {
  const sb = db()
  const [aoo, stores, products, stock, stockDaily, sales, billing, runs] = await Promise.all([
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
    billing: billing ? billing.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v) && !/_no$|upc/.test(k) ? Number(v) : v]))) : null,
    lastRuns: (runs.data ?? []) as RetailBrandData['lastRuns'],
  }
}
