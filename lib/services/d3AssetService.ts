// Amgo 3D — furniture library + placements (owner 2 Jan 2027 · migration 20270102200000_d3_library.sql).
// Library rows (project_id null) are visible to everyone with 3D access, editable by creators.
// Cost lives in d3_asset_costs (creators only). Files in private bucket d3-assets, signed URLs.

import type { SupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'

const db = () => createClient() as unknown as SupabaseClient
export const ASSET_BUCKET = 'd3-assets'

/** category groups — a booth is built from the "booth" group, a house/office from "home" (owner 2 Jan 2027) */
export const ASSET_GROUPS: { value: 'home' | 'booth' | 'decor'; label: string; short: string }[] = [
  { value: 'home', label: 'เฟอร์นิเจอร์ในบ้าน / ออฟฟิศ', short: 'ในบ้าน' },
  { value: 'booth', label: 'บูธ', short: 'บูธ' },
  { value: 'decor', label: 'ของตกแต่ง / ไฟ / เครื่องใช้', short: 'ตกแต่ง' },
]

export const ASSET_CATEGORIES: { value: string; label: string; group: 'home' | 'booth' | 'decor' }[] = [
  { value: 'table', label: 'โต๊ะ', group: 'home' },
  { value: 'chair', label: 'เก้าอี้', group: 'home' },
  { value: 'sofa', label: 'โซฟา / อาร์มแชร์', group: 'home' },
  { value: 'bed', label: 'เตียง', group: 'home' },
  { value: 'cabinet', label: 'ตู้ / ชั้น', group: 'home' },
  { value: 'booth_wall', label: 'ผนังบูธ / แผงกั้น', group: 'booth' },
  { value: 'booth_truss', label: 'โครง / ทรัส', group: 'booth' },
  { value: 'booth_floor', label: 'พื้นยก / พรมบูธ', group: 'booth' },
  { value: 'booth_counter', label: 'เคาน์เตอร์', group: 'booth' },
  { value: 'booth_shelf', label: 'ชั้นวาง / ตู้โชว์สินค้า', group: 'booth' },
  { value: 'booth_podium', label: 'แท่นวางสินค้า', group: 'booth' },
  { value: 'booth_sign', label: 'ป้าย / จอ / ฉากหลัง', group: 'booth' },
  { value: 'lamp', label: 'โคมไฟ', group: 'decor' },
  { value: 'decor', label: 'ของตกแต่ง / พรม / ต้นไม้', group: 'decor' },
  { value: 'appliance', label: 'เครื่องใช้ไฟฟ้า', group: 'decor' },
  { value: 'other', label: 'อื่น ๆ', group: 'decor' },
]
export const categoryGroup = (c: string) => ASSET_CATEGORIES.find((x) => x.value === c)?.group ?? 'decor'
export const categoryLabel = (c: string) => ASSET_CATEGORIES.find((x) => x.value === c)?.label ?? c

export const FILE_UNITS: { value: 'mm' | 'cm' | 'm' | 'in'; label: string; toM: number }[] = [
  { value: 'mm', label: 'มิลลิเมตร (มม.)', toM: 0.001 },
  { value: 'cm', label: 'เซนติเมตร (ซม.)', toM: 0.01 },
  { value: 'm', label: 'เมตร (ม.)', toM: 1 },
  { value: 'in', label: 'นิ้ว', toM: 0.0254 },
]

export interface D3Asset {
  id: string
  projectId: string | null
  code: string | null
  name: string
  category: string
  widthCm: number | null
  depthCm: number | null
  heightCm: number | null
  sizeNote: string
  material: string
  color: string
  price: number | null
  vendor: string
  url: string | null
  note: string
  modelKind: 'box' | 'glb'
  modelPath: string | null
  sourcePath: string | null
  sourceExt: string | null
  planPath: string | null
  fileUnit: 'mm' | 'cm' | 'm' | 'in' | null
  upAxis: 'y' | 'z'
  thumbPath: string | null
  ownerId: string
  updatedAt: string
}

export interface D3Placement {
  id: string
  projectId: string
  variantId: string
  assetId: string
  floor: number
  x: number
  y: number
  rotation: number
  color: string | null
  removed: boolean
  /** 3-axis turn + height above the floor (migration 20270103120000); undefined = column not there yet */
  rotX?: number
  rotZ?: number
  lift?: number
}

type Row = Record<string, unknown>
const num = (v: unknown) => (v == null ? null : Number(v))

const toAsset = (r: Row): D3Asset => ({
  id: r.id as string,
  projectId: (r.project_id as string) ?? null,
  code: (r.code as string) ?? null,
  name: r.name as string,
  category: (r.category as string) ?? 'other',
  widthCm: num(r.width_cm),
  depthCm: num(r.depth_cm),
  heightCm: num(r.height_cm),
  sizeNote: (r.size_note as string) ?? '',
  material: (r.material as string) ?? '',
  color: (r.color as string) ?? '#f4f2ee',
  price: num(r.price),
  vendor: (r.vendor as string) ?? '',
  url: (r.url as string) ?? null,
  note: (r.note as string) ?? '',
  modelKind: (r.model_kind as 'box' | 'glb') ?? 'box',
  modelPath: (r.model_path as string) ?? null,
  sourcePath: (r.source_path as string) ?? null,
  sourceExt: (r.source_ext as string) ?? null,
  planPath: (r.plan_path as string) ?? null,
  fileUnit: (r.file_unit as D3Asset['fileUnit']) ?? null,
  upAxis: (r.up_axis as 'y' | 'z') ?? 'y',
  thumbPath: (r.thumb_path as string) ?? null,
  ownerId: r.owner_id as string,
  updatedAt: r.updated_at as string,
})

const toPlacement = (r: Row): D3Placement => ({
  id: r.id as string,
  projectId: r.project_id as string,
  variantId: r.variant_id as string,
  assetId: r.asset_id as string,
  floor: (r.floor as number) ?? 1,
  x: Number(r.x),
  y: Number(r.y),
  rotation: Number(r.rotation),
  color: (r.color as string) ?? null,
  removed: !!r.removed,
  ...('rot_x' in r ? { rotX: Number(r.rot_x), rotZ: Number(r.rot_z), lift: Number(r.lift) } : {}),
})

function check<T>(res: { data: T | null; error: { message: string } | null }): NonNullable<T> {
  if (res.error) throw new Error(res.error.message)
  return res.data as NonNullable<T>
}

// ── library ──────────────────────────────────────────────────────────────────
/** library + (optionally) one project's own items */
export async function listAssets(projectId?: string | null): Promise<D3Asset[]> {
  let q = db().from('d3_assets').select('*').is('archived_at', null).order('name')
  q = projectId ? q.or(`project_id.is.null,project_id.eq.${projectId}`) : q.is('project_id', null)
  return check(await q).map(toAsset)
}

export async function getAssetsByIds(ids: string[]): Promise<D3Asset[]> {
  if (!ids.length) return []
  return check(await db().from('d3_assets').select('*').in('id', ids)).map(toAsset)
}

const assetRow = (a: Partial<D3Asset>): Row => {
  const map: Record<string, string> = {
    projectId: 'project_id',
    code: 'code',
    name: 'name',
    category: 'category',
    widthCm: 'width_cm',
    depthCm: 'depth_cm',
    heightCm: 'height_cm',
    sizeNote: 'size_note',
    material: 'material',
    color: 'color',
    price: 'price',
    vendor: 'vendor',
    url: 'url',
    note: 'note',
    modelKind: 'model_kind',
    modelPath: 'model_path',
    sourcePath: 'source_path',
    sourceExt: 'source_ext',
    planPath: 'plan_path',
    fileUnit: 'file_unit',
    upAxis: 'up_axis',
    thumbPath: 'thumb_path',
  }
  const out: Row = {}
  for (const [k, v] of Object.entries(a)) if (map[k]) out[map[k]] = v === '' && ['url', 'code'].includes(k) ? null : v
  return out
}

export async function createAsset(a: Partial<D3Asset> & { name: string }, ownerId: string, id?: string) {
  const row = check(await db().from('d3_assets').insert({ ...assetRow(a), ...(id ? { id } : {}), owner_id: ownerId }).select('*').single())
  return toAsset(row)
}

export async function updateAsset(id: string, a: Partial<D3Asset>) {
  const row = check(await db().from('d3_assets').update({ ...assetRow(a), updated_at: new Date().toISOString() }).eq('id', id).select('*').single())
  return toAsset(row)
}

/** archive instead of delete when it is placed somewhere (placements keep pointing at it) */
export async function removeAsset(a: Pick<D3Asset, 'id' | 'projectId'>) {
  const sb = db()
  // placements in projects this person cannot see still block a delete (FK restrict) → archive then
  const { error } = await sb.from('d3_assets').delete().eq('id', a.id)
  if (error) {
    if (error.code !== '23503') throw new Error(error.message)
    check(await sb.from('d3_assets').update({ archived_at: new Date().toISOString() }).eq('id', a.id))
    return 'archived' as const
  }
  // the row is gone → its files too (best effort)
  const folder = assetFolder(a.id, a.projectId)
  const { data } = await sb.storage.from(ASSET_BUCKET).list(folder)
  if (data?.length) await sb.storage.from(ASSET_BUCKET).remove(data.map((f) => `${folder}/${f.name}`))
  return 'deleted' as const
}

export async function getCosts(ids: string[]): Promise<Record<string, number | null>> {
  if (!ids.length) return {}
  const { data, error } = await db().from('d3_asset_costs').select('asset_id, cost').in('asset_id', ids)
  if (error) return {} // not a creator → no access, show nothing
  return Object.fromEntries((data ?? []).map((r: Row) => [r.asset_id as string, num(r.cost)]))
}

export async function setCost(assetId: string, cost: number | null) {
  check(await db().from('d3_asset_costs').upsert({ asset_id: assetId, cost, updated_at: new Date().toISOString() }))
}

export async function getFavorites(userId: string): Promise<Set<string>> {
  const { data } = await db().from('d3_asset_favorites').select('asset_id').eq('user_id', userId)
  return new Set((data ?? []).map((r: Row) => r.asset_id as string))
}

export async function toggleFavorite(userId: string, assetId: string, on: boolean) {
  const sb = db()
  if (on) check(await sb.from('d3_asset_favorites').upsert({ user_id: userId, asset_id: assetId }))
  else check(await sb.from('d3_asset_favorites').delete().eq('user_id', userId).eq('asset_id', assetId))
}

// ── files ────────────────────────────────────────────────────────────────────
/** folder for an asset's files: library/<id> or <project id>/<id> (storage RLS reads the first segment) */
export const assetFolder = (assetId: string, projectId: string | null) => `${projectId ?? 'library'}/${assetId}`

/** Browser → Storage directly (spec rule 6: not through a Vercel API, which caps the body size) */
export async function uploadAssetFile(folder: string, name: string, blob: Blob, contentType: string) {
  const path = `${folder}/${name}`
  const { error } = await db().storage.from(ASSET_BUCKET).upload(path, blob, { contentType, upsert: true })
  if (error) throw new Error(`อัปโหลดไม่สำเร็จ: ${error.message}`)
  return path
}

export async function assetUrls(paths: (string | null | undefined)[]): Promise<Record<string, string>> {
  const list = [...new Set(paths.filter((p): p is string => !!p))]
  if (!list.length) return {}
  const { data, error } = await db().storage.from(ASSET_BUCKET).createSignedUrls(list, 60 * 60)
  if (error) throw new Error(error.message)
  const out: Record<string, string> = {}
  for (const d of data ?? []) if (d.path && d.signedUrl) out[d.path] = d.signedUrl
  return out
}

// ── placements ───────────────────────────────────────────────────────────────
export async function listPlacements(variantId: string) {
  return check(await db().from('d3_placements').select('*').eq('variant_id', variantId).order('updated_at')).map(toPlacement)
}

export async function addPlacement(p: Omit<D3Placement, 'id' | 'removed' | 'color'>, userId: string) {
  const row = check(
    await db()
      .from('d3_placements')
      .insert({ project_id: p.projectId, variant_id: p.variantId, asset_id: p.assetId, floor: p.floor, x: p.x, y: p.y, rotation: p.rotation, created_by: userId })
      .select('*')
      .single()
  )
  return toPlacement(row)
}

export async function updatePlacement(id: string, p: Partial<Pick<D3Placement, 'x' | 'y' | 'rotation' | 'color' | 'removed' | 'floor' | 'rotX' | 'rotZ' | 'lift'>>) {
  const { rotX, rotZ, lift, ...rest } = p
  const row: Row = { ...rest, updated_at: new Date().toISOString() }
  // tilt / lift only when known, so projects work before the migration is run
  if (rotX !== undefined) row.rot_x = rotX
  if (rotZ !== undefined) row.rot_z = rotZ
  if (lift !== undefined) row.lift = lift
  const res = await db().from('d3_placements').update(row).eq('id', id)
  if (res.error?.message.includes('rot_x') || res.error?.message.includes('lift'))
    throw new Error('หมุน 3 แกน / ยกสูง ยังใช้ไม่ได้ — ต้องรัน SQL 20270103120000_d3_placement_tilt.sql ก่อน')
  check(res)
}

export async function deletePlacement(id: string) {
  check(await db().from('d3_placements').delete().eq('id', id))
}

/** "80 × 30 × 202" / "ประมาณ 68 × 82 × 100" → cm numbers (missing = null) */
export function parseSizeCm(s: string): [number | null, number | null, number | null] {
  const nums = (s.match(/\d+(?:\.\d+)?/g) ?? []).map(Number)
  if (s.includes('×')) return [nums[0] ?? null, nums[1] ?? null, nums[2] ?? null]
  return [null, null, null]
}

export const sizeText = (a: Pick<D3Asset, 'widthCm' | 'depthCm' | 'heightCm' | 'sizeNote'>) =>
  [a.widthCm, a.depthCm, a.heightCm].some((v) => v != null)
    ? `${a.widthCm ?? '–'} × ${a.depthCm ?? '–'} × ${a.heightCm ?? (a.sizeNote || '–')} ซม.`
    : a.sizeNote

export const thb = (n: number) => `${n.toLocaleString('th-TH', { maximumFractionDigits: 2 })} ฿`
