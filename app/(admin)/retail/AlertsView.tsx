'use client'

// /retail แจ้งเตือน (owner 26 Dec 2569): store × product alerts in six tabs (lib/retail/alerts.ts) for one brand or all.
// Tick rows → "เปิดใบจัดของ" for their stores · row click → that store's picking list.

import { useMemo, useState } from 'react'
import { BellRing } from 'lucide-react'
import { Button, DataGrid, EmptyState, Pill, SelectMenu, StatusTabs, type DataGridColumn } from '@/components/aoo'
import { SectionCard } from '@/components/shared'
import { BrandLogo } from '@/components/shared/BrandBadge'
import { brandLabel } from '@/lib/constants/brands'
import { ALERT_KINDS, ALERT_ORDER, buildAlerts, type AlertKind, type AlertRow } from '@/lib/retail/alerts'
import { buildPlan } from '@/lib/retail/plan'
import { n0, thDate } from '@/lib/retail/format'
import type { RetailBrandData } from '@/lib/services/retail/retailRead'
import { daysCell, productCell } from './parts'

const DEAD = [14, 30, 60].map((n) => ({ value: String(n), label: `ไม่มีขายนาน = ${n} วัน` }))

export default function AlertsView({ list, from, until, nDays, store, q, latest, onOpenStores }: {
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
}) {
  const [kind, setKind] = useState<AlertKind>('out')
  const [dead, setDead] = useState('30')
  const [picked, setPicked] = useState<Set<string>>(() => new Set())
  const many = list.length > 1
  const { rows, prod } = useMemo(() => {
    const rows: AlertRow[] = []
    const prod = new Map<string, { name: string; image: string | null; barcode: string | null }>()
    for (const d of list) {
      const shown = { ...d, sales: d.sales.filter((r) => r.sale_date >= from && r.sale_date <= until) }
      const plan = buildPlan(shown, from, until, nDays, { store, q })
      for (const p of plan.products) prod.set(`${d.brand}|${p.sku}`, { name: p.name, image: p.image, barcode: p.barcode })
      rows.push(...buildAlerts(d.brand, plan, d.sales, latest, Number(dead)))
    }
    return { rows, prod }
  }, [list, from, until, nDays, store, q, latest, dead])
  const count = (k: AlertKind) => rows.filter((r) => r.kind === k).length
  const shown = rows.filter((r) => r.kind === kind)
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
  ]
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
        description={`${ALERT_KINDS[kind].hint} · นับรายสาขา × สินค้า · ไม่รวมสินค้าที่ติ๊กเลิกนำเข้า · ข้อมูลขายถึง ${thDate(latest)}`}
        actions={(
          <>
            {picked.size > 0 && (
              <>
                <Button variant="ghost" onClick={() => setPicked(new Set())}>ล้าง</Button>
                <Button variant="primary" onClick={() => onOpenStores([...new Set(shown.filter((r) => picked.has(r.id)).map((r) => r.store_no))])}>
                  เปิดใบจัดของ {new Set(shown.filter((r) => picked.has(r.id)).map((r) => r.store_no)).size} สาขา
                </Button>
              </>
            )}
            {dead_ && <SelectMenu size="sm" value={dead} options={DEAD} onChange={(v) => setDead(v ?? '30')} ariaLabel="ไม่มีขายนานกี่วัน" />}
          </>
        )}
      >
        {shown.length ? (
          <DataGrid
            key={kind}
            storageKey={`retail-alerts-${dead_ ? 'dead' : kind === 'neg' ? 'neg' : 'refill'}${many ? '-all' : ''}`}
            columns={cols}
            data={shown}
            getRowId={(r) => r.id}
            onRowClick={(r) => onOpenStores([r.store_no])}
            selectedIds={picked}
            onSelectionChange={setPicked}
            defaultRecordsPerPage={50}
            pageResetKey={kind}
          />
        ) : (
          <EmptyState icon={<BellRing />} title="ไม่มีรายการในแท็บนี้" body="ดีมาก — ไม่มีอะไรต้องทำในหมวดนี้" />
        )}
      </SectionCard>
    </div>
  )
}
