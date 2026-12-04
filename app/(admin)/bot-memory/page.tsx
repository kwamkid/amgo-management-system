'use client'

// ความจำของบอท (เจ้าของ 4 ธ.ค. 69) — สรุปรายคนรายวันของ Jarvis / Friday / Edith
// /root/hermes_memory.py บน Hermes VPS สรุปแชททุกคืน → POST /api/bot/memory · เก็บ 90 วัน · แอดมินเท่านั้น

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Brain } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { createClient } from '@/lib/supabase/client'
import { EmptyState, Pill, SelectMenu, type PillTone } from '@/components/aoo'
import { ListRow, ListRows, PageHeader, SectionCard, TechLoader } from '@/components/shared'
import { KEEP_DAYS, loadAllMemories, type BotMemory, type BotName } from '@/lib/services/bot/botMemory'

const BOT_TONE: Record<BotName, PillTone> = { jarvis: 'warning', friday: 'grape', edith: 'success' }
const BOT_LABEL: Record<BotName, string> = { jarvis: 'Jarvis', friday: 'Friday', edith: 'Edith' }
const BOT_OPTIONS = (Object.keys(BOT_LABEL) as BotName[]).map((b) => ({ value: b, label: BOT_LABEL[b] }))
const DAY_OPTIONS = [7, 30, KEEP_DAYS].map((d) => ({ value: String(d), label: `${d} วันล่าสุด` }))

const thDate = (d: string) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString('th-TH', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })

export default function BotMemoryPage() {
  const router = useRouter()
  const { userData } = useAuth()
  const [bot, setBot] = useState<string | null>(null)
  const [days, setDays] = useState<string | null>('30')
  const [person, setPerson] = useState<string | null>(null)
  const [rows, setRows] = useState<BotMemory[]>([])
  const [loadedKey, setLoadedKey] = useState<string | null>(null)
  const key = `${bot ?? ''}|${days ?? ''}`
  const loading = loadedKey !== key

  useEffect(() => {
    if (userData && userData.role !== 'admin') router.push('/unauthorized')
  }, [userData, router])

  useEffect(() => {
    let live = true
    loadAllMemories(createClient(), { bot: (bot as BotName) || undefined, days: Number(days) || 30 })
      .then((r) => live && setRows(r))
      .catch(() => live && setRows([]))
      .finally(() => live && setLoadedKey(key))
    return () => {
      live = false
    }
  }, [bot, days, key])

  const people = useMemo(() => {
    const m = new Map<string, string>()
    for (const r of rows) m.set(r.discord_user_id, r.display_name || r.discord_user_id)
    return [...m].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label, 'th'))
  }, [rows])

  const groups = useMemo(() => {
    const g = new Map<string, BotMemory[]>()
    for (const r of rows) {
      if (person && r.discord_user_id !== person) continue
      const k = r.display_name || r.discord_user_id
      g.set(k, [...(g.get(k) ?? []), r])
    }
    return [...g]
  }, [rows, person])

  return (
    <>
      <PageHeader
        title="ความจำของบอท"
        icon={Brain}
        description={`สรุปว่าแต่ละคนคุยอะไรกับบอทวันไหน — บอทดึงได้เฉพาะของคนที่คุยด้วย · สรุปทุกคืน · เก็บ ${KEEP_DAYS} วัน`}
        actions={
          <div className="flex flex-wrap gap-2">
            <SelectMenu value={bot} options={BOT_OPTIONS} onChange={setBot} placeholder="บอททุกตัว" clearable="บอททุกตัว" />
            <SelectMenu value={person} options={people} onChange={setPerson} placeholder="ทุกคน" clearable="ทุกคน" />
            <SelectMenu value={days} options={DAY_OPTIONS} onChange={setDays} />
          </div>
        }
      />
      {loading ? (
        <TechLoader />
      ) : !groups.length ? (
        <EmptyState icon={<Brain size={28} />} title="ยังไม่มีสรุป" body="สรุปของแต่ละวันจะขึ้นหลังเที่ยงคืนของวันนั้น" />
      ) : (
        groups.map(([name, list]) => (
          <SectionCard key={name} title={name} description={`${list.length} วันที่คุย`}>
            <ListRows>
              {list.map((r) => (
                <ListRow
                  key={r.id}
                  leading={<Pill tone={BOT_TONE[r.bot]}>{BOT_LABEL[r.bot]}</Pill>}
                  title={r.summary}
                  meta={r.open_items.length ? `ค้าง: ${r.open_items.join(' · ')}` : undefined}
                  trailing={<span className="text-xs text-gray-500">{thDate(r.day)}</span>}
                />
              ))}
            </ListRows>
          </SectionCard>
        ))
      )}
    </>
  )
}
