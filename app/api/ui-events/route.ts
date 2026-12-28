// app/api/ui-events/route.ts
//
// Fire-and-forget click log (lib/ui/logUiEvent.ts sends it with sendBeacon).
// Only known event names are kept so the table cannot be filled with junk.

import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabase, verifiedUser } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { UI_EVENTS, type UiEvent } from '@/lib/ui/logUiEvent'

export async function POST(request: NextRequest) {
  let body: { event?: string; source?: string; path?: string } = {}
  try {
    body = JSON.parse(await request.text())
  } catch {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 })
  }
  if (!body.event || !UI_EVENTS.includes(body.event as UiEvent)) {
    return NextResponse.json({ error: 'Unknown event' }, { status: 400 })
  }

  const sb = await createServerSupabase()
  const user = await verifiedUser(sb)

  const admin = createAdminClient()
  // ui_events is not in types/database.ts yet (regenerate after the migration runs)
  const { error } = await (admin as unknown as { from: (t: string) => { insert: (row: object) => Promise<{ error: unknown }> } })
    .from('ui_events')
    .insert({
      event: body.event,
      source: body.source?.slice(0, 60) ?? null,
      auth_user_id: user?.id ?? null,
      path: body.path?.slice(0, 200) ?? null,
      user_agent: request.headers.get('user-agent')?.slice(0, 300) ?? null,
    })
  if (error) return NextResponse.json({ error: 'Not saved' }, { status: 500 })
  return NextResponse.json({ ok: true })
}
