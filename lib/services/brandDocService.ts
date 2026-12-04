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

export interface BrandDocMeta {
  brand: string
  kind: BrandDocKind
  title: string
  status: 'draft' | 'approved'
  updatedAt: string
}

// brand_docs is newer than types/database.ts
const db = () => createClient() as unknown as SupabaseClient

/** Which documents a brand has (no HTML). */
export async function getBrandDocs(brand: string): Promise<BrandDocMeta[]> {
  const { data, error } = await db().from('brand_docs').select('brand, kind, title, status, updated_at').eq('brand', brand)
  if (error) throw new Error(error.message)
  return (data ?? []).map((r) => ({ brand: r.brand, kind: r.kind, title: r.title, status: r.status, updatedAt: r.updated_at }))
}

/** One document with its HTML, null when missing or not allowed. */
export async function getBrandDoc(brand: string, kind: BrandDocKind): Promise<(BrandDocMeta & { html: string }) | null> {
  const { data, error } = await db()
    .from('brand_docs')
    .select('brand, kind, title, status, updated_at, html')
    .eq('brand', brand)
    .eq('kind', kind)
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) return null
  return { brand: data.brand, kind: data.kind, title: data.title, status: data.status, updatedAt: data.updated_at, html: data.html }
}
