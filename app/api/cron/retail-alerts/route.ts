// app/api/cron/retail-alerts/route.ts
//
// Daily 08:00 (row 'retail-alerts' in lib/cron/schedule.ts): queue one 'retail.alerts' job per live chain — each loads
// every brand, counts หมด·ยังขายได้ + ใกล้หมด and pushes to admins + that brand's managers (lib/services/retail/retailAlerts.ts).
// ?chain=central = only that chain (manual re-run).

import { after, NextRequest, NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createAdminClient } from '@/lib/supabase/admin'
import { isAuthorizedCron } from '@/lib/cron-auth'
import { enqueue, kickQueue } from '@/lib/queue/queue'
import { RETAIL_CHAINS } from '@/lib/constants/retailBrands'
import { RETAIL_ALERTS_KIND } from '@/lib/services/retail/retailAlerts'
import { isoDaysAgo } from '@/lib/retail/format'

async function run(req: NextRequest) {
  if (!isAuthorizedCron(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const only = req.nextUrl.searchParams.get('chain')
  const chains = RETAIL_CHAINS.filter((c) => c.live && (!only || c.key === only))
  const groupKey = `retail-alerts:${isoDaysAgo(0)}`
  await enqueue(createAdminClient() as unknown as SupabaseClient, chains.map((c) => ({ kind: RETAIL_ALERTS_KIND, payload: { chain: c.key }, groupKey, label: `แจ้งเตือนสต็อก ${c.label}` })))
  const origin = req.nextUrl.origin
  after(() => kickQueue(origin))
  return NextResponse.json({ ok: true, queued: chains.map((c) => c.key) })
}

export const GET = run
export const POST = run
