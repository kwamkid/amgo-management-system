// Refill plan for one brand at one chain (owner 25 Dec 2569) — ported from the local J'adore monitor (report.js).
// stockEff = sum of positive SKU qty per store · store total below 0 = "check receiving first" (never "refill now");
// a few negative SKUs in a healthy store are only counted (negSkus) — big ranges (GB, Stokke) always have some
// avg/day = sold ÷ days in range · days left = stockEff ÷ avg · refill N = ceil(avg×N − stockEff), ≥ 0
// status: check (negative) · none (no sales) · urgent (< 3 days) · refill (> 0) · ok
import type { RetailBrandData } from '@/lib/services/retail/retailRead'

export type PlanStatus = 'urgent' | 'refill' | 'check' | 'ok' | 'none' | 'stop'

export const PLAN_STATUS: Record<PlanStatus, { label: string; tone: 'danger' | 'warning' | 'grape' | 'success' | 'neutral'; rank: number }> = {
  urgent: { label: 'เติมด่วน', tone: 'danger', rank: 0 },
  refill: { label: 'ควรเติม', tone: 'warning', rank: 1 },
  check: { label: 'เช็กการรับของ', tone: 'grape', rank: 2 },
  ok: { label: 'พอขาย', tone: 'success', rank: 3 },
  none: { label: 'ยังไม่มีขาย', tone: 'neutral', rank: 4 },
  /** ticked "we no longer import it" (owner 26 Dec 2569) — never asks for a refill */
  stop: { label: 'เลิกนำเข้า', tone: 'neutral', rank: 5 },
}

/** key of the "เลิกนำเข้า" tick: barcode (same product in every chain), else the chain sku — retail_product_flags.item_key */
export const flagKey = (p: { sku: string; barcode: string | null }) => {
  const b = (p.barcode ?? '').trim().replace(/^0+/, '')
  return b ? `b:${b}` : `s:${p.sku}`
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
  /** ฿ at shelf price (product price, else its average selling price) */
  stockValue: number
  refillValue: number
}

export interface ProductRow {
  sku: string
  name: string
  image: string | null
  /** shelf price used for ฿ values (product price, else average selling price) */
  unit: number
  stockValue: number
  refillValue: number
  barcode: string | null
  price: number | null
  sold: number
  net: number
  stock: number
  stores: number
  out: number
  /** stock incl. negative SKU rows */
  stockRaw: number
  avg: number
  daysLeft: number
  /** sum of per-store refill (stock in one store does not help another) */
  refill: number
  /** stores that need this product (refill > 0) */
  refillStores: number
  status: PlanStatus
  /** ticked เลิกนำเข้า → no refill anywhere */
  stopped: boolean
}

/** one product at one store */
export interface CellRow {
  sku: string
  store_no: string
  name: string
  qty: number | null
  sold: number
  net: number
  avg: number
  daysLeft: number
  refill: number
  status: PlanStatus
  /** units in the last 3 / 7 days up to the chain's newest sales date (not the picked range) */
  last3: number
  last7: number
  /** best 3-day / 7-day window in the loaded history (~2 months) — does it really sell when stocked? */
  peak3: number
  peak7: number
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

/** per cell: units in the last 3/7 days (from the newest sales date) and the best rolling 3/7-day windows */
function demand(rows: RetailBrandData['sales'], okStore: (no: string) => boolean, okSku: (sku: string) => boolean, cells: Map<string, CellRow>) {
  const latest = rows.reduce((m, r) => (r.sale_date > m ? r.sale_date : m), '')
  if (!latest) return
  const end = Date.parse(latest)
  const byCell = new Map<string, Map<number, number>>()
  for (const r of rows) {
    if (!okStore(r.store_no) || !okSku(r.sku)) continue
    const k = `${r.sku}|${r.store_no}`
    if (!cells.has(k)) continue
    const day = Math.round((end - Date.parse(r.sale_date)) / 864e5) // 0 = newest day
    const m = byCell.get(k) ?? new Map<number, number>()
    m.set(day, (m.get(day) ?? 0) + r.qty)
    byCell.set(k, m)
  }
  const win = (m: Map<number, number>, from: number, len: number) => { let t = 0; for (let i = from; i < from + len; i++) t += m.get(i) ?? 0; return t }
  for (const [k, m] of byCell) {
    const c = cells.get(k)!
    c.last3 = win(m, 0, 3)
    c.last7 = win(m, 0, 7)
    const span = Math.max(...m.keys())
    for (let i = 0; i <= span; i++) { c.peak3 = Math.max(c.peak3, win(m, i, 3)); c.peak7 = Math.max(c.peak7, win(m, i, 7)) }
  }
}

export function buildPlan(d: RetailBrandData, from: string, to: string, n: number, f: Filters) {
  const prod = new Map(d.products.map((p) => [p.sku, p]))
  const stopSet = new Set(d.stopped ?? [])
  const isStopped = (sku: string) => stopSet.size > 0 && stopSet.has(flagKey({ sku, barcode: prod.get(sku)?.barcode ?? null }))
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
  // ฿ per piece: the chain/aoo price, else what it really sold for (The Mall rows are article groups with no price)
  const sold = new Map<string, { q: number; v: number }>()
  for (const r of d.sales) { const x = sold.get(r.sku) ?? { q: 0, v: 0 }; x.q += r.qty; x.v += r.gross; sold.set(r.sku, x) }
  const unit = (sku: string) => { const p = prod.get(sku)?.price; if (p) return p; const x = sold.get(sku); return x && x.q > 0 ? x.v / x.q : 0 }

  const storeName = new Map(d.stores.map((s) => [s.store_no, s.name]))
  const stores = new Map<string, StorePlan>()
  const getStore = (no: string) => {
    let s = stores.get(no)
    if (!s) {
      s = { store_no: no, name: storeName.get(no) ?? no, sold: 0, net: 0, avg: 0, stock: 0, stockRaw: 0, daysLeft: Infinity, refill: 0, skus: 0, out: 0, negSkus: 0, status: 'none', stockValue: 0, refillValue: 0 }
      stores.set(no, s)
    }
    return s
  }
  for (const r of stock) {
    const s = getStore(r.store_no)
    s.stockRaw += r.qty
    if (r.qty > 0) { s.stock += r.qty; s.stockValue += r.qty * unit(r.sku) }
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
      p = { sku, name: m?.name ?? sku, image: m?.image ?? null, unit: unit(sku), stockValue: 0, refillValue: 0, barcode: m?.barcode ?? null, price: m?.price ?? null, sold: 0, net: 0, stock: 0, stores: 0, out: 0, stockRaw: 0, avg: 0, daysLeft: Infinity, refill: 0, refillStores: 0, status: 'none', stopped: isStopped(sku) }
      products.set(sku, p)
    }
    return p
  }
  for (const r of stock) {
    const p = getProd(r.sku)
    p.stock += Math.max(0, r.qty)
    p.stockValue += Math.max(0, r.qty) * p.unit
    p.stockRaw += r.qty
    p.stores++
    if (r.qty <= 0) p.out++
  }
  for (const r of sales) {
    const p = getProd(r.sku)
    p.sold += r.qty
    p.net += r.gross - r.discount
  }

  // product × store cells → per-product refill = sum of each store's own gap
  const cells = new Map<string, CellRow>()
  const getCell = (sku: string, no: string) => {
    const k = `${sku}|${no}`
    let c = cells.get(k)
    if (!c) {
      c = { sku, store_no: no, name: storeName.get(no) ?? no, qty: null, sold: 0, net: 0, avg: 0, daysLeft: Infinity, refill: 0, status: 'none', last3: 0, last7: 0, peak3: 0, peak7: 0 }
      cells.set(k, c)
    }
    return c
  }
  for (const r of stock) getCell(r.sku, r.store_no).qty = r.qty
  for (const r of sales) {
    const c = getCell(r.sku, r.store_no)
    c.sold += r.qty
    c.net += r.gross - r.discount
  }
  demand(d.history ?? d.sales, okStore, okSku, cells)
  const statusOf = (raw: number, sold: number, daysLeft: number, refill: number): PlanStatus =>
    raw < 0 ? 'check' : sold === 0 ? 'none' : daysLeft < 3 ? 'urgent' : refill > 0 ? 'refill' : 'ok'
  for (const c of cells.values()) {
    const have = Math.max(0, c.qty ?? 0)
    c.avg = c.sold / nDays
    c.daysLeft = c.avg > 0 ? have / c.avg : Infinity
    const p = getProd(c.sku)
    c.refill = p.stopped ? 0 : Math.max(0, Math.ceil(c.avg * n - have))
    c.status = p.stopped ? 'stop' : statusOf(c.qty ?? 0, c.sold, c.daysLeft, c.refill)
    if (c.status !== 'check') { p.refill += c.refill; p.refillValue += c.refill * p.unit }
    const st = stores.get(c.store_no)
    if (st && st.status !== 'check') st.refillValue += c.refill * p.unit
    if (c.refill > 0 && c.status !== 'check') p.refillStores++
    // product status = its most urgent store (one empty store matters even when the chain total looks fine)
    if (c.status !== 'none' && c.status !== 'stop' && (p.status === 'none' || PLAN_STATUS[c.status].rank < PLAN_STATUS[p.status].rank)) p.status = c.status
  }
  // store refill = sum of its own SKU gaps (same basis as the product tab and the ฿ card — a spare unit of one SKU does
  // not replace another SKU that sold out) · status re-read with that refill
  for (const st of stores.values()) {
    if (st.status === 'check') continue
    st.refill = [...cells.values()].filter((c) => c.store_no === st.store_no && c.status !== 'check').reduce((a, c) => a + c.refill, 0)
    st.status = st.sold === 0 ? 'none' : st.daysLeft < 3 ? 'urgent' : st.refill > 0 ? 'refill' : 'ok'
  }
  for (const p of products.values()) {
    if (p.stopped) p.status = 'stop'
    p.avg = p.sold / nDays
    p.daysLeft = p.avg > 0 ? p.stock / p.avg : Infinity
  }

  // per day, and per store inside the day (daily table on the sales tab, owner 28 Dec 2569)
  type DayCell = { qty: number; net: number }
  const byDay = new Map<string, DayCell & { stores: Record<string, DayCell> }>()
  for (const r of sales) {
    const x = byDay.get(r.sale_date) ?? { qty: 0, net: 0, stores: {} }
    const c = (x.stores[r.store_no] ??= { qty: 0, net: 0 })
    x.qty += r.qty
    x.net += r.gross - r.discount
    c.qty += r.qty
    c.net += r.gross - r.discount
    byDay.set(r.sale_date, x)
  }
  const daily: { date: string; qty: number; net: number; stores: Record<string, DayCell> }[] = []
  for (let t = Date.parse(first); t <= Date.parse(last); t += 864e5) {
    const iso = new Date(t).toISOString().slice(0, 10)
    daily.push({ date: iso, ...(byDay.get(iso) ?? { qty: 0, net: 0, stores: {} }) })
  }

  // a brand is not in every store (GB sits in a few): drop stores with no sale and no stock (only 0 rows)
  const storeRows = [...stores.values()].filter((s) => s.sold > 0 || s.stockRaw !== 0).sort((a, b) => b.sold - a.sold || PLAN_STATUS[a.status].rank - PLAN_STATUS[b.status].rank)
  const tot = storeRows.reduce(
    (a, s) => ({
      sold: a.sold + s.sold, net: a.net + s.net, stock: a.stock + s.stock, stockValue: a.stockValue + s.stockValue,
      refill: a.refill + (s.status === 'check' ? 0 : s.refill), refillValue: a.refillValue + (s.status === 'check' ? 0 : s.refillValue),
    }),
    { sold: 0, net: 0, stock: 0, stockValue: 0, refill: 0, refillValue: 0 },
  )
  return {
    first, last, nDays, tot,
    stores: storeRows,
    products: [...products.values()].sort((a, b) => b.sold - a.sold || b.stock - a.stock),
    stockRows: stock,
    /** stores of one product, most sold first */
    cellsOf: (sku: string) => [...cells.values()].filter((c) => c.sku === sku).sort((a, b) => b.sold - a.sold || (b.qty ?? 0) - (a.qty ?? 0)),
    /** products of one store, most urgent refill first (picking list per store) */
    cellsAt: (storeNo: string) => [...cells.values()].filter((c) => c.store_no === storeNo)
      .sort((a, b) => PLAN_STATUS[a.status].rank - PLAN_STATUS[b.status].rank || b.refill - a.refill || b.sold - a.sold),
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

/** Bills from receipt lines (owner 26 Dec 2569): bill = date + store + ticket number; a bill spanning several brands
 *  counts once when lines of several brands are passed together. Lines outside from..to, other stores or not matching
 *  the product search are left out. null = no receipt data for that range (page hides the bill cards). */
export function billStats(
  lines: RetailBrandData['tickets'], from: string, to: string, f: Filters, prod: Map<string, { name: string | null; barcode: string | null }>,
) {
  const bills = new Map<string, { qty: number; net: number }>()
  const days = new Set<string>()
  for (const r of lines) {
    if (r.sale_date < from || r.sale_date > to || (f.store && r.store_no !== f.store)) continue
    const p = r.sku ? prod.get(r.sku) : undefined
    if (f.q && !matchProduct({ sku: r.sku ?? '', name: p?.name ?? null, barcode: p?.barcode ?? null }, f.q)) continue
    days.add(r.sale_date)
    const k = `${r.sale_date}|${r.store_no}|${r.ticket}`
    const b = bills.get(k) ?? { qty: 0, net: 0 }
    b.qty += r.qty
    b.net += r.gross - r.discount
    bills.set(k, b)
  }
  // returns-only bills (net ≤ 0) are not customer purchases
  const sold = [...bills.values()].filter((b) => b.net > 0)
  if (!sold.length) return null
  const net = sold.reduce((a, b) => a + b.net, 0)
  const qty = sold.reduce((a, b) => a + b.qty, 0)
  // days = dates that have receipt data (less than the range when bills start later than the picked range)
  return { bills: sold.length, net, qty, perBill: net / sold.length, qtyPerBill: qty / sold.length, multi: sold.filter((b) => b.qty > 1).length, days: days.size }
}

/** VAT in what the chain pays us — we remit it, so it is not ours */
export const RETAIL_VAT = 0.07

/** Estimated profit, admin only (owner 26 Dec 2569): what the chain pays us without VAT − landed cost.
 *  Landed cost = list price × brand average cost share from the SRP calculator ((FOB × fx + freight/DO) × (1 + import
 *  tax) + shipping) ÷ SRP price; SRP prices include VAT like the chain's list price, and import VAT is claimed back. */
export const estProfit = (net: number, gross: number, costPct: number) => net / (1 + RETAIL_VAT) - gross * costPct

/** PC cost for some billing sums (one per period, already filtered by store/product): each period's PC share of the
 *  brand × the filtered part of that period's brand sales (a store filter keeps only that store's part of the cost). */
export function pcCost(periods: BillingSum[], full: Map<string, number>, byPeriod: Record<string, number> | undefined) {
  if (!byPeriod) return 0
  return periods.reduce((a, s) => a + (byPeriod[s.key] ?? 0) * (full.get(s.key) ? s.gross / (full.get(s.key) as number) : 0), 0)
}
