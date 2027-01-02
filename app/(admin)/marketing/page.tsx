'use client'

// แผนการตลาด — one card per brand (owner 2026-11-21 · project/jobs/plans/marketing-plan.md)
// admin sees every brand · brand manager (SRP access of that brand) sees their own · RLS enforces it

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { BookOpen, Megaphone, Plus, Settings } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/useToast'
import { Button, EmptyState, Pill, Progress } from '@/components/aoo'
import { BrandLogo, PageHeader, SectionCard, TechLoader } from '@/components/shared'
import { brandSelectOptions } from '@/components/shared/BrandBadge'
import PlanFormModal from '@/components/marketing/PlanFormModal'
import { BRANDS, COMPANY_GROUPS, brandLabel } from '@/lib/constants/brands'
import {
  PLAN_STATUS,
  actualFor,
  elapsedShare,
  getMetrics,
  getMyMarketingBrands,
  getPlanTasks,
  getPlans,
  getTargets,
  paceTone,
  type MetricRow,
  type Plan,
  type PlanTask,
  type Target,
} from '@/lib/services/marketingService'
import { fmtMetric, thDateShort } from '@/components/marketing/format'
import { getBrandsWithDoc } from '@/lib/services/brandDocService'

const GROUP_SLUGS = COMPANY_GROUPS.flatMap((g) => g.brands.map((b) => b.slug))

interface BrandCard {
  brand: string
  plan: Plan | null
  plans: number
  targets: Target[]
  tasks: PlanTask[]
  metrics: MetricRow[]
  hasBook: boolean
}

export default function MarketingPage() {
  const router = useRouter()
  const { userData } = useAuth()
  const { showToast } = useToast()
  const [cards, setCards] = useState<BrandCard[] | null>(null)
  const [mine, setMine] = useState<string[] | null>(null)
  const [creating, setCreating] = useState(false)

  const allowed = userData && (userData.role === 'admin' || userData.hasSrpAccess)
  useEffect(() => {
    if (userData && !allowed) router.push('/unauthorized')
  }, [userData, allowed, router])

  useEffect(() => {
    if (!allowed) return
    ;(async () => {
      try {
        const [my, plans, books] = await Promise.all([getMyMarketingBrands(), getPlans(), getBrandsWithDoc('brand_book').catch(() => [] as string[])])
        const brands = my ?? [...new Set([...BRANDS.map((b) => b.slug), ...GROUP_SLUGS, ...plans.map((p) => p.brand)])]
        setMine(brands)
        // the plan a card shows: active first, then the newest
        const pick = (b: string) => {
          const ps = plans.filter((p) => p.brand === b)
          return ps.find((p) => p.status === 'active') ?? ps[0] ?? null
        }
        const shown = brands.map((b) => ({ brand: b, plan: pick(b), plans: plans.filter((p) => p.brand === b).length }))
        const ids = shown.flatMap((c) => (c.plan ? [c.plan.id] : []))
        const [targets, tasks, metrics] = await Promise.all([
          getTargets(ids),
          getPlanTasks(ids),
          Promise.all(shown.map((c) => (c.plan ? getMetrics(c.brand, c.plan.startDate, c.plan.endDate) : Promise.resolve([])))),
        ])
        setCards(
          shown.map((c, i) => ({
            ...c,
            targets: targets.filter((t) => t.planId === c.plan?.id),
            tasks: tasks.filter((t) => t.planId === c.plan?.id),
            metrics: metrics[i],
            hasBook: books.includes(c.brand),
          }))
        )
      } catch (e) {
        showToast((e as Error).message, 'error')
        setCards([])
      }
    })()
  }, [allowed]) // eslint-disable-line react-hooks/exhaustive-deps

  const brandOptions = useMemo(
    () => brandSelectOptions(mine ?? []).filter((o) => !mine || mine.includes(o.value)),
    [mine]
  )

  if (!cards) return <TechLoader />

  // cards with a plan first, then brands without one · AG Dragon first, then each other company in its own group
  const sorted = [...cards].sort((a, b) => Number(!!b.plan) - Number(!!a.plan) || brandLabel(a.brand).localeCompare(brandLabel(b.brand)))
  const groups = [
    { company: 'AG Dragon', cards: sorted.filter((c) => !GROUP_SLUGS.includes(c.brand)) },
    ...COMPANY_GROUPS.map((g) => ({ company: g.company, cards: sorted.filter((c) => g.brands.some((b) => b.slug === c.brand)) })),
  ].filter((g) => g.cards.length)

  return (
    <div className="space-y-4">
      <PageHeader
        title="แผนการตลาด"
        description="แผน งาน และ KPI ของแต่ละแบรนด์ — งานในแผนคือรายการเดียวกับหน้างานของทีม"
        icon={Megaphone}
        actions={
          <>
            {userData?.role === 'admin' && (
              <Button variant="secondary" icon={Settings} onClick={() => router.push('/marketing/settings')}>
                ตั้งค่า
              </Button>
            )}
            <Button icon={Plus} onClick={() => setCreating(true)}>
              สร้างแผน
            </Button>
          </>
        }
      />

      {sorted.length === 0 ? (
        <SectionCard>
          <EmptyState title="ยังไม่มีแบรนด์ที่คุณดูแล" body="ขอสิทธิ์แบรนด์จากแอดมิน (สิทธิ์เดียวกับ SRP Calculator)" />
        </SectionCard>
      ) : (
        groups.map((g) => (
          <section key={g.company} className="space-y-2">
            {groups.length > 1 && <h2 className="text-sm font-semibold text-gray-500">{g.company}</h2>}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {g.cards.map((c) => (
                <BrandPlanCard key={c.brand} c={c} />
              ))}
            </div>
          </section>
        ))
      )}

      {creating && (
        <PlanFormModal
          open
          onClose={() => setCreating(false)}
          brandOptions={brandOptions}
          onCreated={(id, brand) => router.push(`/marketing/${brand}?plan=${id}`)}
        />
      )}
    </div>
  )
}

function BrandPlanCard({ c }: { c: BrandCard }) {
  const p = c.plan
  const elapsed = p ? elapsedShare(p) : 0
  const done = c.tasks.filter((t) => t.status === 'done').length
  // up to 2 headline targets: sales first, then followers, then whatever comes first
  const order = ['sales_thb', 'followers', 'sales_pcs', 'posts', 'reach', 'views', 'ad_spend', 'roas']
  const head = [...c.targets].filter((t) => t.target > 0).sort((a, b) => order.indexOf(a.metric) - order.indexOf(b.metric)).slice(0, 2)
  const status = p && PLAN_STATUS.find((s) => s.value === p.status)

  return (
    // whole card opens the plan (overlay link) · the Brand Book button sits above it — no link inside a link
    <div className="relative">
      <Link href={`/marketing/${c.brand}${p ? `?plan=${p.id}` : ''}`} aria-label={brandLabel(c.brand)} className="absolute inset-0 z-[1] rounded-[var(--r-lg)]" />
      <SectionCard className="h-full transition hover:border-gray-300">
        <div className="mb-3 flex items-center gap-2">
          <BrandLogo brand={c.brand} />
          <span className="font-semibold text-gray-800">{brandLabel(c.brand)}</span>
          <span className="ml-auto flex items-center gap-2">
            {status && (
              <Pill tone={p!.status === 'active' ? 'success' : p!.status === 'done' ? 'neutral' : 'warning'}>
                {status.label}
              </Pill>
            )}
            {c.hasBook && (
              <Button size="sm" variant="secondary" icon={BookOpen} href={`/marketing/${c.brand}/doc/brand_book`} className="relative z-[2]">
                Brand Book
              </Button>
            )}
          </span>
        </div>

        {!p ? (
          <p className="text-xs text-gray-400">ยังไม่มีแผน — กดเพื่อสร้าง</p>
        ) : (
          <div className="space-y-3">
            <div>
              <p className="truncate text-gray-700">{p.title}</p>
              <p className="text-xs text-gray-400">
                {thDateShort(p.startDate)} – {thDateShort(p.endDate)} · ผ่านไป {Math.round(elapsed * 100)}%
                {c.plans > 1 && ` · ทั้งหมด ${c.plans} แผน`}
              </p>
            </div>
            {head.map((t) => {
              const actual = actualFor(c.metrics, t.metric, t.channel)
              const prog = actual == null ? null : actual / t.target
              return (
                <Row
                  key={t.id}
                  label={fmtMetric.label(t.metric, t.channel)}
                  value={`${actual == null ? '—' : fmtMetric.value(t.metric, actual)} / ${fmtMetric.value(t.metric, t.target)}`}
                  prog={prog}
                  tone={paceTone(prog, elapsed)}
                />
              )
            })}
            <Row
              label="งานในแผน"
              value={c.tasks.length ? `${done} / ${c.tasks.length}` : 'ยังไม่มีงาน'}
              prog={c.tasks.length ? done / c.tasks.length : null}
              tone={paceTone(c.tasks.length ? done / c.tasks.length : null, elapsed)}
            />
          </div>
        )}
      </SectionCard>
    </div>
  )
}

function Row({ label, value, prog, tone }: { label: string; value: string; prog: number | null; tone: 'success' | 'warning' | 'danger' | 'neutral' }) {
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
        <span className="text-gray-500">{label}</span>
        <span className="font-medium text-gray-700">{value}</span>
      </div>
      <Progress value={Math.min(100, Math.round((prog ?? 0) * 100))} tone={tone === 'neutral' ? 'accent' : tone} />
    </div>
  )
}
