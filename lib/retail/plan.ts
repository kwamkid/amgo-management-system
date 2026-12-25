// Refill plan for one brand at one chain (owner 25 Dec 2569) — ported from the local J'adore monitor (report.js).
// stockEff = sum of positive SKU qty per store · store total below 0 = "check receiving first" (never "refill now");
// a few negative SKUs in a healthy store are only counted (negSkus) — big ranges (GB, Stokke) always have some
// avg/day = sold ÷ days in range · days left = stockEff ÷ avg · refill N = ceil(avg×N − stockEff), ≥ 0
// status: check (negative) · none (no sales) · urgent (< 3 days) · refill (> 0) · ok
import type { RetailBrandData } from '@/lib/services/retail/retailRead'

export type PlanStatus = 'urgent' | 'refill' | 'check' | 'ok' | 'none'

export const PLAN_STATUS: Record<PlanStatus, { label: string; tone: 'danger' | 'warning' | 'grape' | 'success' | 'neutral'; rank: number }> = {
  urgent: { label: 'เติมด่วน', tone: 'danger', rank: 0 },
  refill: { label: 'ควรเติม', tone: 'warning', rank: 1 },
  check: { label: 'เช็กการรับของ', tone: 'grape', rank: 2 },
  ok: { label: 'พอขาย', tone: 'success', rank: 3 },
  none: { label: 'ยังไม่มีขาย', tone: 'neutral', rank: 4 },
}

export interface StorePlan {
  store_no: string
  name: string
  sold: number
  net: number
  avg: number
  stock: number
  stockRaw: number
  daysLeft: number
  refill: number
  skus: number
  out: number
  /** SKUs below 0 (sold more than the chain's books show received) */
  negSkus: number
  status: PlanStatus
}

export interface ProductRow {
  sku: string
  name: string
  barcode: string | null
  price: number | null
  sold: number
  net: number
  stock: number
  stores: number
  out: number
}

export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5) + 1

export interface Filters {
  store: string | null
  q: string
}

export function matchProduct(p: { sku: string; name: string | null; barcode: string | null }, q: string) {
  if (!q) return true
  const s = q.trim().toLowerCase()
  return p.sku.toLowerCase().includes(s) || (p.name ?? '').toLowerCase().includes(s) || (p.barcode ?? '').includes(s)
}

export function buildPlan(d: RetailBrandData, from: string, to: string, n: number, f: Filters) {
  const prod = new Map(d.products.map((p) => [p.sku, p]))
  const okSku = (sku: string) => {
    const p = prod.get(sku)
    return matchProduct({ sku, name: p?.name ?? null, barcode: p?.barcode ?? null }, f.q)
  }
  const okStore = (no: string) => !f.store || f.store === no
  const sales = d.sales.filter((r) => okStore(r.store_no) && okSku(r.sku))
  const stock = d.stock.filter((r) => okStore(r.store_no) && okSku(r.sku))
  const dates = [...new Set(d.sales.map((r) => r.sale_date))].sort()
  const last = dates[dates.length - 1] ?? to
  const first = dates[0] && dates[0] > from ? dates[0] : from
  const nDays = Math.max(1, daysBetween(first, last))

  const storeName = new Map(d.stores.map((s) => [s.store_no, s.name]))
  const stores = new Map<string, StorePlan>()
  const getStore = (no: string) => {
    let s = stores.get(no)
    if (!s) {
      s = { store_no: no, name: storeName.get(no) ?? no, sold: 0, net: 0, avg: 0, stock: 0, stockRaw: 0, daysLeft: Infinity, refill: 0, skus: 0, out: 0, negSkus: 0, status: 'none' }
      stores.set(no, s)
    }
    return s
  }
  for (const r of stock) {
    const s = getStore(r.store_no)
    s.stockRaw += r.qty
    if (r.qty > 0) s.stock += r.qty
    if (r.qty < 0) s.negSkus++
    s.skus++
    if (r.qty <= 0) s.out++
  }
  for (const r of sales) {
    const s = getStore(r.store_no)
    s.sold += r.qty
    s.net += r.gross - r.discount
  }
  for (const s of stores.values()) {
    s.avg = s.sold / nDays
    s.daysLeft = s.avg > 0 ? s.stock / s.avg : Infinity
    s.refill = Math.max(0, Math.ceil(s.avg * n - s.stock))
    s.status = s.stockRaw < 0 ? 'check' : s.sold === 0 ? 'none' : s.daysLeft < 3 ? 'urgent' : s.refill > 0 ? 'refill' : 'ok'
  }

  const products = new Map<string, ProductRow>()
  const getProd = (sku: string) => {
    let p = products.get(sku)
    if (!p) {
      const m = prod.get(sku)
      p = { sku, name: m?.name ?? sku, barcode: m?.barcode ?? null, price: m?.price ?? null, sold: 0, net: 0, stock: 0, stores: 0, out: 0 }
      products.set(sku, p)
    }
    return p
  }
  for (const r of stock) {
    const p = getProd(r.sku)
    p.stock += Math.max(0, r.qty)
    p.stores++
    if (r.qty <= 0) p.out++
  }
  for (const r of sales) {
    const p = getProd(r.sku)
    p.sold += r.qty
    p.net += r.gross - r.discount
  }

  const byDay = new Map<string, { qty: number; net: number }>()
  for (const r of sales) {
    const x = byDay.get(r.sale_date) ?? { qty: 0, net: 0 }
    x.qty += r.qty
    x.net += r.gross - r.discount
    byDay.set(r.sale_date, x)
  }
  const daily: { date: string; qty: number; net: number }[] = []
  for (let t = Date.parse(first); t <= Date.parse(last); t += 864e5) {
    const iso = new Date(t).toISOString().slice(0, 10)
    daily.push({ date: iso, ...(byDay.get(iso) ?? { qty: 0, net: 0 }) })
  }

  const storeRows = [...stores.values()].sort((a, b) => b.sold - a.sold || PLAN_STATUS[a.status].rank - PLAN_STATUS[b.status].rank)
  const tot = storeRows.reduce(
    (a, s) => ({ sold: a.sold + s.sold, net: a.net + s.net, stock: a.stock + s.stock, refill: a.refill + (s.status === 'check' ? 0 : s.refill) }),
    { sold: 0, net: 0, stock: 0, refill: 0 },
  )
  return {
    first, last, nDays, tot,
    stores: storeRows,
    products: [...products.values()].sort((a, b) => b.sold - a.sold || b.stock - a.stock),
    stockRows: stock,
    daily,
    count: (st: PlanStatus) => storeRows.filter((s) => s.status === st).length,
  }
}

export interface BillingRow {
  period_from: string
  period_to: string
  store_no: string | null
  store_name: string | null
  upc: string | null
  product_name: string | null
  gp_regular_pct: number
  gp_special_pct: number
  qty: number
  gross: number
  disc_promotion: number
  disc_vip: number
  disc_coupon: number
  gp_amount: number
  share_disc: number
  net_payment: number
  trade_disc: number
}

export interface BillingSum {
  key: string
  label: string
  qty: number
  gross: number
  disc: number
  discPromotion: number
  discVip: number
  discCoupon: number
  gp: number
  share: number
  trade: number
  net: number
}

export function sumBilling(rows: BillingRow[], keyOf: (r: BillingRow) => [string, string]) {
  const m = new Map<string, BillingSum>()
  for (const r of rows) {
    const [key, label] = keyOf(r)
    const s = m.get(key) ?? { key, label, qty: 0, gross: 0, disc: 0, discPromotion: 0, discVip: 0, discCoupon: 0, gp: 0, share: 0, trade: 0, net: 0 }
    s.qty += r.qty
    s.gross += r.gross
    s.discPromotion += r.disc_promotion
    s.discVip += r.disc_vip
    s.discCoupon += r.disc_coupon
    s.disc += r.disc_promotion + r.disc_vip + r.disc_coupon
    s.gp += r.gp_amount
    s.share += r.share_disc
    s.trade += r.trade_disc
    s.net += r.net_payment
    m.set(key, s)
  }
  return [...m.values()]
}
