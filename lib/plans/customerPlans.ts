// Customer plan pages (public, no login) — /p/<path>. One row per page; data = the list JSON that
// AGD's build.py reads (copied to public/pricelist/data/<path>.json). Image paths in the JSON are
// relative to /pricelist/. New page = copy its JSON + one row here.
import centralJadore from '@/public/pricelist/data/hape/central/jadore-plan.json'
import b2sJadore from '@/public/pricelist/data/hape/b2s/jadore-plan.json'

export interface PlanItem {
  img?: string
  zoom?: string
  code?: string
  sku: string
  barcode?: string
  name: string
  detail?: string
  price?: number
  status?: string
  /** one number per branch, or one per column in `qty_cols` (register tab) */
  qty?: number | Record<string, number>
  cat?: string
}

export interface PlanMedia {
  type: 'image' | 'video'
  src: string
  caption?: string
}

export interface PlanSection {
  id: string
  title: string
  tab?: string
  sheet?: string
  note?: string
  qty_cols?: string[]
  media?: PlanMedia[]
  items: PlanItem[]
}

export interface CustomerPlan {
  path: string
  title: string
  customer: string
  date?: string
  qty_label?: string
  partner?: string
  partner_logo?: string
  page_size?: number
  /** page theme — owner picks per page (9 Dec 2569); default light */
  theme?: 'light' | 'dark'
  /** moving header backdrop (components/aoo/fx-backdrop) — default bokeh */
  hero_fx?: 'bokeh' | 'bubbles' | 'blobs'
  intro?: { text?: string; points?: string[] }
  sections: PlanSection[]
}

export const PLAN_ASSET_BASE = '/pricelist/'

export const CUSTOMER_PLANS: Record<string, CustomerPlan> = Object.fromEntries(
  ([centralJadore, b2sJadore] as unknown as CustomerPlan[]).map(p => [p.path, p]),
)

export const planAsset = (rel?: string) => (rel ? PLAN_ASSET_BASE + rel.replace(/^\/+/, '') : undefined)
