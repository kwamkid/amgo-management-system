// Per-person bot memory (owner 4 Dec 2569) — one row per bot × person × Thai day, written nightly by
// /root/hermes_memory.py on the Hermes VPS (POST /api/bot/memory, superadmin key) and read back by the
// bots (GET, own rows only) and by admins on /bot-memory. Rows older than KEEP_DAYS are deleted on write.
import type { SupabaseClient } from '@supabase/supabase-js'

export const BOTS = ['jarvis', 'friday', 'edith'] as const
export type BotName = (typeof BOTS)[number]
export const isBotName = (v: unknown): v is BotName => typeof v === 'string' && (BOTS as readonly string[]).includes(v)

export const KEEP_DAYS = 90

export interface BotMemory {
  id: string
  bot: BotName
  discord_user_id: string
  user_id: string | null
  display_name: string | null
  day: string
  summary: string
  open_items: string[]
}

const COLS = 'id, bot, discord_user_id, user_id, display_name, day, summary, open_items'

/** Thai calendar day `n` days before today (YYYY-MM-DD). */
export const thaiDayAgo = (n: number) => new Date(Date.now() + 7 * 3600e3 - n * 864e5).toISOString().slice(0, 10)

/** One person's memories, newest first. `bot` omitted = all bots. */
export async function loadMemories(sb: SupabaseClient, discordId: string, opts: { bot?: BotName; days: number }): Promise<BotMemory[]> {
  let q = sb.from('bot_memories').select(COLS).eq('discord_user_id', discordId).gte('day', thaiDayAgo(opts.days))
  if (opts.bot) q = q.eq('bot', opts.bot)
  const { data, error } = await q.order('day', { ascending: false }).limit(200)
  if (error) throw new Error(error.message)
  return (data ?? []) as BotMemory[]
}

/** Every person's memories for the admin page, newest first. */
export async function loadAllMemories(sb: SupabaseClient, opts: { bot?: BotName; days: number }): Promise<BotMemory[]> {
  let q = sb.from('bot_memories').select(COLS).gte('day', thaiDayAgo(opts.days))
  if (opts.bot) q = q.eq('bot', opts.bot)
  const { data, error } = await q.order('day', { ascending: false }).limit(1000)
  if (error) throw new Error(error.message)
  return (data ?? []) as BotMemory[]
}

export interface MemoryInput {
  bot: BotName
  discord_user_id: string
  display_name: string | null
  day: string
  summary: string
  open_items: string[]
}

/** Upsert a batch (same bot × person × day = replaced), link amgo users, drop rows past KEEP_DAYS. */
export async function saveMemories(sb: SupabaseClient, rows: MemoryInput[]): Promise<number> {
  const ids = [...new Set(rows.map((r) => r.discord_user_id))]
  const { data: users } = await sb.from('users').select('id, discord_user_id, nickname, full_name').in('discord_user_id', ids)
  type U = { id: string; discord_user_id: string; nickname: string | null; full_name: string }
  const byDiscord = new Map((users ?? []).map((u: U) => [u.discord_user_id, u]))
  const now = new Date().toISOString()
  const { error } = await sb.from('bot_memories').upsert(
    rows.map((r) => {
      const u = byDiscord.get(r.discord_user_id)
      // amgo nickname beats the Discord username on the admin page
      return { ...r, user_id: u?.id ?? null, display_name: u ? u.nickname || u.full_name : r.display_name, updated_at: now }
    }),
    { onConflict: 'bot,discord_user_id,day' },
  )
  if (error) throw new Error(error.message)
  await sb.from('bot_memories').delete().lt('day', thaiDayAgo(KEEP_DAYS))
  return rows.length
}
