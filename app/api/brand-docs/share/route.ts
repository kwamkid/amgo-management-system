// Brand docs sharing (owner 2 Jan 2570)
//   GET  ?t=<token>  public: the doc, only while share_mode = 'public' (no login, service role after the token check)
//   POST {brand, kind, mode, rotate?}  admin only: set who may open it; rotate = new public link (old one dies)
import { randomBytes } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createAdminClient } from '@/lib/supabase/admin'
import { createServerSupabase, verifiedUser } from '@/lib/supabase/server'
import { BRAND_DOC_SHARE_MODES, isBrandDocKind, type BrandDocShareMode } from '@/lib/services/brandDocService'

const TOKEN_RE = /^[A-Za-z0-9_-]{20,64}$/
// brand_docs is newer than types/database.ts
const admin = () => createAdminClient() as unknown as SupabaseClient

export async function GET(req: NextRequest) {
  const t = req.nextUrl.searchParams.get('t') ?? ''
  if (!TOKEN_RE.test(t)) return NextResponse.json({ error: 'not found' }, { status: 404 })
  const { data } = await admin()
    .from('brand_docs')
    .select('brand, kind, title, status, updated_at, html, share_mode')
    .eq('share_token', t)
    .maybeSingle()
  if (!data || data.share_mode !== 'public') return NextResponse.json({ error: 'not found' }, { status: 404 })
  return NextResponse.json(
    { brand: data.brand, kind: data.kind, title: data.title, status: data.status, updatedAt: data.updated_at, html: data.html },
    { headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } },
  )
}

export async function POST(req: NextRequest) {
  const user = await verifiedUser(await createServerSupabase())
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const db = admin()
  const { data: me } = await db.from('users').select('role, is_active').eq('id', user.id).maybeSingle()
  if (me?.role !== 'admin' || !me.is_active) return NextResponse.json({ error: 'เฉพาะแอดมินตั้งค่าการแชร์ได้' }, { status: 403 })

  const body = (await req.json().catch(() => ({}))) as { brand?: string; kind?: string; mode?: string; rotate?: boolean }
  const mode = body.mode as BrandDocShareMode
  if (!body.brand || !body.kind || !isBrandDocKind(body.kind) || !BRAND_DOC_SHARE_MODES.some((m) => m.mode === mode))
    return NextResponse.json({ error: 'bad request' }, { status: 400 })

  const { data: cur } = await db.from('brand_docs').select('share_token').eq('brand', body.brand).eq('kind', body.kind).maybeSingle()
  if (!cur) return NextResponse.json({ error: 'not found' }, { status: 404 })
  const token = mode === 'public' && (!cur.share_token || body.rotate) ? randomBytes(18).toString('base64url') : cur.share_token
  const { error } = await db
    .from('brand_docs')
    .update({ share_mode: mode, share_token: token, shared_at: new Date().toISOString(), shared_by: user.id })
    .eq('brand', body.brand)
    .eq('kind', body.kind)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ mode, token })
}
