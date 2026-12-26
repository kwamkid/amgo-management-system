// Morning stock-alert push for /retail (owner 26 Dec 2569: "แจ้งเตือนในแอปก่อน").
// Queue job 'retail.alerts' (one per live chain, queued by /api/cron/retail-alerts at 08:00 after the 07:30 feed):
// brand managers (srp_brand_access) get their own brands, admins get every brand. Only "send goods" kinds are counted
// (หมด·ยังขายได้ + ใกล้หมด, lib/retail/alerts.ts). A chain whose stock snapshot is older than 2 days is skipped
// (feed failed → no stale alarms). Server only; never throws into the queue for a push failure.

import type { SupabaseClient } from '@supabase/supabase-js'
import { sendPushToUsers, userIdsByRole } from '@/lib/push/send'
import { brandLabel } from '@/lib/constants/brands'
import { RETAIL_SRP_NAME, retailChain, type RetailChain } from '@/lib/constants/retailBrands'
import { ALERT_ACTION, buildAlerts } from '@/lib/retail/alerts'
import { buildPlan } from '@/lib/retail/plan'
import { isoDaysAgo } from '@/lib/retail/format'
import { loadRetailBrand } from './retailRead'

export const RETAIL_ALERTS_KIND = 'retail.alerts'
const RETAIL_BRANDS = Object.keys(RETAIL_SRP_NAME)
const back = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) - n * 864e5).toISOString().slice(0, 10)

export async function sendRetailAlerts(sb: SupabaseClient, chain: RetailChain): Promise<{ brands: Record<string, { out: number; soon: number }>; users: number; sent: number; skipped?: string }> {
  const list = await Promise.all(RETAIL_BRANDS.map((b) => loadRetailBrand(chain, b, isoDaysAgo(62), false)))
  const latest = list[0]?.latestSale[chain]
  const stockDate = list.map((d) => d.stockDate).filter(Boolean).sort().pop()
  if (!latest || !stockDate || stockDate < isoDaysAgo(2)) return { brands: {}, users: 0, sent: 0, skipped: `stale: sales ${latest ?? '-'} stock ${stockDate ?? '-'}` }
  // same basis as the page default for alerts: last 14 days of sales, refill for 14 days, "no sales" = 30 days
  const from = back(latest, 13)
  const counts: Record<string, { out: number; soon: number }> = {}
  for (const d of list) {
    if (!d.stock.length) continue
    const plan = buildPlan({ ...d, sales: d.sales.filter((r) => r.sale_date >= from && r.sale_date <= latest) }, from, latest, 14, { store: null, q: '' })
    const rows = buildAlerts(d.brand, plan, d.sales, latest, 30, d.acks).filter((r) => ALERT_ACTION.includes(r.kind) && !r.ack)
    const c = { out: rows.filter((r) => r.kind === 'out').length, soon: rows.filter((r) => r.kind === 'soon').length }
    if (c.out + c.soon) counts[d.brand] = c
  }
  // who gets which brands
  const admins = await userIdsByRole(['admin'])
  const { data: acc } = await sb.from('srp_brand_access').select('user_id, srp_brands(name)')
  const byUser = new Map<string, Set<string>>()
  for (const id of admins) byUser.set(id, new Set(RETAIL_BRANDS))
  for (const r of (acc ?? []) as unknown as { user_id: string; srp_brands: { name: string } | null }[]) {
    const slug = RETAIL_BRANDS.find((b) => RETAIL_SRP_NAME[b] === r.srp_brands?.name?.toLowerCase())
    if (!slug) continue
    if (!byUser.has(r.user_id)) byUser.set(r.user_id, new Set())
    byUser.get(r.user_id)!.add(slug)
  }
  const label = retailChain(chain)?.label ?? chain
  let users = 0
  let sent = 0
  for (const [uid, brands] of byUser) {
    const mine = [...brands].filter((b) => counts[b])
    if (!mine.length) continue
    users++
    const body = mine.map((b) => `${brandLabel(b)}: หมด ${counts[b].out} · ใกล้หมด ${counts[b].soon}`).join('\n')
    const q = new URLSearchParams()
    if (chain !== 'central') q.set('chain', chain)
    q.set('brand', mine.length === 1 ? mine[0] : 'all')
    sent += await sendPushToUsers([uid], { title: `แจ้งเตือนสต็อก ${label}`, body, url: `/retail?${q}`, tag: `retail-alerts-${chain}` })
  }
  return { brands: counts, users, sent }
}
