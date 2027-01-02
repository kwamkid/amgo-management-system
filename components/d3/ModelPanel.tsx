'use client'

// Amgo 3D — the 3D tab (owner 2–3 Jan 2027). One full-height stage with floating controls, like
// the owner's prototype: views on top, tap anything in the model → a card with its actions
// (knock out / put back, paint, raise the wall, move / turn / recolour furniture), summary at the
// bottom. "โหมดทุบ" knocks walls out with a single tap. Changes save to the active variant
// ("บันทึกแล้ว"); wall height edits save to the plan.

import dynamic from 'next/dynamic'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Hammer,
  Maximize2,
  Minimize2,
  Paintbrush,
  Plus,
  RotateCcw,
  RotateCw,
  Scissors,
  Search,
  Sofa,
  Trash2,
  Undo2,
  X,
} from 'lucide-react'
import { Button, Input, Modal, SelectMenu, useConfirm } from '@/components/aoo'
import { Z } from '@/components/aoo/z-layers'
import { Segmented } from '@/components/shared'
import { useToast } from '@/hooks/useToast'
import { FLOOR_SWATCHES, FURNITURE_SWATCHES, WALL_SWATCHES, type Swatch } from '@/lib/d3/palette'
import { wallWidth, type PlanData, type PlanWall, type VariantData } from '@/lib/d3/types'
import { KIND_LABEL } from '@/lib/d3/planEdit'
import { PlanConflict, savePlan, saveVariant } from '@/lib/services/d3Service'
import type { PickKind, ScenePiece, ViewMode } from '@/components/d3/ModelCanvas'
import { AssetCard } from '@/components/d3/AssetCard'
import AssetModal from '@/components/d3/AssetModal'
import {
  addPlacement,
  assetUrls,
  deletePlacement,
  getAssetsByIds,
  listAssets,
  listPlacements,
  thb,
  updatePlacement,
  type D3Asset,
  type D3Placement,
} from '@/lib/services/d3AssetService'

const ModelCanvas = dynamic(() => import('@/components/d3/ModelCanvas'), {
  ssr: false,
  loading: () => <div className="d3-canvas" />,
})

type Piece = ScenePiece & { look: D3Asset }
type Sel = { kind: PickKind | 'piece' | 'paintAll'; id: string } | null

const PART_LABEL: Record<string, string> = { box: 'ของติดตั้ง', bars: 'ราว / ลูกกรง', balusters: 'ราวระเบียง', plant: 'ต้นไม้', ghostbox: 'ส่วนที่ยังไม่มีแปลน' }

export default function ModelPanel({
  projectId,
  plan,
  planId,
  planVersion,
  onPlanSaved,
  initialVariant,
  variantId: initialVariantId,
  canEdit,
  userId,
  canCreate = false,
  onClose,
}: {
  projectId: string
  plan: PlanData
  planId: string | null
  planVersion: number
  onPlanSaved?: (plan: PlanData, planId: string, version: number) => void
  initialVariant: VariantData
  variantId: string | null
  canEdit: boolean
  userId: string
  /** admin / "ออกแบบภาพ 3D": may add items to the library */
  canCreate?: boolean
  /** given → the view covers the whole app (opened from the 3D tab) with a close button */
  onClose?: () => void
}) {
  const { showToast } = useToast()
  const [variant, setVariant] = useState(initialVariant)
  const [variantId, setVariantId] = useState(initialVariantId)
  const [viewKey, setViewKey] = useState('all')
  const [cut, setCut] = useState(false)
  const [demolish, setDemolish] = useState(false)
  const [before, setBefore] = useState(false)
  const [sel, setSel] = useState<Sel>(null)
  const [paintTarget, setPaintTarget] = useState<'wall' | 'floor'>('wall')
  const [history, setHistory] = useState<VariantData[]>([])
  const [saved, setSaved] = useState<'saved' | 'saving' | 'dirty'>('saved')
  const [walkStep, setWalkStep] = useState<{ n: number; dir: 1 | -1 }>({ n: 0, dir: 1 })
  const [full, setFull] = useState(false)
  const [planBusy, setPlanBusy] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const stage = useRef<HTMLDivElement>(null)
  const { confirm, dialog } = useConfirm()

  // ── furniture placed in this option ────────────────────────────────────────
  const [placements, setPlacements] = useState<D3Placement[]>([])
  const [assets, setAssets] = useState<Record<string, D3Asset>>({})
  const [glbUrls, setGlbUrls] = useState<Record<string, string>>({})
  const [picker, setPicker] = useState<D3Asset[] | null>(null)
  const [pickerQ, setPickerQ] = useState('')
  const [adding, setAdding] = useState(false)

  const known = (list: D3Asset[]) => {
    setAssets((p) => ({ ...p, ...Object.fromEntries(list.map((a) => [a.id, a])) }))
    const paths = list.flatMap((a) => (a.modelKind === 'glb' && a.modelPath ? [a.modelPath] : []))
    if (paths.length) assetUrls(paths).then((u) => setGlbUrls((p) => ({ ...p, ...u }))).catch(() => {})
  }

  useEffect(() => {
    if (!variantId) return
    let live = true
    ;(async () => {
      try {
        const rows = await listPlacements(variantId)
        if (!live) return
        setPlacements(rows)
        known(await getAssetsByIds([...new Set(rows.map((r) => r.assetId))]))
      } catch {
        // library tables not installed yet → no furniture
      }
    })()
    return () => {
      live = false
    }
  }, [variantId])

  // full screen (the stage element itself)
  useEffect(() => {
    const on = () => setFull(document.fullscreenElement === stage.current)
    document.addEventListener('fullscreenchange', on)
    return () => document.removeEventListener('fullscreenchange', on)
  }, [])
  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    else stage.current?.requestFullscreen().catch(() => showToast('เบราว์เซอร์นี้เปิดเต็มจอไม่ได้', 'error'))
  }

  const floors = plan.floors
  const view: ViewMode = useMemo(() => {
    if (viewKey === 'all') return { kind: 'all' }
    if (viewKey === 'top') return { kind: 'top' }
    if (viewKey.startsWith('walk|')) {
      const [, lv, x, y] = viewKey.split('|')
      return { kind: 'walk', level: Number(lv) || 1, at: x ? [Number(x), Number(y)] : undefined }
    }
    return { kind: 'floor', level: Number(viewKey.slice(1)) }
  }, [viewKey])

  const viewOptions = [{ value: 'all', label: 'ทั้งหลัง' }, ...floors.map((f) => ({ value: `f${f.level}`, label: f.name })), { value: 'top', label: 'มองจากบน' }]
  const walkOptions = [
    ...floors.map((f) => ({ value: `walk|${f.level}`, label: `เดินดู ${f.name}` })),
    ...(plan.labels ?? []).map((l) => ({ value: `walk|${l.floor}|${l.x}|${l.y}`, label: l.text, hint: floors.find((f) => f.level === l.floor)?.name })),
  ]
  const pickView = (v: string) => {
    setViewKey(v)
    setSel(null)
  }

  // ── autosave (1.2 s after the last change) ─────────────────────────────────
  const persist = (next: VariantData) => {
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
  const change = (next: VariantData) => {
    setHistory((h) => [...h.slice(-30), variant])
    setVariant(next)
    persist(next)
  }
  const undo = () => {
    const prev = history[history.length - 1]
    if (!prev) return
    setHistory((h) => h.slice(0, -1))
    setVariant(prev)
    persist(prev)
  }
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), [])

  const byId = useMemo(() => new Map(plan.walls.map((w) => [w.id, w])), [plan.walls])
  const removedSet = useMemo(() => new Set(variant.removed), [variant.removed])
  const removedWalls = variant.removed.filter((id) => byId.has(id))
  const removedWidth = removedWalls.reduce((a, id) => a + wallWidth(byId.get(id)!), 0)

  const toggleRemoved = (id: string) => {
    change({ ...variant, removed: removedSet.has(id) ? variant.removed.filter((x) => x !== id) : [...variant.removed, id] })
    setBefore(false)
  }

  const onPick = (kind: PickKind | null, id: string | null) => {
    if (!kind || !id) return setSel(null)
    if (demolish && canEdit && (kind === 'wall' || kind === 'part')) {
      const w = kind === 'wall' ? byId.get(id) : null
      if (w?.locked) return setSel({ kind, id }) // the card says why
      setSel(null)
      return toggleRemoved(id)
    }
    setSel({ kind, id })
  }

  const pieces: Piece[] = useMemo(
    () =>
      placements.flatMap((p) => {
        const a = assets[p.assetId]
        if (!a) return []
        return [{ ...p, look: a, url: a.modelPath ? (glbUrls[a.modelPath] ?? null) : null }]
      }),
    [placements, assets, glbUrls]
  )
  const shown = pieces.filter((p) => !p.removed)
  const furnitureTotal = shown.reduce((t, p) => t + (p.look.price ?? 0), 0)

  const patchPiece = async (id: string, patch: Partial<Pick<D3Placement, 'x' | 'y' | 'rotation' | 'color' | 'removed'>>) => {
    setPlacements((list) => list.map((p) => (p.id === id ? { ...p, ...patch } : p)))
    try {
      await updatePlacement(id, patch)
    } catch (e) {
      showToast((e as Error).message, 'error')
    }
  }

  const floorNow = view.kind === 'floor' || view.kind === 'walk' ? view.level : (floors[0]?.level ?? 1)

  const openPicker = async () => {
    // the picker is a modal on the page: leave full screen first or it opens behind
    if (document.fullscreenElement) await document.exitFullscreen().catch(() => {})
    setPicker([])
    try {
      setPicker(await listAssets(projectId))
    } catch (e) {
      showToast((e as Error).message, 'error')
      setPicker(null)
    }
  }

  const place = async (a: D3Asset) => {
    let vid = variantId
    if (!vid) {
      // first piece in a project with no option yet: save option A now
      try {
        vid = await saveVariant(projectId, null, variant, userId)
        setVariantId(vid)
      } catch (e) {
        return showToast((e as Error).message, 'error')
      }
    }
    // middle of the biggest room on the floor in view (walk: where you stand)
    const slabs = plan.slabs.filter((s) => s.floor === floorNow)
    const area = (r: number[]) => Math.abs((r[2] - r[0]) * (r[3] - r[1]))
    const big = [...slabs].sort((x, y) => area(y.rect) - area(x.rect))[0]
    const at = view.kind === 'walk' && view.at ? view.at : big ? [(big.rect[0] + big.rect[2]) / 2, (big.rect[1] + big.rect[3]) / 2] : [0, 0]
    try {
      const p = await addPlacement({ projectId, variantId: vid, assetId: a.id, floor: floorNow, x: at[0], y: at[1], rotation: 0 }, userId)
      known([a])
      setPlacements((list) => [...list, p])
      setSel({ kind: 'piece', id: p.id })
      setPicker(null)
      showToast(`วาง ${a.name} แล้ว — ลากชิ้นนี้เพื่อย้าย`, 'success')
    } catch (e) {
      showToast((e as Error).message, 'error')
    }
  }

  const dropPiece = async (p: Piece) => {
    const ok = await confirm({ title: `ลบ ${p.look.name} ออกจากแบบนี้?`, description: 'ถ้าแค่อยากเทียบก่อน/หลัง ใช้ "เอาออก" แทน จะใส่คืนได้', confirmLabel: 'ลบ', tone: 'danger' })
    if (!ok) return
    try {
      await deletePlacement(p.id)
      setPlacements((list) => list.filter((x) => x.id !== p.id))
      setSel(null)
    } catch (e) {
      showToast((e as Error).message, 'error')
    }
  }

  /** paint the whole house: base colour + drop the per-element overrides of that kind */
  const paintAll = (hex: string) => {
    const isWall = (id: string) => byId.has(id)
    const colors = Object.fromEntries(Object.entries(variant.colors).filter(([id]) => (paintTarget === 'wall' ? !isWall(id) : isWall(id))))
    change(paintTarget === 'wall' ? { ...variant, wallColor: hex, colors } : { ...variant, floorColor: hex, colors })
  }
  const paintOne = (id: string, hex: string | null) => {
    const colors = { ...variant.colors }
    if (hex) colors[id] = hex
    else delete colors[id]
    change({ ...variant, colors })
  }

  const saveNextPlan = async (next: PlanData) => {
    if (!onPlanSaved || planBusy) return false
    setPlanBusy(true)
    try {
      const r = await savePlan(projectId, planId, planVersion, next, userId)
      onPlanSaved(next, r.planId, r.version)
      return true
    } catch (e) {
      showToast(e instanceof PlanConflict ? 'แปลนถูกแก้จากที่อื่น — โหลดหน้าใหม่ก่อน' : (e as Error).message, 'error')
      return false
    } finally {
      setPlanBusy(false)
    }
  }

  /** delete a thing from the plan itself (not just hidden in this option) — owner 2 Jan 2027 */
  const deleteFromPlan = async (kind: 'wall' | 'part' | 'stair' | 'roof' | 'column' | 'slab', id: string, name: string) => {
    const ok = await confirm({ title: `ลบ ${name} ออกจากแบบ?`, description: 'ลบออกจากแปลนจริง ทุกตัวเลือกจะไม่เห็นชิ้นนี้ · ถ้าแค่อยากเทียบก่อน/หลัง ใช้ปุ่มทุบ/เอาออกแทน · กดย้อนในแท็บแปลนได้', confirmLabel: 'ลบ', tone: 'danger' })
    if (!ok) return
    const next: PlanData =
      kind === 'wall' ? { ...plan, walls: plan.walls.filter((w) => w.id !== id) }
      : kind === 'part' ? { ...plan, parts: (plan.parts ?? []).filter((x) => x.id !== id) }
      : kind === 'stair' ? { ...plan, stairs: (plan.stairs ?? []).filter((x) => x.id !== id) }
      : kind === 'roof' ? { ...plan, roofs: (plan.roofs ?? []).filter((x) => x.id !== id) }
      : kind === 'column' ? { ...plan, columns: plan.columns.filter((_, i) => String(i) !== id) }
      : { ...plan, slabs: plan.slabs.filter((x) => x.id !== id), labels: (plan.labels ?? []).filter((l) => l.slab !== id) }
    if (await saveNextPlan(next)) {
      setSel(null)
      if (variant.removed.includes(id)) change({ ...variant, removed: variant.removed.filter((x) => x !== id) })
    }
  }
  const delBtn = (kind: Parameters<typeof deleteFromPlan>[0], id: string, name: string) =>
    canEdit && onPlanSaved ? <Button variant="danger" size="sm" icon={Trash2} onClick={() => deleteFromPlan(kind, id, name)} disabled={planBusy} title="ลบออกจากแบบ" aria-label="ลบออกจากแบบ" /> : null

  /** raise / lower a wall line (the panels drawn together, or this panel) — saved to the plan */
  const setWallHeight = async (w: PlanWall, delta: number) => {
    if (!onPlanSaved || planBusy) return
    const ids = new Set(w.group ? plan.walls.filter((x) => x.group === w.group).map((x) => x.id) : [w.id])
    const h = Math.round(Math.min(6, Math.max(0.3, w.height + delta)) * 100) / 100
    await saveNextPlan({ ...plan, walls: plan.walls.map((x) => (ids.has(x.id) ? { ...x, height: h } : x)) })
  }

  const empty = plan.walls.length === 0 && plan.slabs.length === 0
  const selectedKey = sel && sel.kind !== 'piece' && sel.kind !== 'paintAll' ? `${sel.kind}:${sel.id}` : null

  const swatchRow = (list: Swatch[], current: string | undefined, onPickHex: (hex: string) => void, label: string) => (
    <div className="d3-swatches" role="group" aria-label={label}>
      {list.map((s) => (
        <button key={s.hex} type="button" className="d3-swatch" title={s.name} aria-label={s.name} aria-pressed={current === s.hex} style={{ '--swatch': s.hex } as React.CSSProperties} onClick={() => onPickHex(s.hex)} />
      ))}
    </div>
  )

  /** every action in the 3D view is an icon button; the name shows on hover (owner 2 Jan 2027) */
  const ico = (icon: typeof X, label: string, onClick: () => void, o: { on?: boolean; disabled?: boolean; ghost?: boolean } = {}) => (
    <Button variant={o.ghost ? 'ghost' : 'secondary'} size="sm" icon={icon} onClick={onClick} disabled={o.disabled} title={label} aria-label={label} aria-pressed={o.on} data-on={o.on} />
  )

  // ── the action card for what is selected ───────────────────────────────────
  const card = (() => {
    if (!sel) return null
    if (sel.kind === 'paintAll') {
      return {
        title: 'สีทั้งหลัง',
        body: (
          <>
            <Segmented value={paintTarget} onChange={(v) => setPaintTarget(v as 'wall' | 'floor')} options={[{ value: 'wall', label: 'ผนัง' }, { value: 'floor', label: 'พื้น' }]} />
            {swatchRow(paintTarget === 'wall' ? WALL_SWATCHES : FLOOR_SWATCHES, paintTarget === 'wall' ? variant.wallColor : variant.floorColor, paintAll, 'เลือกสีทั้งหลัง')}
            <p className="text-xs text-gray-500">สีที่ทาทีละชิ้นไว้ของประเภทนี้จะกลับมาใช้สีเดียวกันทั้งหลัง</p>
          </>
        ),
      }
    }
    if (sel.kind === 'wall') {
      const w = byId.get(sel.id)
      if (!w) return null
      const off = removedSet.has(w.id)
      const fl = floors.find((f) => f.level === w.floor)?.name ?? `ชั้น ${w.floor}`
      return {
        title: w.name || KIND_LABEL[w.type],
        body: (
          <>
            <p className="text-xs text-gray-500">
              {KIND_LABEL[w.type]} · {fl} · กว้าง {wallWidth(w).toFixed(2)} ม. · สูง {w.height.toFixed(2)} ม.{w.estimate ? ' · ขนาดประมาณ' : ''}
            </p>
            {w.locked && <p className="text-sm text-gray-700">{w.lockReason || 'ล็อกไว้ ทุบไม่ได้'}</p>}
            {canEdit && (
              <div className="d3-toolbar">
                {!w.locked && ico(off ? RotateCcw : Hammer, off ? 'ใส่คืน' : 'ทุบชิ้นนี้ (เทียบก่อน/หลังได้)', () => toggleRemoved(w.id), { on: off })}
                {onPlanSaved && !off && (
                  <>
                    {ico(ChevronUp, 'ยืดขึ้น 10 ซม.', () => setWallHeight(w, 0.1), { disabled: planBusy })}
                    {ico(ChevronDown, 'ลดลง 10 ซม.', () => setWallHeight(w, -0.1), { disabled: planBusy })}
                  </>
                )}
                {!w.locked && delBtn('wall', w.id, w.name || KIND_LABEL[w.type])}
              </div>
            )}
            {canEdit && !off && swatchRow(WALL_SWATCHES, variant.colors[w.id] ?? variant.wallColor, (hex) => paintOne(w.id, hex === variant.wallColor ? null : hex), 'สีผนังชิ้นนี้')}
          </>
        ),
      }
    }
    if (sel.kind === 'slab') {
      const s = plan.slabs.find((x) => x.id === sel.id)
      if (!s) return null
      const name = s.name ?? plan.labels?.find((l) => l.slab === s.id)?.text ?? 'พื้น'
      const r = s.rect
      return {
        title: name,
        body: (
          <>
            <p className="text-xs text-gray-500">
              พื้น · {floors.find((f) => f.level === s.floor)?.name} · {Math.abs(r[2] - r[0]).toFixed(2)} × {Math.abs(r[3] - r[1]).toFixed(2)} ม.
            </p>
            {canEdit && swatchRow(FLOOR_SWATCHES, variant.colors[s.id] ?? s.color ?? variant.floorColor, (hex) => paintOne(s.id, hex), 'สีพื้นนี้')}
            <div className="d3-toolbar">{delBtn('slab', s.id, name)}</div>
          </>
        ),
      }
    }
    if (sel.kind === 'column') {
      const c = plan.columns[Number(sel.id)]
      return c ? { title: 'เสา', body: <><p className="text-xs text-gray-500">เสา {(c.size * 100).toFixed(0)} ซม. · โครงสร้าง ทุบไม่ได้ (ลบได้ถ้าวาดผิด)</p><div className="d3-toolbar">{delBtn('column', sel.id, 'เสา')}</div></> } : null
    }
    if (sel.kind === 'stair') {
      const s = plan.stairs?.find((x) => x.id === sel.id)
      return s ? { title: s.name ?? 'บันได', body: <><p className="text-xs text-gray-500">{s.steps} ขั้น · สูงขึ้น {(s.to - s.from).toFixed(2)} ม. · แก้ทิศ/ขั้นได้ที่แท็บแปลน</p><div className="d3-toolbar">{delBtn('stair', s.id, s.name ?? 'บันได')}</div></> } : null
    }
    if (sel.kind === 'part') {
      const p = plan.parts?.find((x) => x.id === sel.id)
      if (!p) return null
      const off = removedSet.has(p.id)
      return {
        title: p.name ?? PART_LABEL[p.kind],
        body: (
          <>
            <p className="text-xs text-gray-500">{PART_LABEL[p.kind]}{off ? ' · เอาออกแล้ว' : ''}</p>
            {canEdit && (
              <div className="d3-toolbar">
                {p.kind !== 'ghostbox' && ico(off ? Eye : EyeOff, off ? 'ใส่คืน' : 'ซ่อนในตัวเลือกนี้ (เทียบก่อน/หลังได้)', () => toggleRemoved(p.id), { on: off })}
                {delBtn('part', p.id, p.name ?? PART_LABEL[p.kind])}
              </div>
            )}
          </>
        ),
      }
    }
    if (sel.kind === 'roof') {
      const r = plan.roofs?.find((x) => x.id === sel.id)
      if (!r) return null
      return {
        title: r.name ?? 'หลังคา',
        body: (
          <>
            <p className="text-xs text-gray-500">ดูข้างในได้จากปุ่มชั้นด้านบน (หลังคาจะซ่อน)</p>
            {canEdit && swatchRow(FLOOR_SWATCHES.concat(WALL_SWATCHES.slice(-2)), variant.colors[r.id] ?? r.color, (hex) => paintOne(r.id, hex), 'สีหลังคา')}
            <div className="d3-toolbar">{delBtn('roof', r.id, r.name ?? 'หลังคา')}</div>
          </>
        ),
      }
    }
    const p = pieces.find((x) => x.id === sel.id)
    if (!p) return null
    return {
      title: p.look.name,
      body: (
        <>
          <p className="text-xs text-gray-500">
            {p.look.price != null ? thb(p.look.price) : 'ยังไม่มีราคา'}
            {p.removed ? ' · เอาออกแล้ว' : canEdit ? ' · ลากชิ้นนี้ในภาพเพื่อย้าย' : ''}
          </p>
          {canEdit && (
            <div className="d3-toolbar">
              {ico(RotateCcw, 'หมุน 90°', () => patchPiece(p.id, { rotation: (p.rotation + 90) % 360 }))}
              {ico(RotateCw, 'หมุน 15°', () => patchPiece(p.id, { rotation: (p.rotation + 345) % 360 }))}
              {ico(p.removed ? Eye : EyeOff, p.removed ? 'ใส่คืน' : 'ซ่อนในตัวเลือกนี้', () => patchPiece(p.id, { removed: !p.removed }), { on: !!p.removed })}
              <Button variant="danger" size="sm" icon={Trash2} onClick={() => dropPiece(p)} title="ลบออกจากแบบ" aria-label="ลบออกจากแบบ" />
            </div>
          )}
          {canEdit && !p.removed && swatchRow(FURNITURE_SWATCHES, p.color ?? p.look.color, (hex) => patchPiece(p.id, { color: hex === p.look.color ? null : hex }), 'สีของชิ้นนี้')}
        </>
      ),
    }
  })()

  const hint =
    view.kind === 'walk'
      ? 'ลากเพื่อหันมอง · แตะพื้นเพื่อเดินไปตรงนั้น'
      : demolish
        ? 'โหมดทุบ: แตะผนังเพื่อทุบหรือใส่คืน'
        : 'ลากเพื่อหมุน · ล้อเมาส์/สองนิ้วซูม · แตะของในภาพเพื่อดูคำสั่ง'

  return (
    <div className={onClose ? 'd3-stage d3-stage--app' : 'd3-stage'} ref={stage} data-full={full} style={onClose ? { zIndex: Z.stage } : undefined}>
      {empty ? (
        <div className="d3-canvas flex items-center justify-center p-6 text-center text-gray-500">ยังไม่มีแปลน — ไปที่แท็บแปลนเพื่อวาดหรือนำเข้า DXF</div>
      ) : (
        <ModelCanvas
          plan={plan}
          variant={variant}
          view={view}
          cut={cut}
          demolish={demolish}
          before={before}
          selected={selectedKey}
          onPick={onPick}
          walkStep={walkStep}
          pieces={pieces}
          movePieces={canEdit}
          selectedPiece={sel?.kind === 'piece' ? sel.id : null}
          onPickPiece={(id) => setSel(id ? { kind: 'piece', id } : null)}
          onMovePiece={(id, x, y) => patchPiece(id, { x, y })}
        />
      )}

      {/* top: views */}
      <div className="d3-float d3-float--top">
        <Segmented value={viewKey.startsWith('walk|') ? '' : viewKey} onChange={pickView} options={viewOptions} />
        <div className="d3-float__menu">
          <SelectMenu size="sm" value={viewKey.startsWith('walk|') ? viewKey : null} onChange={(v) => v && pickView(v)} options={walkOptions} placeholder="เดินดูในห้อง" ariaLabel="เดินดูในห้อง" />
        </div>
        {view.kind === 'floor' && ico(Scissors, cut ? 'ผนังเต็มความสูง' : 'ตัดผนังครึ่ง (ดูแบบแปลน)', () => setCut((c) => !c), { on: cut })}
      </div>

      {/* top right: edit state + full screen */}
      <div className="d3-float d3-float--right">
        {canEdit && (
          <>
            <span className="d3-float__status">{saved === 'saved' ? 'บันทึกแล้ว' : saved === 'saving' ? 'กำลังบันทึก…' : 'ยังไม่บันทึก'}</span>
            <Button variant="secondary" size="sm" icon={Undo2} onClick={undo} disabled={!history.length} aria-label="ย้อนกลับ" />
          </>
        )}
        {ico(full ? Minimize2 : Maximize2, full ? 'ออกจากเต็มจอ' : 'เต็มจอ (ซ่อนแถบเบราว์เซอร์)', toggleFull)}
        {onClose && ico(X, 'ปิด 3D', () => (document.fullscreenElement ? document.exitFullscreen().catch(() => {}) : null, onClose()))}
      </div>

      {/* bottom left: the card for what is selected */}
      {card && (
        <div className="d3-float d3-float--card d3-actcard">
          <div className="d3-actcard__head">
            <b>{card.title}</b>
            {ico(X, 'ปิด', () => setSel(null), { ghost: true })}
          </div>
          {card.body}
        </div>
      )}

      {/* bottom: actions + summary */}
      <div className="d3-float d3-float--bottom">
        <div className="d3-toolbar">
          {view.kind === 'walk' && (
            <>
              {ico(ArrowUp, 'เดินหน้า', () => setWalkStep((s) => ({ n: s.n + 1, dir: 1 })))}
              {ico(ArrowDown, 'ถอย', () => setWalkStep((s) => ({ n: s.n + 1, dir: -1 })))}
            </>
          )}
          {canEdit && (
            <>
              <Button size="sm" icon={Plus} onClick={openPicker} title="เพิ่มเฟอร์นิเจอร์" aria-label="เพิ่มเฟอร์นิเจอร์" />
              {ico(Hammer, demolish ? 'กำลังทุบ — แตะผนังเพื่อทุบ (กดอีกครั้งเพื่อเลิก)' : 'โหมดทุบ', () => (setDemolish((d) => !d), setSel(null)), { on: demolish })}
              {ico(Paintbrush, 'สีทั้งหลัง', () => setSel({ kind: 'paintAll', id: '' }))}
            </>
          )}
          {variant.removed.length > 0 && (
            ico(before ? EyeOff : Eye, before ? 'ดูหลังทุบ' : 'ดูก่อนทุบ', () => setBefore((b) => !b), { on: before })
          )}
          {canEdit && demolish && variant.removed.length > 0 && (
            ico(RotateCcw, 'ใส่คืนทั้งหมด', () => change({ ...variant, removed: [] }))
          )}
        </div>
        <div className="d3-toolbar">
          {removedWalls.length > 0 && <span className="d3-sum">ทุบ {removedWalls.length} ชิ้น กว้างรวม {removedWidth.toFixed(2)} ม.</span>}
          {placements.length > 0 && (
            <span className="d3-chipcard">
              <Sofa size={14} />
              {shown.length} ชิ้น · {thb(furnitureTotal)}
            </span>
          )}
        </div>
      </div>
      <p className="d3-float d3-float--hint">{hint}</p>

      {picker && (
        <Modal
          open
          onClose={() => setPicker(null)}
          maxWidth={760}
          title="เพิ่มเฟอร์นิเจอร์"
          description="แตะชิ้นที่ต้องการ จะวางกลางห้องใหญ่ของชั้นที่กำลังดู แล้วลากไปวางที่ที่ต้องการ"
          footer={canCreate ? <Button variant="secondary" icon={Plus} onClick={() => setAdding(true)}>ของใหม่ที่ไม่มีในคลัง</Button> : undefined}
        >
          <div className="aoo-stack-sm">
            <Input value={pickerQ} onChange={(e) => setPickerQ(e.target.value)} placeholder="ค้นหาชื่อ ร้าน รหัส" prefix={<Search size={16} />} />
            <div className="d3-picker">
              {picker
                .filter((a) => !pickerQ.trim() || [a.name, a.vendor, a.code].some((x) => x?.toLowerCase().includes(pickerQ.trim().toLowerCase())))
                .map((a) => (
                  <AssetCard key={a.id} a={a} onOpen={() => place(a)} />
                ))}
            </div>
            {picker.length === 0 && <p className="text-sm text-gray-500">คลังยังว่าง — เพิ่มได้ที่หน้าคลังเฟอร์นิเจอร์</p>}
          </div>
        </Modal>
      )}
      {adding && <AssetModal open onClose={() => setAdding(false)} projectId={projectId} canSeeCost={canCreate} ownerId={userId} onSaved={(a) => place(a)} />}
      {dialog}
    </div>
  )
}
