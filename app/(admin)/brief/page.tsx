'use client'

// สรุปเช้า (เจ้าของ 4 พ.ย. 69) — Discord เดิมส่งมา 5 การ์ดยาว ๆ อ่านไม่รู้เรื่อง
// ตอนนี้ Jarvis ส่งแค่ยอดรวม + งานด่วน + ลิงก์มาหน้านี้ · ตัวเลขทั้งหมดมาจาก snapshot ที่
// /root/morning_brief.py บน Hermes VPS ส่งเข้า /api/bot/brief ตอน 04:00 (ไม่มีต้นทุน/เงินเดือน)

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle, CalendarClock, Coffee, ShoppingBag, Store, Sun, UserX, Clock } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { createClient } from '@/lib/supabase/client'
import { EmptyState, Pill, SectionLabel } from '@/components/aoo'
import {
  BarList,
  DataTable,
  DateStepper,
  ListRow,
  ListRows,
  PageHeader,
  SectionCard,
  StatCard,
  StatGrid,
  TechLoader,
  TrendChart,
} from '@/components/shared'
import { briefTotal, loadBrief, loadTaskStats, pctChange, nickname, STALE_DAYS, tasksByPerson, type Brief, type BriefPeriod, type BriefTask, type PersonTaskStats } from '@/lib/services/briefService'

const baht = (n: number) => `${Math.round(n).toLocaleString('th-TH')} ฿`
const kbaht = (n: number) => (n >= 1000 ? `${(n / 1000).toLocaleString('th-TH', { maximumFractionDigits: 0 })}k ฿` : baht(n))

function delta(now: number, before: number, label: string) {
  const p = pctChange(now, before)
  if (p == null) return `— ${label}`
  return `${p >= 0 ? '▲' : '▼'}${Math.abs(p).toFixed(0)}% ${label}`
}

const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const thDate = (d: string) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString('th-TH', { weekday: 'short', day: 'numeric', month: 'short', year: '2-digit', timeZone: 'UTC' })
const todayTh = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)

function PeriodCard({ p, tone }: { p: BriefPeriod; tone: 'success' | 'grape' }) {
  return (
    <SectionCard title={`${p.label} ${thDate(p.from)} – ${thDate(p.to)}`} description="เทียบกับช่วงก่อนหน้าเท่ากัน">
      <StatGrid cols={3} compact>
        {p.companies.map((c) => (
          <StatCard key={c.name} label={c.name} value={kbaht(c.revenue)} hint={delta(c.revenue, c.prev, 'ช่วงก่อน')} tone={tone} variant="soft" />
        ))}
      </StatGrid>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <BarList tone={tone} rows={p.brands.map((b) => ({ label: b.name, value: b.revenue, display: kbaht(b.revenue), hint: delta(b.revenue, b.prev, 'ช่วงก่อน') }))} />
        <BarList tone={tone} rows={p.flows.map((f) => ({ label: f.name, value: f.revenue, display: kbaht(f.revenue), hint: delta(f.revenue, f.prev, 'ช่วงก่อน') }))} />
      </div>
    </SectionCard>
  )
}

/** Overdue tasks under each person's nickname — who to chase (owner 2 Dec 2569). */
function TasksByPerson({ tasks }: { tasks: BriefTask[] }) {
  return (
    <>
      {tasksByPerson(tasks, 'ไม่มีคนรับ').map((g) => (
        <div key={g.name}>
          <SectionLabel>{`${g.name} · ${g.tasks.length} งาน`}</SectionLabel>
          <ListRows>
            {g.tasks.map((t) => (
              <ListRow
                key={t.id}
                href={`/tasks?task=${t.id}`}
                title={t.title}
                trailing={<span className="text-xs font-semibold text-red-600">{t.daysLate != null ? `เลย ${t.daysLate} วัน` : ''}</span>}
              />
            ))}
          </ListRows>
        </div>
      ))}
    </>
  )
}

/** Per-person task stats, live (owner 2 Dec 2569): who closes work, on time, who has gone quiet. */
function TaskStatsCard() {
  const [rows, setRows] = useState<PersonTaskStats[] | null>(null)
  useEffect(() => {
    loadTaskStats(createClient()).then(setRows).catch(() => setRows([]))
  }, [])
  const short = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', timeZone: 'UTC' })
  return (
    <SectionCard
      title="ใครทำงานในระบบงานแค่ไหน"
      description="ข้อมูลตอนนี้ · นับจากงานที่ตัวเองเป็นคนรับ · เงียบ = มีงานค้างแต่ 14 วันไม่ปิดงานและไม่เขียนอัปเดตเลย"
      className="mb-6"
    >
      <DataTable
        loading={rows === null}
        rows={rows ?? []}
        rowKey={(r) => r.name}
        emptyTitle="ยังไม่มีข้อมูลงาน"
        columns={[
          {
            key: 'name',
            header: 'คน',
            mobilePrimary: true,
            sortValue: (r) => r.name,
            cell: (r) => (
              <span className="flex items-center gap-2">
                {r.name}
                {r.quiet && <Pill tone="danger">เงียบ</Pill>}
              </span>
            ),
          },
          { key: 'done7', header: 'ปิด 7 วัน', align: 'right', sortValue: (r) => r.done7, cell: (r) => r.done7 },
          { key: 'done30', header: 'ปิด 30 วัน', align: 'right', sortValue: (r) => r.done30, cell: (r) => r.done30 },
          {
            key: 'ontime',
            header: 'ทันกำหนด',
            align: 'right',
            sortValue: (r) => r.onTimePct,
            cell: (r) => (r.onTimePct == null ? '—' : `${r.onTimePct}%`),
          },
          { key: 'open', header: 'ค้างอยู่', align: 'right', sortValue: (r) => r.open, cell: (r) => r.open },
          {
            key: 'overdue',
            header: 'เลยกำหนด',
            align: 'right',
            sortValue: (r) => r.overdue,
            cell: (r) => (r.overdue ? <span className="font-semibold text-red-600">{r.overdue}</span> : 0),
          },
          {
            key: 'last',
            header: 'ปิดล่าสุด',
            align: 'right',
            hideOnMobile: true,
            sortValue: (r) => r.lastDone,
            cell: (r) => (r.lastDone ? short(r.lastDone) : 'เกิน 60 วัน'),
          },
        ]}
      />
    </SectionCard>
  )
}

export default function BriefPage() {
  const router = useRouter()
  const { userData } = useAuth()
  const [date, setDate] = useState<string | null>(null)
  const [brief, setBrief] = useState<Brief | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (userData && userData.role !== 'admin') router.push('/unauthorized')
  }, [userData, router])

  useEffect(() => {
    setDate(new URLSearchParams(window.location.search).get('date'))
  }, [])

  useEffect(() => {
    let live = true
    setLoading(true)
    loadBrief(createClient(), date ?? undefined)
      .then((b) => live && setBrief(b))
      .catch(() => live && setBrief(null))
      .finally(() => live && setLoading(false))
    return () => {
      live = false
    }
  }, [date])

  const shown = brief?.brief_date ?? date ?? todayTh()
  const go = (n: number) => {
    const d = addDays(shown, n)
    setDate(d)
    window.history.replaceState(null, '', `/brief?date=${d}`)
  }

  const header = (
    <PageHeader
      title="สรุปเช้า"
      icon={Sun}
      description="ยอดขายเมื่อวาน · คน · งานค้าง — อัปเดตทุกวัน 04:00"
      actions={<DateStepper label={thDate(shown)} onPrev={() => go(-1)} onNext={() => go(1)} nextDisabled={shown >= todayTh()} />}
    />
  )

  if (loading) return <>{header}<TechLoader /></>
  if (!brief)
    return (
      <>
        {header}
        <EmptyState icon={<Coffee size={28} />} title="ยังไม่มีสรุปของวันนี้" body="สรุปสร้างทุกวันตอน 04:00 — ลองเลื่อนไปวันก่อนหน้า" />
      </>
    )

  const d = brief.data
  const total = briefTotal(d, (c) => c.revenue)
  const totalPrev = briefTotal(d, (c) => c.prev)
  const totalLw = briefTotal(d, (c) => c.lastWeek)
  const trend = d.days.map((day, i) => ({ date: day, value: d.companies.reduce((s, c) => s + (c.series[i] ?? 0), 0) }))
  const tones = ['accent', 'success', 'grape'] as const
  const counter = briefTotal(d, (c) => c.counter ?? 0)
  const urgent = d.tasks.overdue.filter((t) => (t.daysLate ?? 0) <= STALE_DAYS)
  const stale = d.tasks.overdue.filter((t) => (t.daysLate ?? 0) > STALE_DAYS)

  return (
    <>
      {header}

      {/* 1 ยอดขาย */}
      <StatGrid cols={4}>
        <StatCard
          label={`ยอดขายรวม ${thDate(d.date)}`}
          value={baht(total)}
          icon={ShoppingBag}
          tone="accent"
          hint={`${delta(total, totalPrev, 'วันก่อน')} · ${delta(total, totalLw, 'สัปดาห์ก่อน')}`}
        />
        {d.companies.map((c, i) => (
          <StatCard
            key={c.name}
            label={c.name}
            value={baht(c.revenue)}
            tone={tones[i % tones.length]}
            variant="soft"
            hint={`${c.orders} ออเดอร์ · ${delta(c.revenue, c.prev, 'วันก่อน')}`}
          />
        ))}
      </StatGrid>
      {counter > 0 && (
        <StatGrid cols={4} compact>
          <StatCard
            label="ยอดเคาน์เตอร์ห้างที่ลงเมื่อวาน"
            value={baht(counter)}
            icon={Store}
            tone="muted"
            variant="soft"
            hint="ลงเป็นรอบ ไม่ใช่ยอดวันเดียว · ไม่รวมในยอดขายรวม"
          />
        </StatGrid>
      )}

      <SectionCard title="ยอดขาย 14 วัน (ทุกบริษัทรวม)" className="mb-6">
        <TrendChart points={trend} tone="accent" format={kbaht} label="ยอดขาย" />
      </SectionCard>

      {/* 2 AGD เจาะ */}
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <SectionCard title="แบรนด์ขายดี (AGD)">
          <BarList tone="grape" rows={d.agd.brands.map((b) => ({ label: b.name, value: b.revenue, display: baht(b.revenue) }))} />
        </SectionCard>
        <SectionCard title="ช่องทาง (AGD)">
          <BarList
            tone="accent"
            rows={d.agd.flows.map((f) => ({ label: f.name, value: f.revenue, display: baht(f.revenue), hint: f.orders != null ? `${f.orders} ออเดอร์` : undefined }))}
          />
        </SectionCard>
        <SectionCard title="สาขา" description="แท่ง = ยอดเดือนนี้ · ตัวเลข = เมื่อวาน">
          <BarList
            tone="success"
            rows={d.agd.branches.map((b) => ({ label: b.name, value: b.month, display: baht(b.yesterday), hint: `เดือนนี้ ${kbaht(b.month)}` }))}
          />
        </SectionCard>
        <SectionCard title="ออนไลน์ / ร้าน top 5">
          <BarList tone="sky" rows={d.agd.online.map((o) => ({ label: o.name, value: o.revenue, display: baht(o.revenue) }))} />
        </SectionCard>
        <SectionCard title="สินค้าขายดีเมื่อวาน">
          <BarList tone="pink" rows={d.agd.products.map((p) => ({ label: p.name, value: p.qty, display: `×${p.qty}` }))} />
        </SectionCard>
        <SectionCard title="ลูกค้า AGD">
          <BarList tone="plum" rows={d.customers.map((c) => ({ label: c.name, value: c.revenue, display: baht(c.revenue), hint: c.orders != null ? `${c.orders} ออเดอร์` : undefined }))} />
        </SectionCard>
      </div>

      {d.agd.lowStock.length > 0 && (
        <SectionCard title={<span className="flex items-center gap-2"><AlertTriangle size={16} /> ขายดีแต่ใกล้หมด (ยอด 30 วัน)</span>} className="mb-6">
          <ListRows>
            {d.agd.lowStock.map((s) => (
              <ListRow key={s.name} title={s.name} meta={`ขาย ${s.sold30} ชิ้น / 30 วัน`} trailing={<span className="font-semibold text-red-600">เหลือ {s.available}</span>} />
            ))}
          </ListRows>
        </SectionCard>
      )}

      {/* 3 คน */}
      <StatGrid cols={4} compact>
        <StatCard label="สายเมื่อวาน" value={d.people.late.length} unit="คน" icon={Clock} tone={d.people.late.length > 3 ? 'warning' : 'muted'} variant="soft"
          hint={d.people.late.map((l) => l.name).join(' · ') || 'ไม่มี'} />
        <StatCard label="ขาดเมื่อวาน" value={d.people.absent.length} unit="คน" icon={UserX} tone={d.people.absent.length ? 'danger' : 'muted'} variant="soft"
          hint={d.people.absent.join(' · ') || 'ไม่มี'} />
        <StatCard label="ลาวันนี้" value={d.people.onLeave.length} unit="คน" icon={Coffee} tone="info" variant="soft"
          hint={d.people.onLeave.map((l) => `${l.name} (${l.type})`).join(' · ') || 'ไม่มี'} />
        <StatCard label="ใบลารออนุมัติ" value={d.people.leavePending} unit="ใบ" icon={CalendarClock} tone={d.people.leavePending ? 'warning' : 'muted'} variant="soft"
          hint="กดเพื่อไปอนุมัติ" onClick={() => router.push('/leaves/management')} />
      </StatGrid>

      {/* 4 งาน */}
      <TaskStatsCard />
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SectionCard
          title={`งานด่วน ${urgent.length} · ครบกำหนดวันนี้ ${d.tasks.dueToday}`}
          description={`เลยกำหนดไม่เกิน ${STALE_DAYS} วัน แยกตามคนรับ · กดเพื่อเปิดงาน แก้สถานะ/เลื่อนวันได้ทันที`}
        >
          {urgent.length ? <TasksByPerson tasks={urgent} /> : <p className="text-sm text-gray-400">ไม่มีงานเลยกำหนด</p>}
          {stale.length > 0 && (
            <div className="mt-4 border-t border-gray-100 pt-2">
              <SectionLabel>{`ค้างเกิน ${STALE_DAYS} วัน ${stale.length} งาน — ควรปิดหรือเลื่อนกำหนด`}</SectionLabel>
              <ListRows>
                {stale.map((t) => (
                  <ListRow
                    key={t.id}
                    href={`/tasks?task=${t.id}`}
                    title={t.title}
                    meta={t.assignees.map(nickname).join(', ') || 'ไม่มีคนรับ'}
                    trailing={<span className="text-xs text-gray-500">{`เลย ${t.daysLate} วัน`}</span>}
                  />
                ))}
              </ListRows>
            </div>
          )}
        </SectionCard>
        <SectionCard title="NEXT.md — ค้าง/สัปดาห์นี้">
          {d.next.length ? (
            <ListRows>
              {d.next.map((n, i) => (
                <ListRow key={i} title={n.what} meta={n.brand} trailing={<span className="text-xs text-gray-500">{n.when}</span>} />
              ))}
            </ListRows>
          ) : (
            <p className="text-sm text-gray-400">ไม่มี</p>
          )}
        </SectionCard>
      </div>

      {d.weekly && <div className="mb-6"><PeriodCard p={d.weekly} tone="success" /></div>}
      {d.monthly && <div className="mb-6"><PeriodCard p={d.monthly} tone="grape" /></div>}
    </>
  )
}
