import type { PillTone } from '@/components/aoo/pill'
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
  /** null = not decided yet (shown as –) */
  qty?: number | null | Record<string, number | null>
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
  /** moving page background (components/aoo/fx-backdrop) — default none: plain page (owner 9 Dec) */
  page_fx?: 'bokeh' | 'bubbles' | 'blobs' | 'none'
  intro?: { text?: string; points?: string[] } | null
  /** empty when the page offers options instead */
  sections: PlanSection[]
  /** proposals to choose from (B2S 9 Dec 2569: plan 1 = 1 PDQ · plan 2 = 2 PDQ), coloured tabs above the tiers */
  options?: PlanOption[]
  /** Central's ONE New SKU form, filled by scripts/central-sku-form.mjs → offered in the Export menu */
  central_form?: CentralForm
}

export interface PlanOption {
  id: string
  label: string
  /** big figure on the tab, e.g. "24 ชิ้น" */
  count?: string
  hint?: string
  tone?: PillTone
  /** picture on the option tab, path under public/pricelist/ */
  art?: string
  intro?: { text?: string; points?: string[] } | null
  sections: PlanSection[]
}

export interface CentralForm {
  /** Central's .xlsm template (AGD 20-accounts/central/forms/) */
  template: string
  /** output under public/pricelist/ */
  out: string
  label: string
  /** section whose items go in the form (default register) */
  section?: string
  vendor: number
  dept: number
  sub_dept: number
  class: number
  sub_class: number
  brand6?: string
  brand2?: string
  buyer?: string
  staff_disc?: string
  gp?: number
  th_prefix?: string
}

export const PLAN_ASSET_BASE = '/pricelist/'

export const CUSTOMER_PLANS: Record<string, CustomerPlan> = Object.fromEntries(
  ([centralJadore, b2sJadore] as unknown as CustomerPlan[]).map(p => [p.path, p]),
)

export const planAsset = (rel?: string) => (rel ? PLAN_ASSET_BASE + rel.replace(/^\/+/, '') : undefined)
