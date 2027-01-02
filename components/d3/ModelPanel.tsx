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
  DoorClosed,
  DoorOpen,
  Eye,
  Fence,
  EyeOff,
  Maximize2,
  Minimize2,
  Plus,
  RotateCcw,
  RotateCw,
  Save,
  Scissors,
  Search,
  Sofa,
  Trash2,
  Undo2,
  X,
  ArrowLeftToLine,
  ArrowRightToLine,
  AlignHorizontalSpaceAround,
  Map as MapIcon,
  TriangleAlert,
  LayoutGrid,
  Hand,
  Rotate3d,
  Move3d,
  ArrowDownToLine,
} from 'lucide-react'
import { Button, Input, SelectMenu, Stepper, useConfirm } from '@/components/aoo'
import { Z } from '@/components/aoo/z-layers'
import { Segmented } from '@/components/shared'
import { FloorStack } from '@/components/d3/FloorStack'
import { IconTip } from '@/components/d3/IconTip'
import { overHeightWalls } from '@/lib/d3/booth'
import { useToast } from '@/hooks/useToast'
import { FLOOR_SWATCHES, FURNITURE_SWATCHES, WALL_SWATCHES, type Swatch } from '@/lib/d3/palette'
import { wallWidth, type PlanData, type PlanWall, type VariantData } from '@/lib/d3/types'
import { KIND_LABEL, centreLength, endTrims, groupOf, replaceRun, resizeRunAt, runOf, runPoint, setOpeningWidth, type Anchor, type Run } from '@/lib/d3/planEdit'
import { saveVariant } from '@/lib/services/d3Service'
import type { PickKind, ScenePiece, ViewMode } from '@/components/d3/ModelCanvas'
import { AssetCard } from '@/components/d3/AssetCard'
import AssetModal from '@/components/d3/AssetModal'
import {
  ASSET_CATEGORIES,
  ASSET_GROUPS,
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
type Sel = { kind: PickKind | 'piece' | 'pieces' | 'paintAll'; id: string } | null

const PART_LABEL: Record<string, string> = { box: 'ของติดตั้ง', bars: 'ราว / ลูกกรง', balusters: 'ราวระเบียง', plant: 'ต้นไม้', ghostbox: 'ส่วนที่ยังไม่มีแปลน' }

export default function ModelPanel({
  projectId,
  plan,
  planDirty = false,
  onPlanChange,
  onSavePlan,
  onDiscardPlan,
  onDirtyChange,
  initialVariant,
  variantId: initialVariantId,
  canEdit,
  userId,
  canCreate = false,
  onClose,
}: {
  projectId: string
  plan: PlanData
  /** plan edits (delete, raise) go to the page's draft; nothing saves until บันทึก (owner 2 Jan 2027) */
  planDirty?: boolean
  onPlanChange?: (plan: PlanData) => void
  onSavePlan?: () => Promise<boolean>
  onDiscardPlan?: () => void
  onDirtyChange?: (dirty: boolean) => void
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
  const [hideOuter, setHideOuter] = useState(false)
  // doors / windows opened or closed by a tap — view only, never saved (doors start open, windows closed)
  const [flipped, setFlipped] = useState<Set<string>>(new Set())
  const flip = (id: string) => setFlipped((f) => { const n = new Set(f); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const [before, setBefore] = useState(false)
  const [sel, setSel] = useState<Sel>(null)
  const [paintTarget, setPaintTarget] = useState<'wall' | 'floor'>('wall')
  // the 3D can open on a plan draft made in the plan tab: undoing to the start must keep that draft
  const openedDirty = useRef(planDirty)
  const [history, setHistory] = useState<{ variant: VariantData; plan: PlanData; placements: D3Placement[] }[]>([])
  const [variantDirty, setVariantDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  // furniture changes waiting for บันทึก: new (temp ids), changed, deleted
  const pending = useRef({ added: new Set<string>(), changed: new Set<string>(), dropped: new Set<string>() })
  const [furnitureDirty, setFurnitureDirty] = useState(false)
  const [walkStep, setWalkStep] = useState<{ n: number; dir: 1 | -1 }>({ n: 0, dir: 1 })
  const [full, setFull] = useState(false)
  const planBusy = saving
  const stage = useRef<HTMLDivElement>(null)
  const { confirm, dialog } = useConfirm()

  // ── furniture placed in this option ────────────────────────────────────────
  const [placements, setPlacements] = useState<D3Placement[]>([])
  const [assets, setAssets] = useState<Record<string, D3Asset>>({})
  const [glbUrls, setGlbUrls] = useState<Record<string, string>>({})
  const [picker, setPicker] = useState<D3Asset[] | null>(null)
  const [pickerQ, setPickerQ] = useState('')
  // left drawer: library (categories on top) + colours — open / close (owner 3 Jan 2027, like Vex 3D Builder)
  const [drawer, setDrawer] = useState(false)
  // drag = turn (หมุน) or slide (มือ) the view
  const [dragMode, setDragMode] = useState<'orbit' | 'pan'>('orbit')
  // hold Space = hand (pan) while held (owner 3 Jan 2027)
  const [spaceHeld, setSpaceHeld] = useState(false)
  // Move / rotate on 3 axes for the selected piece (like Vex 3D Builder)
  const [gizmo, setGizmo] = useState<'move' | 'rotate' | null>(null)
  const [drawerTab, setDrawerTab] = useState<'items' | 'paint'>('items')
  const [pickerCat, setPickerCat] = useState<string | null>(null)
  // several pieces picked with Shift / ⌘ (owner 3 Jan 2027)
  const [multi, setMulti] = useState<string[]>([])
  useEffect(() => {
    const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))
    const down = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || typing(e.target)) return
      e.preventDefault()
      // a clicked button keeps focus and Space would press it again
      if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur()
      if (!e.repeat) setSpaceHeld(true)
    }
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpaceHeld(false)
    }
    const blur = () => setSpaceHeld(false)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
    }
  }, [])
  // booth projects open the picker on booth items (shelves, counters, signs …) — spec §6
  const [pickerGroup, setPickerGroup] = useState<string>(plan.booth ? 'booth' : 'all')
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

  const walkOptions = [
    ...floors.map((f) => ({ value: `walk|${f.level}`, label: `เดินดู ${f.name}` })),
    ...(plan.labels ?? []).map((l) => ({ value: `walk|${l.floor}|${l.x}|${l.y}`, label: l.text, hint: floors.find((f) => f.level === l.floor)?.name })),
  ]
  const pickView = (v: string) => {
    setViewKey(v)
    setSel(null)
  }

  // ── changes wait for บันทึก ─────────────────────────────────────────────────
  const snapshot = () => setHistory((h) => [...h.slice(-200), { variant, plan, placements }])
  const change = (next: VariantData) => {
    snapshot()
    setVariant(next)
    setVariantDirty(true)
  }
  const undo = () => {
    const prev = history[history.length - 1]
    if (!prev) return
    setHistory((h) => h.slice(0, -1))
    setVariant(prev.variant)
    setVariantDirty(true)
    if (prev.plan !== plan) onPlanChange?.(prev.plan)
    if (prev.placements !== placements) {
      // put back what the furniture looked like; ids that came back are no longer deleted
      const ids = new Set(prev.placements.map((p) => p.id))
      for (const id of pending.current.dropped) if (ids.has(id)) pending.current.dropped.delete(id)
      for (const id of pending.current.added) if (!ids.has(id)) pending.current.added.delete(id)
      for (const p of placements) if (!ids.has(p.id) && !p.id.startsWith('tmp-')) pending.current.dropped.add(p.id)
      prev.placements.forEach((p) => !p.id.startsWith('tmp-') && pending.current.changed.add(p.id))
      setPlacements(prev.placements)
      setFurnitureDirty(true)
    }
    // undone back to what was last saved → nothing left to save
    if (history.length === 1) {
      setVariantDirty(false)
      setFurnitureDirty(false)
      pending.current = { added: new Set(), changed: new Set(), dropped: new Set() }
      if (planDirty && !openedDirty.current) onDiscardPlan?.()
    }
  }
  const dirty = variantDirty || furnitureDirty || planDirty
  useEffect(() => onDirtyChange?.(dirty), [dirty]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const saveAll = async () => {
    if (!dirty || saving) return
    setSaving(true)
    try {
      if (planDirty && onSavePlan && !(await onSavePlan())) return
      let vid = variantId
      if (variantDirty || !vid) {
        vid = await saveVariant(projectId, variantId, variant, userId)
        setVariantId(vid)
        setVariantDirty(false)
      }
      const pd = pending.current
      const swap = new Map<string, string>()
      for (const p of placements) {
        if (pd.added.has(p.id)) {
          const row = await addPlacement({ projectId, variantId: vid, assetId: p.assetId, floor: p.floor, x: p.x, y: p.y, rotation: p.rotation }, userId)
          const tilt = p.rotX || p.rotZ || p.lift ? { rotX: p.rotX ?? 0, rotZ: p.rotZ ?? 0, lift: p.lift ?? 0 } : {}
          if (p.color || p.removed || Object.keys(tilt).length) await updatePlacement(row.id, { color: p.color, removed: p.removed, ...tilt })
          swap.set(p.id, row.id)
        } else if (pd.changed.has(p.id)) {
          await updatePlacement(p.id, { x: p.x, y: p.y, rotation: p.rotation, color: p.color, removed: p.removed, rotX: p.rotX, rotZ: p.rotZ, lift: p.lift })
        }
      }
      for (const id of pd.dropped) await deletePlacement(id)
      if (swap.size) {
        setPlacements((list) => list.map((p) => (swap.has(p.id) ? { ...p, id: swap.get(p.id)!, variantId: vid! } : p)))
        setSel((s) => (s?.kind === 'piece' && swap.has(s.id) ? { kind: 'piece', id: swap.get(s.id)! } : s))
      }
      pending.current = { added: new Set(), changed: new Set(), dropped: new Set() }
      setFurnitureDirty(false)
      setHistory([])
      openedDirty.current = false
      showToast('บันทึกแล้ว', 'success')
    } catch (e) {
      showToast((e as Error).message, 'error')
    } finally {
      setSaving(false)
    }
  }
  const close = async () => {
    if (dirty) {
      const ok = await confirm({ title: 'ปิดโดยไม่บันทึก?', description: 'สิ่งที่แก้ใน 3D รอบนี้ (ทุบ ลบ สี เฟอร์นิเจอร์) จะหายทั้งหมด · ถ้าจะเก็บไว้ กดยกเลิกแล้วกดปุ่มบันทึกก่อน', confirmLabel: 'ปิด ไม่บันทึก', tone: 'danger' })
      if (!ok) return
      if (planDirty) onDiscardPlan?.()
      onDirtyChange?.(false)
    }
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    onClose?.()
  }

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
    // one way to act (owner 2 Jan 2027: no demolish mode): tap → the card; a door or window also opens / closes
    const w = kind === 'wall' ? byId.get(id) : null
    if (w && (w.type === 'door' || w.type === 'window') && !removedSet.has(id)) flip(id)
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
  // booth: anything taller than the event allows (spec §6)
  const overHeight = plan.booth
    ? overHeightWalls(plan).filter((x) => !variant.removed.includes(x.id)).length + shown.filter((p) => (p.look.heightCm ?? 0) / 100 > plan.booth!.h + 0.001).length
    : 0

  const patchPiece = (id: string, patch: Partial<Pick<D3Placement, 'x' | 'y' | 'rotation' | 'color' | 'removed' | 'rotX' | 'rotZ' | 'lift'>>) => {
    snapshot()
    setPlacements((list) => list.map((p) => (p.id === id ? { ...p, ...patch } : p)))
    if (!id.startsWith('tmp-')) pending.current.changed.add(id)
    setFurnitureDirty(true)
  }

  const floorNow = view.kind === 'floor' || view.kind === 'walk' ? view.level : (floors[0]?.level ?? 1)

  const openPicker = async () => {
    setDrawer(true)
    setDrawerTab('items')
    if (picker?.length) return
    setPicker([])
    try {
      setPicker(await listAssets(projectId))
    } catch (e) {
      showToast((e as Error).message, 'error')
      setPicker(null)
    }
  }

  const place = (a: D3Asset) => {
    // middle of the biggest room on the floor in view (walk: where you stand)
    const slabs = plan.slabs.filter((s) => s.floor === floorNow)
    const area = (r: number[]) => Math.abs((r[2] - r[0]) * (r[3] - r[1]))
    const big = [...slabs].sort((x, y) => area(y.rect) - area(x.rect))[0]
    const at = view.kind === 'walk' && view.at ? view.at : big ? [(big.rect[0] + big.rect[2]) / 2, (big.rect[1] + big.rect[3]) / 2] : [0, 0]
    // kept on screen only until บันทึก (a temp id; the row is written on save)
    const p: D3Placement = { id: `tmp-${Math.random().toString(36).slice(2, 9)}`, projectId, variantId: variantId ?? '', assetId: a.id, floor: floorNow, x: at[0], y: at[1], rotation: 0, color: null, removed: false }
    snapshot()
    known([a])
    pending.current.added.add(p.id)
    setFurnitureDirty(true)
    setPlacements((list) => [...list, p])
    setSel({ kind: 'piece', id: p.id })
    setMulti([])
    showToast(`วาง ${a.name} แล้ว — ลากเพื่อย้าย แล้วกดบันทึก`, 'success')
  }

  const dropPiece = async (p: Piece) => {
    snapshot()
    if (p.id.startsWith('tmp-')) pending.current.added.delete(p.id)
    else pending.current.dropped.add(p.id)
    pending.current.changed.delete(p.id)
    setFurnitureDirty(true)
    setPlacements((list) => list.filter((x) => x.id !== p.id))
    setSel(null)
  }

  /** one undo step for a change to several pieces */
  const patchPieces = (ids: string[], patch: (p: D3Placement) => Partial<D3Placement>) => {
    snapshot()
    const set = new Set(ids)
    setPlacements((list) => list.map((p) => (set.has(p.id) ? { ...p, ...patch(p) } : p)))
    ids.forEach((id) => !id.startsWith('tmp-') && pending.current.changed.add(id))
    setFurnitureDirty(true)
  }
  const dropPieces = async (ids: string[]) => {
    snapshot()
    for (const id of ids) {
      if (id.startsWith('tmp-')) pending.current.added.delete(id)
      else pending.current.dropped.add(id)
      pending.current.changed.delete(id)
    }
    setFurnitureDirty(true)
    const set = new Set(ids)
    setPlacements((list) => list.filter((x) => !set.has(x.id)))
    setSel(null)
    setMulti([])
  }
  /** tap a piece; with Shift / ⌘ it joins (or leaves) the selection */
  const pickPiece = (id: string | null, add = false) => {
    if (!id) return (setSel(null), setMulti([]))
    if (!add) return (setSel({ kind: 'piece', id }), setMulti([]))
    const cur = multi.length ? multi : sel?.kind === 'piece' ? [sel.id] : []
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]
    if (next.length === 0) return (setSel(null), setMulti([]))
    if (next.length === 1) return (setSel({ kind: 'piece', id: next[0] }), setMulti([]))
    setSel({ kind: 'pieces', id: '' })
    setMulti(next)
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
    if (!onPlanChange) return false
    snapshot()
    onPlanChange(next)
    return true
  }

  /** delete a thing from the plan itself (not just hidden in this option) — owner 2 Jan 2027 */
  const deleteFromPlan = async (kind: 'wall' | 'part' | 'stair' | 'roof' | 'column' | 'slab', id: string, name: string) => {
    // no question: nothing is saved until บันทึก and ย้อนกลับ brings it back (owner 3 Jan 2027)
    void name
    const next: PlanData =
      kind === 'wall' ? { ...plan, walls: plan.walls.filter((w) => w.id !== id) }
      : kind === 'part' ? { ...plan, parts: (plan.parts ?? []).filter((x) => x.id !== id) }
      : kind === 'stair' ? { ...plan, stairs: (plan.stairs ?? []).filter((x) => x.id !== id) }
      : kind === 'roof' ? { ...plan, roofs: (plan.roofs ?? []).filter((x) => x.id !== id) }
      : kind === 'column' ? { ...plan, columns: plan.columns.filter((_, i) => String(i) !== id) }
      : { ...plan, slabs: plan.slabs.filter((x) => x.id !== id), labels: (plan.labels ?? []).filter((l) => l.slab !== id) }
    if (await saveNextPlan(next)) setSel(null)
  }
  // keyboard: Delete/Backspace deletes what is selected · Cmd/Ctrl+Z undo · Cmd/Ctrl+S save
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, [contenteditable], [role="dialog"]')) return
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        void saveAll()
        return
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        undo()
        return
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && sel && canEdit) {
        e.preventDefault()
        void deleteSelected()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  const deleteSelected = async () => {
    if (!sel || sel.kind === 'paintAll') return
    if (sel.kind === 'pieces') return dropPieces(multi)
    if (sel.kind === 'piece') {
      const p = pieces.find((x) => x.id === sel.id)
      return p ? dropPiece(p) : undefined
    }
    if (sel.kind === 'wall') {
      const w = byId.get(sel.id)
      if (!w) return
      if (w.locked) return showToast(`${w.name || KIND_LABEL[w.type]} ล็อกไว้ — ปลดล็อกในแท็บแปลนก่อน`, 'error')
      return deleteFromPlan('wall', w.id, w.name || KIND_LABEL[w.type])
    }
    const name =
      sel.kind === 'part' ? (plan.parts?.find((x) => x.id === sel.id)?.name ?? 'ชิ้นนี้')
      : sel.kind === 'stair' ? 'บันได' : sel.kind === 'roof' ? 'หลังคา' : sel.kind === 'column' ? 'เสา' : 'พื้นนี้'
    return deleteFromPlan(sel.kind, sel.id, name)
  }
  const delBtn = (kind: Parameters<typeof deleteFromPlan>[0], id: string, name: string) =>
    canEdit && onPlanChange ? (
      <IconTip danger icon={Trash2} label="ลบออกจากแบบ" onClick={() => deleteFromPlan(kind, id, name)} disabled={planBusy} />
    ) : null

  // ── size: − / + buttons, one undo step per press, stop at the wall (owner 3 Jan 2027) ──
  // width changes keep the left edge, the centre or the right edge — left/right as seen on screen (owner 3 Jan 2027)
  const [side, setSide] = useState<'left' | 'mid' | 'right'>('mid')
  const screenX = useRef<((x: number, y: number, level: number) => number) | null>(null)
  const runAnchor = (run: Run, a0: number, a1: number): Anchor => {
    if (side === 'mid') return 'mid'
    const sx = screenX.current
    const p0 = runPoint(run, a0)
    const p1 = runPoint(run, a1)
    const startIsLeft = !sx || sx(p0[0], p0[1], run.floor) <= sx(p1[0], p1[1], run.floor)
    return (side === 'left') === startIsLeft ? 'from' : 'to'
  }
  const heightPlan = (base: PlanData, w: PlanWall, v: number): PlanData => {
    const ids = new Set(w.group ? base.walls.filter((x) => x.group === w.group).map((x) => x.id) : [w.id])
    return { ...base, walls: base.walls.map((x) => (ids.has(x.id) ? { ...x, height: Math.round(v * 100) / 100 } : x)) }
  }
  /** opening: its own width (the wall beside it gives way) · plain wall: the whole line's length */
  const widthInfo = (base: PlanData, w: PlanWall) => {
    const run = runOf(base, groupOf(w))
    if (!run) return null
    if (w.type !== 'wall') {
      const i = run.segs.findIndex((x) => x.ids.includes(w.id))
      const seg = run.segs[i]
      if (!seg) return null
      const mid = (seg.from + seg.to) / 2
      const prev = run.segs[i - 1]
      const next = run.segs[i + 1]
      const lo = prev?.type === 'wall' ? prev.from + 0.05 : seg.from
      const hi = next?.type === 'wall' ? next.to - 0.05 : seg.to
      const an = runAnchor(run, seg.from, seg.to)
      const room = an === 'from' ? hi - seg.from : an === 'to' ? seg.to - lo : 2 * Math.min(mid - lo, hi - mid)
      return { label: `กว้าง${KIND_LABEL[w.type]}`, value: seg.to - seg.from, min: 0.3, max: Math.max(seg.to - seg.from, room) }
    }
    const len = centreLength(base, run)
    return { label: 'ยาวทั้งเส้น', value: len, min: 0.3, max: Math.max(len * 2, len + 5) }
  }
  const widthPlan = (base: PlanData, w: PlanWall, v: number): PlanData | null => {
    const g = groupOf(w)
    const run = runOf(base, g)
    if (!run) return null
    let next: Run | null
    if (w.type !== 'wall') {
      const i = run.segs.findIndex((x) => x.ids.includes(w.id))
      const seg = run.segs[i]
      next = seg ? setOpeningWidth(run, i, v, runAnchor(run, seg.from, seg.to)) : null
    } else {
      const [ta, tb] = endTrims(base, run)
      next = resizeRunAt(run, v + ta + tb, runAnchor(run, run.segs[0].from, run.segs[run.segs.length - 1].to))
    }
    return next ? replaceRun(base, g, next) : null
  }
  /** one − / + press = one undo step */
  const stepPlan = (build: (base: PlanData) => PlanData | null) => {
    if (!onPlanChange) return
    const next = build(plan)
    if (!next) return
    snapshot()
    onPlanChange(next)
  }
  const fmtM = (v: number) => `${v.toFixed(2)} ม.`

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
    <IconTip icon={icon} label={label} onClick={onClick} on={o.on} disabled={o.disabled} ghost={o.ghost} />
  )

  // ── the action card for what is selected ───────────────────────────────────
  const card = (() => {
    if (!sel) return null
    if (sel.kind === 'pieces') {
      const list = pieces.filter((x) => multi.includes(x.id))
      const allHidden = list.every((x) => x.removed)
      const total = list.reduce((t, x) => t + (x.look.price ?? 0), 0)
      return {
        title: `เลือก ${list.length} ชิ้น`,
        body: (
          <>
            <p className="text-xs text-gray-500">{list.map((x) => x.look.name).join(' · ')}{total ? ` · รวม ${thb(total)}` : ''}</p>
            {canEdit && (
              <div className="d3-toolbar">
                {ico(RotateCcw, 'หมุนทุกชิ้น 90°', () => patchPieces(multi, (x) => ({ rotation: (x.rotation + 90) % 360 })))}
                {ico(allHidden ? Eye : EyeOff, allHidden ? 'ใส่คืนทุกชิ้น' : 'ซ่อนทุกชิ้นในตัวเลือกนี้', () => patchPieces(multi, () => ({ removed: !allHidden })), { on: allHidden })}
                <IconTip danger icon={Trash2} label="ลบทุกชิ้นออกจากแบบ" onClick={() => dropPieces(multi)} />
              </div>
            )}
            {canEdit && !allHidden && swatchRow(FURNITURE_SWATCHES, '', (hex) => patchPieces(multi, () => ({ color: hex })), 'สีทุกชิ้นที่เลือก')}
            <p className="text-xs text-gray-500">กด Shift หรือ ⌘ ค้างแล้วแตะ เพื่อเลือกเพิ่มหรือเอาออก</p>
          </>
        ),
      }
    }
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
        size:
          canEdit && onPlanChange && !off
            ? (() => {
                const wi = widthInfo(plan, w)
                return (
                  <div className="aoo-stack-sm">
                    <Stepper label="สูง" value={w.height} min={0.3} max={6} format={fmtM} maxHint="สูงสุด 6 ม." minHint="ต่ำสุด 0.30 ม." onChange={(v) => stepPlan((b) => heightPlan(b, w, v))} />
                    {wi && (
                      <>
                        <Stepper label={wi.label} value={wi.value} min={wi.min} max={wi.max} format={fmtM} maxHint="ชนผนังแล้ว — เปลี่ยนด้านที่ยึด หรือย้ายช่องก่อน" minHint="แคบสุดแล้ว" onChange={(v) => stepPlan((b) => widthPlan(b, w, v))} />
                        <div className="d3-sizecard__anchor">
                          <span>ยึด</span>
                          {ico(ArrowLeftToLine, 'ยึดซ้าย (ขยาย/หดไปทางขวา)', () => setSide('left'), { on: side === 'left' })}
                          {ico(AlignHorizontalSpaceAround, 'ยึดกลาง (ขยาย/หดสองข้างเท่ากัน)', () => setSide('mid'), { on: side === 'mid' })}
                          {ico(ArrowRightToLine, 'ยึดขวา (ขยาย/หดไปทางซ้าย)', () => setSide('right'), { on: side === 'right' })}
                        </div>
                      </>
                    )}
                  </div>
                )
              })()
            : null,
        body: (
          <>
            <p className="text-xs text-gray-500">
              {KIND_LABEL[w.type]} · {fl} · กว้าง {wallWidth(w).toFixed(2)} ม. · สูง {w.height.toFixed(2)} ม.{w.estimate ? ' · ขนาดประมาณ' : ''}
            </p>
            {w.locked && <p className="text-sm text-gray-700">{w.lockReason || 'ล็อกไว้ ทุบไม่ได้'}</p>}
            {canEdit && (
              <div className="d3-toolbar">
                {(w.type === 'door' || w.type === 'window') && !off && ico((w.type === 'door') !== flipped.has(w.id) ? DoorClosed : DoorOpen, (w.type === 'door') !== flipped.has(w.id) ? 'ปิด' : 'เปิด', () => flip(w.id))}
                {off && ico(RotateCcw, 'ใส่คืน', () => toggleRemoved(w.id), { on: true })}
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
          <p className="d3-dims">
            กว้าง <b>{p.look.widthCm ?? '–'}</b> × ลึก <b>{p.look.depthCm ?? '–'}</b> × สูง <b>{p.look.heightCm ?? '–'}</b> ซม.
          </p>
          {(p.lift || p.rotX || p.rotZ) ? (
            <p className="d3-dims">
              ยกสูง <b>{Math.round((p.lift ?? 0) * 100)}</b> ซม. · เอียง <b>{Math.round(p.rotX ?? 0)}°</b> / <b>{Math.round(p.rotZ ?? 0)}°</b>
            </p>
          ) : null}
          <p className="text-xs text-gray-500">
            {p.look.price != null ? thb(p.look.price) : 'ยังไม่มีราคา'}
            {p.removed ? ' · ซ่อนอยู่' : canEdit ? ' · ลากชิ้นนี้ในภาพเพื่อย้าย · Shift/⌘ แตะชิ้นอื่นเพื่อเลือกหลายชิ้น' : ''}
          </p>
          {canEdit && (
            <div className="d3-toolbar">
              {!p.removed && ico(Move3d, 'ย้าย 3 แกน — ลากลูกศรในภาพ (ขึ้นลงได้)', () => setGizmo((g) => (g === 'move' ? null : 'move')), { on: gizmo === 'move' })}
              {!p.removed && ico(Rotate3d, 'หมุน 3 แกน — ลากวงในภาพ', () => setGizmo((g) => (g === 'rotate' ? null : 'rotate')), { on: gizmo === 'rotate' })}
              {ico(RotateCcw, 'หมุน 90°', () => patchPiece(p.id, { rotation: (p.rotation + 90) % 360 }))}
              {ico(RotateCw, 'หมุน 15°', () => patchPiece(p.id, { rotation: (p.rotation + 345) % 360 }))}
              {(p.lift || p.rotX || p.rotZ) ? ico(ArrowDownToLine, 'วางบนพื้น ตั้งตรง', () => patchPiece(p.id, { lift: 0, rotX: 0, rotZ: 0 })) : null}
              {ico(p.removed ? Eye : EyeOff, p.removed ? 'ใส่คืน' : 'ซ่อนในตัวเลือกนี้', () => patchPiece(p.id, { removed: !p.removed }), { on: !!p.removed })}
              <IconTip danger icon={Trash2} label="ลบออกจากแบบ" onClick={() => dropPiece(p)} />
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
      : `${dragMode === 'pan' || spaceHeld ? 'ลากเพื่อเลื่อนภาพ' : 'ลากเพื่อหมุน · Space ค้าง+ลาก = เลื่อน'} · ล้อเมาส์/สองนิ้วซูม · แตะของเพื่อดูคำสั่ง · แตะประตู/หน้าต่างเพื่อเปิดปิด`

  return (
    <div className={onClose ? 'd3-stage d3-stage--app' : 'd3-stage'} ref={stage} data-full={full} data-drawer={drawer || undefined} style={onClose ? { zIndex: Z.stage } : undefined}>
      {empty ? (
        <div className="d3-canvas flex items-center justify-center p-6 text-center text-gray-500">ยังไม่มีแปลน — ไปที่แท็บแปลนเพื่อวาดหรือนำเข้า DXF</div>
      ) : (
        <ModelCanvas
          screenX={screenX}
          dragMode={spaceHeld ? 'pan' : dragMode}
          plan={plan}
          variant={variant}
          view={view}
          cut={cut}
          demolish
          flipped={flipped}
          hideOuter={hideOuter && view.kind !== 'walk'}
          before={before}
          selected={selectedKey}
          onPick={onPick}
          walkStep={walkStep}
          pieces={pieces}
          movePieces={canEdit}
          selectedPiece={sel?.kind === 'piece' ? sel.id : null}
          selectedPieces={multi}
          onPickPiece={pickPiece}
          onMovePiece={(id, x, y) => patchPiece(id, { x, y })}
          gizmo={canEdit && sel?.kind === 'piece' && !multi.length ? gizmo : null}
          onTransformPiece={(id, t) => patchPiece(id, t)}
        />
      )}

      {/* top: views */}
      <FloorStack floors={floors} value={viewKey.startsWith('walk|') ? '' : viewKey} onChange={pickView} />
      <div className="d3-float d3-float--top">
        {canEdit && ico(LayoutGrid, drawer ? 'ปิดคลังของ' : 'คลังของและสี (วางเฟอร์นิเจอร์ ทาสี)', () => (drawer ? setDrawer(false) : openPicker()), { on: drawer })}
        {view.kind !== 'walk' && (
          <div className="d3-iconbar" role="group" aria-label="ลากเพื่อ">
            {ico(Rotate3d, 'หมุน — ลากเพื่อหมุนรอบตัวบ้าน', () => setDragMode('orbit'), { on: dragMode === 'orbit' && !spaceHeld })}
            {ico(Hand, 'มือ — ลากเพื่อเลื่อนภาพ (หรือกด Space ค้างแล้วลาก)', () => setDragMode('pan'), { on: dragMode === 'pan' || spaceHeld })}
          </div>
        )}
        {ico(MapIcon, 'มองจากบน', () => pickView(viewKey === 'top' ? 'all' : 'top'), { on: viewKey === 'top' })}
        <div className="d3-float__menu">
          <SelectMenu size="md" value={viewKey.startsWith('walk|') ? viewKey : null} onChange={(v) => v && pickView(v)} options={walkOptions} placeholder="เดินดูในห้อง" ariaLabel="เดินดูในห้อง" />
        </div>
        {view.kind !== 'walk' && ico(Fence, hideOuter ? 'โชว์ผนังรอบนอก' : 'ซ่อนผนังรอบนอก (ดูข้างใน)', () => setHideOuter((h) => !h), { on: hideOuter })}
        {view.kind === 'floor' && ico(Scissors, cut ? 'ผนังเต็มความสูง' : 'ตัดผนังครึ่ง (ดูแบบแปลน)', () => setCut((c) => !c), { on: cut })}
        {variant.removed.length > 0 && ico(before ? EyeOff : Eye, before ? 'ดูหลังทุบ' : 'ดูก่อนทุบ', () => setBefore((b) => !b), { on: before })}
        {canEdit && variant.removed.length > 0 && ico(RotateCcw, 'ใส่คืนทั้งหมดที่ลองทุบ', () => change({ ...variant, removed: [] }))}
      </div>

      {/* top right: edit state + full screen */}
      <div className="d3-float d3-float--right">
        {canEdit && (
          <>
            {ico(Undo2, 'ย้อนกลับ', undo, { disabled: !history.length })}
            <Button size="md" icon={Save} onClick={saveAll} loading={saving} disabled={!dirty} title={dirty ? 'บันทึก' : 'บันทึกแล้ว'} aria-label="บันทึก">
              {dirty ? 'บันทึก' : 'บันทึกแล้ว'}
            </Button>
          </>
        )}
        {ico(full ? Minimize2 : Maximize2, full ? 'ออกจากเต็มจอ' : 'เต็มจอ (ซ่อนแถบเบราว์เซอร์)', toggleFull)}
        {onClose && ico(X, 'ปิด 3D', close)}
      </div>

      {/* bottom left: the card for what is selected */}
      {card && (
        <div className="d3-float d3-float--card">
          {/* right edge column: the card, then the size panel under it (owner 3 Jan 2027) */}
          <div className="d3-actcard">
            <div className="d3-actcard__head">
              <b>{card.title}</b>
              {ico(X, 'ปิด', () => setSel(null), { ghost: true })}
            </div>
            {card.body}
          </div>
          {'size' in card && card.size && (
            <div className="d3-actcard d3-sizecard">
              <b className="d3-actcard__head">ขนาด</b>
              {card.size}
            </div>
          )}
        </div>
      )}

      {view.kind === 'walk' && (
        <div className="d3-float d3-float--tools">
          {ico(ArrowUp, 'เดินหน้า', () => setWalkStep((s) => ({ n: s.n + 1, dir: 1 })))}
          {ico(ArrowDown, 'ถอย', () => setWalkStep((s) => ({ n: s.n + 1, dir: -1 })))}
        </div>
      )}

      {/* bottom left: what the option adds up to */}
      <div className="d3-float d3-float--bottom">
        <div className="d3-toolbar">
          {overHeight > 0 && (
            <span className="d3-chipcard d3-chipcard--warn">
              <TriangleAlert size={14} />
              สูงเกิน {plan.booth!.h} ม. ที่งานกำหนด {overHeight} ชิ้น
            </span>
          )}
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

      {drawer && canEdit && (
        <aside className="d3-drawer" aria-label="คลังของและสี">
          <div className="d3-drawer__head">
            <Segmented value={drawerTab} onChange={(v) => setDrawerTab(v as 'items' | 'paint')} options={[{ value: 'items', label: 'ของ' }, { value: 'paint', label: 'สี' }]} />
            {ico(X, 'ปิด', () => setDrawer(false), { ghost: true })}
          </div>
          {drawerTab === 'paint' ? (
            <div className="aoo-stack-sm">
              <Segmented value={paintTarget} onChange={(v) => setPaintTarget(v as 'wall' | 'floor')} options={[{ value: 'wall', label: 'ผนังทั้งหลัง' }, { value: 'floor', label: 'พื้นทั้งหลัง' }]} />
              {swatchRow(paintTarget === 'wall' ? WALL_SWATCHES : FLOOR_SWATCHES, paintTarget === 'wall' ? variant.wallColor : variant.floorColor, paintAll, 'เลือกสีทั้งหลัง')}
              <p className="text-xs text-gray-500">ทาทีละชิ้น: แตะผนังหรือพื้นในภาพแล้วเลือกสีในการ์ด</p>
            </div>
          ) : (
            <>
              <Input value={pickerQ} onChange={(e) => setPickerQ(e.target.value)} placeholder="ค้นหาชื่อ ร้าน รหัส" prefix={<Search size={16} />} />
              <div className="aoo-chips">
                {[{ value: 'all', short: 'ทั้งหมด' }, ...ASSET_GROUPS].map((g) => (
                  <button key={g.value} type="button" className="aoo-chip" aria-pressed={pickerGroup === g.value} onClick={() => (setPickerGroup(g.value), setPickerCat(null))}>
                    {g.short}
                  </button>
                ))}
              </div>
              {pickerGroup !== 'all' && <div className="aoo-chips">
                {ASSET_CATEGORIES.filter((c) => pickerGroup === 'all' || c.group === pickerGroup).filter((c) => (picker ?? []).some((a) => a.category === c.value)).map((c) => (
                  <button key={c.value} type="button" className="aoo-chip" aria-pressed={pickerCat === c.value} onClick={() => setPickerCat(pickerCat === c.value ? null : c.value)}>
                    {c.label}
                  </button>
                ))}
              </div>}
              <div className="d3-drawer__list">
                {(picker ?? [])
                  .filter((a) => pickerGroup === 'all' || ASSET_CATEGORIES.find((c) => c.value === a.category)?.group === pickerGroup)
                  .filter((a) => !pickerCat || a.category === pickerCat)
                  .filter((a) => !pickerQ.trim() || [a.name, a.vendor, a.code].some((x) => x?.toLowerCase().includes(pickerQ.trim().toLowerCase())))
                  .map((a) => (
                    <AssetCard key={a.id} a={a} onOpen={() => place(a)} />
                  ))}
                {picker && picker.length === 0 && <p className="text-sm text-gray-500">คลังยังว่าง — เพิ่มได้ที่หน้าคลังเฟอร์นิเจอร์</p>}
              </div>
              {canCreate && <Button variant="secondary" icon={Plus} onClick={() => setAdding(true)}>ของใหม่ที่ไม่มีในคลัง</Button>}
            </>
          )}
        </aside>
      )}
      {adding && <AssetModal open onClose={() => setAdding(false)} projectId={projectId} canSeeCost={canCreate} ownerId={userId} onSaved={(a) => place(a)} />}
      {dialog}
    </div>
  )
}
