'use client'

// บาร์โค้ดที่ห้าง (owner 26 Dec 2569) — the same book as 01-AGD/20-accounts/store-barcodes.xlsx, on the web.
// Central = real product barcodes · The Mall = GROUP barcodes (one per brand × price step; every item of the brand
// scans the same one). Known The Mall articles not seen in M-SIS yet come from lib/constants/retailArticles.json.

import { useMemo } from 'react'
import { DataGrid, Pill, type DataGridColumn } from '@/components/aoo'
import { SectionCard } from '@/components/shared'
import { BrandLogo } from '@/components/shared/BrandBadge'
import { brandLabel } from '@/lib/constants/brands'
import { RETAIL_ARTICLES, retailChain, type RetailChain } from '@/lib/constants/retailBrands'
import { matchProduct } from '@/lib/retail/plan'
import { articleStep } from '@/lib/retail/barcodes.mjs'
import { baht } from '@/lib/retail/format'
import type { RetailBrandData } from '@/lib/services/retail/retailRead'

interface Line {
  id: string
  brand: string
  sku: string
  barcode: string | null
  name: string
  detail: string
  price: number | null
  /** group barcodes: has The Mall booked stock/sales on it yet */
  seen: boolean
  since: string | null
}

export default function BarcodeView({ chain, list, q, showBrand }: { chain: RetailChain; list: RetailBrandData[]; q: string; showBrand: boolean }) {
  const group = retailChain(chain)?.barcodes === 'group'
  const rows = useMemo(() => {
    const out: Line[] = []
    for (const d of list) {
      const known = RETAIL_ARTICLES.filter((a) => a.chain === chain && a.brand === d.brand)
      for (const p of d.products) {
        out.push({
          id: `${d.brand}|${p.sku}`, brand: d.brand, sku: p.sku, barcode: p.barcode, name: p.name ?? p.sku,
          detail: [p.model, p.color && p.color !== '0' ? p.color : null, p.size].filter(Boolean).join(' · '),
          price: p.price, seen: true, since: known.find((a) => a.sku === p.sku)?.since ?? null,
        })
      }
      for (const a of known) {
        if (!d.products.some((p) => p.sku === a.sku)) out.push({ id: `${d.brand}|${a.sku}`, brand: d.brand, sku: a.sku, barcode: a.barcode, name: a.name, detail: '', price: null, seen: false, since: a.since })
      }
    }
    return out.filter((r) => matchProduct({ sku: r.sku, name: r.name, barcode: r.barcode }, q))
      .sort((a, b) => brandLabel(a.brand).localeCompare(brandLabel(b.brand)) || a.name.localeCompare(b.name))
  }, [list, chain, q])

  const cols: DataGridColumn<Line>[] = [
    ...(showBrand ? [{ key: 'brand', label: 'แบรนด์', render: (r: Line) => <span className="aoo-thumb-row"><BrandLogo brand={r.brand} size="sm" /><span>{brandLabel(r.brand)}</span></span>, sortValue: (r: Line) => brandLabel(r.brand) }] : []),
    { key: 'barcode', label: 'บาร์โค้ด', alwaysVisible: true, mobilePrimary: true, render: (r) => <b>{r.barcode ?? '-'}</b>, sortValue: (r) => r.barcode ?? '' },
    { key: 'name', label: group ? 'ชื่อกลุ่ม' : 'ชื่อสินค้า', grow: true, render: (r) => r.name, sortValue: (r) => r.name },
    { key: 'sku', label: group ? 'รหัสสินค้า (Article)' : 'รหัสสินค้าห้าง', render: (r) => r.sku, sortValue: (r) => r.sku },
    ...(group
      ? [
          { key: 'step', label: 'ขั้นราคา', render: (r: Line) => articleStep(r.name) || '-', sortValue: (r: Line) => articleStep(r.name) },
          { key: 'seen', label: 'ในระบบห้าง', render: (r: Line) => (r.seen ? <Pill tone="success">มียอด/สต็อกแล้ว</Pill> : <Pill tone="neutral">ยังไม่มียอด</Pill>), sortValue: (r: Line) => (r.seen ? 0 : 1) },
        ]
      : [
          { key: 'detail', label: 'รุ่น · สี · ขนาด', hideMobile: true, render: (r: Line) => r.detail || '-', sortValue: (r: Line) => r.detail },
          { key: 'price', label: 'ราคาป้าย', align: 'right' as const, render: (r: Line) => (r.price ? baht(r.price) : '-'), sortValue: (r: Line) => r.price ?? 0 },
        ]),
  ]

  return (
    <>
      <div className="rounded-xl bg-gray-50 p-3 text-sm">
        {group
          ? '📦 The Mall ใช้บาร์โค้ดกลุ่ม: 1 บาร์โค้ดต่อแบรนด์ต่อขั้นราคา ทุกชิ้นของแบรนด์นั้นสแกนบาร์โค้ดเดียวกัน — ระบบห้างจึงไม่มียอดขายหรือสต็อกรายชิ้น · ขายของแบรนด์ไหนต้องสแกนบาร์โค้ดของแบรนด์นั้น (J\'adore ห้ามใช้บาร์โค้ด Hape)'
          : '📦 ห้างนี้ใช้บาร์โค้ดสินค้าจริงรายชิ้น (บาร์โค้ดบนกล่อง) · รหัสสินค้าห้าง = รหัสที่ห้างตั้งเอง'}
      </div>
      <SectionCard flush title="บาร์โค้ดที่ห้าง" description={`${rows.length} รายการ · ไฟล์ Excel ทุกห้างอยู่ที่ 01-AGD/20-accounts/store-barcodes.xlsx`}>
        <DataGrid storageKey={`retail-barcodes-${group ? 'group' : 'product'}`} columns={cols} data={rows} getRowId={(r) => r.id} defaultRecordsPerPage={50} pageResetKey={`${chain}|${q}`} emptyMessage="ยังไม่มีบาร์โค้ดของแบรนด์นี้ที่ห้างนี้" />
      </SectionCard>
    </>
  )
}
