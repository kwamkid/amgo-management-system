'use client'

// Amgo 3D — the 3D tab: view buttons, knock-out-walls mode, colours, autosave (owner 2 Jan 2027).
// Spec §4 round 1: rotate/zoom/pan on desktop + phone · whole / per floor / top / cut walls ·
// walk inside · knock walls out (locked walls explain why) with total width + before/after ·
// wall/floor colours. Changes save to the active variant ("บันทึกแล้ว").

import dynamic from 'next/dynamic'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Eye, Hammer, Paintbrush, RotateCcw, Scissors, Undo2 } from 'lucide-react'
import { Button, Toggle } from '@/components/aoo'
import { Segmented } from '@/components/shared'
import { useToast } from '@/hooks/useToast'
import { FLOOR_SWATCHES, WALL_SWATCHES } from '@/lib/d3/palette'
import { wallWidth, type PlanData, type VariantData } from '@/lib/d3/types'
import { saveVariant } from '@/lib/services/d3Service'
import type { ViewMode } from '@/components/d3/ModelCanvas'

const ModelCanvas = dynamic(() => import('@/components/d3/ModelCanvas'), {
  ssr: false,
  loading: () => <div className="d3-canvas" />,
})

type Tool = 'look' | 'demolish' | 'paint'

export default function ModelPanel({
  projectId,
  plan,
  initialVariant,
  variantId: initialVariantId,
  canEdit,
  userId,
}: {
  projectId: string
  plan: PlanData
  initialVariant: VariantData
  variantId: string | null
  canEdit: boolean
  userId: string
}) {
  const { showToast } = useToast()
  const [variant, setVariant] = useState(initialVariant)
  const [variantId, setVariantId] = useState(initialVariantId)
  const [viewKey, setViewKey] = useState('all')
  const [cut, setCut] = useState(true)
  const [tool, setTool] = useState<Tool>('look')
  const [before, setBefore] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [paint, setPaint] = useState<{ target: 'wall' | 'floor'; hex: string; all: boolean }>({ target: 'wall', hex: WALL_SWATCHES[0].hex, all: true })
  const [history, setHistory] = useState<VariantData[]>([])
  const [saved, setSaved] = useState<'saved' | 'saving' | 'dirty'>('saved')
  const [walkStep, setWalkStep] = useState<{ n: number; dir: 1 | -1 }>({ n: 0, dir: 1 })
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const floors = plan.floors
  const view: ViewMode = useMemo(() => {
    if (viewKey === 'all') return { kind: 'all' }
    if (viewKey === 'top') return { kind: 'top' }
    if (viewKey.startsWith('walk')) return { kind: 'walk', level: Number(viewKey.slice(4)) || 1 }
    return { kind: 'floor', level: Number(viewKey.slice(1)) }
  }, [viewKey])

  const viewOptions = [
    { value: 'all', label: 'ทั้งหลัง' },
    ...floors.map((f) => ({ value: `f${f.level}`, label: f.name })),
    { value: 'top', label: 'มองจากบน' },
    ...floors.slice(0, 2).map((f) => ({ value: `walk${f.level}`, label: `เดินดู ${f.name}` })),
  ]

  // ── autosave (1.2 s after the last change) ─────────────────────────────────
  const change = (next: VariantData) => {
    setHistory((h) => [...h.slice(-30), variant])
    setVariant(next)
    setSaved('dirty')
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(async () => {
      setSaved('saving')
      try {
        setVariantId(await saveVariant(projectId, variantId, next, userId))
        setSaved('saved')
      } catch (e) {
        showToast((e as Error).message, 'error')
        setSaved('dirty')
      }
    }, 1200)
  }
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), [])

  const byId = useMemo(() => new Map(plan.walls.map((w) => [w.id, w])), [plan.walls])
  const removedWidth = variant.removed.reduce((a, id) => a + (byId.get(id) ? wallWidth(byId.get(id)!) : 0), 0)
  const sel = selected ? byId.get(selected) : null

  const onPick = (id: string, kind: 'wall' | 'slab') => {
    if (tool === 'paint' && canEdit) {
      if (paint.all) return // "ทั้งหมด" paints everything from the swatch click
      if ((paint.target === 'wall') !== (kind === 'wall')) return
      change({ ...variant, colors: { ...variant.colors, [id]: paint.hex } })
      return
    }
    if (kind !== 'wall') return setSelected(null)
    setSelected(id)
    if (tool === 'demolish' && canEdit) {
      const w = byId.get(id)
      if (!w || w.locked) return
      const on = variant.removed.includes(id)
      change({ ...variant, removed: on ? variant.removed.filter((x) => x !== id) : [...variant.removed, id] })
      setBefore(false)
    }
  }

  const pickSwatch = (hex: string) => {
    setPaint((p) => ({ ...p, hex }))
    if (!paint.all || !canEdit) return
    // whole house: base colour + drop the per-element overrides of that kind
    const isWall = (id: string) => byId.has(id)
    const colors = Object.fromEntries(Object.entries(variant.colors).filter(([id]) => (paint.target === 'wall' ? !isWall(id) : isWall(id))))
    change(paint.target === 'wall' ? { ...variant, wallColor: hex, colors } : { ...variant, floorColor: hex, colors })
  }

  const undo = () => {
    const prev = history[history.length - 1]
    if (!prev) return
    setHistory((h) => h.slice(0, -1))
    setVariant(prev)
    setSaved('dirty')
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(async () => {
      setSaved('saving')
      try {
        setVariantId(await saveVariant(projectId, variantId, prev, userId))
        setSaved('saved')
      } catch {
        setSaved('dirty')
      }
    }, 1200)
  }

  const swatches = paint.target === 'wall' ? WALL_SWATCHES : FLOOR_SWATCHES
  const empty = plan.walls.length === 0 && plan.slabs.length === 0

  return (
    <div className="aoo-stack-sm">
      <div className="d3-toolbar">
        <Segmented value={viewKey} onChange={(v) => (setViewKey(v), setSelected(null))} options={viewOptions} />
        {view.kind !== 'walk' && (
          <label className="flex items-center gap-2 text-xs text-gray-600">
            <Toggle checked={cut} onChange={setCut} aria-label="ตัดผนังครึ่ง" />
            ตัดผนังครึ่ง
          </label>
        )}
      </div>

      <div className="d3-toolbar">
        <Segmented
          value={tool}
          onChange={(v) => (setTool(v as Tool), setSelected(null))}
          options={[
            { value: 'look', label: 'ดู', icon: Eye },
            ...(canEdit ? [{ value: 'demolish', label: 'ทุบผนัง', icon: Hammer }, { value: 'paint', label: 'ทาสี', icon: Paintbrush }] : []),
          ]}
        />
        {canEdit && (
          <Button variant="ghost" size="sm" icon={Undo2} onClick={undo} disabled={!history.length}>
            ย้อนกลับ
          </Button>
        )}
        <span className="ml-auto text-xs text-gray-400">
          {!canEdit ? 'ดูอย่างเดียว' : saved === 'saved' ? 'บันทึกแล้ว' : saved === 'saving' ? 'กำลังบันทึก…' : 'ยังไม่บันทึก'}
        </span>
      </div>

      {tool === 'paint' && canEdit && (
        <div className="aoo-stack-sm rounded-xl bg-gray-50 p-3">
          <div className="d3-toolbar">
            <Segmented
              value={paint.target}
              onChange={(v) => setPaint((p) => ({ ...p, target: v as 'wall' | 'floor', hex: (v === 'wall' ? WALL_SWATCHES : FLOOR_SWATCHES)[0].hex }))}
              options={[
                { value: 'wall', label: 'สีผนัง' },
                { value: 'floor', label: 'สีพื้น' },
              ]}
            />
            <Segmented
              value={paint.all ? 'all' : 'one'}
              onChange={(v) => setPaint((p) => ({ ...p, all: v === 'all' }))}
              options={[
                { value: 'all', label: 'ทั้งหมด' },
                { value: 'one', label: 'แตะทีละชิ้น' },
              ]}
            />
          </div>
          <div className="d3-swatches" role="group" aria-label="เลือกสี">
            {swatches.map((s) => (
              <button
                key={s.hex}
                type="button"
                className="d3-swatch"
                title={s.name}
                aria-label={s.name}
                aria-pressed={paint.hex === s.hex}
                style={{ '--swatch': s.hex } as React.CSSProperties}
                onClick={() => pickSwatch(s.hex)}
              />
            ))}
          </div>
          <p className="text-xs text-gray-500">
            {paint.all ? 'แตะสีเพื่อเปลี่ยนทั้งหลัง' : `เลือกสี แล้วแตะ${paint.target === 'wall' ? 'ผนัง' : 'พื้น'}ที่ต้องการในภาพ`}
          </p>
        </div>
      )}

      <div className="relative">
        {empty ? (
          <div className="d3-canvas flex items-center justify-center p-6 text-center text-gray-500">
            ยังไม่มีแปลน — การวาดแปลนและนำเข้า DXF มาในรอบถัดไป ตอนนี้นำเข้าแปลนได้จากสคริปต์
          </div>
        ) : (
          <ModelCanvas
            plan={plan}
            variant={variant}
            view={view}
            cut={cut}
            demolish={tool === 'demolish'}
            before={before}
            selectedId={selected}
            onPick={onPick}
            walkStep={walkStep}
          />
        )}

        <div className="d3-overlay">
          <div className="flex flex-wrap gap-2">
            {view.kind === 'walk' && (
              <>
                <Button variant="secondary" size="sm" icon={ArrowUp} onClick={() => setWalkStep((s) => ({ n: s.n + 1, dir: 1 }))}>เดินหน้า</Button>
                <Button variant="secondary" size="sm" icon={ArrowDown} onClick={() => setWalkStep((s) => ({ n: s.n + 1, dir: -1 }))}>ถอย</Button>
              </>
            )}
            {variant.removed.length > 0 && (
              <>
                <span className="d3-chipcard">
                  <Scissors size={14} />
                  ทุบ {variant.removed.length} ชิ้น กว้างรวม {removedWidth.toFixed(2)} ม.
                </span>
                <Button variant="secondary" size="sm" onClick={() => setBefore((b) => !b)} aria-pressed={before}>
                  {before ? 'ดูหลังทุบ' : 'ดูก่อนทุบ'}
                </Button>
                {canEdit && tool === 'demolish' && (
                  <Button variant="secondary" size="sm" icon={RotateCcw} onClick={() => change({ ...variant, removed: [] })}>
                    ใส่คืนทั้งหมด
                  </Button>
                )}
              </>
            )}
          </div>
          {sel && (
            <span className="d3-chipcard">
              <b className="text-gray-800">{sel.name}</b>
              กว้าง {wallWidth(sel).toFixed(2)} ม.
              {sel.locked ? ` · ${sel.lockReason ?? 'ล็อกไว้ ทุบไม่ได้'}` : variant.removed.includes(sel.id) ? ' · ทุบแล้ว' : ''}
              {sel.estimate && ' · ขนาดประมาณ'}
            </span>
          )}
        </div>
      </div>

      <p className="text-xs text-gray-400">
        {view.kind === 'walk'
          ? 'ลากเพื่อหันมอง · กดเดินหน้า/ถอย'
          : 'ลากเพื่อหมุน · สองนิ้วหรือล้อเมาส์เพื่อซูม · คลิกขวาหรือสามนิ้วเพื่อเลื่อน'}
        {tool === 'demolish' && ' · แตะผนังเพื่อทุบหรือใส่คืน ผนังที่ล็อกจะบอกเหตุผล'}
      </p>
    </div>
  )
}
