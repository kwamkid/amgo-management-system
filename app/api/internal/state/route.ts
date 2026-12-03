// Shared saved choices of the private static pages in public/internal/** (owner 2026-12-04).
// Same people as the proxy rule in lib/auth/internalPages.ts; the table has RLS on and no
// policies, so only this route (service role) reads or writes it.
import { NextRequest, NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createAdminClient } from '@/lib/supabase/admin'
import { createServerSupabase, verifiedUser } from '@/lib/supabase/server'
import { internalPageRule } from '@/lib/auth/internalPages'

const KEY_RE = /^[a-z0-9-]{1,64}$/
const MAX_BYTES = 200_000
// internal_page_state is not in types/database.ts yet (regenerate after the migration runs)
const db = () => createAdminClient() as unknown as SupabaseClient

async function guard() {
  const sb = await createServerSupabase()
  const user = await verifiedUser(sb)
  const rule = internalPageRule('/internal/')
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!rule || !rule.userIds.includes(user.id))
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  return user
}

export async function GET(req: NextRequest) {
  const user = await guard()
  if (user instanceof NextResponse) return user
  const key = req.nextUrl.searchParams.get('key') ?? ''
  if (!KEY_RE.test(key)) return NextResponse.json({ error: 'Bad key' }, { status: 400 })
  const admin = db()
  const { data, error } = await admin
    .from('internal_page_state')
    .select('state, updated_at, updated_by, users:updated_by(display_name)')
    .eq('key', key)
    .maybeSingle()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (!data) return NextResponse.json({ state: null })
  const by = (data.users as { display_name?: string | null } | null)?.display_name ?? null
  return NextResponse.json({ state: data.state, updatedAt: data.updated_at, updatedBy: by })
}

export async function PUT(req: NextRequest) {
  const user = await guard()
  if (user instanceof NextResponse) return user
  const body = await req.text()
  if (body.length > MAX_BYTES) return NextResponse.json({ error: 'Too large' }, { status: 413 })
  let parsed: { key?: unknown; state?: unknown }
  try {
    parsed = JSON.parse(body)
  } catch {
    return NextResponse.json({ error: 'Bad JSON' }, { status: 400 })
  }
  const key = typeof parsed.key === 'string' ? parsed.key : ''
  if (!KEY_RE.test(key) || !parsed.state || typeof parsed.state !== 'object')
    return NextResponse.json({ error: 'Bad request' }, { status: 400 })
  const admin = db()
  const updatedAt = new Date().toISOString()
  const { error } = await admin
    .from('internal_page_state')
    .upsert({ key, state: parsed.state, updated_at: updatedAt, updated_by: user.id })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true, updatedAt })
}
