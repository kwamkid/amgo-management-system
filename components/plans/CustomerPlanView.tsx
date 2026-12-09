'use client'

// Customer plan page (public link for a store's buyer): masthead AGD × partner logo · intro · underline tabs
// (register first, then tiers) with item count on the same line · central Export (Excel/CSV) · PDQ pictures
// full width · table | picture switch · full DataGrid (resize, rows per page, pagination, phone cards).
// Built only from central pieces (components/aoo + components/shared) — look lives in globals.css `.cust-plan*`.
import { useMemo, useState } from 'react'
import { LayoutGrid, Table2 } from 'lucide-react'
import {
  DataGrid, type DataGridColumn, ExportMenu, FxBackdrop, ItemTiles, Lightbox, type LightboxItem, StatusTabs, UnderlineTabs,
} from '@/components/aoo'
import Segmented from '@/components/shared/Segmented'
import { DEFAULT_RECORDS_PER_PAGE } from '@/components/aoo/data-table'
import { planAsset, type CustomerPlan, type PlanItem, type PlanSection } from '@/lib/plans/customerPlans'
import type { ExportSheet } from '@/lib/utils/tableExport'

const baht = (n?: number) => (n == null ? '' : `฿${n.toLocaleString()}`)

/** Quantity as a vivid chip — one colour per quantity column (tier 1/2/3/total), `.cust-plan__qty[data-c]` */
function Qty({ n, c, label }: { n?: number; c: number; label?: string }) {
  return (
    <span className="cust-plan__qty" data-c={c % 4}>
      {label && <span className="cust-plan__qty-label">{label}</span>}
      {n ?? '–'}
    </span>
  )
}

/** Quantity columns of a section: `qty_cols` (register: per tier + total) or one per-branch column */
function qtyColumns(plan: CustomerPlan, s: PlanSection): { key: string; label: string; get: (i: PlanItem) => number | undefined }[] {
  if (s.qty_cols?.length) {
    return s.qty_cols.map(c => ({
      key: `qty:${c}`,
      label: c,
      get: (i: PlanItem) => (i.qty && typeof i.qty === 'object' ? (i.qty[c] ?? undefined) : undefined),
    }))
  }
  return [{ key: 'qty', label: plan.qty_label || 'จำนวน', get: (i: PlanItem) => (typeof i.qty === 'number' ? i.qty : undefined) }]
}

function exportSheets(plan: CustomerPlan, sections: PlanSection[], first: PlanSection): ExportSheet<PlanItem>[] {
  const ordered = [first, ...sections.filter(s => s !== first)]
  return ordered.map(s => ({
    name: s.sheet || s.tab || s.title,
    rows: s.items,
    columns: [
      { label: 'SKU', value: i => i.sku, width: 12 },
      { label: 'Barcode', value: i => i.barcode, width: 16 },
      { label: 'ชื่อสินค้า', value: i => i.name, width: 36 },
      { label: 'รายละเอียด', value: i => i.detail, width: 16 },
      { label: 'ราคาขายปลีก', value: i => i.price, width: 12 },
      ...qtyColumns(plan, s).map(q => ({ label: q.label, value: (i: PlanItem) => q.get(i), width: 12 })),
    ],
  }))
}

export function CustomerPlanView({ plan }: { plan: CustomerPlan }) {
  const [opt, setOpt] = useState(plan.options?.[0]?.id ?? '')
  const option = plan.options?.find(o => o.id === opt) ?? plan.options?.[0]
  const sections = option?.sections ?? plan.sections
  const intro = option ? option.intro : plan.intro
  const [tab, setTab] = useState(sections[0]?.id ?? '')
  const [view, setView] = useState<'table' | 'tiles'>('table')
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(plan.page_size ?? DEFAULT_RECORDS_PER_PAGE)
  const [zoom, setZoom] = useState<{ media: LightboxItem[]; index: number } | null>(null)

  const section = sections.find(s => s.id === tab) ?? sections[0]
  const qcols = useMemo(() => qtyColumns(plan, section), [plan, section])
  const itemZoom = useMemo<LightboxItem[]>(
    () => section.items.map(i => ({ url: planAsset(i.zoom || i.img) ?? '', alt: i.name, note: i.sku })),
    [section],
  )
  const openItem = (i: PlanItem) => setZoom({ media: itemZoom, index: section.items.indexOf(i) })

  const columns = useMemo<DataGridColumn<PlanItem>[]>(() => [
    {
      key: 'img', label: 'รูป', alwaysVisible: true, defaultWidth: 72, resizable: false, sortable: false, hideMobile: true,
      render: i => i.img ? (
        <button type="button" className="cust-plan__thumb" onClick={() => openItem(i)} aria-label={i.name}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={planAsset(i.img)} alt="" loading="lazy" />
        </button>
      ) : null,
    },
    { key: 'sku', label: 'SKU', defaultWidth: 100, render: i => <span className="cust-plan__mono">{i.sku}</span> },
    { key: 'barcode', label: 'Barcode', defaultWidth: 140, render: i => <span className="cust-plan__mono">{i.barcode}</span> },
    { key: 'code', label: 'รหัสรุ่น', defaultWidth: 100, defaultVisible: false, render: i => <span className="cust-plan__mono">{i.code}</span> },
    {
      key: 'name', label: 'ชื่อสินค้า', alwaysVisible: true, grow: true, defaultWidth: 280,
      sortValue: i => i.name,
      render: i => (
        <div>
          <div className="cust-plan__name">{i.name}</div>
          {i.detail && <div className="cust-plan__sub">{i.detail}</div>}
        </div>
      ),
    },
    { key: 'price', label: 'ราคาขายปลีก', align: 'right', defaultWidth: 110, render: i => baht(i.price) },
    { key: 'status', label: 'สถานะ', defaultWidth: 100, defaultVisible: false, render: i => i.status },
    ...qcols.map<DataGridColumn<PlanItem>>((q, qi) => ({
      key: q.key, label: q.label, align: 'right', defaultWidth: 100,
      sortValue: i => q.get(i),
      render: i => <Qty n={q.get(i)} c={qi} />,
    })),
  // eslint-disable-next-line react-hooks/exhaustive-deps -- openItem only reads the section
  ], [qcols, itemZoom])

  const totalPages = Math.max(1, Math.ceil(section.items.length / perPage))

  return (
    <div className="cust-plan" data-theme={plan.theme ?? 'light'}>
      {/* optional moving background — off by default (owner 9 Dec: plain page) */}
      <FxBackdrop fx={plan.page_fx ?? 'none'} cover="page" />
      <div className="cust-plan__inner">
        <header className="cust-plan__mast">
        <div className="cust-plan__logos">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/pricelist/brand/agd.png" alt="AG Dragon" className="cust-plan__logo" />
          {plan.partner_logo && (
            <>
              <span className="cust-plan__x">×</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={planAsset(plan.partner_logo)} alt={plan.partner ?? ''} className="cust-plan__logo" />
            </>
          )}
        </div>
        <h1 className="cust-plan__title">{plan.title}</h1>
        <p className="cust-plan__meta">{plan.customer}{plan.date ? ` · ${plan.date}` : ''}</p>
        </header>

      {plan.options && (
        <StatusTabs
          ariaLabel="ตัวเลือกแผน"
          fill
          activeKey={option?.id ?? null}
          onSelect={k => { setOpt(k); setPage(1) }}
          tabs={plan.options.map(o => ({ key: o.id, label: o.label, count: o.count, hint: o.hint, tone: o.tone, art: planAsset(o.art) }))}
        />
      )}

      {intro && (
        <section className="cust-plan__intro">
          {intro.text && <p>{intro.text}</p>}
          {intro.points?.length ? <ol>{intro.points.map((p, i) => <li key={i}>{p}</li>)}</ol> : null}
        </section>
      )}

      <UnderlineTabs
        ariaLabel="ส่วนของแผน"
        variant="boxed"
        value={section.id}
        onChange={v => { setTab(v); setPage(1) }}
        tabs={sections.map(s => ({ value: s.id, label: s.tab || s.title, count: s.items.length }))}
      />

      <section className="cust-plan__section" role="tabpanel">
        <h2 className="cust-plan__h2">{section.title}</h2>
        {section.note && <p className="cust-plan__note">{section.note}</p>}

        {section.media?.length ? (
          <div className="cust-plan__media">
            {section.media.map((m, idx) => (
              <figure key={m.src}>
                <button
                  type="button"
                  onClick={() => setZoom({
                    media: section.media!.map(x => ({ url: planAsset(x.src) ?? '', kind: x.type, alt: x.caption, note: x.caption })),
                    index: idx,
                  })}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={planAsset(m.src)} alt={m.caption ?? ''} loading="lazy" />
                </button>
                {m.caption && <figcaption>{m.caption}</figcaption>}
              </figure>
            ))}
          </div>
        ) : null}

        {/* table tools sit right above the table: Export + table | picture */}
        <div className="cust-plan__bar">
          <ExportMenu
            fileName={[...plan.path.split('/'), option?.id].filter(Boolean).join('-')}
            sheets={() => exportSheets(plan, sections, section)}
            files={plan.central_form ? [{ label: plan.central_form.label, href: planAsset(plan.central_form.out)! }] : []}
          />
          <Segmented
            value={view}
            onChange={v => setView(v as 'table' | 'tiles')}
            options={[
              { value: 'table', label: 'ตาราง', icon: Table2 },
              { value: 'tiles', label: 'รูป', icon: LayoutGrid },
            ]}
          />
        </div>

        {view === 'table' ? (
          <DataGrid<PlanItem>
            key={section.id}
            storageKey={`cust-plan:${plan.path}:${section.qty_cols ? 'register' : 'tier'}`}
            columns={columns}
            data={section.items}
            allRows={section.items}
            getRowId={i => i.sku}
            currentPage={page}
            totalPages={totalPages}
            totalRecords={section.items.length}
            recordsPerPage={perPage}
            onPageChange={setPage}
            onRecordsPerPageChange={setPerPage}
            onLimitChange={(limit, p) => { setPerPage(limit); setPage(p) }}
            mobileCardRender={i => (
              <div className="cust-plan__card">
                {i.img && (
                  <button type="button" className="cust-plan__thumb" onClick={() => openItem(i)} aria-label={i.name}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={planAsset(i.img)} alt="" loading="lazy" />
                  </button>
                )}
                <div className="cust-plan__card-body">
                  <div className="cust-plan__name">{i.name}</div>
                  <div className="cust-plan__sub">SKU {i.sku}{i.barcode ? ` · ${i.barcode}` : ''} · {baht(i.price)}</div>
                  <div className="cust-plan__chips">
                    {qcols.map((q, qi) => <Qty key={q.key} n={q.get(i)} c={qi} label={qcols.length > 1 ? q.label : undefined} />)}
                  </div>
                </div>
              </div>
            )}
          />
        ) : (
          <ItemTiles
            items={section.items.map(i => ({
              id: i.sku,
              img: planAsset(i.img),
              title: i.name,
              lines: [
                `SKU ${i.sku} · ${baht(i.price)}`,
                <span key="q" className="cust-plan__chips">
                  {qcols.map((q, qi) => <Qty key={q.key} n={q.get(i)} c={qi} label={qcols.length > 1 ? q.label : undefined} />)}
                </span>,
              ],
              onImageClick: () => openItem(i),
            }))}
          />
        )}
      </section>

      </div>

      {zoom && (
        <Lightbox
          open
          onClose={() => setZoom(null)}
          media={zoom.media}
          index={zoom.index}
          onIndexChange={n => setZoom(z => (z ? { ...z, index: n } : z))}
        />
      )}
    </div>
  )
}
