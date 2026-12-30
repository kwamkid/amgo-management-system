'use client'

// สต็อกและยอดขายที่ห้าง (owner 25 Dec 2569) — rendered once by retail/layout.tsx for every /retail/* page, so filters and
// loaded data stay while moving between the sidebar items (owner 26 Dec 2569: views = left-menu set, no tab rows).
// URL holds what a link should reproduce: path = view · ?chain= · ?brand= · ?focus= (store(s) or product) · ?by=product.
// Chain + brand = logo dropdowns in the filter row. Data = Hermes VPS → POST /api/bot/retail-feed every morning.
// Access (lib/services/retail/retailRead.ts): admin · manager · brand manager (own brands) · GP tab = admin + own-brand managers.

import { useEffect, useMemo, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { AlertTriangle, Boxes, PackageSearch, Search, ShoppingBag, Store, Wallet } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { Button, DataGrid, DateRangePicker, type DateRangeValue, EmptyState, Input, Pill, SelectMenu, UnderlineTabs, type DataGridColumn } from '@/components/aoo'
import { BarList, Breadcrumb, type Crumb, PageHeader, SectionCard, Skeleton, StatCard, StatGrid, TechLoader, TrendChart } from '@/components/shared'
import { BrandLogo } from '@/components/shared/BrandBadge'
import { brandLabel } from '@/lib/constants/brands'
import { RETAIL_CHAINS, type RetailChain } from '@/lib/constants/retailBrands'
import { billStats, buildPlan, estProfit, flagKey, pcCost, matchProduct, PLAN_STATUS, sumBilling, type BillingRow, type BillingSum, type CellRow, type PlanStatus, type ProductRow, type StorePlan } from '@/lib/retail/plan'
import { basis, daysCell, demandCell, FilterChips, needsRefill, PickSelected, productCell, STORE_SEP, StorePickList, type Plan } from './parts'
import type { RetailAccess, RetailBrandData } from '@/lib/services/retail/retailRead'
import { baht, isoDaysAgo, n0, n1, pct, thDate, thDay, thWeekday, shortStore } from '@/lib/retail/format'
import RetailOverview from './RetailOverview'
import BarcodeView from './BarcodeView'
import AlertsView, { type AckItem } from './AlertsView'

type Resp = RetailBrandData & { access: RetailAccess; from: string }
type View = 'alerts' | 'plan' | 'products' | 'sales' | 'stock' | 'gp' | 'barcodes'
type Nav = { view: View; chain: RetailChain; brand: string | null; focus: string | null }
/** sidebar items (components/layout/Sidebar.tsx navSets.retail) — products shares /retail/refill with ?by=product */
const VIEW_PATH: Record<View, string> = { alerts: '/retail', sales: '/retail/sales', stock: '/retail/stock', plan: '/retail/refill', products: '/retail/refill', gp: '/retail/gp', barcodes: '/retail/barcodes' }
const viewOf = (path: string, by: string | null): View => {
  const seg = path.split('/')[2] ?? ''
  if (seg === 'refill') return by === 'product' ? 'products' : 'plan'
  return (['sales', 'stock', 'gp', 'barcodes'] as const).find((v) => v === seg) ?? 'alerts'
}
/** loaded brand data per chain|brand|from, kept for the browser session (owner 26 Dec 2569: "ข้อมูลย้อนหลัง ไม่ต้อง
 *  real time") — chains publish once a day, so switching brand/chain/view back is instant; refreshed after 10 min */
const respCache = new Map<string, { at: number; resp: Resp }>()
const CACHE_MS = 10 * 60_000
const cacheKey = (chain: string, brand: string, from: string) => `${chain}|${brand}|${from}`
function loadBrand(chain: string, brand: string, from: string, signal: AbortSignal): Promise<Resp> {
  const hit = respCache.get(cacheKey(chain, brand, from))
  if (hit && Date.now() - hit.at < CACHE_MS) return Promise.resolve(hit.resp)
  return fetch(`/api/retail?chain=${chain}&from=${from}&brand=${brand}`, { signal }).then(async (r) => {
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? r.statusText)
    const resp = (await r.json()) as Resp
    respCache.set(cacheKey(chain, brand, from), { at: Date.now(), resp })
    return resp
  })
}
/** keep a tick (เลิกนำเข้า / ส่งของแล้ว) in the cached copies too, or switching back shows the old state */
const patchCached = (chain: string, brand: string, f: (d: Resp) => Resp) => {
  for (const [k, v] of respCache) if (k.startsWith(`${chain}|${brand}|`)) respCache.set(k, { ...v, resp: f(v.resp) })
}

/** sales are loaded at least this far back so the alert tabs can tell "no sales for 60 days" */
const ALERT_REACH = 62

/** brand tab value for the all-brands overview (owner 26 Dec 2569) */
const ALL = 'all'
// default range = this month so far (owner 25 Dec 2569) · DateRangePicker shortcuts cover 7/30 days, last month …
// chains publish yesterday's sales each morning → ranges end yesterday, today is not pickable (owner 26 Dec 2569)
const monthStart = () => `${isoDaysAgo(1).slice(0, 8)}01`
/** yesterday — default range end = the picker's "เดือนนี้" preset clipped to maxDate, so it shows as picked */
const monthEnd = () => isoDaysAgo(1)
const NDAYS = [7, 14, 21, 30].map((n) => ({ value: String(n), label: `เติมให้พอ ${n} วัน` }))

export default function RetailShell() {
  const router = useRouter()
  const pathname = usePathname()
  const sp = useSearchParams()
  const { userData } = useAuth()
  const view = viewOf(pathname, sp.get('by'))
  // sidebar links carry no query → keep the last picked chain/brand while moving between views (layout stays mounted)
  const [sticky, setSticky] = useState<{ chain?: RetailChain; brand?: string }>({})
  const chain = (RETAIL_CHAINS.find((c) => c.key === (sp.get('chain') ?? sticky.chain))?.key ?? 'central') as RetailChain
  const focus = sp.get('focus')
  // sales sub-tab (รายวัน · รายสาขา · รายสินค้า / รายแบรนด์) lives in the URL so the breadcrumb can name it
  const salesTab = sp.get('tab') ?? 'daily'
  // no ?brand= yet → the API's default (all brands when the viewer has more than one)
  const [defBrand, setDefBrand] = useState<string | null>(null)
  const brand = sp.get('brand') ?? sticky.brand ?? defBrand
  const [maxDay] = useState(() => new Date(Date.now() - 864e5))
  // newest sales date per chain (from the API): dates after it are not pickable, so a picked day never shows 0
  // only because the chain has not published it yet (owner 26 Dec 2569)
  const [latest, setLatest] = useState<Partial<Record<RetailChain, string>>>({})
  const [range, setRange] = useState<DateRangeValue>(() => ({ since: monthStart(), until: monthEnd() }))
  const [nDays, setNDays] = useState('14')
  const [store, setStore] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [data, setData] = useState<Resp | null>(null)
  const [all, setAll] = useState<RetailBrandData[] | null>(null)
  const [access, setAccess] = useState<RetailAccess | null>(null)
  // loading = the last finished request is not for the current tab/range (no setState inside the effect body)
  const [done, setDone] = useState<{ key: string; error: string | null } | null>(null)
  const live = RETAIL_CHAINS.find((c) => c.key === chain)?.live

  const brandsKey = access?.brands.join(',') ?? ''
  const sinceRaw = range?.since ?? monthStart()
  const reach = isoDaysAgo(ALERT_REACH)
  const fetchFrom = sinceRaw < reach ? sinceRaw : reach
  useEffect(() => {
    if (!userData || !live) return
    /** remember each chain's newest sales date and pull the picked range back to it if it runs past */
    const gotLatest = (m: Partial<Record<RetailChain, string>>) => {
      setLatest(m)
      const d = m[chain]
      if (d) setRange((r) => (r && r.until > d ? { since: r.since > d ? `${d.slice(0, 8)}01` : r.since, until: d } : r))
    }
    const from = fetchFrom
    const ctl = new AbortController()
    const k = `${chain}|${brand}|${from}`
    let err: string | null = null
    if (brand === ALL) {
      // overview = one request per brand, in parallel (each is the same call a brand tab makes)
      Promise.all(brandsKey.split(',').filter(Boolean).map((b) => loadBrand(chain, b, from, ctl.signal)))
        .then((list) => { setAll(list); if (list[0]) gotLatest(list[0].latestSale) })
        .catch((e) => { if (e.name !== 'AbortError') err = e.message })
        .finally(() => { if (!ctl.signal.aborted) setDone({ key: k, error: err }) })
      return () => ctl.abort()
    }
    const hit = brand ? respCache.get(cacheKey(chain, brand, from)) : undefined
    ;(hit && Date.now() - hit.at < CACHE_MS ? Promise.resolve(new Response(JSON.stringify(hit.resp))) : fetch(`/api/retail?chain=${chain}&from=${from}${brand ? `&brand=${brand}` : ''}`, { signal: ctl.signal }))
      .then(async (r) => {
        if (r.status === 401 || r.status === 403) {
          const j = await r.json().catch(() => ({}))
          if (!j.access) router.push('/unauthorized')
          return null
        }
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? r.statusText)
        return r.json() as Promise<Resp>
      })
      .then((j) => {
        if (!j) return
        respCache.set(cacheKey(chain, j.brand, from), { at: hit?.at ?? Date.now(), resp: j })
        setData(j)
        gotLatest(j.latestSale)
        setAccess(j.access)
        if (!brand) setDefBrand(j.access.brands.length > 1 ? ALL : j.brand)
      })
      .catch((e) => { if (e.name !== 'AbortError') err = e.message })
      .finally(() => { if (!ctl.signal.aborted) setDone({ key: k, error: err }) })
    return () => ctl.abort()
  }, [userData, chain, brand, fetchFrom, live, router, brandsKey])

  const from = range?.since ?? monthStart()
  const loading = brand === ALL ? done?.key !== `${chain}|${ALL}|${fetchFrom}` : done?.key !== `${chain}|${brand}|${fetchFrom}` && done?.key !== `${chain}|null|${fetchFrom}`
  const error = loading ? null : done?.error ?? null
  const lastDay = latest[chain] ?? isoDaysAgo(0)
  const until = range?.until && range.until < lastDay ? range.until : lastDay
  const maxPick = useMemo(() => (latest[chain] ? new Date(`${latest[chain]}T00:00:00`) : maxDay), [latest, chain, maxDay])
  // the API returns sales from `from` to today → keep only the picked range (also guards against data from the previous range)
  const shown = useMemo(() => (data ? { ...data, history: data.sales, sales: data.sales.filter((r) => r.sale_date >= from && r.sale_date <= until) } : null), [data, from, until])
  const allShown = useMemo(() => (all ? all.map((d) => ({ ...d, history: d.sales, sales: d.sales.filter((r) => r.sale_date >= from && r.sale_date <= until) })) : null), [all, from, until])
  const isAll = brand === ALL
  const plan = useMemo(() => (shown ? buildPlan(shown, from, until, Number(nDays), { store, q }) : null), [shown, from, until, nDays, store, q])
  const storeOptions = useMemo(() => {
    const src = isAll ? all ?? [] : data ? [data] : []
    const used = (no: string) => src.some((d) => d.stock.some((x) => x.store_no === no && x.qty !== 0) || d.sales.some((x) => x.store_no === no))
    return (src[0]?.stores ?? []).filter((s) => used(s.store_no))
      .sort((a, b) => a.name.localeCompare(b.name)).map((s) => ({ value: s.store_no, label: s.name, hint: s.store_no }))
  }, [data, all, isAll])
  const seeGp = !!(access && brand && access.gpBrands.includes(brand))
  /** tick / un-tick เลิกนำเข้า — shown at once, saved in the background (failure = put it back + say so) */
  const [flagError, setFlagError] = useState<string | null>(null)
  const toggleStop = (sku: string) => {
    if (!data) return
    const key = flagKey({ sku, barcode: data.products.find((p) => p.sku === sku)?.barcode ?? null })
    const stopped = !data.stopped.includes(key)
    const flip = <T extends { stopped: string[] }>(d: T, on: boolean): T => ({ ...d, stopped: on ? [...d.stopped.filter((k) => k !== key), key] : d.stopped.filter((k) => k !== key) })
    const apply = (on: boolean) => { setData((d) => (d ? flip(d, on) : d)); patchCached(chain, data.brand, (d) => flip(d, on)) }
    apply(stopped)
    setFlagError(null)
    fetch('/api/retail/flags', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ brand: data.brand, key, stopped }) })
      .then(async (r) => { if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? r.statusText) })
      .catch((e) => { apply(!stopped); setFlagError(`บันทึกไม่สำเร็จ: ${e.message}`) })
  }
  /** every move is a URL: browser/phone Back goes up one level, and any screen can be sent as a link */
  const nav = (n: Partial<Nav>) => {
    const v = n.view ?? view
    const p = new URLSearchParams()
    const c = n.chain ?? chain
    if (c !== 'central') p.set('chain', c)
    const b = n.brand !== undefined ? n.brand : brand
    if (b) p.set('brand', b)
    const f = n.focus !== undefined ? n.focus : focus
    if (f) p.set('focus', f)
    if (v === 'products') p.set('by', 'product')
    const qs = p.toString()
    setSticky({ chain: c, brand: b ?? undefined })
    router.push(`${VIEW_PATH[v]}${qs ? `?${qs}` : ''}`, { scroll: false })
  }
  /** "ส่งของแล้ว" ticks — shown at once, saved per brand in the background (failure = put back + say so) */
  const ackAlerts = (items: AckItem[], done: boolean) => {
    const at = new Date().toISOString()
    const me = userData?.displayName || userData?.fullName || null
    const apply = (d: RetailBrandData, on: boolean): RetailBrandData => {
      const mine = items.filter((i) => i.brand === d.brand)
      if (!mine.length) return d
      const keys = new Set(mine.map((i) => `${i.store_no}|${i.sku}`))
      const rest = d.acks.filter((a) => !keys.has(`${a.store_no}|${a.sku}`))
      return { ...d, acks: on ? [...rest, ...mine.map((i) => ({ store_no: i.store_no, sku: i.sku, kind: i.kind, qty: i.qty, acked_name: me, acked_at: at }))] : rest }
    }
    const set = (on: boolean) => {
      for (const b of new Set(items.map((i) => i.brand))) patchCached(chain, b, (d) => ({ ...d, ...apply(d, on) }))
      setAll((l) => (l ? l.map((d) => apply(d, on)) : l))
      setData((d) => (d ? { ...d, ...apply(d, on) } : d))
    }
    set(done)
    setFlagError(null)
    for (const b of [...new Set(items.map((i) => i.brand))]) {
      fetch('/api/retail/alert-acks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chain, brand: b, done, items: items.filter((i) => i.brand === b) }) })
        .then(async (r) => { if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? r.statusText) })
        .catch((e) => { set(!done); setFlagError(`บันทึกไม่สำเร็จ: ${e.message}`) })
    }
  }
  const pickBrand = (v: string) => {
    setStore(null)
    let nextView = view
    if (v === ALL && view === 'products') nextView = 'plan'
    if (v !== ALL && view === 'gp' && !access?.gpBrands.includes(v)) nextView = 'sales'
    nav({ brand: v, view: nextView, focus: null })
  }
  const pickSalesTab = (t: string) => {
    const p = new URLSearchParams(sp.toString())
    if (t === 'daily') p.delete('tab'); else p.set('tab', t)
    const qs = p.toString()
    router.replace(`${VIEW_PATH[view]}${qs ? `?${qs}` : ''}`, { scroll: false })
  }
  const pickFocus = (id: string) => { nav({ focus: id }); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  /** open the picking list of these stores (from the alert tab) */
  const openStores = (nos: string[]) => { nav({ view: 'plan', focus: nos.join(STORE_SEP) }); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  // breadcrumb: ทุกแบรนด์ › brand › view › store/product — every step but the last goes back
  const viewLabel: Record<View, string> = { alerts: 'แจ้งเตือน', sales: 'ยอดขาย', stock: 'สต็อก', products: 'เติมรายสินค้า', plan: 'เติมของ', gp: 'GP และส่วนลด', barcodes: 'บาร์โค้ด' }
  const focusName = !focus ? null
    : view === 'plan' ? (() => {
      const nos = focus.split(STORE_SEP)
      if (nos.length > 2) return `${nos.length} สาขา`
      const list = (isAll ? all?.[0]?.stores : data?.stores) ?? []
      return nos.map((no) => list.find((s) => s.store_no === no)?.name ?? no).join(', ')
    })()
      : data?.products.find((p) => p.sku === focus)?.name ?? focus
  // first step = chain logo + "ทุกแบรนด์" (the logo already spells the chain name), so the trail reads chain › brand › view (owner 28 Dec 2569)
  const chainInfo = RETAIL_CHAINS.find((c) => c.key === chain)
  // eslint-disable-next-line @next/next/no-img-element -- small svg/png in public
  const chainIcon = chainInfo ? <img src={chainInfo.logo} alt="" className="aoo-cust-logo aoo-cust-logo--tab" /> : undefined
  const multiBrand = !!access && access.brands.length > 1
  const crumbs: Crumb[] = [
    { label: multiBrand ? 'ทุกแบรนด์' : chainIcon ? <span className="sr-only">{chainInfo?.label}</span> : chainInfo?.label ?? '', icon: chainIcon, onClick: multiBrand && (!isAll || focus) ? () => pickBrand(ALL) : undefined },
    ...(!isAll && brand ? [{ label: brandLabel(brand), icon: <BrandLogo brand={brand} />, onClick: focus ? () => nav({ focus: null }) : undefined }] : []),
    { label: viewLabel[view], onClick: focus || (view === 'sales' && salesTab !== 'daily') ? () => (focus ? nav({ focus: null }) : pickSalesTab('daily')) : undefined },
    ...(view === 'sales' && !focus ? [{ label: SALES_TAB_LABEL[salesTab] ?? SALES_TAB_LABEL.daily }] : []),
    ...(focusName ? [{ label: focusName }] : []),
  ]

  return (
    <>
      <PageHeader title="ห้างสรรพสินค้า" icon={Store} description="แจ้งเตือนสต็อก ยอดขายรายวัน สต็อกคงเหลือทุกสาขา และใบจัดของ แยกห้างและแบรนด์ · อัปเดตอัตโนมัติทุกเช้า 7:30" />
      <div className="flex flex-col gap-4">
        {/* one filter row (owner 26 Dec 2569): chain + brand as logo dropdowns, views live in the left menu */}
        <div className="aoo-retail-filters">
          <SelectMenu
            value={chain}
            options={RETAIL_CHAINS.map((c) => ({
              value: c.key,
              label: c.label,
              // eslint-disable-next-line @next/next/no-img-element -- small svg/png in public
              icon: <img src={c.logo} alt="" className="aoo-cust-logo aoo-cust-logo--tab" />,
              // live chain: how far its sales go ("ถึง 25 ธ.ค. 69")
              hint: c.live ? (latest[c.key] ? `ถึง ${thDate(latest[c.key] ?? null)}` : undefined) : 'เร็ว ๆ นี้',
            }))}
            onChange={(v) => { if (v) { setStore(null); nav({ chain: v as RetailChain, focus: null }) } }}
            ariaLabel="ห้าง"
          />
          {live && access && access.brands.length > 1 && (
            <SelectMenu
              value={brand ?? ALL}
              options={[{ value: ALL, label: 'ทุกแบรนด์' }, ...access.brands.map((b) => ({ value: b, label: brandLabel(b), icon: <BrandLogo brand={b} /> }))]}
              onChange={(v) => pickBrand(v ?? ALL)}
              ariaLabel="แบรนด์"
            />
          )}
              {view !== 'barcodes' && (
                <>
                  <DateRangePicker value={range} onChange={(v) => setRange(v ?? { since: monthStart(), until: monthEnd() })} showShortcuts maxDate={maxPick} aria-label="ช่วงวันที่" />
                  <SelectMenu value={store} options={storeOptions} onChange={setStore} placeholder="ทุกสาขา" clearable="ทุกสาขา" ariaLabel="สาขา" />
                </>
              )}
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาสินค้า: ชื่อ รหัส บาร์โค้ด" prefix={<Search size={16} />} />
              {(view === 'products' || view === 'plan' || view === 'alerts') && (
                <SelectMenu value={nDays} options={NDAYS} onChange={(v) => setNDays(v ?? '14')} ariaLabel="เติมให้พอกี่วัน" />
              )}
        </div>
        {!live ? (
          <EmptyState icon={<Store />} title="ยังไม่ได้เชื่อมข้อมูลห้างนี้" body="กำลังต่อระบบดึงข้อมูลอัตโนมัติ — Central ใช้ได้แล้ว" />
        ) : (
          <>
            <Breadcrumb items={crumbs} />
            {error && <EmptyState icon={<AlertTriangle />} title="โหลดข้อมูลไม่สำเร็จ" body={error} />}
            {flagError && <p className="rounded-xl bg-gray-50 p-3 text-sm">⚠️ {flagError}</p>}
            {view === 'alerts' ? (
              loading ? (data || all ? <Reloading /> : <TechLoader />) : (isAll ? all : data ? [data] : null) ? (
                <AlertsView list={(isAll ? all : data ? [data] : []) ?? []} from={from} until={until} nDays={Number(nDays)} store={store} q={q} latest={lastDay} onOpenStores={openStores} onAck={ackAlerts} />
              ) : null
            ) : view === 'gp' && !(isAll ? access?.gpBrands.length : seeGp) ? (
              <EmptyState icon={<Wallet />} title="ไม่มีสิทธิ์ดู GP ของแบรนด์นี้" body="GP และส่วนลดเปิดให้แอดมินและ manager ของแบรนด์นั้น" />
            ) : view === 'barcodes' ? (
              loading ? <Reloading /> : (isAll ? allShown : shown) ? <BarcodeView chain={chain} list={(isAll ? allShown : shown ? [shown] : []) ?? []} q={q} showBrand={isAll} /> : null
            ) : isAll ? (
              loading ? (all ? <Reloading /> : <TechLoader />) : allShown ? (
                <RetailOverview list={allShown} view={view === 'products' ? 'plan' : view} store={store} q={q} nDays={Number(nDays)} from={from} until={until} onPick={(b) => pickBrand(b)} focus={focus} onFocus={pickFocus} salesTab={salesTab} onSalesTab={pickSalesTab} />
              ) : null
            ) : loading ? (
              data ? <Reloading /> : <TechLoader />
            ) : data && plan ? (
              data.stock.length === 0 && data.sales.length === 0 ? (
                <EmptyState icon={<PackageSearch />} title="ยังไม่มีข้อมูลของแบรนด์นี้" body="ระบบดึงข้อมูลทุกเช้า 7:30 — ถ้าเพิ่งเริ่มเชื่อม รอรอบถัดไป" />
              ) : (
                <BrandBody data={data} plan={plan} view={view} seeGp={seeGp} store={store} q={q} nDays={Number(nDays)} from={from} until={until} onStop={toggleStop} focus={focus} onFocus={pickFocus} onView={(v) => nav({ view: v, focus: null })} salesTab={salesTab} onSalesTab={pickSalesTab} />
              )
            ) : null}
          </>
        )}
      </div>
    </>
  )
}

/** a filter/brand change is fetching: skeleton in the shape of the KPI row + table (first open = TechLoader) */
const Reloading = () => (
  <div className="flex flex-col gap-4" aria-busy="true" aria-label="กำลังโหลด">
    <Skeleton shape="stats" rows={4} />
    <Skeleton rows={8} />
  </div>
)

function BrandBody({ data, plan, view, seeGp, store, q, nDays, from, until, onStop, focus, onFocus, onView, salesTab, onSalesTab }: { data: Resp; plan: Plan; view: View; seeGp: boolean; store: string | null; q: string; nDays: number; from: string; until: string; onStop: (sku: string) => void; focus: string | null; onFocus: (id: string) => void; onView: (v: View) => void; salesTab: string; onSalesTab: (t: string) => void }) {
  const urgent = plan.stores.filter((s) => s.status === 'urgent')
  const check = plan.stores.filter((s) => s.status === 'check')
  const negOnly = plan.stores.filter((s) => s.status !== 'check' && s.negSkus > 0)
  const lastRun = data.lastRuns.find((r) => r.kind === 'stock')
  const pulled = lastRun ? ` · ดึงล่าสุด ${new Date(lastRun.ran_at).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })}` : ''
  const top = plan.products.filter((p) => p.net > 0).sort((a, b) => b.net - a.net)[0]
  const outCells = plan.stockRows.filter((r) => r.qty === 0).length
  const negCells = plan.stockRows.filter((r) => r.qty < 0).length
  // days with sales vs days with receipt data → say when ฿/bill covers only part of the range
  const billDays = plan.daily.filter((d) => d.qty !== 0 || d.net !== 0).length
  const bill = useMemo(() => billStats(data.tickets ?? [], from, until, { store, q }, new Map(data.products.map((p) => [p.sku, p]))), [data, from, until, store, q])
  // drilled in (breadcrumb shows the way back): only the picked store / product
  if (focus && view === 'plan') return <StorePickList storeNos={focus.split(STORE_SEP)} lines={[{ brand: data.brand, plan }]} nDays={nDays} />
  const focusProduct = focus && (view === 'products' || view === 'stock') ? plan.products.find((p) => p.sku === focus) : null
  if (focusProduct) return <ProductDetail p={focusProduct} plan={plan} nDays={nDays} onStop={onStop} />
  return (
    <>
      {view === 'sales' && (
        <>
          <p className="text-sm text-[var(--fg-3)]">ยอดขาย {thDate(plan.first)} – {thDate(plan.last)} ({plan.nDays} วัน){pulled}</p>
          <StatGrid cols={bill ? 5 : 4}>
            <StatCard variant="soft" label="ยอดขายสุทธิ" value={baht(plan.tot.net)} icon={ShoppingBag} tone="success" hint={`เฉลี่ยวันละ ${baht(plan.tot.net / plan.nDays)}`} />
            <StatCard variant="soft" label="จำนวนที่ขาย" value={n0(plan.tot.sold)} unit="ชิ้น" icon={Boxes} tone="sky" hint={`${bill ? `${n0(bill.bills)} บิล · ` : ''}เฉลี่ยชิ้นละ ${plan.tot.sold ? baht(plan.tot.net / plan.tot.sold) : '-'}`} />
            {bill && <StatCard variant="soft" label="ยอดต่อบิล" value={baht(bill.perBill)} icon={Wallet} tone="danger" hint={bill.days < billDays ? `${n1(bill.qtyPerBill)} ชิ้น/บิล · มีข้อมูลบิล ${bill.days} วัน` : `${n1(bill.qtyPerBill)} ชิ้น/บิล · หลายชิ้น ${pct(bill.multi, bill.bills)}`} />}
            <StatCard variant="soft" label="สาขาที่มีขาย" value={n0(plan.stores.filter((s) => s.sold > 0).length)} unit="สาขา" icon={Store} tone="grape" hint={plan.stores[0]?.net > 0 ? `ขายดีสุด ${plan.stores[0].name}` : 'ยังไม่มียอดขาย'} />
            <StatCard variant="soft" label="สินค้าขายดี" value={top ? baht(top.net) : '-'} icon={PackageSearch} tone="warning" hint={top ? top.name : 'ยังไม่มียอดขาย'} />
          </StatGrid>
        </>
      )}
      {(view === 'products' || view === 'plan') && (
        <>
          <StatGrid cols={4}>
            <StatCard variant="soft" label={`ต้องเติมให้พอ ${nDays} วัน`} value={baht(plan.tot.refillValue)} icon={AlertTriangle} tone="warning" hint="มูลค่าราคาป้าย · ไม่รวมสาขาที่ต้องเช็กของ" />
            {(() => {
              const byProduct = view === 'products'
              const cnt = (st: PlanStatus) => (byProduct ? plan.products.filter((p) => p.status === st).length : plan.count(st))
              const u = byProduct ? 'รายการ' : 'สาขา'
              return (
                <>
                  <StatCard variant="soft" label="เติมด่วน" value={cnt('urgent')} unit={u} icon={AlertTriangle} tone="danger" hint="ของจะหมดภายใน 3 วัน" />
                  <StatCard variant="soft" label="ควรเติม" value={cnt('refill')} unit={u} icon={Store} tone="sky" hint={`พอขาย ${cnt('ok')} ${u}`} />
                  <StatCard variant="soft" label="เช็กการรับของ" value={cnt('check')} unit={u} icon={PackageSearch} tone="grape" hint="สต็อกติดลบในระบบห้าง" />
                </>
              )
            })()}
          </StatGrid>
          {(urgent.length > 0 || check.length > 0) && (
            <div className="flex flex-col gap-2 rounded-xl bg-gray-50 p-3 text-sm">
              {urgent.length > 0 && <p>🚨 ของจะหมดใน 3 วัน: <b>{urgent.map((s) => s.name).join(', ')}</b></p>}
              {check.length > 0 && <p>🟣 สต็อกรวมติดลบ ให้เช็กการรับของก่อนส่งเพิ่ม: <b>{check.map((s) => `${s.name} (${n0(s.stockRaw)})`).join(', ')}</b></p>}
            </div>
          )}
        </>
      )}
      {view === 'stock' && (
        <>
          <p className="text-sm text-[var(--fg-3)]">สต็อก ณ {thDate(data.stockDate)}{pulled}</p>
          <StatGrid cols={4}>
            <StatCard variant="soft" label="มูลค่าสต็อกที่สาขา" value={baht(plan.tot.stockValue)} icon={Boxes} tone="sky" hint="ราคาป้าย" />
            <StatCard variant="soft" label="จำนวน" value={n0(plan.tot.stock)} unit="ชิ้น" icon={Boxes} tone="success" hint={`${plan.stores.length} สาขา`} />
            <StatCard variant="soft" label="หมด (0)" value={n0(outCells)} unit="รายการ" icon={AlertTriangle} tone="danger" hint="สินค้า × สาขา ที่เหลือ 0" />
            <StatCard variant="soft" label="ติดลบ" value={n0(negCells)} unit="รายการ" icon={PackageSearch} tone="grape" hint={negOnly.length ? `ขายเกินยอดรับ: ${negOnly.slice(0, 2).map((s) => s.name).join(', ')}` : 'ขายเกินยอดรับในระบบห้าง'} />
          </StatGrid>
        </>
      )}
      {view === 'plan' && <PlanView plan={plan} nDays={nDays} onFocus={onFocus} by={<RefillBy view={view} onView={onView} />} />}
      {view === 'products' && <ProductsView plan={plan} nDays={nDays} onFocus={onFocus} by={<RefillBy view={view} onView={onView} />} />}
      {view === 'sales' && <SalesView plan={plan} stockDaily={data.stockDaily} tab={salesTab === 'store' || salesTab === 'product' ? salesTab : 'daily'} onTab={onSalesTab} />}
      {view === 'stock' && <StockView data={data} plan={plan} onFocus={onFocus} />}
      {view === 'gp' && seeGp && <GpView rows={(data.billing ?? []) as unknown as BillingRow[]} store={store} q={q} cost={data.cost} pc={data.pc} from={from} until={until} />}
    </>
  )
}

/** เติมของ: per store (picking lists) or per product — one sidebar item, toggle in the card title */
function RefillBy({ view, onView }: { view: View; onView: (v: View) => void }) {
  return <FilterChips inline value={view === 'products' ? 'products' : 'plan'} onChange={(v) => onView(v)} items={[['plan', 'รายสาขา'], ['products', 'รายสินค้า']]} />
}

function PlanView({ plan, nDays, onFocus, by }: { plan: Plan; nDays: number; onFocus: (storeNo: string) => void; by: React.ReactNode }) {
  const [picked, setPicked] = useState<Set<string>>(() => new Set())
  const cols: DataGridColumn<StorePlan>[] = [
    { key: 'name', label: 'สาขา', alwaysVisible: true, mobilePrimary: true, grow: true, render: (s) => <span>{s.name} <span className="text-xs text-[var(--fg-3)]">{s.store_no}</span></span>, sortValue: (s) => s.name },
    { key: 'sold', label: 'ขายแล้ว', align: 'right', render: (s) => n0(s.sold), sortValue: (s) => s.sold },
    { key: 'avg', label: 'เฉลี่ย/วัน', align: 'right', render: (s) => n1(s.avg), sortValue: (s) => s.avg },
    { key: 'stock', label: 'สต็อก', align: 'right', render: (s) => (s.stockRaw < 0 ? <Pill tone="grape">{n0(s.stockRaw)}</Pill> : n0(s.stock)), sortValue: (s) => s.stock },
    { key: 'left', label: 'เหลือขายได้ (วัน)', align: 'right', render: (s) => (s.avg > 0 && s.status !== 'check' ? n1(s.daysLeft) : '-'), sortValue: (s) => (Number.isFinite(s.daysLeft) ? s.daysLeft : 9999) },
    { key: 'refill', label: `เติมให้พอ ${nDays} วัน`, align: 'right', render: (s) => (s.status === 'check' ? 'เช็กก่อน' : <b>{n0(s.refill)}</b>), sortValue: (s) => s.refill },
    { key: 'need', label: 'สินค้าที่ต้องเติม', align: 'right', render: (s) => { const k = plan.cellsAt(s.store_no).filter(needsRefill).length; return k ? <b>{k} รายการ</b> : '-' }, sortValue: (s) => plan.cellsAt(s.store_no).filter(needsRefill).length },
    { key: 'out', label: 'SKU หมด', align: 'right', hideMobile: true, render: (s) => `${s.out}/${s.skus}`, sortValue: (s) => s.out },
    { key: 'net', label: 'ยอดสุทธิ', align: 'right', hideMobile: true, render: (s) => baht(s.net), sortValue: (s) => s.net },
    { key: 'status', label: 'สถานะ', render: (s) => <Pill tone={PLAN_STATUS[s.status].tone}>{PLAN_STATUS[s.status].label}</Pill>, sortValue: (s) => PLAN_STATUS[s.status].rank },
  ]
  return (
    <SectionCard
      flush
      title="แผนเติมรายสาขา"
      description={`${basis(plan)} · สต็อก ÷ เฉลี่ยต่อวัน = เหลือขายได้กี่วัน · ไม่ถึง 3 วัน = เติมด่วน · กดที่สาขาเพื่อเปิดใบจัดของ หรือติ๊กหลายสาขาแล้วกด "เปิดใบจัดของ"`}
      actions={<><PickSelected ids={picked} onOpen={(nos) => onFocus(nos.join(STORE_SEP))} onClear={() => setPicked(new Set())} />{by}</>}
    >
      <DataGrid storageKey="retail-plan" columns={cols} data={plan.stores} getRowId={(s) => s.store_no} onRowClick={(s) => onFocus(s.store_no)} selectedIds={picked} onSelectionChange={setPicked} defaultRecordsPerPage={50} emptyMessage="ไม่มีสาขาตามตัวกรอง" />
    </SectionCard>
  )
}

/** stores that need this product, most urgent first: "CENTRAL WORLD +3" · urgent = red, refill = amber */
function WhereChips({ cells }: { cells: CellRow[] }) {
  const need = cells.filter((c) => c.refill > 0 && (c.status === 'urgent' || c.status === 'refill'))
    .sort((a, b) => PLAN_STATUS[a.status].rank - PLAN_STATUS[b.status].rank || b.refill - a.refill)
  if (!need.length) return <span className="text-xs text-[var(--fg-3)]">-</span>
  const shown = need.slice(0, 4)
  return (
    <span className="aoo-chips">
      {shown.map((c) => <Pill key={c.store_no} tone={PLAN_STATUS[c.status].tone}>{c.name} +{n0(c.refill)}</Pill>)}
      {need.length > shown.length && <span className="text-xs text-[var(--fg-3)]">+{need.length - shown.length} สาขา</span>}
    </span>
  )
}

/** one product's stores + the เลิกนำเข้า tick — shared by the stock and refill tabs */
function ProductDetail({ p, plan, nDays, onStop }: { p: ProductRow; plan: Plan; nDays: number; onStop: (sku: string) => void }) {
  const status = (st: PlanStatus) => <Pill tone={PLAN_STATUS[st].tone}>{PLAN_STATUS[st].label}</Pill>
  const cellCols: DataGridColumn<CellRow>[] = [
    { key: 'name', label: 'สาขา', alwaysVisible: true, mobilePrimary: true, grow: true, render: (c) => c.name, sortValue: (c) => c.name },
    { key: 'sold', label: 'ขายแล้ว', align: 'right', render: (c) => n0(c.sold), sortValue: (c) => c.sold },
    { key: 'recent', label: 'ขาย 3 / 7 วันล่าสุด', align: 'right', render: (c) => demandCell(c.last3, c.last7), sortValue: (c) => c.last7 * 1000 + c.last3 },
    { key: 'peak', label: 'พีค 3 / 7 วัน', align: 'right', render: (c) => demandCell(c.peak3, c.peak7), sortValue: (c) => c.peak7 * 1000 + c.peak3 },
    { key: 'qty', label: 'คงเหลือ', align: 'right', render: (c) => (c.qty == null ? '-' : c.qty < 0 ? <Pill tone="grape">{n0(c.qty)}</Pill> : c.qty === 0 ? <Pill tone="danger">0</Pill> : n0(c.qty)), sortValue: (c) => c.qty ?? -9999 },
    { key: 'left', label: 'พอขาย (วัน)', align: 'right', render: (c) => daysCell(c.avg, c.daysLeft, c.status), sortValue: (c) => (Number.isFinite(c.daysLeft) ? c.daysLeft : 9999) },
    { key: 'refill', label: `เติม (พอ ${nDays} วัน)`, align: 'right', render: (c) => (c.status === 'check' ? 'เช็กก่อน' : c.status === 'stop' ? '-' : <b>{n0(c.refill)}</b>), sortValue: (c) => c.refill },
    { key: 'status', label: 'สถานะ', render: (c) => status(c.status), sortValue: (c) => PLAN_STATUS[c.status].rank },
  ]
  return (
    <SectionCard
      flush
      title={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>{p.name} · รายสาขา</span>
          <Button variant="secondary" onClick={() => onStop(p.sku)}>{p.stopped ? 'กลับมานำเข้า' : 'เลิกนำเข้าแล้ว'}</Button>
        </div>
      }
      description={p.stopped
        ? `เลิกนำเข้าแล้ว — ไม่เตือนให้เติม · ขาย ${n0(p.sold)} ชิ้น · สต็อกเหลือ ${n0(p.stock)} ชิ้น`
        : `ขาย ${n0(p.sold)} ชิ้น · สต็อก ${n0(p.stock)} · ต้องเติม ${n0(p.refill)} ชิ้น ใน ${p.refillStores} สาขา · เลิกนำเข้าแล้วกดปุ่มด้านขวา จะไม่เตือนให้เติมอีก`}
    >
      <DataGrid storageKey="retail-product-stores" columns={cellCols} data={plan.cellsOf(p.sku)} getRowId={(c) => c.store_no} defaultRecordsPerPage={50} emptyMessage="ไม่มีสาขา" />
    </SectionCard>
  )
}

function ProductsView({ plan, nDays, onFocus, by }: { plan: Plan; nDays: number; onFocus: (sku: string) => void; by: React.ReactNode }) {
  // ticked เลิกนำเข้า are out of the way unless asked for (owner 26 Dec 2569)
  const [only, setOnly] = useState<'need' | 'all' | 'stop'>('need')
  const status = (st: ProductRow['status']) => <Pill tone={PLAN_STATUS[st].tone}>{PLAN_STATUS[st].label}</Pill>
  const live = plan.products.filter((p) => !p.stopped)
  const need = live.filter((p) => p.status === 'urgent' || p.status === 'refill')
  const stopped = plan.products.filter((p) => p.stopped)
  const rows = only === 'need' ? need : only === 'stop' ? stopped : live
  const cols: DataGridColumn<ProductRow>[] = [
    { key: 'name', label: 'สินค้า', alwaysVisible: true, mobilePrimary: true, grow: true, render: productCell, sortValue: (p) => p.name },
    { key: 'where', label: 'เติมที่สาขา', grow: true, render: (p) => <WhereChips cells={plan.cellsOf(p.sku)} />, sortValue: (p) => p.refillStores },
    { key: 'refill', label: `ต้องเติม (พอ ${nDays} วัน)`, align: 'right', render: (p) => (p.stopped ? '-' : <span><b>{n0(p.refill)}</b> <span className="text-xs text-[var(--fg-3)]">{p.refillValue ? baht(p.refillValue) : ''}</span></span>), sortValue: (p) => p.refill },
    { key: 'status', label: 'สถานะ', render: (p) => status(p.status), sortValue: (p) => PLAN_STATUS[p.status].rank },
    { key: 'sold', label: 'ขายแล้ว', align: 'right', render: (p) => n0(p.sold), sortValue: (p) => p.sold },
    { key: 'avg', label: 'เฉลี่ย/วัน', align: 'right', hideMobile: true, defaultVisible: false, render: (p) => n1(p.avg), sortValue: (p) => p.avg },
    { key: 'stock', label: 'สต็อกรวม', align: 'right', render: (p) => (p.stockRaw < 0 && p.stock === 0 ? <Pill tone="grape">{n0(p.stockRaw)}</Pill> : n0(p.stock)), sortValue: (p) => p.stock },
    { key: 'left', label: 'พอขาย (วัน)', align: 'right', render: (p) => daysCell(p.avg, p.daysLeft, p.status), sortValue: (p) => (Number.isFinite(p.daysLeft) ? p.daysLeft : 9999) },
    { key: 'net', label: 'ยอดสุทธิ', align: 'right', hideMobile: true, render: (p) => baht(p.net), sortValue: (p) => p.net },
  ]
  return (
    <>
      <SectionCard flush title="แผนเติมรายสินค้า" actions={by} description={`${basis(plan)} · เติมที่ไหนเท่าไหร่ดูช่อง "เติมที่สาขา" · กดที่สินค้าเพื่อดูทุกสาขา หรือติ๊กเลิกนำเข้า`}>
        <FilterChips value={only} onChange={setOnly} items={[['need', 'ต้องเติม', need.length], ['all', 'ทั้งหมด', live.length], ['stop', 'เลิกนำเข้า', stopped.length]]} />
        <DataGrid
          storageKey="retail-product-plan-v2"
          columns={cols}
          data={[...rows].sort((a, b) => PLAN_STATUS[a.status].rank - PLAN_STATUS[b.status].rank || b.refill - a.refill || b.sold - a.sold)}
          getRowId={(p) => p.sku}
          onRowClick={(p) => onFocus(p.sku)}
          defaultRecordsPerPage={50}
          pageResetKey={only}
          emptyMessage={only === 'need' ? 'ไม่มีสินค้าที่ต้องเติม' : 'ไม่มีสินค้าตามตัวกรอง'}
        />
      </SectionCard>
    </>
  )
}

type SalesTab = 'daily' | 'store' | 'product'
const SALES_TAB_LABEL: Record<string, string> = { daily: 'รายวัน', store: 'รายสาขา', product: 'รายสินค้า', brand: 'รายแบรนด์' }

/** ยอดขาย (owner 28 Dec 2569): tabs รายวัน · รายสาขา · รายสินค้า, each = heading on the page + one DataGrid (no card in card) */
function SalesView({ plan, stockDaily, tab, onTab }: { plan: Plan; stockDaily: Resp['stockDaily']; tab: SalesTab; onTab: (t: string) => void }) {
  const selling = plan.products.filter((p) => p.sold !== 0 || p.net !== 0)
  const cols: DataGridColumn<ProductRow>[] = [
    { key: 'name', label: 'สินค้า', alwaysVisible: true, mobilePrimary: true, grow: true, render: productCell, sortValue: (p) => p.name },
    { key: 'net', label: 'ยอดขายสุทธิ', align: 'right', render: (p) => <b>{baht(p.net)}</b>, sortValue: (p) => p.net },
    { key: 'share', label: 'สัดส่วน', align: 'right', render: (p) => pct(p.net, plan.tot.net), sortValue: (p) => p.net },
    { key: 'sold', label: 'ชิ้น', align: 'right', render: (p) => n0(p.sold), sortValue: (p) => p.sold },
    { key: 'stock', label: 'สต็อกที่สาขา', align: 'right', render: (p) => baht(p.stockValue), sortValue: (p) => p.stockValue },
    { key: 'price', label: 'ราคา', align: 'right', hideMobile: true, render: (p) => (p.unit ? baht(p.unit) : '-'), sortValue: (p) => p.unit },
  ]
  const storesSold = plan.stores.filter((s) => s.net !== 0 || s.sold !== 0).sort((a, b) => b.net - a.net)
  const storeCols: DataGridColumn<StorePlan>[] = [
    { key: 'name', label: 'สาขา', alwaysVisible: true, mobilePrimary: true, grow: true, render: (s) => s.name, sortValue: (s) => s.name },
    { key: 'net', label: 'ยอดขายสุทธิ', align: 'right', render: (s) => <b>{baht(s.net)}</b>, sortValue: (s) => s.net },
    { key: 'share', label: 'สัดส่วน', align: 'right', render: (s) => pct(s.net, plan.tot.net), sortValue: (s) => s.net },
    { key: 'sold', label: 'ชิ้น', align: 'right', render: (s) => n0(s.sold), sortValue: (s) => s.sold },
    // stock next to sales (owner 28 Dec 2569: "ยอดตกเพราะของหมดหรือเปล่า") — latest snapshot, not the date range
    { key: 'stockQty', label: 'สต็อก (ชิ้น)', align: 'right', render: (s) => (s.stockRaw < 0 ? <Pill tone="grape">{n0(s.stockRaw)}</Pill> : n0(s.stock)), sortValue: (s) => s.stock },
    { key: 'out', label: 'ของหมด', align: 'right', render: (s) => (s.skus ? <Pill tone={s.out / s.skus >= 0.5 ? 'danger' : s.out > 0 ? 'warning' : 'success'}>{n0(s.out)}/{n0(s.skus)}</Pill> : '-'), sortValue: (s) => (s.skus ? s.out / s.skus : 0) },
    { key: 'days', label: 'พอขาย (วัน)', align: 'right', render: (s) => daysCell(s.avg, s.daysLeft, s.status), sortValue: (s) => (Number.isFinite(s.daysLeft) ? s.daysLeft : 9999) },
    { key: 'status', label: 'สถานะ', hideMobile: true, render: (s) => <Pill tone={PLAN_STATUS[s.status].tone}>{PLAN_STATUS[s.status].label}</Pill>, sortValue: (s) => PLAN_STATUS[s.status].rank },
    { key: 'stock', label: 'มูลค่าสต็อก', align: 'right', hideMobile: true, render: (s) => baht(s.stockValue), sortValue: (s) => s.stockValue },
  ]
  return (
    <>
      <UnderlineTabs ariaLabel="มุมมองยอดขาย" value={tab} onChange={onTab} tabs={[{ value: 'daily', label: 'รายวัน' }, { value: 'store', label: 'รายสาขา', count: storesSold.length }, { value: 'product', label: 'รายสินค้า', count: selling.length }]} />
      {tab === 'daily' && (
        <>
          <SectionCard title="ยอดขายรายวัน (บาท)" description="แท่ง = ยอดขายสุทธิแต่ละวัน · เส้น = ค่าเฉลี่ย 7 วัน">
            <TrendChart points={plan.daily.map((d) => ({ date: d.date, value: d.net }))} tone="success" format={(v) => baht(v)} bucket={plan.daily.length > 120 ? 'week' : 'day'} />
          </SectionCard>
          <DailyTable plan={plan} storesSold={storesSold} stockDaily={stockDaily} />
        </>
      )}
      {tab === 'store' && (
        <SectionCard flush title="ยอดขายรายสาขา" description={`${storesSold.length} สาขาที่มียอดขายในช่วงนี้ · เรียงยอดขายมากไปน้อย · สต็อก / ของหมด (รายการที่เหลือ 0 จากทั้งหมดในสาขา) / พอขาย = สต็อกล่าสุด`}>
          <DataGrid storageKey="retail-stores-sales" columns={storeCols} data={storesSold} getRowId={(s) => s.store_no} defaultRecordsPerPage={50} emptyMessage="ยังไม่มียอดขายในช่วงนี้" />
        </SectionCard>
      )}
      {tab === 'product' && (
        <SectionCard flush title="ยอดขายรายสินค้า" description="เรียงยอดขายมากไปน้อย · รูปจาก aoo">
          <DataGrid storageKey="retail-products" columns={cols} data={[...selling].sort((a, b) => b.net - a.net)} getRowId={(p) => p.sku} defaultRecordsPerPage={50} emptyMessage="ยังไม่มียอดขายในช่วงนี้" />
        </SectionCard>
      )}
    </>
  )
}

type DayRow = Plan['daily'][number]
const DAY_STORE_COLS = 8 // more stores than this → the rest go into one "สาขาอื่น" column

const nextDay = (d: string) => { const t = new Date(`${d}T00:00:00Z`); t.setUTCDate(t.getUTCDate() + 1); return t.toISOString().slice(0, 10) }

/** ยอดขายรายวัน: one row per day (newest first) · total, pieces, then each store (owner 28 Dec 2569)
 *  small line = sold / stock left (owner 30 Dec 2569: "ยอดตกเพราะของหมดหรือเปล่า"). Stock is pulled each
 *  morning and dated that day, so what was left after day D's sales = the snapshot dated D+1. */
function DailyTable({ plan, storesSold, stockDaily }: { plan: Plan; storesSold: StorePlan[]; stockDaily: Resp['stockDaily'] }) {
  const shown = storesSold.slice(0, DAY_STORE_COLS)
  const rest = storesSold.slice(DAY_STORE_COLS).map((s) => s.store_no)
  const left = new Map<string, number>() // `${snapshot_date}|${store_no}` → pieces in stock (positive SKUs)
  for (const r of stockDaily) left.set(`${r.snapshot_date}|${r.store_no}`, r.qty)
  const leftOf = (date: string, nos: string[]) => {
    const ks = nos.map((no) => left.get(`${nextDay(date)}|${no}`)).filter((v): v is number => v != null)
    return ks.length ? ks.reduce((a, b) => a + b, 0) : undefined
  }
  const cell = (c: { qty: number; net: number } | undefined, stock: number | undefined) => {
    const sold = c && (c.net !== 0 || c.qty !== 0)
    if (!sold && stock == null) return <span className="text-[var(--fg-3)]">-</span>
    return (
      <span>
        {sold ? baht(c.net) : <span className="text-[var(--fg-3)]">-</span>}
        <span className="block text-xs text-[var(--fg-3)]">
          {sold ? `${n0(c.qty)} ชิ้น` : '0 ชิ้น'}
          {stock != null && <> / {stock <= 0 ? <b className="text-red-600">หมด</b> : `เหลือ ${n0(stock)}`}</>}
        </span>
      </span>
    )
  }
  const restOf = (d: DayRow) => rest.reduce((a, no) => ({ qty: a.qty + (d.stores[no]?.qty ?? 0), net: a.net + (d.stores[no]?.net ?? 0) }), { qty: 0, net: 0 })
  const cols: DataGridColumn<DayRow>[] = [
    { key: 'date', label: 'วันที่', alwaysVisible: true, mobilePrimary: true, render: (d) => <span className="whitespace-nowrap">{thDay(d.date)} <span className="text-[var(--fg-3)]">{thWeekday(d.date)}</span></span>, sortValue: (d) => d.date },
    { key: 'net', label: 'ยอดขายสุทธิ', align: 'right', render: (d) => <b>{d.net || d.qty ? baht(d.net) : '-'}</b>, sortValue: (d) => d.net },
    { key: 'qty', label: 'ชิ้น', align: 'right', render: (d) => (d.qty ? n0(d.qty) : '-'), sortValue: (d) => d.qty },
    ...shown.map((s): DataGridColumn<DayRow> => ({ key: `s:${s.store_no}`, label: shortStore(s.name), header: <span title={s.name}>{shortStore(s.name)}</span>, align: 'right', hideMobile: true, render: (d) => cell(d.stores[s.store_no], leftOf(d.date, [s.store_no])), sortValue: (d) => d.stores[s.store_no]?.net ?? 0 })),
    ...(rest.length ? [{ key: 's:rest', label: `สาขาอื่น (${rest.length})`, align: 'right', hideMobile: true, render: (d: DayRow) => cell(restOf(d), leftOf(d.date, rest)), sortValue: (d: DayRow) => restOf(d).net } as DataGridColumn<DayRow>] : []),
  ]
  return (
    <SectionCard flush title="ตารางยอดขายรายวัน" description={`วันละ 1 แถว ล่าสุดอยู่บน · ยอดสุทธิของแต่ละสาขา ตัวเลขเล็ก = ขายกี่ชิ้น / สต็อกเหลือหลังปิดวันนั้น (สต็อกเริ่มเก็บตั้งแต่วันที่เชื่อมระบบ)${rest.length ? ` · ${DAY_STORE_COLS} สาขาที่ขายดีสุดแยกคอลัมน์` : ''}`}>
      <DataGrid storageKey={`retail-daily:${shown.map((s) => s.store_no).join(',')}`} columns={cols} data={[...plan.daily].reverse()} getRowId={(d) => d.date} defaultRecordsPerPage={31} emptyMessage="ยังไม่มียอดขายในช่วงนี้" />
    </SectionCard>
  )
}

type StockLine = { id: string; store: string; storeNo: string; sku: string; name: string; barcode: string | null; qty: number }

// stock tab (owner 26 Dec 2569): one row per product first — stock, stores out, sales in the range, days left —
// click = every store + the เลิกนำเข้า tick · "สาขา × สินค้า" keeps the old flat list for checking one store
function StockView({ data, plan, onFocus }: { data: Resp; plan: Plan; onFocus: (sku: string) => void }) {
  const [mode, setMode] = useState<'product' | 'cells'>('product')
  const [only, setOnly] = useState<'all' | 'out' | 'neg' | 'stop'>('all')
  const prod = useMemo(() => new Map(data.products.map((p) => [p.sku, p])), [data.products])
  const storeName = useMemo(() => new Map(data.stores.map((s) => [s.store_no, s.name])), [data.stores])
  const inStock = plan.products.filter((p) => p.stores > 0)
  const products = {
    all: inStock,
    out: inStock.filter((p) => p.out > 0 && !p.stopped),
    neg: inStock.filter((p) => p.stockRaw < 0 || plan.cellsOf(p.sku).some((c) => (c.qty ?? 0) < 0)),
    stop: plan.products.filter((p) => p.stopped),
  }
  const lines: StockLine[] = plan.stockRows
    .filter((r) => (only === 'out' ? r.qty === 0 : only === 'neg' ? r.qty < 0 : only === 'stop' ? plan.products.find((p) => p.sku === r.sku)?.stopped : true))
    .map((r) => ({ id: `${r.store_no}|${r.sku}`, store: storeName.get(r.store_no) ?? r.store_no, storeNo: r.store_no, sku: r.sku, name: prod.get(r.sku)?.name ?? r.sku, barcode: prod.get(r.sku)?.barcode ?? null, qty: r.qty }))
  const byDay = new Map<string, number>()
  for (const r of data.stockDaily) if (plan.stores.some((s) => s.store_no === r.store_no)) byDay.set(r.snapshot_date, (byDay.get(r.snapshot_date) ?? 0) + r.qty)
  const prodCols: DataGridColumn<ProductRow>[] = [
    { key: 'name', label: 'สินค้า', alwaysVisible: true, mobilePrimary: true, grow: true, render: productCell, sortValue: (p) => p.name },
    { key: 'stock', label: 'สต็อกรวม', align: 'right', render: (p) => (p.stockRaw < 0 && p.stock === 0 ? <Pill tone="grape">{n0(p.stockRaw)}</Pill> : <b>{n0(p.stock)}</b>), sortValue: (p) => p.stock },
    { key: 'stores', label: 'สาขาที่หมด', align: 'right', render: (p) => (p.out ? <Pill tone={p.stopped ? 'neutral' : 'danger'}>{p.out}/{p.stores}</Pill> : `0/${p.stores}`), sortValue: (p) => p.out },
    { key: 'sold', label: 'ขายในช่วงนี้', align: 'right', render: (p) => n0(p.sold), sortValue: (p) => p.sold },
    { key: 'left', label: 'พอขาย (วัน)', align: 'right', render: (p) => daysCell(p.avg, p.daysLeft, p.status), sortValue: (p) => (Number.isFinite(p.daysLeft) ? p.daysLeft : 9999) },
    { key: 'value', label: 'มูลค่าสต็อก', align: 'right', hideMobile: true, render: (p) => baht(p.stockValue), sortValue: (p) => p.stockValue },
    { key: 'status', label: 'สถานะ', render: (p) => <Pill tone={PLAN_STATUS[p.status].tone}>{PLAN_STATUS[p.status].label}</Pill>, sortValue: (p) => PLAN_STATUS[p.status].rank },
  ]
  const lineCols: DataGridColumn<StockLine>[] = [
    { key: 'store', label: 'สาขา', mobilePrimary: true, render: (r) => r.store, sortValue: (r) => r.store },
    { key: 'name', label: 'สินค้า', grow: true, render: (r) => productCell({ name: r.name, sku: r.sku, image: prod.get(r.sku)?.image ?? null }), sortValue: (r) => r.name },
    { key: 'barcode', label: 'บาร์โค้ด', hideMobile: true, defaultVisible: false, render: (r) => r.barcode ?? '-' },
    { key: 'qty', label: 'คงเหลือ', align: 'right', render: (r) => (r.qty < 0 ? <Pill tone="grape">{n0(r.qty)}</Pill> : r.qty === 0 ? <Pill tone="danger">0</Pill> : n0(r.qty)), sortValue: (r) => r.qty },
  ]
  return (
    <>
      {byDay.size > 1 && (
        <SectionCard title="สต็อกรวมรายวัน (ชิ้น)" description="เก็บสะสมทุกเช้าตั้งแต่เริ่มเชื่อมระบบ">
          <TrendChart points={[...byDay.entries()].sort().map(([date, value]) => ({ date, value }))} tone="sky" format={(v) => n0(v)} />
        </SectionCard>
      )}
      <SectionCard
        flush
        title={mode === 'product' ? 'สต็อกรายสินค้า' : 'สต็อกรายสาขา × สินค้า'}
        description={mode === 'product'
          ? `${basis(plan)} · กดที่สินค้าเพื่อดูทุกสาขา หรือติ๊กเลิกนำเข้า`
          : '0 = หมด · ติดลบ = ขายเกินสต็อกในระบบ ให้เช็กการรับของ'}
      >
        <FilterChips value={mode} onChange={setMode} items={[['product', 'รายสินค้า'], ['cells', 'รายสาขา × สินค้า']]} />
        <FilterChips
          value={only}
          onChange={setOnly}
          items={mode === 'product'
            ? [['all', 'ทั้งหมด', products.all.length], ['out', 'หมดบางสาขา', products.out.length], ['neg', 'ติดลบ', products.neg.length], ['stop', 'เลิกนำเข้า', products.stop.length]]
            : [['all', 'ทั้งหมด'], ['out', 'หมด (0)'], ['neg', 'ติดลบ'], ['stop', 'เลิกนำเข้า']]}
        />
        {mode === 'product' ? (
          <DataGrid storageKey="retail-stock-products" columns={prodCols} data={[...products[only]].sort((a, b) => b.stock - a.stock || b.sold - a.sold)} getRowId={(p) => p.sku} onRowClick={(p) => onFocus(p.sku)} defaultRecordsPerPage={50} pageResetKey={only} emptyMessage="ไม่มีสินค้าตามตัวกรอง" />
        ) : (
          <DataGrid storageKey="retail-stock" columns={lineCols} data={lines} getRowId={(r) => r.id} defaultRecordsPerPage={50} pageResetKey={only} emptyMessage="ไม่มีรายการตามตัวกรอง" />
        )}
      </SectionCard>
    </>
  )
}

function GpView({ rows, store, q, cost, pc, from, until }: { rows: BillingRow[]; store: string | null; q: string; cost: Resp['cost']; pc: Resp['pc']; from: string; until: string }) {
  // admin only (server sends `cost` to admins): profit ≈ what the chain pays us − list price × brand average cost share
  // billing periods (half months) that overlap the picked date range
  const list = rows.filter((r) => r.period_to >= from && r.period_from <= until && (!store || r.store_no === store) && matchProduct({ sku: r.upc ?? '', name: r.product_name, barcode: r.upc }, q))
  if (!rows.length) return <EmptyState icon={<Wallet />} title="ยังไม่มีข้อมูล GP" body="ดึงจากรายงานรอบบิลของห้าง (ทุกครึ่งเดือน) ตั้งแต่ ก.ย. 2569" />
  const periods = sumBilling(list, (r) => [r.period_from, `${Number(r.period_from.slice(8))}–${thDate(r.period_to)}`]).sort((a, b) => b.key.localeCompare(a.key))
  const stores = sumBilling(list, (r) => [r.store_no ?? '-', r.store_name ?? r.store_no ?? '-']).sort((a, b) => b.gross - a.gross)
  const t = sumBilling(list, () => ['all', 'รวม'])[0]
  // admin only: profit ≈ chain payment without VAT − landed cost − our PC's share (per billing period)
  const full = new Map<string, number>()
  for (const r of rows) full.set(r.period_from, (full.get(r.period_from) ?? 0) + Number(r.gross))
  const profit = (s: BillingSum) => {
    if (!cost) return 0
    const ps = s.key === 'all' ? periods : periods.filter((x) => x.key === s.key)
    return estProfit(s.net, s.gross, cost.pct) - pcCost(ps, full, pc?.byPeriod)
  }
  const pcTotal = pcCost(periods, full, pc?.byPeriod)
  // Central billing (checked on every row, 25 Dec 2569): GP = list price × (regular + special GP %) · share = our part of
  // the promotion discount · ห้างจ่ายเรา = list price − GP − share · Trade Disc. = special GP + share (a subtotal, not a 2nd deduction)
  const paid = (s: BillingSum) => s.gross - s.disc
  const anyVip = list.some((r) => Number(r.disc_vip)), anyCoupon = list.some((r) => Number(r.disc_coupon))
  const cols: DataGridColumn<BillingSum>[] = [
    { key: 'label', label: 'รอบบิล', mobilePrimary: true, defaultWidth: 140, render: (s) => <span className="whitespace-nowrap">{s.label}</span>, sortValue: (s) => s.key },
    { key: 'gross', label: 'ยอดขายราคาป้าย', align: 'right', render: (s) => baht(s.gross), sortValue: (s) => s.gross },
    { key: 'promo', label: 'ส่วนลดให้ลูกค้า', align: 'right', render: (s) => baht(s.disc), sortValue: (s) => s.disc },
    ...(anyVip ? [{ key: 'vip', label: 'ส่วนลด VIP', align: 'right' as const, hideMobile: true, render: (s: BillingSum) => baht(s.discVip), sortValue: (s: BillingSum) => s.discVip }] : []),
    ...(anyCoupon ? [{ key: 'coupon', label: 'ส่วนลดคูปอง', align: 'right' as const, hideMobile: true, render: (s: BillingSum) => baht(s.discCoupon), sortValue: (s: BillingSum) => s.discCoupon }] : []),
    { key: 'paid', label: 'ลูกค้าจ่ายจริง', align: 'right', render: (s) => baht(paid(s)), sortValue: (s) => paid(s) },
    { key: 'gp', label: 'GP ห้าง (% ของราคาป้าย)', align: 'right', render: (s) => <span>{baht(s.gp)} <span className="text-xs text-[var(--fg-3)]">{pct(s.gp, s.gross)}</span></span>, sortValue: (s) => s.gp },
    { key: 'share', label: 'ส่วนลดที่เราออก (% ของส่วนลด)', align: 'right', render: (s) => <span>{baht(s.share)} <span className="text-xs text-[var(--fg-3)]">{pct(s.share, s.disc)}</span></span>, sortValue: (s) => s.share },
    { key: 'net', label: 'ห้างจ่ายเรา (% ของที่ลูกค้าจ่าย)', align: 'right', render: (s) => <span><b>{baht(s.net)}</b> <span className="text-xs text-[var(--fg-3)]">{pct(s.net, paid(s))}</span></span>, sortValue: (s) => s.net },
    ...(cost ? [{
      key: 'profit', label: 'กำไรโดยประมาณ (% ของราคาป้าย)', align: 'right' as const,
      render: (s: BillingSum) => <span><b>{baht(profit(s))}</b> <span className="text-xs text-[var(--fg-3)]">{pct(profit(s), s.gross)}</span></span>,
      sortValue: (s: BillingSum) => profit(s),
    }] : []),
    { key: 'trade', label: 'Trade Disc. (GP พิเศษ + ส่วนลดที่เราออก)', align: 'right', hideMobile: true, defaultVisible: false, render: (s) => baht(s.trade), sortValue: (s) => s.trade },
  ]
  return (
    <>
      {t && (
        <StatGrid cols={cost ? 5 : 4}>
          <StatCard variant="soft" label="ยอดขายราคาป้าย" value={baht(t.gross)} tone="success" hint={`${n0(t.qty)} ชิ้น · ${periods.length} รอบบิล`} />
          <StatCard variant="soft" label="ลูกค้าจ่ายจริง" value={baht(t.gross - t.disc)} tone="warning" hint={`ลดให้ลูกค้า ${pct(t.disc, t.gross)}`} />
          <StatCard variant="soft" label="ห้างหัก (GP + ส่วนลดที่เราออก)" value={baht(t.gp + t.share)} tone="danger" hint={`GP ${pct(t.gp, t.gross)} · เราออกส่วนลด ${pct(t.share, t.gross)}`} />
          <StatCard variant="soft" label="ห้างจ่ายเรา" value={baht(t.net)} tone="grape" hint={`${pct(t.net, t.gross - t.disc)} ของที่ลูกค้าจ่าย`} />
          {cost && (
            <StatCard
              variant="soft"
              label="กำไรโดยประมาณ (แอดมิน)"
              value={baht(profit(t))}
              tone={profit(t) > 0 ? 'success' : 'danger'}
              hint={`${pct(profit(t), t.gross)} ของราคาป้าย · ถอด VAT${pc ? ` · หัก PC ${baht(pcTotal)}` : ' · ไม่มี PC ของเรา'}`}
            />
          )}
        </StatGrid>
      )}
      <SectionCard flush title="สรุปรายรอบบิล" description={`รอบบิลที่อยู่ในช่วงวันที่ที่เลือก (ห้างตัดรอบทุกครึ่งเดือน) · ห้างจ่ายเรา = ยอดขายราคาป้าย − GP − ส่วนลดที่เราออก${cost ? ` · กำไร = ห้างจ่ายเรา ถอด VAT 7% − ต้นทุนนำเข้าเฉลี่ย ${(cost.pct * 100).toFixed(1)}% ของราคาป้าย (FOB + Freight/DO + ภาษีนำเข้า + ค่าส่ง จาก SRP ${cost.products} รายการ)${pc ? ` − ค่า PC ${n0(pc.monthly)} ฿/เดือน แชร์ ${pc.brands.map(brandLabel).join(' · ')} ตามยอดขาย` : ''}` : ''}`}>
        <DataGrid storageKey="retail-gp-periods" columns={cols} data={periods} getRowId={(s) => s.key} emptyMessage="ไม่มีข้อมูลตามตัวกรอง" />
      </SectionCard>
      <SectionCard title="GP รายสาขา">
        <BarList tone="danger" rows={stores.slice(0, 15).map((s) => ({ label: s.label, value: s.gp, display: baht(s.gp), hint: `ยอดขาย ${baht(s.gross)} · GP ${pct(s.gp, s.gross)} · ห้างจ่าย ${baht(s.net)}` }))} />
      </SectionCard>
    </>
  )
}
