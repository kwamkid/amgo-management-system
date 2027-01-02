// Brand book + marketing strategy pages per brand (owner 5 Dec 2569) — table brand_docs, written by
// scripts/brand-doc-push.mjs from the /brand-book and /marketing-plan skills. RLS = marketing_can(brand).
import type { SupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'

export type BrandDocKind = 'brand_book' | 'marketing_plan'

export const BRAND_DOC_KINDS: { kind: BrandDocKind; label: string }[] = [
  { kind: 'brand_book', label: 'Brand Book' },
  { kind: 'marketing_plan', label: 'Marketing Plan' },
]
export const isBrandDocKind = (v: string): v is BrandDocKind => BRAND_DOC_KINDS.some((k) => k.kind === v)

/** Who may open a doc (owner 2 Jan 2570) — set by an admin on the doc page, served by /api/brand-docs/share */
export type BrandDocShareMode = 'internal' | 'staff' | 'public'
export const BRAND_DOC_SHARE_MODES: { mode: BrandDocShareMode; label: string; hint: string }[] = [
  { mode: 'internal', label: 'เฉพาะทีมแบรนด์', hint: 'แอดมิน + manager ของแบรนด์นี้' },
  { mode: 'staff', label: 'ทุกคนในบริษัท', hint: 'ทุกคนที่ล็อกอิน amgo' },
  { mode: 'public', label: 'ทุกคนที่มีลิงก์', hint: 'ไม่ต้องล็อกอิน · ส่งให้เอเจนซี่ แบรนด์ ร้านค้า' },
]

export interface BrandDocMeta {
  brand: string
  kind: BrandDocKind
  title: string
  status: 'draft' | 'approved'
  updatedAt: string
  shareMode: BrandDocShareMode
  shareToken: string | null
}

const SHARE_COLS = 'share_mode, share_token'

// brand_docs is newer than types/database.ts
const db = () => createClient() as unknown as SupabaseClient

/** Which documents a brand has (no HTML). */
export async function getBrandDocs(brand: string): Promise<BrandDocMeta[]> {
  type Row = { brand: string; kind: BrandDocKind; title: string; status: 'draft' | 'approved'; updated_at: string; share_mode?: BrandDocShareMode; share_token?: string | null }
  const list = (cols: string) => db().from('brand_docs').select(cols).eq('brand', brand).returns<Row[]>()
  let { data, error } = await list(`brand, kind, title, status, updated_at, ${SHARE_COLS}`)
  // share columns come with migration 20270102120000 — keep working before it runs
  if (error) ({ data, error } = await list('brand, kind, title, status, updated_at'))
  if (error) throw new Error(error.message)
  return (data ?? []).map((r) => ({ brand: r.brand, kind: r.kind, title: r.title, status: r.status, updatedAt: r.updated_at, shareMode: r.share_mode ?? 'internal', shareToken: r.share_token ?? null }))
}

/** Brands that have a doc of this kind (RLS: only the ones the user may open) — /marketing card buttons. */
export async function getBrandsWithDoc(kind: BrandDocKind): Promise<string[]> {
  const { data, error } = await db().from('brand_docs').select('brand').eq('kind', kind).returns<{ brand: string }[]>()
  if (error) throw new Error(error.message)
  return (data ?? []).map((r) => r.brand)
}

/** One document with its HTML, null when missing or not allowed. */
export async function getBrandDoc(brand: string, kind: BrandDocKind): Promise<(BrandDocMeta & { html: string }) | null> {
  type Row = { brand: string; kind: BrandDocKind; title: string; status: 'draft' | 'approved'; updated_at: string; html: string; share_mode?: BrandDocShareMode; share_token?: string | null }
  const one = (cols: string) => db().from('brand_docs').select(cols).eq('brand', brand).eq('kind', kind).maybeSingle<Row>()
  let { data, error } = await one(`brand, kind, title, status, updated_at, html, ${SHARE_COLS}`)
  if (error) ({ data, error } = await one('brand, kind, title, status, updated_at, html'))
  if (error) throw new Error(error.message)
  if (!data) return null
  return { brand: data.brand, kind: data.kind, title: data.title, status: data.status, updatedAt: data.updated_at, shareMode: data.share_mode ?? 'internal', shareToken: data.share_token ?? null, html: data.html }
}

/** Admin: set who may open a doc; rotate = new public link (the old one stops working). */
export async function setBrandDocShare(brand: string, kind: BrandDocKind, mode: BrandDocShareMode, rotate = false): Promise<{ mode: BrandDocShareMode; token: string | null }> {
  const res = await fetch('/api/brand-docs/share', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ brand, kind, mode, rotate }) })
  const out = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(out.error ?? 'ตั้งค่าการแชร์ไม่ได้')
  return out
}

export const brandDocPublicUrl = (token: string) => `${typeof window === 'undefined' ? '' : window.location.origin}/b/${token}`
