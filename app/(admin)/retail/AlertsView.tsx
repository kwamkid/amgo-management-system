'use client'

// /retail แจ้งเตือน (owner 26 Dec 2569): store × product alerts in six tabs (lib/retail/alerts.ts) for one brand or all.
// Tick rows → "เปิดใบจัดของ" for their stores or "ส่งของแล้ว" (hidden until the stock moves, max 7 days) · row click → that store's picking list.

import { useMemo, useState } from 'react'
import { BellRing } from 'lucide-react'
import { Button, DataGrid, EmptyState, Pill, SelectMenu, StatusTabs, type DataGridColumn } from '@/components/aoo'
import { SectionCard } from '@/components/shared'
import { BrandLogo } from '@/components/shared/BrandBadge'
import { brandLabel } from '@/lib/constants/brands'
import { ackLabel, ALERT_KINDS, ALERT_ORDER, buildAlerts, type AlertKind, type AlertRow } from '@/lib/retail/alerts'
import { buildPlan } from '@/lib/retail/plan'
import { n0, thDate } from '@/lib/retail/format'
import type { RetailBrandData } from '@/lib/services/retail/retailRead'
import { daysCell, FilterChips, productCell } from './parts'

const DEAD = [14, 30, 60].map((n) => ({ value: String(n), label: `ไม่มีขายนาน = ${n} วัน` }))

/** one tick for the server: which alert, and the stock it was ticked at */
export type AckItem = { brand: string; store_no: string; sku: string; kind: AlertKind; qty: number }

export default function AlertsView({ list, from, until, nDays, store, q, latest, onOpenStores, onAck }: {
  /** raw brand data (sales reach back ≥ 62 days) */
  list: RetailBrandData[]
  from: string
  until: string
  nDays: number
  store: string | null
  q: string
  /** chain's newest sales date */
  latest: string
  onOpenStores: (storeNos: string[]) => void
  /** save / undo "ส่งของแล้ว" (the shell updates its data at once and reverts on failure) */
  onAck: (items: AckItem[], done: boolean) => void
}) {
  const [done, setDone] = useState<'todo' | 'done'>('todo')
  const [kind, setKind] = useState<AlertKind>('out')
  const [dead, setDead] = useState('30')
  const [picked, setPicked] = useState<Set<string>>(() => new Set())
  const many = list.length > 1
  const { rows, prod } = useMemo(() => {
    const rows: AlertRow[] = []
    const prod = new Map<string, { name: string; image: string | null; barcode: string | null }>()
    for (const d of list) {
      const shown = { ...d, history: d.sales, sales: d.sales.filter((r) => r.sale_date >= from && r.sale_date <= until) }
      const plan = buildPlan(shown, from, until, nDays, { store, q })
      for (const p of plan.products) prod.set(`${d.brand}|${p.sku}`, { name: p.name, image: p.image, barcode: p.barcode })
      rows.push(...buildAlerts(d.brand, plan, d.sales, latest, Number(dead), d.acks))
    }
    return { rows, prod }
  }, [list, from, until, nDays, store, q, latest, dead])
  // tab counts = still to do; ticked ones wait under "ทำแล้ว" until the stock moves
  const count = (k: AlertKind) => rows.filter((r) => r.kind === k && !r.ack).length
  const inKind = rows.filter((r) => r.kind === kind)
  const doneCount = inKind.filter((r) => r.ack).length
  const shown = inKind.filter((r) => (done === 'done' ? !!r.ack : !r.ack))
    .sort((a, b) => a.daysLeft - b.daysLeft || b.sold - a.sold || b.refill - a.refill || a.store.localeCompare(b.store))
  const info = (r: AlertRow) => prod.get(`${r.brand}|${r.sku}`)
  const lastCell = (r: AlertRow) => (r.lastSale ? thDate(r.lastSale) : 'ยังไม่เคยขาย')
  const dead_ = kind === 'dead_out' || kind === 'dead_stock'
  const cols: DataGridColumn<AlertRow>[] = [
    { key: 'store', label: 'สาขา', mobilePrimary: true, render: (r) => <span>{r.store} <span className="text-xs text-[var(--fg-3)]">{r.store_no}</span></span>, sortValue: (r) => r.store },
    ...(many ? [{ key: 'brand', label: 'แบรนด์', render: (r: AlertRow) => <BrandLogo brand={r.brand} />, sortValue: (r: AlertRow) => brandLabel(r.brand) }] : []),
    { key: 'name', label: 'สินค้า', alwaysVisible: true, grow: true, render: (r) => productCell({ name: info(r)?.name ?? r.sku, sku: r.sku, image: info(r)?.image ?? null }), sortValue: (r) => info(r)?.name ?? r.sku },
    { key: 'barcode', label: 'บาร์โค้ด', hideMobile: true, defaultVisible: false, render: (r) => info(r)?.barcode ?? '-' },
    { key: 'qty', label: 'คงเหลือ', align: 'right', render: (r) => (r.qty < 0 ? <Pill tone="grape">{n0(r.qty)}</Pill> : r.qty === 0 ? <Pill tone="danger">0</Pill> : n0(r.qty)), sortValue: (r) => r.qty },
    ...(dead_ ? [] : [
      { key: 'sold', label: 'ขายในช่วงนี้', align: 'right' as const, render: (r: AlertRow) => n0(r.sold), sortValue: (r: AlertRow) => r.sold },
      { key: 'left', label: 'พอขาย (วัน)', align: 'right' as const, render: (r: AlertRow) => (r.qty < 0 ? '-' : daysCell(r.avg, r.daysLeft, r.qty < 0 ? 'check' : 'ok')), sortValue: (r: AlertRow) => (Number.isFinite(r.daysLeft) ? r.daysLeft : 9999) },
    ]),
    ...(kind === 'out' || kind === 'soon' || kind === 'refill' ? [{ key: 'refill', label: `ต้องเติม (พอ ${nDays} วัน)`, align: 'right' as const, render: (r: AlertRow) => <b>{n0(r.refill)}</b>, sortValue: (r: AlertRow) => r.refill }] : []),
    { key: 'last', label: 'ขายล่าสุด', align: 'right', render: lastCell, sortValue: (r) => r.lastSale ?? '' },
    ...(done === 'done' ? [{ key: 'by', label: 'ทำแล้วโดย', render: (r: AlertRow) => <span>{r.ack?.name ?? '-'} <span className="text-xs text-[var(--fg-3)]">{r.ack ? thDate(r.ack.at.slice(0, 10)) : ''}</span></span>, sortValue: (r: AlertRow) => r.ack?.at ?? '' }] : []),
    {
      key: 'act', label: '', alwaysVisible: true,
      render: (r) => (
        <span onClick={(e) => e.stopPropagation()}>
          <Button variant={done === 'done' ? 'ghost' : 'secondary'} size="sm" onClick={() => ack([r], done === 'todo')}>{done === 'done' ? 'ยกเลิก' : ackLabel(r.kind)}</Button>
        </span>
      ),
    },
  ]
  const ack = (list: AlertRow[], on: boolean) => {
    onAck(list.map((r) => ({ brand: r.brand, store_no: r.store_no, sku: r.sku, kind: r.kind, qty: r.qty })), on)
    setPicked(new Set())
  }
  const sel = shown.filter((r) => picked.has(r.id))
  return (
    <div className="flex flex-col gap-4">
      <StatusTabs
        fill
        ariaLabel="ประเภทแจ้งเตือน"
        activeKey={kind}
        onSelect={(k) => { setKind(k as AlertKind); setPicked(new Set()) }}
        tabs={ALERT_ORDER.map((k) => ({ key: k, label: ALERT_KINDS[k].label, count: n0(count(k)), tone: ALERT_KINDS[k].tone }))}
      />
      <SectionCard
        flush
        title={`${ALERT_KINDS[kind].label} · ${n0(shown.length)} รายการ`}
        description={done === 'done'
          ? `กด${ackLabel(kind)}แล้ว — ซ่อนไว้จนกว่าสต็อกสาขานั้นจะเปลี่ยน (ของเข้า) หรือครบ 7 วัน แล้วระบบจะเช็กใหม่`
          : `${ALERT_KINDS[kind].hint} · นับรายสาขา × สินค้า · ไม่รวมสินค้าที่ติ๊กเลิกนำเข้า · ข้อมูลขายถึง ${thDate(latest)}`}
        actions={(
          <>
            {sel.length > 0 && (
              <>
                <Button variant="ghost" onClick={() => setPicked(new Set())}>ล้าง</Button>
                {done === 'todo'
                  ? <Button variant="secondary" onClick={() => ack(sel, true)}>{ackLabel(kind)} {sel.length} รายการ</Button>
                  : <Button variant="secondary" onClick={() => ack(sel, false)}>ยกเลิก {sel.length} รายการ</Button>}
                <Button variant="primary" onClick={() => onOpenStores([...new Set(sel.map((r) => r.store_no))])}>
                  เปิดใบจัดของ {new Set(sel.map((r) => r.store_no)).size} สาขา
                </Button>
              </>
            )}
            <FilterChips inline value={done} onChange={(v) => { setDone(v); setPicked(new Set()) }} items={[['todo', 'ต้องทำ', inKind.length - doneCount], ['done', 'ทำแล้ว', doneCount]]} />
            {dead_ && <SelectMenu size="sm" value={dead} options={DEAD} onChange={(v) => setDead(v ?? '30')} ariaLabel="ไม่มีขายนานกี่วัน" />}
          </>
        )}
      >
        {shown.length ? (
          <DataGrid
            key={`${kind}-${done}`}
            storageKey={`retail-alerts-${dead_ ? 'dead' : kind === 'neg' ? 'neg' : 'refill'}${many ? '-all' : ''}`}
            columns={cols}
            data={shown}
            getRowId={(r) => r.id}
            onRowClick={(r) => onOpenStores([r.store_no])}
            selectedIds={picked}
            onSelectionChange={setPicked}
            defaultRecordsPerPage={50}
            pageResetKey={`${kind}|${done}`}
          />
        ) : (
          <EmptyState icon={<BellRing />} title={done === 'done' ? 'ยังไม่มีรายการที่ทำแล้ว' : 'ไม่มีรายการในแท็บนี้'} body={done === 'done' ? `กด "${ackLabel(kind)}" ที่แถวในแท็บต้องทำ` : 'ดีมาก — ไม่มีอะไรต้องทำในหมวดนี้'} />
        )}
      </SectionCard>
    </div>
  )
}
