// Amgo 3D data (owner 2 Jan 2027 · project/jobs/doing/amgo-3d.md).
// Every read goes through RLS: a user only gets folders/projects they own or that are shared
// with them (d3_project_level / d3_folder_level in migration 20270102100000_d3_module.sql).
// d3_* tables are not in types/database.ts yet → untyped client here; regenerate types later.

import { resizeImage } from '@/lib/utils/resizeImage'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'
import { normalizePlan, normalizeVariant, type PlanData, type VariantData } from '@/lib/d3/types'

const db = () => createClient() as unknown as SupabaseClient
const MEDIA_BUCKET = 'd3-media'

// ── constants ────────────────────────────────────────────────────────────────
export type ProjectType = 'house' | 'booth' | 'furniture'
export type ProjectStatus = 'idea' | 'plan' | 'model' | 'approved' | 'build' | 'done'
export type ShareLevel = 1 | 2 | 3
/** 1 view · 2 comment · 3 edit · 4 manage (owner) */
export type AccessLevel = 1 | 2 | 3 | 4

export const PROJECT_TYPES: { value: ProjectType; label: string }[] = [
  { value: 'house', label: 'บ้าน' },
  { value: 'booth', label: 'บูธ' },
  { value: 'furniture', label: 'เฟอร์นิเจอร์' },
]
export const PROJECT_STATUS: { value: ProjectStatus; label: string }[] = [
  { value: 'idea', label: 'ไอเดีย' },
  { value: 'plan', label: 'วางแปลน' },
  { value: 'model', label: 'ทำ 3D' },
  { value: 'approved', label: 'อนุมัติ' },
  { value: 'build', label: 'ผลิต/ก่อสร้าง' },
  { value: 'done', label: 'เสร็จ' },
]
export const SHARE_LEVELS: { value: ShareLevel; label: string }[] = [
  { value: 1, label: 'ดูอย่างเดียว' },
  { value: 2, label: 'คอมเมนต์' },
  { value: 3, label: 'แก้ไข' },
]
/** folder colours = StatTone keys (central tones, no hex) */
export const FOLDER_COLORS = ['accent', 'success', 'danger', 'grape', 'plum', 'warning', 'pink'] as const
export type FolderColor = (typeof FOLDER_COLORS)[number]

export const typeLabel = (t: string) => PROJECT_TYPES.find((x) => x.value === t)?.label ?? t
export const statusLabel = (s: string) => PROJECT_STATUS.find((x) => x.value === s)?.label ?? s

// ── types ────────────────────────────────────────────────────────────────────
export interface D3Folder {
  id: string
  parentId: string | null
  name: string
  color: FolderColor
  ownerId: string
  updatedAt: string
}

export interface D3Project {
  id: string
  folderId: string | null
  name: string
  type: ProjectType
  status: ProjectStatus
  ownerId: string
  assigneeId: string | null
  client: string | null
  location: string | null
  budget: number | null
  dueDate: string | null
  description: string
  coverPath: string | null
  details: { decisions?: string[]; estimates?: string[]; style?: string[] }
  updatedAt: string
}

export interface D3Space {
  id: string
  projectId: string
  parentId: string | null
  kind: 'building' | 'floor' | 'room' | 'event' | 'zone' | 'fixture'
  name: string
  widthM: number | null
  depthM: number | null
  heightM: number | null
  isEstimate: boolean
  usage: string
  idea: string
  status: 'thinking' | 'decided' | 'done'
  sortOrder: number
}

export interface D3Task {
  id: string
  projectId: string
  spaceId: string | null
  kind: 'task' | 'measure'
  title: string
  assigneeId: string | null
  dueDate: string | null
  status: 'todo' | 'doing' | 'done'
  value: number | null
  note: string
  sortOrder: number
}

export interface D3Media {
  id: string
  projectId: string
  spaceId: string | null
  path: string
  kind: 'image' | 'video' | 'plan' | 'sketch' | 'render'
  caption: string
  hasPeople: boolean
  hasPrivate: boolean
  sortOrder: number
}

export interface D3Member {
  id: string
  folderId: string | null
  projectId: string | null
  userId: string | null
  jobFunctionId: string | null
  allStaff: boolean
  level: ShareLevel
}

export interface D3Person {
  id: string
  name: string
  jobFunctionId: string | null
}

export interface D3JobFunction {
  id: string
  name: string
}

// ── mappers ──────────────────────────────────────────────────────────────────
type Row = Record<string, unknown>
const num = (v: unknown) => (v == null ? null : Number(v))

const toFolder = (r: Row): D3Folder => ({
  id: r.id as string,
  parentId: (r.parent_id as string) ?? null,
  name: r.name as string,
  color: ((FOLDER_COLORS as readonly string[]).includes(r.color as string) ? r.color : 'accent') as FolderColor,
  ownerId: r.owner_id as string,
  updatedAt: r.updated_at as string,
})

const toProject = (r: Row): D3Project => ({
  id: r.id as string,
  folderId: (r.folder_id as string) ?? null,
  name: r.name as string,
  type: r.type as ProjectType,
  status: r.status as ProjectStatus,
  ownerId: r.owner_id as string,
  assigneeId: (r.assignee_id as string) ?? null,
  client: (r.client as string) ?? null,
  location: (r.location as string) ?? null,
  budget: num(r.budget),
  dueDate: (r.due_date as string) ?? null,
  description: (r.description as string) ?? '',
  coverPath: (r.cover_path as string) ?? null,
  details: (r.details as D3Project['details']) ?? {},
  updatedAt: r.updated_at as string,
})

const toSpace = (r: Row): D3Space => ({
  id: r.id as string,
  projectId: r.project_id as string,
  parentId: (r.parent_id as string) ?? null,
  kind: r.kind as D3Space['kind'],
  name: r.name as string,
  widthM: num(r.width_m),
  depthM: num(r.depth_m),
  heightM: num(r.height_m),
  isEstimate: !!r.is_estimate,
  usage: (r.usage as string) ?? '',
  idea: (r.idea as string) ?? '',
  status: r.status as D3Space['status'],
  sortOrder: (r.sort_order as number) ?? 0,
})

const toTask = (r: Row): D3Task => ({
  id: r.id as string,
  projectId: r.project_id as string,
  spaceId: (r.space_id as string) ?? null,
  kind: r.kind as D3Task['kind'],
  title: r.title as string,
  assigneeId: (r.assignee_id as string) ?? null,
  dueDate: (r.due_date as string) ?? null,
  status: r.status as D3Task['status'],
  value: num(r.value),
  note: (r.note as string) ?? '',
  sortOrder: (r.sort_order as number) ?? 0,
})

const toMedia = (r: Row): D3Media => ({
  id: r.id as string,
  projectId: r.project_id as string,
  spaceId: (r.space_id as string) ?? null,
  path: r.path as string,
  kind: r.kind as D3Media['kind'],
  caption: (r.caption as string) ?? '',
  hasPeople: !!r.has_people,
  hasPrivate: !!r.has_private,
  sortOrder: (r.sort_order as number) ?? 0,
})

const toMember = (r: Row): D3Member => ({
  id: r.id as string,
  folderId: (r.folder_id as string) ?? null,
  projectId: (r.project_id as string) ?? null,
  userId: (r.user_id as string) ?? null,
  jobFunctionId: (r.job_function_id as string) ?? null,
  allStaff: !!r.all_staff,
  level: r.level as ShareLevel,
})

function check<T>(res: { data: T | null; error: { message: string } | null }): NonNullable<T> {
  if (res.error) throw new Error(res.error.message)
  return res.data as NonNullable<T>
}

// ── folders & projects ───────────────────────────────────────────────────────
/** Everything the signed-in user can see (RLS). Small lists — one call each. */
export async function listAll(): Promise<{ folders: D3Folder[]; projects: D3Project[] }> {
  const sb = db()
  const [f, p] = await Promise.all([
    sb.from('d3_folders').select('*').order('sort_order').order('name'),
    sb.from('d3_projects').select('*').is('archived_at', null).order('updated_at', { ascending: false }),
  ])
  return { folders: check(f).map(toFolder), projects: check(p).map(toProject) }
}

export async function createFolder(input: { name: string; color: FolderColor; parentId: string | null; ownerId: string }) {
  const row = check(
    await db()
      .from('d3_folders')
      .insert({ name: input.name.trim(), color: input.color, parent_id: input.parentId, owner_id: input.ownerId })
      .select('*')
      .single()
  )
  return toFolder(row)
}

export async function updateFolder(id: string, patch: Partial<{ name: string; color: FolderColor; parentId: string | null }>) {
  const p: Row = {}
  if (patch.name !== undefined) p.name = patch.name.trim()
  if (patch.color !== undefined) p.color = patch.color
  if (patch.parentId !== undefined) p.parent_id = patch.parentId
  check(await db().from('d3_folders').update(p).eq('id', id))
}

/** Sub-folders and projects move up one level; nothing inside is deleted. */
export async function deleteFolder(id: string) {
  check(await db().rpc('d3_delete_folder', { p_folder: id }))
}

export async function createProject(input: {
  name: string
  type: ProjectType
  folderId: string | null
  ownerId: string
  client?: string | null
  dueDate?: string | null
}) {
  const sb = db()
  const row = check(
    await sb
      .from('d3_projects')
      .insert({
        name: input.name.trim(),
        type: input.type,
        folder_id: input.folderId,
        owner_id: input.ownerId,
        client: input.client || null,
        due_date: input.dueDate || null,
      })
      .select('*')
      .single()
  )
  const project = toProject(row)
  // every project starts with an empty plan + option A, so the 3D tab works straight away
  await Promise.all([
    sb.from('d3_plans').insert({ project_id: project.id, name: 'แปลนหลัก' }),
    sb.from('d3_variants').insert({ project_id: project.id, name: 'แบบ A' }),
  ])
  return project
}

export async function getProject(id: string): Promise<{ project: D3Project; level: AccessLevel } | null> {
  const sb = db()
  const [p, l] = await Promise.all([sb.from('d3_projects').select('*').eq('id', id).maybeSingle(), sb.rpc('d3_project_level', { p_project: id })])
  if (p.error) throw new Error(p.error.message)
  const row = p.data
  if (!row) return null
  return { project: toProject(row as Row), level: ((l.data as AccessLevel | null) ?? 1) }
}

export async function updateProject(
  id: string,
  patch: Partial<Pick<D3Project, 'name' | 'type' | 'status' | 'assigneeId' | 'client' | 'location' | 'budget' | 'dueDate' | 'description' | 'folderId' | 'coverPath'>>
) {
  const map: Record<string, string> = {
    name: 'name',
    type: 'type',
    status: 'status',
    assigneeId: 'assignee_id',
    client: 'client',
    location: 'location',
    budget: 'budget',
    dueDate: 'due_date',
    description: 'description',
    folderId: 'folder_id',
    coverPath: 'cover_path',
  }
  const p: Row = {}
  for (const [k, v] of Object.entries(patch)) if (map[k]) p[map[k]] = v === '' ? null : v
  check(await db().from('d3_projects').update(p).eq('id', id))
}

export async function deleteProject(id: string) {
  check(await db().from('d3_projects').delete().eq('id', id))
}

// ── plan & variant (3D) ──────────────────────────────────────────────────────
export async function getModel(projectId: string) {
  const sb = db()
  const [pl, va] = await Promise.all([
    sb.from('d3_plans').select('id, data, version').eq('project_id', projectId).order('updated_at').limit(1).maybeSingle(),
    sb.from('d3_variants').select('id, name, data').eq('project_id', projectId).eq('is_active', true).order('updated_at').limit(1).maybeSingle(),
  ])
  if (pl.error) throw new Error(pl.error.message)
  if (va.error) throw new Error(va.error.message)
  const plan = pl.data as Row | null
  const variant = va.data as Row | null
  return {
    planId: (plan?.id as string) ?? null,
    planVersion: (plan?.version as number) ?? 0,
    plan: normalizePlan(plan?.data as Partial<PlanData>),
    variantId: (variant?.id as string) ?? null,
    variant: normalizeVariant(variant?.data as Partial<VariantData>),
  }
}

/** thrown when someone else saved the plan since it was loaded */
export class PlanConflict extends Error {}

/** save the plan; only if nobody saved since `version` (returns the new version) */
export async function savePlan(projectId: string, planId: string | null, version: number, data: PlanData, userId: string) {
  const sb = db()
  if (!planId) {
    const row = check(await sb.from('d3_plans').insert({ project_id: projectId, name: 'แปลนหลัก', data, updated_by: userId }).select('id, version').single()) as Row
    return { planId: row.id as string, version: row.version as number }
  }
  const { data: rows, error } = await sb
    .from('d3_plans')
    .update({ data, version: version + 1, updated_by: userId, updated_at: new Date().toISOString() })
    .eq('id', planId)
    .eq('version', version)
    .select('id, version')
  if (error) throw new Error(error.message)
  if (!rows?.length) throw new PlanConflict('มีคนบันทึกแปลนนี้หลังจากที่คุณเปิด — โหลดใหม่ก่อนแก้ต่อ')
  return { planId, version: (rows[0] as Row).version as number }
}

/** graphic (logo / backdrop art) → private d3-media bucket; png keeps transparency. GPS dropped by re-encoding. */
export async function uploadGraphic(projectId: string, file: Blob) {
  const png = /png|webp|gif|svg/i.test(file.type)
  const blob = await resizeImage(file, { maxSide: 2400, quality: 0.88, reencode: true, format: png ? 'png' : 'jpeg' })
  const bmp = await createImageBitmap(blob)
  const aspect = bmp.height / bmp.width
  bmp.close()
  const path = `${projectId}/graphic-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${png ? 'png' : 'jpg'}`
  const { error } = await db().storage.from(MEDIA_BUCKET).upload(path, blob, { contentType: png ? 'image/png' : 'image/jpeg', upsert: false })
  if (error) throw new Error(`อัปโหลดไม่สำเร็จ: ${error.message}`)
  return { path, aspect }
}

/** plan background image → private d3-media bucket, no media row (it is not a project photo) */
export async function uploadPlanImage(projectId: string, file: Blob) {
  const path = `${projectId}/plan-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`
  const { error } = await db().storage.from(MEDIA_BUCKET).upload(path, file, { contentType: 'image/jpeg', upsert: false })
  if (error) throw new Error(`อัปโหลดไม่สำเร็จ: ${error.message}`)
  return path
}

export async function saveVariant(projectId: string, variantId: string | null, data: VariantData, userId: string) {
  const sb = db()
  if (variantId) {
    check(await sb.from('d3_variants').update({ data, updated_by: userId, updated_at: new Date().toISOString() }).eq('id', variantId))
    return variantId
  }
  const row = check(await sb.from('d3_variants').insert({ project_id: projectId, name: 'แบบ A', data, updated_by: userId }).select('id').single()) as Row
  return row.id as string
}

// ── rooms, tasks, media ──────────────────────────────────────────────────────
export async function listSpaces(projectId: string) {
  return check(await db().from('d3_spaces').select('*').eq('project_id', projectId).order('sort_order')).map(toSpace)
}

export async function upsertSpace(projectId: string, s: Partial<D3Space> & { name: string; kind: D3Space['kind'] }) {
  const row: Row = {
    project_id: projectId,
    parent_id: s.parentId ?? null,
    kind: s.kind,
    name: s.name.trim(),
    width_m: s.widthM ?? null,
    depth_m: s.depthM ?? null,
    height_m: s.heightM ?? null,
    is_estimate: s.isEstimate ?? false,
    usage: s.usage ?? '',
    idea: s.idea ?? '',
    status: s.status ?? 'thinking',
    sort_order: s.sortOrder ?? 0,
    updated_at: new Date().toISOString(),
  }
  const sb = db()
  if (s.id) return toSpace(check(await sb.from('d3_spaces').update(row).eq('id', s.id).select('*').single()))
  return toSpace(check(await sb.from('d3_spaces').insert(row).select('*').single()))
}

export async function deleteSpace(id: string) {
  check(await db().from('d3_spaces').delete().eq('id', id))
}

export async function listTasks(projectId: string) {
  return check(await db().from('d3_tasks').select('*').eq('project_id', projectId).order('sort_order').order('created_at')).map(toTask)
}

export async function upsertTask(projectId: string, t: Partial<D3Task> & { title: string }, userId: string) {
  const row: Row = {
    project_id: projectId,
    space_id: t.spaceId ?? null,
    kind: t.kind ?? 'task',
    title: t.title.trim(),
    assignee_id: t.assigneeId ?? null,
    due_date: t.dueDate || null,
    status: t.status ?? 'todo',
    value: t.value ?? null,
    note: t.note ?? '',
    updated_at: new Date().toISOString(),
  }
  const sb = db()
  if (t.id) return toTask(check(await sb.from('d3_tasks').update(row).eq('id', t.id).select('*').single()))
  return toTask(check(await sb.from('d3_tasks').insert({ ...row, created_by: userId }).select('*').single()))
}

export async function deleteTask(id: string) {
  check(await db().from('d3_tasks').delete().eq('id', id))
}

export async function listMedia(projectId: string) {
  return check(await db().from('d3_media').select('*').eq('project_id', projectId).order('sort_order').order('created_at')).map(toMedia)
}

/** Signed URLs for private pictures (1 hour). */
export async function mediaUrls(paths: string[]): Promise<Record<string, string>> {
  if (!paths.length) return {}
  const { data, error } = await db().storage.from(MEDIA_BUCKET).createSignedUrls(paths, 60 * 60)
  if (error) throw new Error(error.message)
  const out: Record<string, string> = {}
  for (const d of data ?? []) if (d.path && d.signedUrl) out[d.path] = d.signedUrl
  return out
}

/** Browser → Storage directly (spec rule 6). Pictures are re-encoded first, which also drops GPS data. */
export async function uploadMedia(
  projectId: string,
  file: Blob,
  meta: { spaceId: string | null; caption: string; hasPeople: boolean; hasPrivate: boolean; ext: string; contentType: string },
  userId: string
) {
  const sb = db()
  const path = `${projectId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${meta.ext}`
  const up = await sb.storage.from(MEDIA_BUCKET).upload(path, file, { contentType: meta.contentType, upsert: false })
  if (up.error) throw new Error(`อัปโหลดไม่สำเร็จ: ${up.error.message}`)
  const row = check(
    await sb
      .from('d3_media')
      .insert({
        project_id: projectId,
        space_id: meta.spaceId,
        path,
        kind: meta.contentType.startsWith('video') ? 'video' : 'image',
        caption: meta.caption,
        has_people: meta.hasPeople,
        has_private: meta.hasPrivate,
        uploaded_by: userId,
      })
      .select('*')
      .single()
  )
  return toMedia(row)
}

export async function updateMedia(id: string, patch: Partial<Pick<D3Media, 'caption' | 'spaceId' | 'hasPeople' | 'hasPrivate'>>) {
  const p: Row = {}
  if (patch.caption !== undefined) p.caption = patch.caption
  if (patch.spaceId !== undefined) p.space_id = patch.spaceId
  if (patch.hasPeople !== undefined) p.has_people = patch.hasPeople
  if (patch.hasPrivate !== undefined) p.has_private = patch.hasPrivate
  check(await db().from('d3_media').update(p).eq('id', id))
}

export async function deleteMedia(m: D3Media) {
  const sb = db()
  check(await sb.from('d3_media').delete().eq('id', m.id))
  await sb.storage.from(MEDIA_BUCKET).remove([m.path])
}

// ── sharing ──────────────────────────────────────────────────────────────────
export async function listMembers(target: { folderId?: string; projectIds?: string[]; folderIds?: string[] }) {
  let q = db().from('d3_members').select('*')
  if (target.folderId) q = q.eq('folder_id', target.folderId)
  else {
    const ors = [
      ...(target.projectIds?.length ? [`project_id.in.(${target.projectIds.join(',')})`] : []),
      ...(target.folderIds?.length ? [`folder_id.in.(${target.folderIds.join(',')})`] : []),
    ]
    if (!ors.length) return []
    q = q.or(ors.join(','))
  }
  return check(await q).map(toMember)
}

export async function addMember(
  target: { folderId: string | null; projectId: string | null },
  who: { userId?: string | null; jobFunctionId?: string | null; allStaff?: boolean },
  level: ShareLevel,
  addedBy: string
) {
  check(
    await db()
      .from('d3_members')
      .insert({
        folder_id: target.folderId,
        project_id: target.projectId,
        user_id: who.userId ?? null,
        job_function_id: who.jobFunctionId ?? null,
        all_staff: !!who.allStaff,
        level,
        added_by: addedBy,
      })
  )
}

export async function setMemberLevel(id: string, level: ShareLevel) {
  check(await db().from('d3_members').update({ level }).eq('id', id))
}

export async function removeMember(id: string) {
  check(await db().from('d3_members').delete().eq('id', id))
}

export async function listPeople(): Promise<{ people: D3Person[]; jobFunctions: D3JobFunction[] }> {
  const sb = db()
  const [u, j] = await Promise.all([
    sb.from('users').select('id, nickname, full_name, job_function_id').eq('is_active', true).eq('is_system', false).is('deleted_at', null),
    sb.from('job_functions').select('id, name_th').eq('is_active', true).order('sort_order'),
  ])
  const people = check(u)
    .map((r: Row) => ({ id: r.id as string, name: (r.nickname as string) || (r.full_name as string), jobFunctionId: (r.job_function_id as string) ?? null }))
    .sort((a: D3Person, b: D3Person) => a.name.localeCompare(b.name, 'th'))
  const jobFunctions = check(j).map((r: Row) => ({ id: r.id as string, name: r.name_th as string }))
  return { people, jobFunctions }
}

// ── helpers for the folder tree ──────────────────────────────────────────────
/** ids of a folder and everything under it (to stop moving a folder into its own child) */
export function descendantIds(folders: D3Folder[], id: string): Set<string> {
  const out = new Set<string>([id])
  let grew = true
  while (grew) {
    grew = false
    for (const f of folders) {
      if (f.parentId && out.has(f.parentId) && !out.has(f.id)) {
        out.add(f.id)
        grew = true
      }
    }
  }
  return out
}

/** root → folder chain for breadcrumbs (stops at folders the user cannot see) */
export function folderPath(folders: D3Folder[], id: string | null): D3Folder[] {
  const byId = new Map(folders.map((f) => [f.id, f]))
  const out: D3Folder[] = []
  let cur = id ? byId.get(id) : undefined
  while (cur && out.length < 50) {
    out.unshift(cur)
    cur = cur.parentId ? byId.get(cur.parentId) : undefined
  }
  return out
}
