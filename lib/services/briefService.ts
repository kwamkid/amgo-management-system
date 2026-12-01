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
