// POST /api/retail/alert-acks { chain, brand, items: [{ store_no, sku, kind, qty }], done } — "ส่งของแล้ว" on /retail alerts
// (owner 26 Dec 2569). done=true saves (who + stock qty at the time), false removes. Anyone who can see the brand may tick.
import { NextRequest, NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createServerSupabase, verifiedUser } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { isRetailChain } from '@/lib/constants/retailBrands'
import { retailGuard } from '@/lib/services/retail/retailRead'

type Item = { store_no: string; sku: string; kind: string; qty: number }

export async function POST(req: NextRequest) {
  const acc = await retailGuard()
  if (acc instanceof NextResponse) return acc
  const body = (await req.json().catch(() => null)) as { chain?: string; brand?: string; items?: Item[]; done?: boolean } | null
  const chain = body?.chain ?? ''
  const brand = body?.brand ?? ''
  const items = Array.isArray(body?.items) ? body.items.slice(0, 2000) : []
  if (!acc.brands.includes(brand)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const ok = (i: Item) => typeof i?.store_no === 'string' && typeof i?.sku === 'string' && i.store_no.length <= 40 && i.sku.length <= 80 && /^[a-z_]{2,12}$/.test(i.kind ?? '') && Number.isFinite(Number(i.qty))
  if (!isRetailChain(chain) || !items.length || !items.every(ok) || typeof body?.done !== 'boolean') return NextResponse.json({ error: 'bad request' }, { status: 400 })
  const sb = createAdminClient() as unknown as SupabaseClient
  if (body.done) {
    const user = await verifiedUser(await createServerSupabase())
    const { data: u } = user ? await sb.from('users').select('display_name, full_name').eq('id', user.id).maybeSingle() : { data: null }
    const row = u as { display_name: string | null; full_name: string } | null
    const name = row?.display_name || row?.full_name || null
    const now = new Date().toISOString()
    const { error } = await sb.from('retail_alert_acks').upsert(items.map((i) => ({ chain, brand, store_no: i.store_no, sku: i.sku, kind: i.kind, qty: Number(i.qty), acked_by: user?.id ?? null, acked_name: name, acked_at: now })))
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true, name, at: now })
  }
  for (const i of items) {
    const { error } = await sb.from('retail_alert_acks').delete().eq('chain', chain).eq('brand', brand).eq('store_no', i.store_no).eq('sku', i.sku)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
