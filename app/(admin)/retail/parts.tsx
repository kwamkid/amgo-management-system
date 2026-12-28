'use client'

// Pieces shared by /retail page.tsx and RetailOverview.tsx: product cell, chip filter, and the per-store picking list
// ("ใบจัดของ", owner 26 Dec 2569) for one brand or every brand at once.

import { useState } from 'react'
import { Package } from 'lucide-react'
import { Button, DataGrid, Pill, type DataGridColumn } from '@/components/aoo'
import { SectionCard } from '@/components/shared'
import { BrandLogo } from '@/components/shared/BrandBadge'
import { brandLabel } from '@/lib/constants/brands'
import { PLAN_STATUS, type buildPlan, type CellRow, type ProductRow, type PlanStatus, type StorePlan } from '@/lib/retail/plan'
import { baht, n0, n1, thDate } from '@/lib/retail/format'

export type Plan = ReturnType<typeof buildPlan>
export type BrandPlan = { brand: string; plan: Plan }

export function Thumb({ src }: { src: string | null }) {
  // eslint-disable-next-line @next/next/no-img-element -- aoo product photo (Supabase storage), small thumb
  return src ? <img src={src} alt="" loading="lazy" className="aoo-thumb" /> : <span className="aoo-thumb aoo-thumb--empty"><Package size={18} /></span>
}

export const productCell = (p: { name: string; sku: string; image: string | null }) => (
  <span className="aoo-thumb-row">
    <Thumb src={p.image} />
    <span className="min-w-0">{p.name} <span className="text-xs text-[var(--fg-3)]">{p.sku}</span></span>
  </span>
)

/** chip row: pick-one filter with counts */
export function FilterChips<K extends string>({ value, onChange, items, inline }: { value: K; onChange: (k: K) => void; items: [K, string, number?][]; inline?: boolean }) {
  // inline = small toggle in a SectionCard title row (actions)
  return (
    <div className={inline ? 'aoo-chips aoo-chips--sm' : 'aoo-chips mb-3'}>
      {items.map(([k, l, n]) => (
        <button key={k} type="button" className="aoo-chip" aria-pressed={value === k} onClick={() => onChange(k)}>{l}{n != null ? ` ${n0(n)}` : ''}</button>
      ))}
    </div>
  )
}

/** which sales the daily average comes from — the date range picked above */
export const basis = (plan: Plan) => `เฉลี่ยจากยอดขาย ${thDate(plan.first)} – ${thDate(plan.last)} (${plan.nDays} วัน ตามช่วงวันที่ด้านบน)`

export const daysCell = (avg: number, daysLeft: number, status: string) => (avg > 0 && status !== 'check' ? n1(daysLeft) : '-')

export const needsRefill = (c: CellRow) => c.refill > 0 && (c.status === 'urgent' || c.status === 'refill')

const rankOf = (st: PlanStatus) => PLAN_STATUS[st].rank

/** one row per store across brands (all-brands picking list table) */
export interface StoreTotal {
  store_no: string
  name: string
  brands: string[]
  items: number
  pcs: number
  value: number
  sold: number
  status: PlanStatus
  check: string[]
}

export function storeTotals(lines: BrandPlan[]): StoreTotal[] {
  const m = new Map<string, StoreTotal>()
  for (const { brand, plan } of lines) {
    for (const st of plan.stores) {
      let t = m.get(st.store_no)
      if (!t) { t = { store_no: st.store_no, name: st.name, brands: [], items: 0, pcs: 0, value: 0, sold: 0, status: 'none', check: [] }; m.set(st.store_no, t) }
      t.sold += st.sold
      if (st.status === 'check') t.check.push(brand)
      const need = plan.cellsAt(st.store_no).filter(needsRefill)
      if (st.status !== 'check' && need.length) {
        t.brands.push(brand)
        t.items += need.length
        t.pcs += need.reduce((a, c) => a + c.refill, 0)
        // same basis as the picking list (urgent/refill cells × shelf price), so the row and the list agree
        const unit = new Map(plan.products.map((p) => [p.sku, p.unit]))
        t.value += need.reduce((a, c) => a + c.refill * (unit.get(c.sku) ?? 0), 0)
      }
      if (st.status !== 'none' && (t.status === 'none' || rankOf(st.status) < rankOf(t.status))) t.status = st.status
    }
  }
  return [...m.values()].sort((a, b) => rankOf(a.status) - rankOf(b.status) || b.value - a.value)
}

type PickRow = { id: string; brand: string; store: string; storeNo: string; c: CellRow; p: ProductRow | undefined }

/** "3 / 7" units — last or peak 3-day / 7-day sales (owner 28 Dec 2569: does it really sell before refilling?) */
export const demandCell = (d3: number, d7: number) => (d3 || d7 ? <span className="whitespace-nowrap">{n0(d3)} / {n0(d7)}</span> : '-')

/** focus value for several stores (breadcrumb + history keep one string) */
export const STORE_SEP = ','

/** picking list for one or several stores, from one brand or every brand: what to send where and how many.
 *  Several stores = tick rows in the store table, then "เปิดใบจัดของ" (owner 26 Dec 2569) */
export function StorePickList({ storeNos, lines, nDays }: { storeNos: string[]; lines: BrandPlan[]; nDays: number }) {
  const [only, setOnly] = useState<'need' | 'all'>('need')
  const many = lines.length > 1
  const multi = storeNos.length > 1
  const storeOf = (no: string): StorePlan | undefined => lines.map((l) => l.plan.stores.find((s) => s.store_no === no)).find(Boolean)
  const order = new Map(storeNos.map((no, i) => [no, i]))
  const all: PickRow[] = storeNos.flatMap((no) => {
    const name = storeOf(no)?.name ?? no
    return lines.flatMap(({ brand, plan }) => {
      const prod = new Map(plan.products.map((p) => [p.sku, p]))
      return plan.cellsAt(no).filter((c) => c.status !== 'stop').map((c) => ({ id: `${no}|${brand}|${c.sku}`, brand, store: name, storeNo: no, c, p: prod.get(c.sku) }))
    })
  }).sort((a, b) => (order.get(a.storeNo) ?? 0) - (order.get(b.storeNo) ?? 0) || rankOf(a.c.status) - rankOf(b.c.status) || b.c.refill - a.c.refill || b.c.sold - a.c.sold)
  const need = all.filter((r) => needsRefill(r.c))
  const pcs = need.reduce((a, r) => a + r.c.refill, 0)
  const value = need.reduce((a, r) => a + r.c.refill * (r.p?.unit ?? 0), 0)
  const checks = storeNos.flatMap((no) => lines.filter((l) => l.plan.stores.find((s) => s.store_no === no)?.status === 'check')
    .map((l) => `${multi ? `${storeOf(no)?.name ?? no} ` : ''}${brandLabel(l.brand)}`))
  const cols: DataGridColumn<PickRow>[] = [
    ...(multi ? [{ key: 'store', label: 'สาขา', render: (r: PickRow) => r.store, sortValue: (r: PickRow) => r.store }] : []),
    ...(many ? [{ key: 'brand', label: 'แบรนด์', render: (r: PickRow) => <BrandLogo brand={r.brand} />, sortValue: (r: PickRow) => brandLabel(r.brand) }] : []),
    { key: 'name', label: 'สินค้า', alwaysVisible: true, mobilePrimary: true, grow: true, render: (r) => productCell({ name: r.p?.name ?? r.c.sku, sku: r.c.sku, image: r.p?.image ?? null }), sortValue: (r) => r.p?.name ?? r.c.sku },
    { key: 'barcode', label: 'บาร์โค้ด', hideMobile: true, defaultVisible: false, render: (r) => r.p?.barcode ?? '-' },
    { key: 'refill', label: `ต้องเติม (พอ ${nDays} วัน)`, align: 'right', render: (r) => (r.c.status === 'check' ? 'เช็กก่อน' : r.c.refill ? <b>{n0(r.c.refill)}</b> : '-'), sortValue: (r) => r.c.refill },
    { key: 'qty', label: 'คงเหลือ', align: 'right', render: (r) => (r.c.qty == null ? '-' : r.c.qty < 0 ? <Pill tone="grape">{n0(r.c.qty)}</Pill> : r.c.qty === 0 ? <Pill tone="danger">0</Pill> : n0(r.c.qty)), sortValue: (r) => r.c.qty ?? -9999 },
    { key: 'sold', label: 'ขายแล้ว', align: 'right', render: (r) => n0(r.c.sold), sortValue: (r) => r.c.sold },
    { key: 'recent', label: 'ขาย 3 / 7 วันล่าสุด', align: 'right', render: (r) => demandCell(r.c.last3, r.c.last7), sortValue: (r) => r.c.last7 * 1000 + r.c.last3 },
    { key: 'peak', label: 'พีค 3 / 7 วัน', align: 'right', render: (r) => demandCell(r.c.peak3, r.c.peak7), sortValue: (r) => r.c.peak7 * 1000 + r.c.peak3 },
    { key: 'left', label: 'พอขาย (วัน)', align: 'right', render: (r) => daysCell(r.c.avg, r.c.daysLeft, r.c.status), sortValue: (r) => (Number.isFinite(r.c.daysLeft) ? r.c.daysLeft : 9999) },
    { key: 'status', label: 'สถานะ', render: (r) => <Pill tone={PLAN_STATUS[r.c.status].tone}>{PLAN_STATUS[r.c.status].label}</Pill>, sortValue: (r) => rankOf(r.c.status) },
  ]
  const head = need.length
    ? `ต้องเติม ${need.length} รายการ รวม ${n0(pcs)} ชิ้น (${baht(value)} ราคาป้าย) ให้พอขาย ${nDays} วัน${multi ? ` · ${new Set(need.map((r) => r.storeNo)).size} สาขา` : ''}${many ? ` · ${new Set(need.map((r) => r.brand)).size} แบรนด์` : ''}`
    : 'ยังไม่มีสินค้าที่ต้องเติม'
  const check = checks.length ? ` · สต็อกติดลบในระบบห้าง ให้เช็กการรับของก่อน: ${checks.join(', ')}` : ''
  const title = multi ? `ใบจัดของ · ${storeNos.length} สาขา` : `ใบจัดของ · ${storeOf(storeNos[0])?.name ?? storeNos[0]}`
  return (
    <SectionCard
      flush
      title={title}
      description={`${head}${check} · ${lines[0] ? basis(lines[0].plan) : ''}`}
      actions={<FilterChips inline value={only} onChange={setOnly} items={[['need', 'ต้องเติม', need.length], ['all', multi ? 'ทุกสินค้า' : 'ทุกสินค้าในสาขา', all.length]]} />}
    >
      <DataGrid storageKey={`retail-pick${multi ? '-stores' : ''}${many ? '-all' : ''}`} columns={cols} data={only === 'need' ? need : all} getRowId={(r) => r.id} defaultRecordsPerPage={100} pageResetKey={`${storeNos.join()}|${only}`} emptyMessage={only === 'need' ? 'ยังไม่มีสินค้าที่ต้องเติม' : 'ไม่มีสินค้า'} />
    </SectionCard>
  )
}

/** "เปิดใบจัดของ" for the ticked store rows — sits in the store table's title row */
export function PickSelected({ ids, onOpen, onClear }: { ids: Set<string>; onOpen: (storeNos: string[]) => void; onClear: () => void }) {
  if (!ids.size) return null
  return (
    <>
      <Button variant="ghost" onClick={onClear}>ล้าง</Button>
      <Button variant="primary" onClick={() => onOpen([...ids])}>เปิดใบจัดของ {ids.size} สาขา</Button>
    </>
  )
}
