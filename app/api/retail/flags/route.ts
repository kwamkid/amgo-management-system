// POST /api/retail/flags { brand, key, stopped } — tick / un-tick "เลิกนำเข้าแล้ว" on a product (owner 26 Dec 2569).
// key = lib/retail/plan.ts flagKey (barcode, else chain sku). Anyone who can see the brand on /retail may tick it.
import { NextRequest, NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createServerSupabase, verifiedUser } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { retailGuard } from '@/lib/services/retail/retailRead'

export async function POST(req: NextRequest) {
  const acc = await retailGuard()
  if (acc instanceof NextResponse) return acc
  const body = (await req.json().catch(() => null)) as { brand?: string; key?: string; stopped?: boolean } | null
  const brand = body?.brand ?? ''
  const key = body?.key ?? ''
  if (!acc.brands.includes(brand)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  if (!/^[bs]:.{1,80}$/.test(key) || typeof body?.stopped !== 'boolean') return NextResponse.json({ error: 'bad request' }, { status: 400 })
  const user = await verifiedUser(await createServerSupabase())
  const sb = createAdminClient() as unknown as SupabaseClient
  const { error } = body.stopped
    ? await sb.from('retail_product_flags').upsert({ brand, item_key: key, discontinued: true, updated_by: user?.id ?? null, updated_at: new Date().toISOString() })
    : await sb.from('retail_product_flags').delete().eq('brand', brand).eq('item_key', key)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
