// Amgo 3D — public links + embed (owner 3 Jan 2027, spec §7). Table d3_share_links (migration
// 20270103100000): one row per project or folder, managers only (RLS). The public pages never
// read it directly — /api/d3/public checks the token with the secret key and sends only what
// `show` allows.

import type { SupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'

const db = () => createClient() as unknown as SupabaseClient

/** what outsiders see; 3D is always on. Photos tagged people / private are never sent. */
export interface ShareShow {
  model: true
  photos?: boolean
  furniture?: boolean
  prices?: boolean
}

/** iframe settings for /3d/embed/<token> */
export interface ShareEmbed {
  view?: 'all' | 'top'
  autoRotate?: boolean
  hideButtons?: boolean
}

export interface D3ShareLink {
  id: string
  projectId: string | null
  folderId: string | null
  token: string
  enabled: boolean
  show: ShareShow
  embed: ShareEmbed
  shownProjects: string[]
  views: number
  lastViewedAt: string | null
}

export type ShareTarget = { kind: 'project' | 'folder'; id: string }

const toLink = (r: Record<string, unknown>): D3ShareLink => ({
  id: r.id as string,
  projectId: (r.project_id as string) ?? null,
  folderId: (r.folder_id as string) ?? null,
  token: r.token as string,
  enabled: !!r.enabled,
  show: { ...(r.show as object), model: true } as ShareShow,
  embed: (r.embed as ShareEmbed) ?? {},
  shownProjects: (r.shown_projects as string[]) ?? [],
  views: (r.views as number) ?? 0,
  lastViewedAt: (r.last_viewed_at as string) ?? null,
})

const col = (t: ShareTarget) => (t.kind === 'project' ? 'project_id' : 'folder_id')

export async function getShareLink(t: ShareTarget): Promise<D3ShareLink | null> {
  const { data, error } = await db().from('d3_share_links').select('*').eq(col(t), t.id).maybeSingle()
  if (error) throw new Error(error.message)
  return data ? toLink(data) : null
}

/** create the row on first use, otherwise change it */
export async function saveShareLink(
  t: ShareTarget,
  patch: Partial<Pick<D3ShareLink, 'enabled' | 'show' | 'embed' | 'shownProjects'>>,
  userId: string
): Promise<D3ShareLink> {
  const row: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (patch.enabled !== undefined) row.enabled = patch.enabled
  if (patch.show) row.show = patch.show
  if (patch.embed) row.embed = patch.embed
  if (patch.shownProjects) row.shown_projects = patch.shownProjects
  const cur = await getShareLink(t)
  const res = cur
    ? await db().from('d3_share_links').update(row).eq('id', cur.id).select('*').single()
    : await db().from('d3_share_links').insert({ ...row, [col(t)]: t.id, created_by: userId }).select('*').single()
  if (res.error) throw new Error(res.error.message)
  return toLink(res.data)
}

/** "เปลี่ยนลิงก์ใหม่": a fresh 64-hex token; the old link stops at once */
export async function rotateShareToken(id: string): Promise<D3ShareLink> {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  const token = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  const { data, error } = await db().from('d3_share_links').update({ token, views: 0, updated_at: new Date().toISOString() }).eq('id', id).select('*').single()
  if (error) throw new Error(error.message)
  return toLink(data)
}

// ── what the public API sends ────────────────────────────────────────────────
export interface PublicPiece {
  id: string
  floor: number
  x: number
  y: number
  rotation: number
  color: string | null
  look: { id: string; name: string; modelKind: 'box' | 'glb'; widthCm: number | null; depthCm: number | null; heightCm: number | null; color: string; price?: number | null }
  url: string | null
}
export interface PublicProject {
  kind: 'project'
  name: string
  type: string
  plan: unknown
  variant: unknown
  embed: ShareEmbed
  pieces?: PublicPiece[]
  photos?: { url: string; caption: string }[]
  /** signed links for the logos / graphics on walls and pieces, by storage path */
  graphicUrls?: Record<string, string>
  /** set when opened from a folder link */
  folder?: { name: string; token: string }
}
export interface PublicFolder {
  kind: 'folder'
  name: string
  projects: { id: string; name: string; type: string }[]
}
