// Amgo 3D public link (owner 3 Jan 2027, spec §7 + security rules 3/4/9).
//   GET ?t=<token>[&p=<projectId>][&v=1]
// No login. The token is checked with the secret key, then only the parts the link allows are
// sent: 3D always; photos / furniture / prices only when switched on. Photos tagged people or
// private are never sent. Hand sketches, guides and lock reasons are stripped from the plan.
// Folder link without p → the list of projects the owner ticked; with p → that project, only if
// it is ticked and still inside the folder. v=1 counts a view (the page's first load).
import { NextRequest, NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createAdminClient } from '@/lib/supabase/admin'
import type { PublicFolder, PublicPiece, PublicProject, ShareEmbed, ShareShow } from '@/lib/services/d3ShareService'

const TOKEN_RE = /^[0-9a-f]{48,128}$/
const UUID_RE = /^[0-9a-f-]{36}$/
const HEADERS = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' }
// d3 tables are newer than types/database.ts
const admin = () => createAdminClient() as unknown as SupabaseClient
const notFound = () => NextResponse.json({ error: 'not found' }, { status: 404, headers: HEADERS })

type Row = Record<string, unknown>

export async function GET(req: NextRequest) {
  const t = req.nextUrl.searchParams.get('t') ?? ''
  const p = req.nextUrl.searchParams.get('p')
  if (!TOKEN_RE.test(t) || (p && !UUID_RE.test(p))) return notFound()
  const db = admin()
  const { data: link } = await db.from('d3_share_links').select('*').eq('token', t).maybeSingle()
  if (!link || !link.enabled || (link.expires_at && new Date(link.expires_at as string) < new Date())) return notFound()
  if (req.nextUrl.searchParams.get('v') === '1') await db.rpc('d3_share_link_viewed', { p_token: t })

  const show = { ...(link.show as object), model: true } as ShareShow
  const embed = (link.embed as ShareEmbed) ?? {}

  let projectId = link.project_id as string | null
  let folder: PublicProject['folder']
  if (!projectId) {
    // folder link: ticked projects that are still somewhere inside the folder
    const [{ data: folders }, { data: f }] = await Promise.all([
      db.from('d3_folders').select('id, parent_id'),
      db.from('d3_folders').select('name').eq('id', link.folder_id).maybeSingle(),
    ])
    const inside = new Set<string>([link.folder_id as string])
    for (let grew = true; grew; ) {
      grew = false
      for (const x of (folders ?? []) as Row[]) {
        if (x.parent_id && inside.has(x.parent_id as string) && !inside.has(x.id as string)) {
          inside.add(x.id as string)
          grew = true
        }
      }
    }
    const ticked = (link.shown_projects as string[]) ?? []
    const { data: projects } = ticked.length
      ? await db.from('d3_projects').select('id, name, type, folder_id').in('id', ticked)
      : { data: [] as Row[] }
    const list = ((projects ?? []) as Row[]).filter((x) => inside.has(x.folder_id as string))
    if (!p) {
      const body: PublicFolder = { kind: 'folder', name: (f?.name as string) ?? '', projects: list.map((x) => ({ id: x.id as string, name: x.name as string, type: x.type as string })) }
      return NextResponse.json(body, { headers: HEADERS })
    }
    if (!list.some((x) => x.id === p)) return notFound()
    projectId = p
    folder = { name: (f?.name as string) ?? '', token: t }
  }

  const [{ data: proj }, { data: plan }, { data: variant }] = await Promise.all([
    db.from('d3_projects').select('name, type').eq('id', projectId).maybeSingle(),
    db.from('d3_plans').select('data').eq('project_id', projectId).order('updated_at').limit(1).maybeSingle(),
    db.from('d3_variants').select('id, data').eq('project_id', projectId).eq('is_active', true).order('updated_at').limit(1).maybeSingle(),
  ])
  if (!proj) return notFound()

  // the plan without private bits: sketches (photos of paper), DXF guides, why a wall is locked
  const data = { ...((plan?.data as Row) ?? {}) }
  delete data.backgrounds
  delete data.guides
  if (Array.isArray(data.walls)) data.walls = (data.walls as Row[]).map((w) => ({ ...w, lockReason: undefined }))

  const body: PublicProject = { kind: 'project', name: proj.name as string, type: proj.type as string, plan: data, variant: variant?.data ?? null, embed, folder }

  if (show.furniture && variant?.id) {
    const { data: rows } = await db.from('d3_placements').select('id, asset_id, floor, x, y, rotation, color, removed').eq('variant_id', variant.id).eq('removed', false)
    const ids = [...new Set(((rows ?? []) as Row[]).map((r) => r.asset_id as string))]
    const { data: assets } = ids.length ? await db.from('d3_assets').select('id, name, model_kind, model_path, width_cm, depth_cm, height_cm, color, price').in('id', ids) : { data: [] as Row[] }
    const byId = new Map(((assets ?? []) as Row[]).map((a) => [a.id as string, a]))
    const glb = ((assets ?? []) as Row[]).filter((a) => a.model_kind === 'glb' && a.model_path).map((a) => a.model_path as string)
    const urls: Record<string, string> = {}
    if (glb.length) {
      const { data: signed } = await db.storage.from('d3-assets').createSignedUrls(glb, 60 * 60)
      for (const s of signed ?? []) if (s.path && s.signedUrl) urls[s.path] = s.signedUrl
    }
    const num = (v: unknown) => (v == null ? null : Number(v))
    body.pieces = ((rows ?? []) as Row[]).flatMap((r): PublicPiece[] => {
      const a = byId.get(r.asset_id as string)
      if (!a) return []
      return [{
        id: r.id as string,
        floor: r.floor as number,
        x: Number(r.x),
        y: Number(r.y),
        rotation: Number(r.rotation),
        color: (r.color as string) ?? null,
        look: {
          id: a.id as string,
          name: a.name as string,
          modelKind: (a.model_kind as 'box' | 'glb') ?? 'box',
          widthCm: num(a.width_cm),
          depthCm: num(a.depth_cm),
          heightCm: num(a.height_cm),
          color: (a.color as string) ?? '#f4f2ee',
          ...(show.prices ? { price: num(a.price) } : {}),
        },
        url: a.model_kind === 'glb' && a.model_path ? (urls[a.model_path as string] ?? null) : null,
      }]
    })
  }

  // logos / graphics on walls and pieces are part of the design itself, so they show with the model
  const gfx = [...new Set((((variant?.data as Row)?.graphics as Row[] | undefined) ?? []).map((g) => g.path as string).filter((x) => typeof x === 'string' && x.startsWith(`${projectId}/`)))]
  if (gfx.length) {
    const { data: signed } = await db.storage.from('d3-media').createSignedUrls(gfx, 60 * 60)
    body.graphicUrls = Object.fromEntries((signed ?? []).flatMap((s) => (s.path && s.signedUrl ? [[s.path, s.signedUrl]] : [])))
  }

  if (show.photos) {
    const { data: media } = await db
      .from('d3_media')
      .select('path, caption')
      .eq('project_id', projectId)
      .in('kind', ['image', 'render'])
      .eq('has_people', false)
      .eq('has_private', false)
      .order('sort_order')
      .limit(60)
    const paths = ((media ?? []) as Row[]).map((m) => m.path as string)
    if (paths.length) {
      const { data: signed } = await db.storage.from('d3-media').createSignedUrls(paths, 60 * 60)
      const url = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]))
      body.photos = ((media ?? []) as Row[]).flatMap((m) => (url.get(m.path as string) ? [{ url: url.get(m.path as string)!, caption: (m.caption as string) ?? '' }] : []))
    }
  }

  return NextResponse.json(body, { headers: HEADERS })
}
