'use client'

// "ทุกแบรนด์" tab of /retail (owner 26 Dec 2569): every brand the viewer may see, summed per view, one row per brand.
// Click a brand row → that brand's own tab on the same view. GP rows only for brands the viewer may see GP of
// (the API sends billing = null otherwise); estimated profit only when the API sent `cost` (admin).

import { useMemo, useState } from 'react'
import { AlertTriangle, Boxes, PackageSearch, ShoppingBag, Store, Wallet } from 'lucide-react'
import { DataGrid, EmptyState, Pill, UnderlineTabs, type DataGridColumn } from '@/components/aoo'
import { SectionCard, StatCard, StatGrid, TrendChart } from '@/components/shared'
import { BrandLogo } from '@/components/shared/BrandBadge'
import { brandLabel } from '@/lib/constants/brands'
import { billStats, buildPlan, estProfit, pcCost, matchProduct, PLAN_STATUS, sumBilling, type BillingRow, type BillingSum } from '@/lib/retail/plan'
import { FilterChips, PickSelected, STORE_SEP, StorePickList, storeTotals, type StoreTotal } from './parts'
import { baht, n0, n1, pct, thDate, thDay, thWeekday } from '@/lib/retail/format'
import type { RetailBrandData } from '@/lib/services/retail/retailRead'

export type OverviewView = 'sales' | 'plan' | 'stock' | 'gp'
type Plan = ReturnType<typeof buildPlan>
type Line = { brand: string; data: RetailBrandData; plan: Plan }

const brandCell = (b: string) => (
  <span className="aoo-thumb-row">
    <BrandLogo brand={b} />
    <span>{brandLabel(b)}</span>
  </span>
)

export default function RetailOverview({ list, view, store, q, nDays, from, until, onPick, focus, onFocus, salesTab, onSalesTab }: {
  list: RetailBrandData[]
  view: OverviewView
  store: string | null
  q: string
  nDays: number
  from: string
  until: string
  onPick: (brand: string) => void
  /** store picked in the refill tab → its all-brands picking list */
  focus: string | null
  onFocus: (storeNo: string) => void
  /** sales sub-tab from the URL (daily · brand · store) */
  salesTab: string
  onSalesTab: (t: string) => void
}) {
  const lines: Line[] = useMemo(
    () => list.map((d) => ({ brand: d.brand, data: d, plan: buildPlan(d, from, until, nDays, { store, q }) }))
      .filter((l) => l.data.stock.length > 0 || l.data.sales.length > 0),
    [list, from, until, nDays, store, q],
  )
  if (!lines.length) return <EmptyState icon={<PackageSearch />} title="ยังไม่มีข้อมูล" body="ระบบดึงข้อมูลทุกเช้า 7:30" />
  if (view === 'sales') return <Sales lines={lines} store={store} q={q} from={from} until={until} onPick={onPick} tab={salesTab === 'brand' || salesTab === 'store' ? salesTab : 'daily'} onTab={onSalesTab} />
  if (view === 'plan' && focus) return <StorePickList storeNos={focus.split(STORE_SEP)} lines={lines} nDays={nDays} />
  if (view === 'plan') return <Refill lines={lines} nDays={nDays} onPick={onPick} onFocus={onFocus} />
  if (view === 'stock') return <Stock lines={lines} onPick={onPick} />
  return <Gp lines={lines} store={store} q={q} from={from} until={until} onPick={onPick} />
}

function Sales({ lines, store, q, from, until, onPick, tab, onTab }: { lines: Line[]; store: string | null; q: string; from: string; until: string; onPick: (b: string) => void; tab: SalesTab; onTab: (t: string) => void }) {
  // bills across brands: lines of every brand together, so a bill with two of our brands counts once
  const prod = new Map(lines.flatMap((l) => l.data.products.map((p) => [p.sku, p] as const)))
  const billDays = new Set(lines.flatMap((l) => l.plan.daily.filter((d) => d.qty !== 0 || d.net !== 0).map((d) => d.date))).size
  const bill = billStats(lines.flatMap((l) => l.data.tickets ?? []), from, until, { store, q }, prod)
  const billOf = (l: Line) => billStats(l.data.tickets ?? [], from, until, { store, q }, prod)
  const net = lines.reduce((a, l) => a + l.plan.tot.net, 0)
  const sold = lines.reduce((a, l) => a + l.plan.tot.sold, 0)
  const byBrand = [...lines].sort((a, b) => b.plan.tot.net - a.plan.tot.net)
  // daily ฿ summed over brands, every day from the earliest to the latest date any brand has
  const day = new Map<string, number>()
  for (const l of lines) for (const d of l.plan.daily) day.set(d.date, (day.get(d.date) ?? 0) + d.net)
  const dates = [...day.keys()].sort()
  const points: { date: string; value: number }[] = []
  if (dates.length) for (let t = Date.parse(dates[0]); t <= Date.parse(dates[dates.length - 1]); t += 864e5) {
    const iso = new Date(t).toISOString().slice(0, 10)
    points.push({ date: iso, value: day.get(iso) ?? 0 })
  }
  const stores = new Map<string, { name: string; net: number; sold: number; brands: number }>()
  for (const l of lines) for (const s of l.plan.stores) {
    if (!s.net && !s.sold) continue
    const x = stores.get(s.store_no) ?? { name: s.name, net: 0, sold: 0, brands: 0 }
    x.net += s.net; x.sold += s.sold; x.brands++
    stores.set(s.store_no, x)
  }
  const storeRows = [...stores.values()].sort((a, b) => b.net - a.net)
  const first = lines.map((l) => l.plan.first).sort()[0]
  const last = lines.map((l) => l.plan.last).sort().pop() ?? null
  const cols: DataGridColumn<Line>[] = [
    { key: 'brand', label: 'แบรนด์', alwaysVisible: true, mobilePrimary: true, grow: true, render: (l) => brandCell(l.brand), sortValue: (l) => brandLabel(l.brand) },
    { key: 'net', label: 'ยอดขายสุทธิ', align: 'right', render: (l) => <b>{baht(l.plan.tot.net)}</b>, sortValue: (l) => l.plan.tot.net },
    { key: 'share', label: 'สัดส่วน', align: 'right', render: (l) => pct(l.plan.tot.net, net), sortValue: (l) => l.plan.tot.net },
    { key: 'sold', label: 'ชิ้น', align: 'right', render: (l) => n0(l.plan.tot.sold), sortValue: (l) => l.plan.tot.sold },
    { key: 'bills', label: 'บิล', align: 'right', render: (l) => { const b = billOf(l); return b ? n0(b.bills) : '-' }, sortValue: (l) => billOf(l)?.bills ?? 0 },
    { key: 'perBill', label: 'ยอดต่อบิล', align: 'right', render: (l) => { const b = billOf(l); return b ? baht(b.perBill) : '-' }, sortValue: (l) => billOf(l)?.perBill ?? 0 },
    { key: 'stores', label: 'สาขาที่มีขาย', align: 'right', render: (l) => n0(l.plan.stores.filter((s) => s.sold > 0).length), sortValue: (l) => l.plan.stores.filter((s) => s.sold > 0).length },
    { key: 'stock', label: 'มูลค่าสต็อกที่ห้าง', align: 'right', hideMobile: true, render: (l) => baht(l.plan.tot.stockValue), sortValue: (l) => l.plan.tot.stockValue },
  ]
  type StoreSales = (typeof storeRows)[number]
  const storeSalesCols: DataGridColumn<StoreSales>[] = [
    { key: 'name', label: 'สาขา', alwaysVisible: true, mobilePrimary: true, grow: true, render: (s) => s.name, sortValue: (s) => s.name },
    { key: 'net', label: 'ยอดขายสุทธิ', align: 'right', render: (s) => <b>{baht(s.net)}</b>, sortValue: (s) => s.net },
    { key: 'share', label: 'สัดส่วน', align: 'right', render: (s) => pct(s.net, net), sortValue: (s) => s.net },
    { key: 'sold', label: 'ชิ้น', align: 'right', render: (s) => n0(s.sold), sortValue: (s) => s.sold },
    { key: 'brands', label: 'แบรนด์ที่ขาย', align: 'right', render: (s) => n0(s.brands), sortValue: (s) => s.brands },
  ]
  return (
    <>
      <p className="text-sm text-[var(--fg-3)]">ยอดขายทุกแบรนด์ {thDate(first)} – {thDate(last)}</p>
      <StatGrid cols={bill ? 5 : 4}>
        <StatCard variant="soft" label="ยอดขายสุทธิ" value={baht(net)} icon={ShoppingBag} tone="success" hint={`${lines.length} แบรนด์`} />
        <StatCard variant="soft" label="จำนวนที่ขาย" value={n0(sold)} unit="ชิ้น" icon={Boxes} tone="sky" hint={`${bill ? `${n0(bill.bills)} บิล · ` : ''}เฉลี่ยชิ้นละ ${sold ? baht(net / sold) : '-'}`} />
        {bill && <StatCard variant="soft" label="ยอดต่อบิล" value={baht(bill.perBill)} icon={Wallet} tone="danger" hint={bill.days < billDays ? `${n1(bill.qtyPerBill)} ชิ้น/บิล · มีข้อมูลบิล ${bill.days} วัน` : `${n1(bill.qtyPerBill)} ชิ้น/บิล · หลายชิ้น ${pct(bill.multi, bill.bills)}`} />}
        <StatCard variant="soft" label="สาขาที่มีขาย" value={n0(storeRows.length)} unit="สาขา" icon={Store} tone="grape" hint={storeRows[0] ? `ขายดีสุด ${storeRows[0].name}` : 'ยังไม่มียอดขาย'} />
        <StatCard variant="soft" label="แบรนด์ขายดี" value={byBrand[0]?.plan.tot.net ? baht(byBrand[0].plan.tot.net) : '-'} icon={PackageSearch} tone="warning" hint={byBrand[0]?.plan.tot.net ? brandLabel(byBrand[0].brand) : 'ยังไม่มียอดขาย'} />
      </StatGrid>
      <UnderlineTabs ariaLabel="มุมมองยอดขาย" value={tab} onChange={onTab} tabs={[{ value: 'daily', label: 'รายวัน' }, { value: 'brand', label: 'รายแบรนด์', count: byBrand.length }, { value: 'store', label: 'รายสาขา', count: storeRows.length }]} />
      {tab === 'daily' && (
        <>
          <SectionCard title="ยอดขายรายวัน ทุกแบรนด์ (บาท)" description="แท่ง = ยอดขายสุทธิแต่ละวัน · เส้น = ค่าเฉลี่ย 7 วัน">
            <TrendChart points={points} tone="success" format={(v) => baht(v)} bucket={points.length > 120 ? 'week' : 'day'} />
          </SectionCard>
          <DailyByBrand lines={byBrand} dates={points.map((p) => p.date)} />
        </>
      )}
      {tab === 'brand' && (
        <SectionCard flush title="ยอดขายรายแบรนด์" description={`มูลค่าสต็อกที่ห้าง = สต็อกล่าสุดของทุกสาขา${store ? ' (เฉพาะสาขาที่เลือก)' : ''} คิดราคาป้าย ไม่ขึ้นกับช่วงวันที่ · กดแบรนด์เพื่อดูรายสินค้าและรายสาขา`}>
          <DataGrid storageKey="retail-all-sales" columns={cols} data={byBrand} getRowId={(l) => l.brand} onRowClick={(l) => onPick(l.brand)} emptyMessage="ยังไม่มียอดขาย" />
        </SectionCard>
      )}
      {tab === 'store' && (
        <SectionCard flush title="ยอดขายรายสาขา (รวมทุกแบรนด์)" description="เรียงยอดขายมากไปน้อย · จำนวนแบรนด์ที่ขายในสาขานั้น">
          <DataGrid storageKey="retail-all-sales-stores" columns={storeSalesCols} data={storeRows} getRowId={(s) => s.name} emptyMessage="ยังไม่มียอดขายในช่วงนี้" />
        </SectionCard>
      )}
    </>
  )
}

type SalesTab = 'daily' | 'brand' | 'store'
type DayCell = { qty: number; net: number }
type DayRow = { date: string; qty: number; net: number; brands: Record<string, DayCell> }

/** ตารางยอดขายรายวัน ทุกแบรนด์: one row per day (newest first) · total, pieces, then each brand (owner 28 Dec 2569) */
function DailyByBrand({ lines, dates }: { lines: Line[]; dates: string[] }) {
  const rows: DayRow[] = dates.map((date) => {
    const brands: Record<string, DayCell> = {}
    for (const l of lines) { const d = l.plan.daily.find((x) => x.date === date); if (d) brands[l.brand] = { qty: d.qty, net: d.net } }
    const v = Object.values(brands)
    return { date, brands, qty: v.reduce((a, c) => a + c.qty, 0), net: v.reduce((a, c) => a + c.net, 0) }
  }).reverse()
  const cell = (c?: DayCell) =>
    c && (c.net !== 0 || c.qty !== 0) ? <span>{baht(c.net)}<span className="block text-xs text-[var(--fg-3)]">{n0(c.qty)} ชิ้น</span></span> : <span className="text-[var(--fg-3)]">-</span>
  const cols: DataGridColumn<DayRow>[] = [
    { key: 'date', label: 'วันที่', alwaysVisible: true, mobilePrimary: true, render: (d) => <span className="whitespace-nowrap">{thDay(d.date)} <span className="text-[var(--fg-3)]">{thWeekday(d.date)}</span></span>, sortValue: (d) => d.date },
    { key: 'net', label: 'ยอดขายสุทธิ', align: 'right', render: (d) => <b>{d.net || d.qty ? baht(d.net) : '-'}</b>, sortValue: (d) => d.net },
    { key: 'qty', label: 'ชิ้น', align: 'right', render: (d) => (d.qty ? n0(d.qty) : '-'), sortValue: (d) => d.qty },
    ...lines.map((l): DataGridColumn<DayRow> => ({ key: `b:${l.brand}`, label: brandLabel(l.brand), header: <BrandLogo brand={l.brand} />, align: 'right', hideMobile: true, render: (d) => cell(d.brands[l.brand]), sortValue: (d) => d.brands[l.brand]?.net ?? 0 })),
  ]
  return (
    <SectionCard flush title="ตารางยอดขายรายวัน ทุกแบรนด์" description="วันละ 1 แถว ล่าสุดอยู่บน · ยอดสุทธิของแต่ละแบรนด์ ตัวเลขเล็ก = ชิ้น">
      <DataGrid storageKey={`retail-all-daily:${lines.map((l) => l.brand).join(',')}`} columns={cols} data={rows} getRowId={(d) => d.date} defaultRecordsPerPage={31} emptyMessage="ยังไม่มียอดขายในช่วงนี้" />
    </SectionCard>
  )
}

function Refill({ lines, nDays, onPick, onFocus }: { lines: Line[]; nDays: number; onPick: (b: string) => void; onFocus: (storeNo: string) => void }) {
  // per store across brands = the picking list view (owner 26 Dec 2569) · per brand = the old summary
  const [by, setBy] = useState<'store' | 'brand'>('store')
  const [picked, setPicked] = useState<Set<string>>(() => new Set())
  const sum = (f: (l: Line) => number) => lines.reduce((a, l) => a + f(l), 0)
  const urgent = lines.map((l) => ({ brand: l.brand, stores: l.plan.stores.filter((s) => s.status === 'urgent') })).filter((x) => x.stores.length)
  const rows = [...lines].sort((a, b) => b.plan.tot.refillValue - a.plan.tot.refillValue)
  const cols: DataGridColumn<Line>[] = [
    { key: 'brand', label: 'แบรนด์', alwaysVisible: true, mobilePrimary: true, grow: true, render: (l) => brandCell(l.brand), sortValue: (l) => brandLabel(l.brand) },
    { key: 'value', label: `ต้องเติมให้พอ ${nDays} วัน`, align: 'right', render: (l) => <span><b>{baht(l.plan.tot.refillValue)}</b> <span className="text-xs text-[var(--fg-3)]">{n0(l.plan.tot.refill)} ชิ้น</span></span>, sortValue: (l) => l.plan.tot.refillValue },
    { key: 'urgent', label: 'เติมด่วน', align: 'right', render: (l) => n0(l.plan.count('urgent')), sortValue: (l) => l.plan.count('urgent') },
    { key: 'refill', label: 'ควรเติม', align: 'right', render: (l) => n0(l.plan.count('refill')), sortValue: (l) => l.plan.count('refill') },
    { key: 'check', label: 'เช็กการรับของ', align: 'right', render: (l) => n0(l.plan.count('check')), sortValue: (l) => l.plan.count('check') },
    { key: 'ok', label: 'พอขาย', align: 'right', hideMobile: true, render: (l) => n0(l.plan.count('ok')), sortValue: (l) => l.plan.count('ok') },
  ]
  return (
    <>
      <StatGrid cols={4}>
        <StatCard variant="soft" label={`ต้องเติมให้พอ ${nDays} วัน`} value={baht(sum((l) => l.plan.tot.refillValue))} icon={AlertTriangle} tone="warning" hint="มูลค่าราคาป้าย ทุกแบรนด์" />
        <StatCard variant="soft" label="เติมด่วน" value={n0(sum((l) => l.plan.count('urgent')))} unit="สาขา" icon={AlertTriangle} tone="danger" hint="นับแยกแบรนด์ · หมดใน 3 วัน" />
        <StatCard variant="soft" label="ควรเติม" value={n0(sum((l) => l.plan.count('refill')))} unit="สาขา" icon={Store} tone="sky" hint="นับแยกแบรนด์" />
        <StatCard variant="soft" label="เช็กการรับของ" value={n0(sum((l) => l.plan.count('check')))} unit="สาขา" icon={PackageSearch} tone="grape" hint="สต็อกรวมติดลบในระบบห้าง" />
      </StatGrid>
      {urgent.length > 0 && (
        <div className="flex flex-col gap-2 rounded-xl bg-gray-50 p-3 text-sm">
          {urgent.map((x) => <p key={x.brand}>🚨 {brandLabel(x.brand)}: <b>{x.stores.map((s) => s.name).join(', ')}</b></p>)}
        </div>
      )}
      <SectionCard
        flush
        title={by === 'store' ? 'ต้องเติมรายสาขา (รวมทุกแบรนด์)' : 'ต้องเติมรายแบรนด์'}
        description={by === 'store' ? 'กดที่สาขาเพื่อเปิดใบจัดของรวมทุกแบรนด์ · หรือติ๊กหลายสาขาแล้วกด "เปิดใบจัดของ"' : 'แต่ละแบรนด์ต้องเติมรวมเท่าไร และกี่สาขา · กดแบรนด์เพื่อเข้าไปดูของแบรนด์นั้น'}
        actions={(
          <>
            {by === 'store' && <PickSelected ids={picked} onOpen={(nos) => onFocus(nos.join(STORE_SEP))} onClear={() => setPicked(new Set())} />}
            <FilterChips inline value={by} onChange={setBy} items={[['store', 'รายสาขา'], ['brand', 'รายแบรนด์']]} />
          </>
        )}
      >
        {by === 'store' ? (
          <DataGrid key="stores" storageKey="retail-all-refill-stores" columns={storeCols(nDays)} data={storeTotals(lines)} getRowId={(t) => t.store_no} onRowClick={(t) => onFocus(t.store_no)} selectedIds={picked} onSelectionChange={setPicked} defaultRecordsPerPage={50} emptyMessage="ไม่มีสาขาตามตัวกรอง" />
        ) : (
          <DataGrid key="brands" storageKey="retail-all-refill" columns={cols} data={rows} getRowId={(l) => l.brand} onRowClick={(l) => onPick(l.brand)} />
        )}
      </SectionCard>
    </>
  )
}

const storeCols = (nDays: number): DataGridColumn<StoreTotal>[] => [
  { key: 'name', label: 'สาขา', alwaysVisible: true, mobilePrimary: true, grow: true, render: (t) => <span>{t.name} <span className="text-xs text-[var(--fg-3)]">{t.store_no}</span></span>, sortValue: (t) => t.name },
  { key: 'brands', label: 'แบรนด์ที่ต้องเติม', render: (t) => (t.brands.length ? <span className="aoo-chips">{t.brands.map((b) => <BrandLogo key={b} brand={b} />)}</span> : '-'), sortValue: (t) => t.brands.length },
  { key: 'items', label: 'รายการ', align: 'right', render: (t) => (t.items ? <b>{n0(t.items)}</b> : '-'), sortValue: (t) => t.items },
  { key: 'pcs', label: `ชิ้น (พอ ${nDays} วัน)`, align: 'right', render: (t) => (t.pcs ? n0(t.pcs) : '-'), sortValue: (t) => t.pcs },
  { key: 'value', label: 'มูลค่าราคาป้าย', align: 'right', render: (t) => (t.value ? baht(t.value) : '-'), sortValue: (t) => t.value },
  { key: 'check', label: 'เช็กการรับของ', hideMobile: true, render: (t) => (t.check.length ? <span className="aoo-chips">{t.check.map((b) => <BrandLogo key={b} brand={b} />)}</span> : '-'), sortValue: (t) => t.check.length },
  { key: 'status', label: 'สถานะ', render: (t) => <Pill tone={PLAN_STATUS[t.status].tone}>{PLAN_STATUS[t.status].label}</Pill>, sortValue: (t) => PLAN_STATUS[t.status].rank },
]

function Stock({ lines, onPick }: { lines: Line[]; onPick: (b: string) => void }) {
  const out = (l: Line) => l.plan.stockRows.filter((r) => r.qty === 0).length
  const neg = (l: Line) => l.plan.stockRows.filter((r) => r.qty < 0).length
  const sum = (f: (l: Line) => number) => lines.reduce((a, l) => a + f(l), 0)
  const value = sum((l) => l.plan.tot.stockValue)
  const rows = [...lines].sort((a, b) => b.plan.tot.stockValue - a.plan.tot.stockValue)
  const cols: DataGridColumn<Line>[] = [
    { key: 'brand', label: 'แบรนด์', alwaysVisible: true, mobilePrimary: true, grow: true, render: (l) => brandCell(l.brand), sortValue: (l) => brandLabel(l.brand) },
    { key: 'value', label: 'มูลค่าสต็อก', align: 'right', render: (l) => <span><b>{baht(l.plan.tot.stockValue)}</b> <span className="text-xs text-[var(--fg-3)]">{pct(l.plan.tot.stockValue, value)}</span></span>, sortValue: (l) => l.plan.tot.stockValue },
    { key: 'qty', label: 'ชิ้น', align: 'right', render: (l) => n0(l.plan.tot.stock), sortValue: (l) => l.plan.tot.stock },
    { key: 'stores', label: 'สาขา', align: 'right', render: (l) => n0(l.plan.stores.length), sortValue: (l) => l.plan.stores.length },
    { key: 'out', label: 'หมด (0)', align: 'right', render: (l) => n0(out(l)), sortValue: out },
    { key: 'neg', label: 'ติดลบ', align: 'right', render: (l) => n0(neg(l)), sortValue: neg },
    { key: 'date', label: 'สต็อก ณ', hideMobile: true, render: (l) => thDate(l.data.stockDate), sortValue: (l) => l.data.stockDate ?? '' },
  ]
  return (
    <>
      <StatGrid cols={4}>
        <StatCard variant="soft" label="มูลค่าสต็อกที่สาขา" value={baht(value)} icon={Boxes} tone="sky" hint="ราคาป้าย ทุกแบรนด์" />
        <StatCard variant="soft" label="จำนวน" value={n0(sum((l) => l.plan.tot.stock))} unit="ชิ้น" icon={Boxes} tone="success" hint={`${lines.length} แบรนด์`} />
        <StatCard variant="soft" label="หมด (0)" value={n0(sum(out))} unit="รายการ" icon={AlertTriangle} tone="danger" hint="สินค้า × สาขา ที่เหลือ 0" />
        <StatCard variant="soft" label="ติดลบ" value={n0(sum(neg))} unit="รายการ" icon={PackageSearch} tone="grape" hint="ขายเกินยอดรับในระบบห้าง" />
      </StatGrid>
      <SectionCard flush title="สต็อกแยกแบรนด์" description="กดแบรนด์เพื่อดูสต็อกรายสาขา × สินค้า">
        <DataGrid storageKey="retail-all-stock" columns={cols} data={rows} getRowId={(l) => l.brand} onRowClick={(l) => onPick(l.brand)} />
      </SectionCard>
    </>
  )
}

type GpLine = BillingSum & { profit: number | null }

function Gp({ lines, store, q, from, until, onPick }: { lines: Line[]; store: string | null; q: string; from: string; until: string; onPick: (b: string) => void }) {
  const withGp = lines.filter((l) => l.data.billing)
  const anyCost = withGp.some((l) => l.data.cost)
  // billing periods (half months) that overlap the picked date range, same filter as the brand tab
  const rows: GpLine[] = withGp.map((l) => {
    const list = ((l.data.billing ?? []) as unknown as BillingRow[])
      .filter((r) => r.period_to >= from && r.period_from <= until && (!store || r.store_no === store) && matchProduct({ sku: r.upc ?? '', name: r.product_name, barcode: r.upc }, q))
    const s = sumBilling(list, () => [l.brand, brandLabel(l.brand)])[0]
    if (!s) return null
    // PC share per billing period, scaled to the filtered part of each period (same rule as the brand tab)
    const all = (l.data.billing ?? []) as unknown as BillingRow[]
    const full = new Map<string, number>()
    for (const r of all) full.set(r.period_from, (full.get(r.period_from) ?? 0) + Number(r.gross))
    const pc = pcCost(sumBilling(list, (r) => [r.period_from, r.period_from]), full, l.data.pc?.byPeriod)
    return { ...s, profit: l.data.cost ? estProfit(s.net, s.gross, l.data.cost.pct) - pc : null }
  }).filter((x): x is GpLine => !!x).sort((a, b) => b.gross - a.gross)
  if (!rows.length) return <EmptyState icon={<Wallet />} title="ยังไม่มีข้อมูล GP ในช่วงนี้" body="ดึงจากรายงานรอบบิลของห้าง (ทุกครึ่งเดือน) ตั้งแต่ ก.ย. 2569" />
  const t = rows.reduce((a, r) => ({ gross: a.gross + r.gross, disc: a.disc + r.disc, gp: a.gp + r.gp, share: a.share + r.share, net: a.net + r.net, profit: a.profit + (r.profit ?? 0) }), { gross: 0, disc: 0, gp: 0, share: 0, net: 0, profit: 0 })
  const paid = (s: { gross: number; disc: number }) => s.gross - s.disc
  const cols: DataGridColumn<GpLine>[] = [
    { key: 'brand', label: 'แบรนด์', alwaysVisible: true, mobilePrimary: true, grow: true, render: (r) => brandCell(r.key), sortValue: (r) => r.label },
    { key: 'gross', label: 'ยอดขายราคาป้าย', align: 'right', render: (r) => baht(r.gross), sortValue: (r) => r.gross },
    { key: 'disc', label: 'ส่วนลดให้ลูกค้า', align: 'right', render: (r) => <span>{baht(r.disc)} <span className="text-xs text-[var(--fg-3)]">{pct(r.disc, r.gross)}</span></span>, sortValue: (r) => r.disc },
    { key: 'gp', label: 'GP ห้าง (% ของราคาป้าย)', align: 'right', render: (r) => <span>{baht(r.gp)} <span className="text-xs text-[var(--fg-3)]">{pct(r.gp, r.gross)}</span></span>, sortValue: (r) => r.gp },
    { key: 'share', label: 'ส่วนลดที่เราออก', align: 'right', render: (r) => baht(r.share), sortValue: (r) => r.share },
    { key: 'net', label: 'ห้างจ่ายเรา', align: 'right', render: (r) => <span><b>{baht(r.net)}</b> <span className="text-xs text-[var(--fg-3)]">{pct(r.net, paid(r))}</span></span>, sortValue: (r) => r.net },
    ...(anyCost ? [{
      key: 'profit', label: 'กำไรโดยประมาณ (% ของราคาป้าย)', align: 'right' as const,
      render: (r: GpLine) => (r.profit == null ? '-' : <span><b>{baht(r.profit)}</b> <span className="text-xs text-[var(--fg-3)]">{pct(r.profit, r.gross)}</span></span>),
      sortValue: (r: GpLine) => r.profit ?? 0,
    }] : []),
  ]
  return (
    <>
      <StatGrid cols={anyCost ? 5 : 4}>
        <StatCard variant="soft" label="ยอดขายราคาป้าย" value={baht(t.gross)} tone="success" hint={`${rows.length} แบรนด์`} />
        <StatCard variant="soft" label="ลูกค้าจ่ายจริง" value={baht(paid(t))} tone="warning" hint={`ลดให้ลูกค้า ${pct(t.disc, t.gross)}`} />
        <StatCard variant="soft" label="ห้างหัก (GP + ส่วนลดที่เราออก)" value={baht(t.gp + t.share)} tone="danger" hint={`GP ${pct(t.gp, t.gross)} · เราออกส่วนลด ${pct(t.share, t.gross)}`} />
        <StatCard variant="soft" label="ห้างจ่ายเรา" value={baht(t.net)} tone="grape" hint={`${pct(t.net, paid(t))} ของที่ลูกค้าจ่าย`} />
        {anyCost && <StatCard variant="soft" label="กำไรโดยประมาณ (แอดมิน)" value={baht(t.profit)} tone={t.profit > 0 ? 'success' : 'danger'} hint={`${pct(t.profit, t.gross)} ของราคาป้าย · ถอด VAT · หักค่า PC แล้ว`} />}
      </StatGrid>
      <SectionCard flush title="GP แยกแบรนด์" description="รอบบิลที่อยู่ในช่วงวันที่ที่เลือก · กำไร = ห้างจ่ายเรา ถอด VAT 7% − ต้นทุนนำเข้าเฉลี่ยของแบรนด์ (SRP) − ค่า PC ที่แชร์ · กดแบรนด์เพื่อดูรายรอบบิล">
        <DataGrid storageKey="retail-all-gp" columns={cols} data={rows} getRowId={(r) => r.key} onRowClick={(r) => onPick(r.key)} />
      </SectionCard>
    </>
  )
}
