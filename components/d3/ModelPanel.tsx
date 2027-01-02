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
  Plus,
  RotateCcw,
  RotateCw,
  Save,
  Scissors,
  Search,
  Trash2,
  Undo2,
  X,
  ArrowLeftToLine,
  ArrowRightToLine,
  AlignHorizontalSpaceAround,
  TriangleAlert,
  LayoutGrid,
  Hand,
  Rotate3d,
  ArrowDownToLine,
  Redo2,
  ListChecks,
  Focus,
  Box,
  ZoomIn,
  ZoomOut,
  Move,
  FlipVertical2,
  FlipHorizontal2,
  ChevronsDown,
  ChevronsUp,
  Copy,
  ListPlus,
  Blend,
  PackageX,
  MoreHorizontal,
  ImagePlus,
  ArrowLeftRight,
} from 'lucide-react'
import { ActionMenu, Button, HelpTooltip, Input, Modal, Stepper, useConfirm, type ActionMenuItem } from '@/components/aoo'
import { Z } from '@/components/aoo/z-layers'
import { Segmented } from '@/components/shared'
import { FloorStack } from '@/components/d3/FloorStack'
import { IconTip } from '@/components/d3/IconTip'
import { POWER_KINDS, overHeightWalls, powerTotal } from '@/lib/d3/booth'
import { useToast } from '@/hooks/useToast'
import { FLOOR_SWATCHES, FURNITURE_SWATCHES, WALL_SWATCHES, type Swatch } from '@/lib/d3/palette'
import { wallWidth, type PlanData, type PlanGraphic, type PlanWall, type VariantData } from '@/lib/d3/types'
import { wallFrame } from '@/lib/d3/geom'
import { KIND_LABEL, centreLength, endTrims, groupOf, replaceRun, resizeRunAt, runOf, runPoint, setOpeningWidth, type Anchor, type Run } from '@/lib/d3/planEdit'
import { mediaUrls, saveVariant, uploadGraphic } from '@/lib/services/d3Service'
import type { CamCmd, PickKind, ScenePiece, StraightSide, ViewMode } from '@/components/d3/ModelCanvas'
import { BarTool, KeyCap, POWER_ICON, RailTool, StepBar } from '@/components/d3/BuilderKit'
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
  // builder chrome (aoo-techstack/ui/3D-BUILDER.md): redo, view-only hide / see-through, Q, T step bar, camera
  const [future, setFuture] = useState<{ variant: VariantData; plan: PlanData; placements: D3Placement[] }[]>([])
  const [hidden, setHidden] = useState<string[]>([])
  const [clear, setClear] = useState<string[]>([])
  const [many, setMany] = useState(false)
  const [turning, setTurning] = useState(false)
  const [stepMove, setStepMove] = useState(true)
  const [turnStep, setTurnStep] = useState(15)
  const [far, setFar] = useState(0.1)
  const [camCmd, setCamCmd] = useState<CamCmd | null>(null)
  const cam = (c: Omit<CamCmd, 'n'>) => setCamCmd((x) => ({ ...c, n: (x?.n ?? 0) + 1 }))
  const [zoomPct, setZoomPct] = useState(100)
  const [listOpen, setListOpen] = useState(false)
  // graphics (logos, backdrop artwork) on walls and pieces — spec §6 [2]; private bucket, signed urls
  const [graphicUrls, setGraphicUrls] = useState<Record<string, string>>({})
  const [uploading, setUploading] = useState(false)
  const graphicPick = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const need = (variant.graphics ?? []).map((g) => g.path).filter((p) => !graphicUrls[p])
    if (!need.length) return
    mediaUrls([...new Set(need)]).then((u) => setGraphicUrls((o) => ({ ...o, ...u }))).catch(() => {})
  }, [variant.graphics, graphicUrls])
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
  const snapshot = () => {
    setHistory((h) => [...h.slice(-200), { variant, plan, placements }])
    setFuture([])
  }
  const change = (next: VariantData) => {
    snapshot()
    setVariant(next)
    setVariantDirty(true)
  }
  /** put back a remembered state; the furniture waiting list follows what is on screen */
  const restore = (st: { variant: VariantData; plan: PlanData; placements: D3Placement[] }) => {
    setVariant(st.variant)
    setVariantDirty(true)
    if (st.plan !== plan) onPlanChange?.(st.plan)
    if (st.placements !== placements) {
      const ids = new Set(st.placements.map((p) => p.id))
      for (const id of pending.current.dropped) if (ids.has(id)) pending.current.dropped.delete(id)
      for (const id of pending.current.added) if (!ids.has(id)) pending.current.added.delete(id)
      for (const p of placements) if (!ids.has(p.id) && !p.id.startsWith('tmp-')) pending.current.dropped.add(p.id)
      st.placements.forEach((p) => (p.id.startsWith('tmp-') ? pending.current.added.add(p.id) : pending.current.changed.add(p.id)))
      setPlacements(st.placements)
      setFurnitureDirty(true)
    }
  }
  const undo = () => {
    const prev = history[history.length - 1]
    if (!prev) return
    setHistory((h) => h.slice(0, -1))
    setFuture((f) => [...f, { variant, plan, placements }])
    restore(prev)
    // undone back to what was last saved → nothing left to save
    if (history.length === 1) {
      setVariantDirty(false)
      setFurnitureDirty(false)
      pending.current = { added: new Set(), changed: new Set(), dropped: new Set() }
      if (planDirty && !openedDirty.current) onDiscardPlan?.()
    }
  }
  const redo = () => {
    const next = future[future.length - 1]
    if (!next) return
    setFuture((f) => f.slice(0, -1))
    setHistory((h) => [...h, { variant, plan, placements }])
    restore(next)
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
      setFuture([])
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
  const pickPiece = (id: string | null, addKey = false) => {
    const add = addKey || many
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
    if (sel.kind === 'graphic') {
      change({ ...variant, graphics: (variant.graphics ?? []).filter((g) => g.id !== sel.id) })
      return setSel(null)
    }
    const name =
      sel.kind === 'part' ? (plan.parts?.find((x) => x.id === sel.id)?.name ?? 'ชิ้นนี้')
      : sel.kind === 'stair' ? 'บันได' : sel.kind === 'roof' ? 'หลังคา' : sel.kind === 'column' ? 'เสา' : 'พื้นนี้'
    return deleteFromPlan(sel.kind, sel.id, name)
  }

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

  // ── graphics: add on the selected wall / piece, then size + place with − / + ──
  const startGraphic = () => graphicPick.current?.click()
  const addGraphic = async (file: File) => {
    if (!sel || (sel.kind !== 'wall' && sel.kind !== 'piece')) return
    setUploading(true)
    try {
      const { path, aspect } = await uploadGraphic(projectId, file)
      let g: PlanGraphic
      if (sel.kind === 'wall') {
        const w = byId.get(sel.id)
        if (!w) return
        const fr = wallFrame(w)
        // face the middle of the floor: local +z points to plan (sin a, −cos a)
        const mid = plan.slabs.length
          ? plan.slabs.reduce((a, x) => [a[0] + (x.rect[0] + x.rect[2]) / 2 / plan.slabs.length, a[1] + (x.rect[1] + x.rect[3]) / 2 / plan.slabs.length], [0, 0])
          : [0, 0]
        const out = Math.sin(fr.angle) * (mid[0] - fr.c[0]) - Math.cos(fr.angle) * (mid[1] - fr.c[1])
        const gw = Math.min(1.2, fr.len * 0.8, (w.height * 0.8) / aspect)
        g = { id: `g-${Date.now().toString(36)}`, path, aspect, on: 'wall', target: w.id, side: out >= 0 ? 1 : -1, w: round3(gw), u: 0, v: round3(Math.min(w.height * 0.6, w.height - (gw * aspect) / 2 - 0.05)) }
      } else {
        const p = pieces.find((x) => x.id === sel.id)
        if (!p) return
        const pw = (p.look.widthCm ?? 50) / 100
        const ph = (p.look.heightCm ?? 50) / 100
        const gw = Math.min(pw * 0.8, (ph * 0.8) / aspect)
        g = { id: `g-${Date.now().toString(36)}`, path, aspect, on: 'piece', target: p.id, side: 1, w: round3(gw), u: 0, v: round3(ph / 2) }
      }
      change({ ...variant, graphics: [...(variant.graphics ?? []), g] })
      setSel({ kind: 'graphic', id: g.id })
      setMulti([])
    } catch (e) {
      showToast((e as Error).message, 'error')
    } finally {
      setUploading(false)
    }
  }
  const selGraphic = sel?.kind === 'graphic' ? (variant.graphics ?? []).find((g) => g.id === sel.id) ?? null : null
  /** how big the face under a graphic is: width (m) and height (m) */
  const faceOf = (g: PlanGraphic) => {
    if (g.on === 'wall') {
      const w = byId.get(g.target)
      return w ? { name: w.name || KIND_LABEL[w.type], len: wallFrame(w).len, h: w.height } : null
    }
    const p = pieces.find((x) => x.id === g.target)
    return p ? { name: p.look.name, len: (p.look.widthCm ?? 50) / 100, h: (p.look.heightCm ?? 50) / 100 } : null
  }
  const patchGraphic = (id: string, patch: Partial<PlanGraphic>) =>
    change({ ...variant, graphics: (variant.graphics ?? []).map((g) => (g.id === id ? { ...g, ...patch } : g)) })

  // ── the action card for what is selected ───────────────────────────────────
  const card = (() => {
    if (!sel) return null
    if (sel.kind === 'graphic') {
      const g = selGraphic
      const face = g && faceOf(g)
      if (!g || !face) return null
      const gh = g.w * g.aspect
      return {
        title: 'กราฟิก / โลโก้',
        size: canEdit ? (
          <div className="aoo-stack-sm">
            <Stepper label="กว้าง" value={g.w} min={0.1} max={Math.max(0.1, Math.min(face.len, face.h / g.aspect))} format={fmtM} maxHint="เต็มผนังแล้ว" minHint="เล็กสุดแล้ว" onChange={(v) => patchGraphic(g.id, { w: round3(v), u: round3(Math.max(-(face.len - v) / 2, Math.min((face.len - v) / 2, g.u))) })} />
            <Stepper label="สูงจากพื้น (กลางรูป)" value={g.v} min={gh / 2} max={Math.max(gh / 2, face.h - gh / 2)} format={fmtM} maxHint="ชนขอบบนแล้ว" minHint="ชนพื้นแล้ว" onChange={(v) => patchGraphic(g.id, { v: round3(v) })} />
            <Stepper label="เลื่อนซ้าย-ขวา" value={g.u} min={-(face.len - g.w) / 2} max={(face.len - g.w) / 2} format={fmtM} maxHint="ชนขอบแล้ว" minHint="ชนขอบแล้ว" onChange={(v) => patchGraphic(g.id, { u: round3(v) })} />
          </div>
        ) : null,
        body: (
          <p className="text-xs text-gray-500">
            บน{g.on === 'wall' ? 'ผนัง' : ''} {face.name} · {g.w.toFixed(2)} × {gh.toFixed(2)} ม. · สั่งพิมพ์ขนาดนี้
          </p>
        ),
      }
    }
    if (sel.kind === 'pieces') {
      const list = pieces.filter((x) => multi.includes(x.id))
      const allHidden = list.every((x) => x.removed)
      const total = list.reduce((t, x) => t + (x.look.price ?? 0), 0)
      return {
        title: `เลือก ${list.length} ชิ้น`,
        body: (
          <>
            <p className="text-xs text-gray-500">{list.map((x) => x.look.name).join(' · ')}{total ? ` · รวม ${thb(total)}` : ''}</p>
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
          </>
        ),
      }
    }
    if (sel.kind === 'column') {
      const c = plan.columns[Number(sel.id)]
      return c ? { title: 'เสา', body: <><p className="text-xs text-gray-500">เสา {(c.size * 100).toFixed(0)} ซม. · โครงสร้าง ทุบไม่ได้ (ลบได้ถ้าวาดผิด)</p></> } : null
    }
    if (sel.kind === 'stair') {
      const s = plan.stairs?.find((x) => x.id === sel.id)
      return s ? { title: s.name ?? 'บันได', body: <><p className="text-xs text-gray-500">{s.steps} ขั้น · สูงขึ้น {(s.to - s.from).toFixed(2)} ม. · แก้ทิศ/ขั้นได้ที่แท็บแปลน</p></> } : null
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
            {p.removed ? ' · ไม่ใช้ในตัวเลือกนี้' : ''}
          </p>
          {canEdit && !p.removed && swatchRow(FURNITURE_SWATCHES, p.color ?? p.look.color, (hex) => patchPiece(p.id, { color: hex === p.look.color ? null : hex }), 'สีของชิ้นนี้')}
        </>
      ),
    }
  })()

  // ── actions on what is selected: one bar, bottom centre (3D-BUILDER.md) ──────
  const selIds = sel?.kind === 'pieces' ? multi : sel?.kind === 'piece' ? [sel.id] : []
  const selPieces = pieces.filter((p) => selIds.includes(p.id))
  const signed = (d: number) => Math.round((((d + 180) % 360 + 360) % 360 - 180) * 10) / 10
  const round3 = (n: number) => Math.round(n * 1000) / 1000
  const edit = (fn: (p: D3Placement) => Partial<D3Placement>) => selIds.length && canEdit && patchPieces(selIds, fn)
  const spin = (way: 1 | -1, deg: number) => edit((p) => ({ rotation: (((p.rotation + way * deg) % 360) + 360) % 360 }))
  const tip = (axis: 'x' | 'z') => edit((p) => (axis === 'x' ? { rotX: signed((p.rotX ?? 0) + 90) } : { rotZ: signed((p.rotZ ?? 0) + 90) }))
  const slide = (way: 1 | -1) => edit((p) => ({ lift: Math.max(0, round3((p.lift ?? 0) + way * far)) }))
  const stepGo = (axis: 0 | 1 | 2, way: 1 | -1) =>
    stepMove
      ? edit((p) => (axis === 0 ? { x: round3(p.x + way * far) } : axis === 1 ? { lift: Math.max(0, round3((p.lift ?? 0) + way * far)) } : { y: round3(p.y - way * far) }))
      : axis === 1 ? spin(way, turnStep) : edit((p) => (axis === 0 ? { rotX: signed((p.rotX ?? 0) + way * turnStep) } : { rotZ: signed((p.rotZ ?? 0) + way * turnStep) }))
  const copy = () => {
    if (!selPieces.length || !canEdit) return
    snapshot()
    const made: D3Placement[] = placements
      .filter((p) => selIds.includes(p.id))
      .map((p) => ({ ...p, id: `tmp-${Math.random().toString(36).slice(2, 9)}`, x: round3(p.x + 0.3), y: round3(p.y - 0.3) }))
    made.forEach((p) => pending.current.added.add(p.id))
    setFurnitureDirty(true)
    setPlacements((list) => [...list, ...made])
    if (made.length === 1) {
      setSel({ kind: 'piece', id: made[0].id })
      setMulti([])
    } else {
      setSel({ kind: 'pieces', id: '' })
      setMulti(made.map((p) => p.id))
    }
  }
  const centre = () => {
    const p = selPieces[0]
    if (!p) return cam({ op: 'centre' })
    const elev = floors.find((f) => f.level === p.floor)?.elevation ?? 0
    cam({ op: 'centre', at: [p.x, p.y, elev + (p.lift ?? 0) + (p.look.heightCm ?? 50) / 200] })
  }
  const hide = () => {
    if (!selIds.length) return
    setHidden((h) => [...new Set([...h, ...selIds])])
    setSel(null)
    setMulti([])
  }
  const seeThrough = () => selIds.length && setClear((c) => (selIds.every((id) => c.includes(id)) ? c.filter((id) => !selIds.includes(id)) : [...new Set([...c, ...selIds])]))
  const toGround = () => edit(() => ({ lift: 0, rotX: 0, rotZ: 0 }))
  const allRemoved = selPieces.length > 0 && selPieces.every((p) => p.removed)
  const toggleUnused = () => edit(() => ({ removed: !allRemoved }))
  const openMove = () => (setTurning(false), setGizmo((g) => (g === 'move' && !turning ? null : 'move')))
  const openTurn = () => {
    if (turning) return (setTurning(false), setGizmo(null))
    setTurning(true)
    setGizmo(stepMove ? 'move' : 'rotate')
  }
  const escape = () => {
    if (view.kind === 'walk') return pickView('all')
    if (turning) return (setTurning(false), setGizmo(null))
    if (gizmo) return setGizmo(null)
    if (many && !sel) return setMany(false)
    setSel(null)
    setMulti([])
  }
  const selectAll = () => {
    const ids = pieces.filter((p) => !hidden.includes(p.id) && (view.kind === 'all' || view.kind === 'top' || p.floor === floorNow)).map((p) => p.id)
    if (ids.length === 1) return (setSel({ kind: 'piece', id: ids[0] }), setMulti([]))
    if (!ids.length) return
    setSel({ kind: 'pieces', id: '' })
    setMulti(ids)
  }
  const VIEWS: { side: StraightSide; label: string }[] = [
    { side: 'front', label: 'ด้านหน้า' }, { side: 'back', label: 'ด้านหลัง' }, { side: 'left', label: 'ด้านซ้าย' }, { side: 'right', label: 'ด้านขวา' },
    { side: 'top', label: 'มองจากบน' }, { side: 'bottom', label: 'มองจากล่าง' }, { side: 'corner', label: 'มุมเฉียง' },
  ]
  const straight = (side: StraightSide) => {
    if (view.kind === 'walk') setViewKey('all')
    cam({ op: 'side', side })
  }

  // keys — same as the VEX builder; nothing while typing or while a dialog is open
  const keys = useRef<(e: KeyboardEvent) => void>(() => {})
  keys.current = (e) => {
    const el = e.target as HTMLElement
    if (el.closest('input, textarea, select, [contenteditable], [role="dialog"], [role="alertdialog"], [role="listbox"]')) return
    const mod = e.metaKey || e.ctrlKey
    const run: Record<string, () => void> = mod
      ? {
          KeyZ: () => (e.shiftKey ? redo() : undo()),
          KeyY: redo,
          KeyS: () => void saveAll(),
          KeyA: selectAll,
          KeyD: copy,
        }
      : {
          KeyH: () => setDragMode('pan'),
          KeyA: () => setDragMode('orbit'),
          Equal: () => cam({ op: 'in' }),
          NumpadAdd: () => cam({ op: 'in' }),
          Minus: () => cam({ op: 'out' }),
          NumpadSubtract: () => cam({ op: 'out' }),
          Digit0: () => cam({ op: 'fit' }),
          KeyC: centre,
          Escape: escape,
          ...Object.fromEntries(VIEWS.map((v, i) => [`Digit${i + 1}`, () => straight(v.side)])),
          ...(view.kind === 'walk'
            ? { ArrowUp: () => setWalkStep((s) => ({ n: s.n + 1, dir: 1 })), ArrowDown: () => setWalkStep((s) => ({ n: s.n + 1, dir: -1 })) }
            : {}),
          ...(canEdit && selIds.length && view.kind !== 'walk'
            ? {
                KeyM: openMove,
                KeyT: openTurn,
                KeyR: () => spin(1, e.shiftKey ? 15 : 45),
                ArrowRight: () => spin(1, e.shiftKey ? 15 : 45),
                ArrowLeft: () => spin(-1, e.shiftKey ? 15 : 45),
                KeyF: () => tip('x'),
                KeyG: () => tip('z'),
                ArrowDown: () => slide(-1),
                BracketLeft: () => slide(-1),
                ArrowUp: () => slide(1),
                BracketRight: () => slide(1),
                KeyD: copy,
                KeyB: seeThrough,
                Delete: () => void deleteSelected(),
                Backspace: () => void deleteSelected(),
              }
            : {}),
          ...(canEdit && sel && sel.kind !== 'piece' && sel.kind !== 'pieces' ? { Delete: () => void deleteSelected(), Backspace: () => void deleteSelected() } : {}),
          KeyQ: () => setMany((m) => !m),
          KeyV: () => (e.shiftKey ? (setHidden([]), setClear([])) : hide()),
        }
    const fn = run[e.code]
    if (!fn) return
    e.preventDefault()
    fn()
  }
  useEffect(() => {
    const on = (e: KeyboardEvent) => keys.current(e)
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])

  const selName = sel?.kind === 'pieces' ? `${multi.length} ชิ้น` : sel?.kind === 'piece' ? (selPieces[0]?.look.name ?? '') : card?.title ?? ''
  const hint =
    view.kind === 'walk'
      ? 'ลากเพื่อหันมอง · แตะพื้นเพื่อเดินไปตรงนั้น · ↑ ↓ เดิน'
      : sel && sel.kind !== 'paintAll'
        ? `เลือก ${selName}${many ? ' · แตะทีละชิ้นเพื่อเพิ่ม แตะซ้ำเพื่อเอาออก' : selIds.length && canEdit ? ' · ลากชิ้นเพื่อย้าย หรือลากลูกศร / วงในภาพ' : ''}`
        : many
          ? 'เลือกหลายชิ้น · แตะทีละชิ้นเพื่อเพิ่ม แตะซ้ำเพื่อเอาออก'
          : `${dragMode === 'pan' || spaceHeld ? 'ลากเพื่อเลื่อนภาพ' : 'ลากเพื่อหมุน'} · Space ค้าง+ลาก = เลื่อน · แตะของเพื่อเลือก`

  // what can be done to a plan thing (not furniture): app actions, then delete, then close
  const planActions = (() => {
    if (!sel || !canEdit || sel.kind === 'piece' || sel.kind === 'pieces' || sel.kind === 'paintAll') return null
    const out: React.ReactNode[] = []
    if (sel.kind === 'graphic') {
      const g = selGraphic
      if (!g) return null
      out.push(<BarTool key="side" icon={ArrowLeftRight} label="ย้ายไปอีกด้านของผนัง / ชิ้น" onClick={() => patchGraphic(g.id, { side: g.side > 0 ? -1 : 1 })} />)
      out.push(<BarTool key="del" danger icon={Trash2} label="เอากราฟิกออก" cap="Del" onClick={() => void deleteSelected()} />)
      return out
    }
    if (sel.kind === 'wall') {
      const w = byId.get(sel.id)
      if (!w) return null
      const off = removedSet.has(w.id)
      if (w.type === 'wall' && !off) out.push(<BarTool key="gfx" icon={ImagePlus} label="ใส่กราฟิก / โลโก้บนผนังนี้" disabled={uploading} onClick={startGraphic} />)
      const shut = (w.type === 'door') !== flipped.has(w.id)
      if ((w.type === 'door' || w.type === 'window') && !off) out.push(<BarTool key="door" icon={shut ? DoorClosed : DoorOpen} label={shut ? 'ปิด' : 'เปิด'} onClick={() => flip(w.id)} />)
      if (off) out.push(<BarTool key="back" icon={RotateCcw} label="ใส่คืน" on onClick={() => toggleRemoved(w.id)} />)
      if (!w.locked && onPlanChange) out.push(<BarTool key="del" danger icon={Trash2} label="ลบออกจากแบบ" cap="Del" onClick={() => void deleteSelected()} disabled={planBusy} />)
    } else {
      if (sel.kind === 'part') {
        const p = plan.parts?.find((x) => x.id === sel.id)
        const off = removedSet.has(sel.id)
        if (p && p.kind !== 'ghostbox') out.push(<BarTool key="unused" icon={PackageX} label={off ? 'ใช้ในตัวเลือกนี้อีกครั้ง' : 'ไม่ใช้ในตัวเลือกนี้ (เทียบก่อน/หลังได้)'} on={off} onClick={() => toggleRemoved(sel.id)} />)
      }
      if (onPlanChange) out.push(<BarTool key="del" danger icon={Trash2} label="ลบออกจากแบบ" cap="Del" onClick={() => void deleteSelected()} disabled={planBusy} />)
    }
    return out
  })()

  const viewMenu: ActionMenuItem[] = [
    ...VIEWS.map((v, i) => ({ label: <span className="d3-menukey">{v.label}<KeyCap>{i + 1}</KeyCap></span>, onSelect: () => straight(v.side) })),
    ...(walkOptions.length ? [{ kind: 'divider' as const }, ...walkOptions.map((o) => ({ label: 'hint' in o && o.hint ? `เดิน: ${o.label} · ${o.hint}` : `เดิน: ${o.label}`, onSelect: () => pickView(o.value) }))] : []),
  ]
  const hiddenCount = hidden.filter((id) => pieces.some((p) => p.id === id)).length
  const clearCount = clear.filter((id) => pieces.some((p) => p.id === id)).length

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
          pieces={hidden.length ? pieces.filter((p) => !hidden.includes(p.id)) : pieces}
          clearPieces={clear}
          movePieces={canEdit}
          selectedPiece={sel?.kind === 'piece' ? sel.id : null}
          selectedPieces={multi}
          onPickPiece={pickPiece}
          onMovePiece={(id, x, y) => patchPiece(id, { x, y })}
          gizmo={canEdit && sel?.kind === 'piece' && !multi.length ? gizmo : null}
          onTransformPiece={(id, t) => patchPiece(id, t)}
          graphicUrls={graphicUrls}
          camCmd={camCmd}
          onZoom={setZoomPct}
        />
      )}

      {/* top left: library drawer + the app slot (floor stack) */}
      <FloorStack floors={floors} value={viewKey.startsWith('walk|') ? '' : viewKey} onChange={pickView} />
      <div className="d3-float d3-float--top">
        {canEdit && ico(LayoutGrid, drawer ? 'ปิดคลังของ' : 'คลังของและสี (วางเฟอร์นิเจอร์ ทาสี)', () => (drawer ? setDrawer(false) : openPicker()), { on: drawer })}
      </div>

      {/* top right: one Save · ⋯ · close */}
      <div className="d3-float d3-float--right">
        {canEdit && (
          <Button size="md" icon={Save} onClick={saveAll} loading={saving} disabled={!dirty} aria-label="บันทึก (Ctrl/⌘ S)">
            {dirty ? 'บันทึก' : 'บันทึกแล้ว'}
          </Button>
        )}
        <ActionMenu
          label="เมนูอื่น"
          items={[{ label: full ? 'ออกจากเต็มจอ' : 'เต็มจอ (ซ่อนแถบเบราว์เซอร์)', icon: full ? 'Minimize2' : 'Maximize2', onSelect: toggleFull }]}
          trigger={({ onClick }) => <IconTip icon={MoreHorizontal} label="เมนูอื่น" onClick={() => onClick({ currentTarget: stage.current } as unknown as React.MouseEvent<HTMLElement>)} />}
        />
        {onClose && ico(X, 'ปิด 3D', close)}
      </div>

      {/* right rail: card 1 tools · card 2 view + zoom */}
      <div className="d3-rail">
        <div className="d3-rail__card" role="group" aria-label="เครื่องมือ">
          {canEdit && <RailTool icon={Undo2} name="ย้อน" label="ย้อนกลับ" cap="Ctrl/⌘ Z" onClick={undo} disabled={!history.length} />}
          {canEdit && <RailTool icon={Redo2} name="ทำซ้ำ" label="ทำซ้ำ" cap="Ctrl/⌘ Shift Z" onClick={redo} disabled={!future.length} />}
          <RailTool icon={Rotate3d} name="หมุน" label="ลากเพื่อหมุนมุมมอง" cap="A" on={dragMode === 'orbit' && !spaceHeld} disabled={view.kind === 'walk'} onClick={() => setDragMode('orbit')} />
          <RailTool icon={Hand} name="เลื่อน" label="ลากเพื่อเลื่อนมุมมอง หรือกด Space ค้าง" cap="H" on={dragMode === 'pan' || spaceHeld} disabled={view.kind === 'walk'} onClick={() => setDragMode('pan')} />
          <RailTool icon={ListChecks} name="รายการ" label="รายการของที่วาง ราคารวม และไฟที่ต้องขอจากงาน" onClick={() => setListOpen(true)} disabled={!placements.length && !plan.power?.length} />
          <RailTool icon={Fence} name="รอบนอก" label={hideOuter ? 'โชว์ผนังรอบนอก' : 'ซ่อนผนังรอบนอก (ดูข้างใน)'} on={hideOuter} disabled={view.kind === 'walk'} onClick={() => setHideOuter((h) => !h)} />
          {view.kind === 'floor' && <RailTool icon={Scissors} name="ตัดครึ่ง" label={cut ? 'ผนังเต็มความสูง' : 'ตัดผนังครึ่ง (ดูแบบแปลน)'} on={cut} onClick={() => setCut((c) => !c)} />}
          {variant.removed.length > 0 && <RailTool icon={Eye} name="ก่อนทุบ" label={before ? 'ดูหลังทุบ' : 'ดูก่อนทุบ'} on={before} onClick={() => setBefore((b) => !b)} />}
        </div>
        <div className="d3-rail__card" role="group" aria-label="มุมมอง">
          <RailTool icon={Focus} name="กึ่งกลาง" label={selPieces.length ? 'เอาชิ้นที่เลือกมาไว้กลางจอ กดอีกทีซูมเข้า' : 'เอาทั้งแบบมาไว้กลางจอ'} cap="C" onClick={centre} />
          <ActionMenu
            label="มุมมองตรง"
            minWidth={220}
            items={viewMenu}
            trigger={({ onClick, open }) => (
              <HelpTooltip variant="tooltip" delay={250} triggerStyle={{}} content="มุมมองตรง: หน้า หลัง ข้าง บน (1–7) · เดินดูในห้อง">
                <button type="button" className="d3-railtool" aria-label="มุมมองตรง" aria-pressed={open || view.kind === 'walk'} onClick={onClick}>
                  <Box aria-hidden />
                  <span className="d3-railtool__name">มุมมอง</span>
                </button>
              </HelpTooltip>
            )}
          />
          <RailTool icon={ZoomIn} name="ซูมเข้า" label="ซูมเข้า หรือหมุนล้อเมาส์" cap="+" disabled={view.kind === 'walk'} onClick={() => cam({ op: 'in' })} />
          <HelpTooltip variant="tooltip" delay={250} triggerStyle={{}} content="ดูทั้งแบบ (0)">
            <button type="button" className="d3-railtool d3-railtool--pct" aria-label="ดูทั้งแบบ" disabled={view.kind === 'walk'} onClick={(e) => (cam({ op: 'fit' }), e.currentTarget.blur())}>{zoomPct}%</button>
          </HelpTooltip>
          <RailTool icon={ZoomOut} name="ซูมออก" label="ซูมออก หรือหมุนล้อเมาส์" cap="−" disabled={view.kind === 'walk'} onClick={() => cam({ op: 'out' })} />
        </div>
      </div>

      {/* top right, beside the rail: facts and settings of what is selected */}
      {card && (
        <div className="d3-card--info">
          <div className="d3-actcard">
            <div className="d3-actcard__head">
              <b>{card.title}</b>
              {ico(X, 'ปิด (Esc)', () => (setSel(null), setMulti([])), { ghost: true })}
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

      {/* bottom centre: chips · hint · step bar · ONE action bar */}
      <div className="d3-bottom">
        <div className="d3-chips">
          {overHeight > 0 && (
            <span className="d3-chipcard d3-chipcard--warn">
              <TriangleAlert size={14} aria-hidden />
              สูงเกิน {plan.booth!.h} ม. ที่งานกำหนด {overHeight} ชิ้น
            </span>
          )}
          {removedWalls.length > 0 && <span className="d3-sum">ทุบ {removedWalls.length} ชิ้น กว้างรวม {removedWidth.toFixed(2)} ม.</span>}
          {canEdit && variant.removed.length > 0 && <Button size="sm" variant="secondary" icon={RotateCcw} onClick={() => change({ ...variant, removed: [] })}>ใส่คืนทั้งหมดที่ลองทุบ</Button>}
          {hiddenCount + clearCount > 0 && (
            <Button size="sm" variant="secondary" icon={Eye} onClick={() => (setHidden([]), setClear([]))}>
              {[hiddenCount > 0 && `ซ่อนอยู่ ${hiddenCount} ชิ้น`, clearCount > 0 && `โปร่งใส ${clearCount} ชิ้น`].filter(Boolean).join(' · ')} · แสดงทั้งหมด
            </Button>
          )}
          {view.kind === 'walk' && <Button size="sm" variant="secondary" icon={X} onClick={() => pickView('all')}>ออกจากการเดิน (Esc)</Button>}
        </div>
        <p className="d3-hintline">{hint}</p>
        {turning && selIds.length > 0 && canEdit && (
          <StepBar
            move={stepMove}
            step={turnStep}
            far={far}
            onMode={(m) => (setStepMove(m), setGizmo(m ? 'move' : 'rotate'))}
            onStep={setTurnStep}
            onFar={setFar}
            onGo={stepGo}
            onTurnBy={(d) => spin(d > 0 ? 1 : -1, Math.abs(d))}
            onClose={() => (setTurning(false), setGizmo(null))}
          />
        )}
        {view.kind === 'walk' ? (
          <div className="d3-bar">
            <BarTool icon={ArrowUp} label="เดินหน้า" cap="↑" onClick={() => setWalkStep((s) => ({ n: s.n + 1, dir: 1 }))} />
            <BarTool icon={ArrowDown} label="ถอย" cap="↓" onClick={() => setWalkStep((s) => ({ n: s.n + 1, dir: -1 }))} />
          </div>
        ) : selIds.length > 0 && canEdit ? (
          <div className="d3-bar" role="toolbar" aria-label="คำสั่งของชิ้นที่เลือก">
            <BarTool icon={Move} label="ย้าย: ลากลูกศร 3 แกนในภาพ (ขึ้นลงได้)" cap="M" on={gizmo === 'move' && !turning} disabled={selIds.length > 1} onClick={openMove}>ย้าย</BarTool>
            <BarTool icon={Rotate3d} label="ย้ายหรือหมุนทีละขั้น ครบ 3 แกน" cap="T" on={turning} onClick={openTurn} />
            <BarTool icon={RotateCcw} label="หมุนซ้าย 45°" cap="←" onClick={() => spin(-1, 45)} />
            <BarTool icon={RotateCw} label="หมุนขวา 45° (Shift = 15°)" cap="R" onClick={() => spin(1, 45)} />
            <BarTool icon={FlipVertical2} label="พลิกหน้า-หลัง" cap="F" onClick={() => tip('x')} />
            <BarTool icon={FlipHorizontal2} label="พลิกซ้าย-ขวา" cap="G" onClick={() => tip('z')} />
            <BarTool icon={ChevronsDown} label={`ลดลง ${Math.round(far * 100)} ซม.`} cap="↓" disabled={selPieces.every((p) => !p.lift)} onClick={() => slide(-1)} />
            <BarTool icon={ChevronsUp} label={`ยกขึ้น ${Math.round(far * 100)} ซม.`} cap="↑" onClick={() => slide(1)} />
            <BarTool icon={Copy} label="วางชิ้นเหมือนกันอีกชิ้น" cap="D" onClick={copy} />
            <BarTool icon={Focus} label="ดูชิ้นนี้กลางจอ กดอีกทีซูมเข้า" cap="C" onClick={centre} />
            <BarTool icon={ListPlus} label="เลือกหลายชิ้น: แตะเพิ่มทีละชิ้น (หรือกด Shift ค้าง)" cap="Q" on={many} onClick={() => setMany((m) => !m)} />
            <BarTool icon={EyeOff} label="ซ่อนชิ้นนี้ไว้ก่อน (ไม่บันทึก)" cap="V" onClick={hide} />
            <BarTool icon={Blend} label={selIds.every((id) => clear.includes(id)) ? 'เลิกโปร่งใส' : 'ทำให้โปร่งใส มองเห็นข้างหลัง'} cap="B" on={selIds.every((id) => clear.includes(id))} onClick={seeThrough} />
            <BarTool icon={ImagePlus} label="ใส่กราฟิก / โลโก้บนชิ้นนี้ (ป้าย แบ็คดรอป)" disabled={uploading || selIds.length > 1} onClick={startGraphic} />
            <BarTool icon={ArrowDownToLine} label="วางบนพื้น ตั้งตรง" disabled={selPieces.every((p) => !p.lift && !p.rotX && !p.rotZ)} onClick={toGround} />
            <BarTool icon={PackageX} label={allRemoved ? 'ใช้ในตัวเลือกนี้อีกครั้ง' : 'ไม่ใช้ในตัวเลือกนี้ (บันทึก · เทียบก่อน/หลังได้)'} on={allRemoved} onClick={toggleUnused} />
            <BarTool icon={Trash2} danger label="ลบออกจากแบบ" cap="Del" onClick={() => void deleteSelected()} />
            <BarTool icon={X} label="เลิกเลือก" cap="Esc" onClick={escape} />
          </div>
        ) : planActions ? (
          <div className="d3-bar" role="toolbar" aria-label="คำสั่งของสิ่งที่เลือก">
            {planActions}
            <BarTool icon={X} label="เลิกเลือก" cap="Esc" onClick={escape} />
          </div>
        ) : many ? (
          <div className="d3-bar">
            <BarTool icon={X} label="เลิกเลือกหลายชิ้น" cap="Esc" onClick={() => setMany(false)} />
          </div>
        ) : null}
      </div>

      <input
        ref={graphicPick}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        hidden
        aria-label="รูปกราฟิก / โลโก้"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void addGraphic(f)
          e.target.value = ''
        }}
      />

      {listOpen && (
        <Modal open onClose={() => setListOpen(false)} title="รายการของในแบบนี้" maxWidth={480}>
          <div className="aoo-stack-sm">
            {Object.values(
              shown.reduce<Record<string, { name: string; n: number; price: number | null }>>((acc, p) => {
                const k = p.look.id
                acc[k] = acc[k] ?? { name: p.look.name, n: 0, price: p.look.price ?? null }
                acc[k].n += 1
                return acc
              }, {})
            ).map((r) => (
              <div key={r.name} className="flex items-center justify-between gap-3 text-sm">
                <span>{r.name} × {r.n}</span>
                <span className="text-gray-500">{r.price != null ? thb(r.price * r.n) : 'ยังไม่มีราคา'}</span>
              </div>
            ))}
            {shown.length > 0 && (
              <div className="flex items-center justify-between gap-3 border-t border-gray-200 pt-2 font-semibold">
                <span>รวม {shown.length} ชิ้น</span>
                <span>{thb(furnitureTotal)}</span>
              </div>
            )}
            {!!plan.power?.length && (
              <>
                <h4 className="pt-2 font-semibold text-gray-800">ไฟที่ต้องขอจากงาน</h4>
                {POWER_KINDS.map((k) => {
                  const list = (plan.power ?? []).filter((x) => x.kind === k.value)
                  if (!list.length) return null
                  const Icon = POWER_ICON[k.value]
                  return (
                    <div key={k.value} className="flex items-center justify-between gap-3 text-sm">
                      <span className="flex items-center gap-2"><Icon width={16} height={16} aria-hidden />{k.label} × {list.length}</span>
                      <span className="text-gray-500">{list.reduce((t, x) => t + x.watts, 0).toLocaleString()} W</span>
                    </div>
                  )
                })}
                <div className="flex items-center justify-between gap-3 border-t border-gray-200 pt-2 font-semibold">
                  <span>รวมไฟ</span>
                  <span>{powerTotal(plan).watts.toLocaleString()} W ≈ {powerTotal(plan).amps.toFixed(1)} A</span>
                </div>
              </>
            )}
          </div>
        </Modal>
      )}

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
