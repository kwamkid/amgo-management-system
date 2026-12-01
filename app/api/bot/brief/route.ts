// GET  /api/bot/brief?date=YYYY-MM-DD — the morning brief snapshot (latest when no date)
// POST /api/bot/brief { date: "YYYY-MM-DD", data: BriefData } — save/replace that morning's snapshot
//   superadmin only (Jarvis's /root/morning_brief.py on the Hermes VPS, 04:00 TH) · page: /brief
//   The script must never put cost or salary in here — admins other than the owner can open /brief.
import type { NextRequest } from 'next/server'
import { apiError, apiJson, authBotApi, readJson } from '@/lib/services/bot/botApi'
import { isYmd } from '@/lib/services/bot/botTasks'
import { loadBrief, saveBrief, type BriefData } from '@/lib/services/briefService'

const PAGE = 'https://app.amgovenger.com/brief'

export async function GET(request: NextRequest) {
  const a = await authBotApi(request)
  if ('error' in a) return a.error
  if (a.caller.scope !== 'superadmin') return apiError(403, 'สรุปเช้าใช้ได้เฉพาะกุญแจ superadmin')
  const date = request.nextUrl.searchParams.get('date')?.trim()
  if (date && !isYmd(date)) return apiError(400, 'date ต้องเป็น YYYY-MM-DD')
  const brief = await loadBrief(a.caller.sb, date || undefined)
  if (!brief) return apiError(404, 'ยังไม่มีสรุปเช้าของวันนี้')
  return apiJson({ ...brief, url: `${PAGE}?date=${brief.brief_date}` })
}

export async function POST(request: NextRequest) {
  const a = await authBotApi(request)
  if ('error' in a) return a.error
  if (a.caller.scope !== 'superadmin') return apiError(403, 'สรุปเช้าใช้ได้เฉพาะกุญแจ superadmin')
  const body = await readJson(request)
  if (!body) return apiError(400, 'body ต้องเป็น JSON object')
  if (!isYmd(body.date)) return apiError(400, 'date ต้องเป็น YYYY-MM-DD')
  const data = body.data as BriefData | undefined
  if (!data || typeof data !== 'object' || !Array.isArray(data.companies) || !Array.isArray(data.days))
    return apiError(400, 'data ต้องมี companies และ days')
  try {
    await saveBrief(a.caller.sb, body.date as string, data)
  } catch (e) {
    return apiError(500, (e as Error).message)
  }
  return apiJson({ ok: true, url: `${PAGE}?date=${body.date}` })
}
