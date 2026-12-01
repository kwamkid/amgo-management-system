// Morning brief (owner 4 Nov 2569) — one JSON snapshot per day, written by the Jarvis script on the
// Hermes VPS (/root/morning_brief.py → POST /api/bot/brief) and shown at /brief.
// Discord only gets 3–4 lines + a link here; the full picture lives on the page.
import type { SupabaseClient } from '@supabase/supabase-js'

export interface BriefCompany {
  name: string
  revenue: number
  orders: number
  prev: number
  lastWeek: number
  /** 14 days, oldest first — matches BriefData.days. Excludes counter sales since 2 Dec 2569. */
  series: number[]
  /** Dept-store counter sales (aoo flow pc_counter) keyed yesterday — keyed in batches, not one day's sales,
   *  so they are kept out of revenue/prev/lastWeek/series (owner 2 Dec 2569). Missing on older briefs. */
  counter?: number
  counterSeries?: number[]
}

export interface BriefRow {
  name: string
  revenue: number
  orders?: number
}

export interface BriefPeriod {
  label: string
  from: string
  to: string
  companies: { name: string; revenue: number; orders: number; prev: number }[]
  brands: { name: string; revenue: number; prev: number }[]
  flows: { name: string; revenue: number; prev: number }[]
}

export interface BriefData {
  /** sales day = the day before the brief */
  date: string
  generatedAt: string
  days: string[]
  companies: BriefCompany[]
  customers: BriefRow[]
  agd: {
    brands: BriefRow[]
    flows: BriefRow[]
    branches: { name: string; yesterday: number; month: number }[]
    online: BriefRow[]
    products: { name: string; qty: number }[]
    lowStock: { name: string; available: number; sold30: number }[]
  }
  people: {
    late: { name: string; minutes: number | null }[]
    absent: string[]
    onLeave: { name: string; type: string }[]
    leavePending: number
  }
  tasks: {
    overdueCount: number
    dueToday: number
    overdue: { id: string; title: string; assignees: string[]; daysLate: number | null; due: string | null }[]
  }
  next: { brand: string; what: string; when: string }[]
  weekly?: BriefPeriod
  monthly?: BriefPeriod
}

export interface Brief {
  brief_date: string
  data: BriefData
  updated_at: string
}

// daily_briefs is not in types/database.ts yet (types:gen needs the owner's CLI login) — untyped until then
const table = (sb: unknown) => (sb as SupabaseClient).from('daily_briefs')

/** The brief for a morning (YYYY-MM-DD), or the latest one when no date is given. */
export async function loadBrief(sb: unknown, date?: string): Promise<Brief | null> {
  let q = table(sb).select('brief_date, data, updated_at')
  q = date ? q.eq('brief_date', date) : q.order('brief_date', { ascending: false }).limit(1)
  const { data, error } = await q.maybeSingle<Brief>()
  if (error) throw error
  return data
}

export async function saveBrief(sb: unknown, date: string, data: BriefData) {
  const { error } = await table(sb).upsert({ brief_date: date, data, updated_at: new Date().toISOString() })
  if (error) throw error
}

export const briefTotal = (d: BriefData, pick: (c: BriefCompany) => number) =>
  d.companies.reduce((s, c) => s + pick(c), 0)

/** % change, null when there is nothing to compare with */
export const pctChange = (now: number, before: number) => (before ? ((now - before) / before) * 100 : null)

/** "ชื่อ นามสกุล (ชื่อเล่น)" → "ชื่อเล่น" */
export const nickname = (n: string) => n.match(/\(([^)]+)\)\s*$/)?.[1] ?? n

export type BriefTask = BriefData['tasks']['overdue'][number]

/** Late more than this many days = stale (shown apart, not as urgent) — same cut as the Discord DM. */
export const STALE_DAYS = 30

/** Overdue tasks grouped by assignee (a task with 2 people shows under both), most tasks first,
 *  so the owner knows whom to chase (owner 2 Dec 2569). Unassigned → `unassigned` label. */
export function tasksByPerson(tasks: BriefTask[], unassigned: string) {
  const groups = new Map<string, BriefTask[]>()
  for (const t of tasks)
    for (const who of t.assignees.length ? t.assignees.map(nickname) : [unassigned]) groups.set(who, [...(groups.get(who) ?? []), t])
  const late = (t: BriefTask) => t.daysLate ?? 0
  return [...groups.entries()]
    .map(([name, list]) => ({ name, tasks: [...list].sort((a, b) => late(b) - late(a)) }))
    .sort((a, b) => b.tasks.length - a.tasks.length || late(b.tasks[0]) - late(a.tasks[0]))
}

// ── Task stats per person (owner 2 Dec 2569) — who closes work, on time, who has gone quiet ──
// Read live from tasks (not the 04:00 snapshot), so the card is always "as of now".

export interface PersonTaskStats {
  name: string
  done7: number
  done30: number
  /** % of tasks closed in 30 days that had a due date and were closed on/before it; null = none had a due date */
  onTimePct: number | null
  open: number
  overdue: number
  /** last close in the past 60 days (YYYY-MM-DD), null = none */
  lastDone: string | null
  /** has open work but closed nothing and wrote no update in 14 days */
  quiet: boolean
}

type StatTask = { status: string; due_date: string | null; done_at: string | null; task_assignees: { user_id: string }[] }

const ymdTh = (iso: string) => new Date(Date.parse(iso) + 7 * 3600e3).toISOString().slice(0, 10)

export async function loadTaskStats(sb: unknown): Promise<PersonTaskStats[]> {
  const db = sb as SupabaseClient
  const now = Date.now()
  const ago = (days: number) => new Date(now - days * 864e5).toISOString()
  const today = ymdTh(new Date(now).toISOString())

  // open tasks + anything closed in 60 days, paged past the 1,000-row cap
  const tasks: StatTask[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db
      .from('tasks')
      .select('status, due_date, done_at, task_assignees(user_id)')
      .or(`status.neq.done,done_at.gte.${ago(60)}`)
      .order('id')
      .range(from, from + 999)
    if (error) throw error
    tasks.push(...((data ?? []) as StatTask[]))
    if (!data || data.length < 1000) break
  }
  const [{ data: people, error: pe }, { data: updates, error: ue }] = await Promise.all([
    db.from('users').select('id, nickname, full_name').eq('is_active', true).eq('is_system', false).is('deleted_at', null),
    db.from('task_updates').select('created_by').gte('created_at', ago(14)).not('created_by', 'is', null).limit(1000),
  ])
  if (pe) throw pe
  if (ue) throw ue
  const wrote = new Set((updates ?? []).map((u) => u.created_by as string))

  const stats = new Map<string, PersonTaskStats & { onTime: number; withDue: number; done14: number }>()
  for (const p of people ?? [])
    stats.set(p.id, { name: p.nickname || p.full_name, done7: 0, done30: 0, onTimePct: null, open: 0, overdue: 0, lastDone: null, quiet: false, onTime: 0, withDue: 0, done14: 0 })

  for (const t of tasks)
    for (const { user_id } of t.task_assignees) {
      const s = stats.get(user_id)
      if (!s) continue
      if (t.status === 'done' && t.done_at) {
        const day = ymdTh(t.done_at)
        if (!s.lastDone || day > s.lastDone) s.lastDone = day
        if (t.done_at >= ago(7)) s.done7++
        if (t.done_at >= ago(14)) s.done14++
        if (t.done_at >= ago(30)) {
          s.done30++
          if (t.due_date) {
            s.withDue++
            if (day <= t.due_date) s.onTime++
          }
        }
      } else if (t.status !== 'done') {
        s.open++
        if (t.due_date && t.due_date < today) s.overdue++
      }
    }

  return [...stats.entries()]
    .map(([id, s]) => ({
      name: s.name,
      done7: s.done7,
      done30: s.done30,
      onTimePct: s.withDue ? Math.round((s.onTime / s.withDue) * 100) : null,
      open: s.open,
      overdue: s.overdue,
      lastDone: s.lastDone,
      quiet: s.open > 0 && s.done14 === 0 && !wrote.has(id),
    }))
    .filter((s) => s.open || s.done30)
    .sort((a, b) => Number(b.quiet) - Number(a.quiet) || b.overdue - a.overdue || b.done30 - a.done30)
}
