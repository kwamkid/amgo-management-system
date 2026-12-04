// GET  /api/bot/memory?bot=edith&days=14 — the caller's own chat memories (per Thai day, newest first)
//   general key: the person in X-Discord-User-Id (checked against users) · superadmin key (Jarvis):
//   X-Discord-User-Id when sent (owner or Golf), else the key's acts_as user. Never anyone else's rows.
// POST /api/bot/memory { memories: [{ bot, discord_user_id, display_name, day, summary, open_items }] }
//   superadmin only — /root/hermes_memory.py on the Hermes VPS, nightly. Keeps 90 days. Page: /bot-memory
import type { NextRequest } from 'next/server'
import { apiError, apiJson, authBotApi, DISCORD_ID, readJson, untyped } from '@/lib/services/bot/botApi'
import { isYmd } from '@/lib/services/bot/botTasks'
import { isBotName, KEEP_DAYS, loadMemories, saveMemories, type MemoryInput } from '@/lib/services/bot/botMemory'

export async function GET(request: NextRequest) {
  const a = await authBotApi(request)
  if ('error' in a) return a.error
  const { caller } = a
  if (caller.scope !== 'superadmin' && caller.scope !== 'general') return apiError(403, 'กุญแจนี้อ่านความจำไม่ได้')

  const sp = request.nextUrl.searchParams
  const bot = sp.get('bot')?.trim() || undefined
  if (bot && !isBotName(bot)) return apiError(400, 'bot ต้องเป็น jarvis, friday หรือ edith')
  const days = Math.min(Math.max(Number(sp.get('days') ?? 14) || 14, 1), KEEP_DAYS)

  // general: authBotApi already resolved X-Discord-User-Id to caller.user
  let discordId = caller.user.discordId
  if (caller.scope === 'superadmin') {
    const h = request.headers.get('x-discord-user-id')?.trim()
    if (h && DISCORD_ID.test(h)) discordId = h
  }
  if (!discordId) return apiError(403, 'ไม่รู้ Discord id ของคนที่คุยด้วย')

  try {
    const rows = await loadMemories(untyped(caller.sb), discordId, { bot: bot as never, days })
    return apiJson({
      person: caller.scope === 'general' ? caller.user.name : discordId,
      days,
      memories: rows.map((r) => ({ bot: r.bot, day: r.day, summary: r.summary, open_items: r.open_items })),
    })
  } catch (e) {
    return apiError(500, (e as Error).message)
  }
}

export async function POST(request: NextRequest) {
  const a = await authBotApi(request)
  if ('error' in a) return a.error
  if (a.caller.scope !== 'superadmin') return apiError(403, 'บันทึกความจำได้เฉพาะกุญแจ superadmin')
  const body = await readJson(request)
  const list = body?.memories
  if (!Array.isArray(list) || !list.length || list.length > 500) return apiError(400, 'memories ต้องเป็น array 1–500 แถว')

  const rows: MemoryInput[] = []
  for (const [i, m] of list.entries()) {
    const r = (m ?? {}) as Record<string, unknown>
    if (!isBotName(r.bot)) return apiError(400, `แถว ${i}: bot ไม่ถูกต้อง`)
    if (typeof r.discord_user_id !== 'string' || !DISCORD_ID.test(r.discord_user_id)) return apiError(400, `แถว ${i}: discord_user_id ไม่ถูกต้อง`)
    if (!isYmd(r.day)) return apiError(400, `แถว ${i}: day ต้องเป็น YYYY-MM-DD`)
    if (typeof r.summary !== 'string' || !r.summary.trim()) return apiError(400, `แถว ${i}: ต้องมี summary`)
    const open = Array.isArray(r.open_items) ? r.open_items.filter((x): x is string => typeof x === 'string' && !!x.trim()) : []
    rows.push({
      bot: r.bot,
      discord_user_id: r.discord_user_id,
      display_name: typeof r.display_name === 'string' ? r.display_name.slice(0, 100) : null,
      day: r.day,
      summary: r.summary.trim().slice(0, 4000),
      open_items: open.map((x) => x.trim().slice(0, 300)).slice(0, 20),
    })
  }
  try {
    const saved = await saveMemories(untyped(a.caller.sb), rows)
    return apiJson({ ok: true, saved })
  } catch (e) {
    return apiError(500, (e as Error).message)
  }
}
