// Stock alerts for /retail (owner 26 Dec 2569): one row per store × product, six kinds, each its own tab.
// "Out" only counts as urgent when that store still sells the item — out and unsold for `deadDays` is its own tab
// (no refill, maybe stop importing). Pure: the page and the morning in-app notification (lib/cron) both use it.

import type { buildPlan } from './plan'

type Plan = ReturnType<typeof buildPlan>

export type AlertKind = 'out' | 'soon' | 'refill' | 'dead_out' | 'dead_stock' | 'neg'

export const ALERT_KINDS: Record<AlertKind, { label: string; hint: string; tone: 'danger' | 'warning' | 'accent' | 'neutral' | 'sky' | 'grape' }> = {
  out: { label: 'หมด · ยังขายได้', hint: 'เหลือ 0 แต่สาขานี้ยังมียอดขาย — รีบเติม', tone: 'danger' },
  soon: { label: 'ใกล้หมด', hint: 'พอขายไม่ถึง 3 วัน — เติม', tone: 'warning' },
  refill: { label: 'ควรเติม', hint: 'พอขายไม่ถึงจำนวนวันที่ตั้งไว้ — เติมรอบถัดไป', tone: 'accent' },
  dead_out: { label: 'หมด · ไม่มีขายนาน', hint: 'เหลือ 0 และไม่มียอดขายนาน — ไม่ต้องเติม ดูว่าควรเลิกนำเข้าไหม', tone: 'neutral' },
  dead_stock: { label: 'ของค้าง', hint: 'มีของแต่ไม่มียอดขายนาน — ย้ายสาขาหรือจัดโปร', tone: 'sky' },
  neg: { label: 'สต็อกติดลบ', hint: 'ห้างยังไม่ลงรับของในระบบ — ตามให้ลงรับของ', tone: 'grape' },
}
export const ALERT_ORDER: AlertKind[] = ['out', 'soon', 'refill', 'dead_out', 'dead_stock', 'neg']
/** the kinds that mean "send goods" — counted in the morning notification */
export const ALERT_ACTION: AlertKind[] = ['out', 'soon']

export interface AlertRow {
  id: string
  kind: AlertKind
  brand: string
  store_no: string
  store: string
  sku: string
  qty: number
  sold: number
  avg: number
  daysLeft: number
  refill: number
  /** newest sale of this item at this store in the loaded data (null = none) */
  lastSale: string | null
  /** ticked "ส่งของแล้ว" and the stock has not moved since → out of the to-do list (owner 26 Dec 2569) */
  ack: { name: string | null; at: string } | null
}

/** label of the tick button per kind */
export const ackLabel = (k: AlertKind) => (k === 'neg' ? 'แจ้งห้างแล้ว' : k === 'dead_out' || k === 'dead_stock' ? 'รับทราบ' : 'ส่งของแล้ว')

const dayBefore = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) - n * 864e5).toISOString().slice(0, 10)

/** sales must reach back `deadDays` before `latest` for the dead kinds to be right (the page loads ≥ 62 days) */
/** `acks` = retail_alert_acks of the last 7 days; one applies only while the stock is still the qty seen when ticked */
export function buildAlerts(brand: string, plan: Plan, sales: { sale_date: string; store_no: string; sku: string; qty: number }[], latest: string, deadDays: number,
  acks: { store_no: string; sku: string; qty: number; acked_name: string | null; acked_at: string }[] = []): AlertRow[] {
  const ackOf = new Map(acks.map((a) => [`${a.store_no}|${a.sku}`, a]))
  const last = new Map<string, string>()
  let first: string | null = null
  for (const r of sales) {
    if (r.qty > 0 && (!first || r.sale_date < first)) first = r.sale_date
    if (r.qty <= 0) continue
    const k = `${r.store_no}|${r.sku}`
    const cur = last.get(k)
    if (!cur || r.sale_date > cur) last.set(k, r.sale_date)
  }
  const cutoff = dayBefore(latest, deadDays - 1)
  // brand selling here for less than `deadDays` (J'adore from 19 Dec 2569): "no sales for N days" can't be judged yet
  const tooNew = !!first && first > cutoff
  const rows: AlertRow[] = []
  for (const st of plan.stores) {
    for (const c of plan.cellsAt(st.store_no)) {
      if (c.status === 'stop' || c.qty == null) continue
      const lastSale = last.get(`${c.store_no}|${c.sku}`) ?? null
      const recent = !!lastSale && lastSale >= cutoff
      const kind: AlertKind | null = c.qty < 0 ? 'neg'
        : c.qty === 0 ? (recent ? 'out' : tooNew ? null : 'dead_out')
          : c.status === 'urgent' ? 'soon'
            : c.status === 'refill' ? 'refill'
              : !recent && !tooNew ? 'dead_stock' : null
      if (!kind) continue
      const a = ackOf.get(`${c.store_no}|${c.sku}`)
      const ack = a && Number(a.qty) === c.qty ? { name: a.acked_name, at: a.acked_at } : null
      rows.push({ id: `${brand}|${c.store_no}|${c.sku}`, kind, brand, store_no: c.store_no, store: st.name, sku: c.sku, qty: c.qty, sold: c.sold, avg: c.avg, daysLeft: c.daysLeft, refill: c.refill, lastSale, ack })
    }
  }
  return rows
}
