'use client'

// Amgo 3D — plan editor (owner 2 Jan 2027, spec §3 "วางแปลน"). SVG in plan metres.
// Tools: select/move · wall (click-click, chains; type a length) · door / window / opening (tap a wall) ·
// column · room (drag a rectangle, name it) · text · hand sketch under the plan (set the scale from one
// real length) · DXF import. Snap to wall ends and grid, walls stay horizontal/vertical.
// Undo/redo · nothing is saved until the person presses บันทึก (owner 2 Jan 2027); the page keeps the draft.

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AppWindow,
  Columns2,
  DoorOpen,
  Footprints,
  House,
  Lock,
  MousePointer2,
  PenLine,
  Plus,
  Plug,
  Redo2,
  Save,
  Ruler,
  Square,
  SquareDashed,
  Trash2,
  Type,
  Undo2,
  Store,
  Hand,
  Focus,
  ZoomIn,
  ZoomOut,
  X,
  Layers,
  MoreHorizontal,
  RulerDimensionLine,
} from 'lucide-react'
import { ActionMenu, Alert, Button, Field, HelpTooltip, Input, Toggle } from '@/components/aoo'
import { Segmented } from '@/components/shared'
import { useToast } from '@/hooks/useToast'
import { resizeImage } from '@/lib/utils/resizeImage'
import { mediaUrls, uploadPlanImage } from '@/lib/services/d3Service'
import type { PlanBackground, PlanData, PlanRoof, PlanStair, PlanWall, PowerKind, PowerPoint, Rect, WallKind } from '@/lib/d3/types'
import { inWall, roofRect, stairSteps, turn } from '@/lib/d3/geom'
import {
  KIND_LABEL,
  OPENING_DEFAULT,
  cutOpening,
  fillOpening,
  floorBounds,
  fmtLen,
  groupOf,
  moveRun,
  newRun,
  normRect,
  panelsOf,
  parseLen,
  r3,
  replaceRun,
  resizeRun,
  runLength,
  centreLength,
  axisOf,
  endTrims,
  runOf,
  snapPoints,
  snapTo,
  toRunFrame,
  uid,
  type Run,
} from '@/lib/d3/planEdit'
import DxfImportModal from '@/components/d3/DxfImportModal'
import { FloorStack } from '@/components/d3/FloorStack'
import { IconTip } from '@/components/d3/IconTip'
import { BarTool, CatTool, POWER_ICON, RailTool } from '@/components/d3/BuilderKit'
import { BoothSetupModal } from '@/components/d3/BoothSetupModal'
import { POWER_KINDS, buildBooth, isBoothPart, powerTotal } from '@/lib/d3/booth'

type Tool = 'select' | 'wall' | 'door' | 'window' | 'arch' | 'column' | 'room' | 'stair' | 'roof' | 'label' | 'power' | 'scale'
type Sel =
  | { kind: 'run'; group: string }
  | { kind: 'panel'; id: string }
  | { kind: 'slab'; id: string }
  | { kind: 'column'; i: number }
  | { kind: 'label'; i: number }
  | { kind: 'bg'; id: string }
  | { kind: 'stair'; id: string }
  | { kind: 'roof'; id: string }
  | { kind: 'part'; id: string }
  | { kind: 'power'; id: string }
  | null
type Pt = [number, number]

const SNAP_PX = 10

export default function PlanEditor({
  projectId,
  initialPlan,
  canEdit,
  dirty,
  saving,
  conflict,
  onChange,
  onSave,
  projectType,
}: {
  projectId: string
  /** booth projects get the booth setup (size, open sides, height limit) */
  projectType?: string
  /** the page's draft (unsaved edits survive switching tabs) */
  initialPlan: PlanData
  canEdit: boolean
  dirty: boolean
  saving: boolean
  conflict: boolean
  onChange: (plan: PlanData) => void
  onSave: () => void
}) {
  const { showToast } = useToast()
  const [plan, setPlan] = useState(initialPlan)
  const [past, setPast] = useState<PlanData[]>([])
  const [future, setFuture] = useState<PlanData[]>([])
  const [floor, setFloor] = useState(initialPlan.floors[0]?.level ?? 1)
  const [tool, setTool] = useState<Tool>('select')
  const [sel, setSel] = useState<Sel>(null)
  const [unit, setUnit] = useState<'m' | 'cm'>('m')
  const [showDims, setShowDims] = useState(true)
  const [thick, setThick] = useState(0.1)
  // slanted walls: off = walls snap horizontal/vertical (hold Shift to draw one slanted wall)
  const [slant, setSlant] = useState(false)
  const [shift, setShift] = useState(false)
  const free = slant || shift
  const [openW, setOpenW] = useState<Record<string, number>>({ door: 0.8, window: 1.2, arch: 0.9 })
  // power tool: the kind and watts the next tap places (spec §6 [2])
  const [powerKind, setPowerKind] = useState<PowerKind>('socket')
  const [powerWatts, setPowerWatts] = useState<Record<PowerKind, number>>(() => Object.fromEntries(POWER_KINDS.map((k) => [k.value, k.watts])) as Record<PowerKind, number>)
  const [lenInput, setLenInput] = useState('')
  const [size, setSize] = useState({ w: 800, h: 520 })
  const [view, setView] = useState({ cx: 5, cy: 5, k: 40 })
  const [hover, setHover] = useState<Pt | null>(null)
  const [chain, setChain] = useState<{ start: Pt; first: Pt; n: number; joinedStart: boolean } | null>(null)
  const [space, setSpace] = useState(false)
  // builder chrome (3D-BUILDER.md): hand tool, the floor card, zoom % against the fitted view
  const [hand, setHand] = useState(false)
  const [floorCard, setFloorCard] = useState(false)
  const fitK = useRef(0)
  const sketchPick = useRef<HTMLInputElement>(null)
  const [drag, setDrag] = useState<{ mode: 'pan' | 'move' | 'room'; from: Pt; screen: Pt; base: PlanData; view: typeof view; moved: boolean } | null>(null)
  const [scalePts, setScalePts] = useState<Pt[]>([])
  const [scaleReal, setScaleReal] = useState('')
  const [bgUrls, setBgUrls] = useState<Record<string, string>>({})
  const [dxfOpen, setDxfOpen] = useState(false)
  // a booth with nothing drawn yet opens its setup straight away
  const [boothOpen, setBoothOpen] = useState(projectType === 'booth' && canEdit && !initialPlan.booth && !initialPlan.walls.length)
  const wrap = useRef<HTMLDivElement>(null)
  const svg = useRef<SVGSVGElement>(null)
  const pointers = useRef(new Map<number, Pt>())
  const pinch = useRef<{ d: number; k: number } | null>(null)

  const fl = plan.floors.find((f) => f.level === floor) ?? plan.floors[0]
  // roofs belong to no floor: they are drawn (dashed) and picked on the top floor only
  const isTop = floor === Math.max(...plan.floors.map((f) => f.level))

  // ── size + first framing ───────────────────────────────────────────────────
  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const fit = useCallback(() => {
    let b = floorBounds(plan, floor) ?? floorBounds(plan, null)
    // hand-sketch backgrounds count too, so a fresh sketch is fully in view for the scale step
    for (const g of (plan.backgrounds ?? []).filter((x) => x.floor === floor)) {
      const r: Rect = [g.x, g.y - g.h, g.x + g.w, g.y]
      b = b ? [Math.min(b[0], r[0]), Math.min(b[1], r[1]), Math.max(b[2], r[2]), Math.max(b[3], r[3])] : r
    }
    if (!b) {
      fitK.current = Math.min(size.w, size.h) / 12
      return setView({ cx: 5, cy: 4, k: fitK.current })
    }
    const w = Math.max(b[2] - b[0], 2)
    const h = Math.max(b[3] - b[1], 2)
    const k = Math.min((size.w - 120) / w, (size.h - 120) / h)
    fitK.current = k
    setView({ cx: (b[0] + b[2]) / 2, cy: (b[1] + b[3]) / 2, k })
  }, [plan, floor, size.w, size.h])
  const zoomBy = (f: number) => setView((v) => ({ ...v, k: Math.min(600, Math.max(4, v.k * f)) }))
  const fitted = useRef(false)
  useEffect(() => {
    if (fitted.current || size.w < 100) return
    fitted.current = true
    fit()
  }, [size.w, fit])
  // another floor picked → centre it (owner 3 Jan 2027)
  useEffect(() => {
    if (fitted.current) fit()
  }, [floor]) // eslint-disable-line react-hooks/exhaustive-deps

  // background images: signed URLs
  useEffect(() => {
    const paths = (plan.backgrounds ?? []).map((b) => b.path).filter((p) => !bgUrls[p])
    if (!paths.length) return
    mediaUrls(paths).then((u) => setBgUrls((p) => ({ ...p, ...u }))).catch(() => {})
  }, [plan.backgrounds, bgUrls])

  // ── history (saved only by the บันทึก button) ──────────────────────────────
  const commit = useCallback(
    (next: PlanData, before: PlanData = plan) => {
      if (!canEdit) return
      setPast((p) => [...p.slice(-60), before])
      setFuture([])
      setPlan(next)
      onChange(next)
    },
    [plan, canEdit, onChange]
  )
  const undo = () => {
    const prev = past[past.length - 1]
    if (!prev) return
    setPast((p) => p.slice(0, -1))
    setFuture((f) => [plan, ...f])
    setPlan(prev)
    setSel(null)
    onChange(prev)
  }
  const redo = () => {
    const next = future[0]
    if (!next) return
    setFuture((f) => f.slice(1))
    setPast((p) => [...p, plan])
    setPlan(next)
    setSel(null)
    onChange(next)
  }

  // ── coordinates ────────────────────────────────────────────────────────────
  const toPlan = (sx: number, sy: number): Pt => [(sx - size.w / 2) / view.k + view.cx, view.cy - (sy - size.h / 2) / view.k]
  const toScreen = (x: number, y: number): Pt => [(x - view.cx) * view.k + size.w / 2, (view.cy - y) * view.k + size.h / 2]
  const evPt = (e: { clientX: number; clientY: number }): Pt => {
    const r = svg.current!.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }
  const grid = view.k > 90 ? 0.05 : view.k > 35 ? 0.1 : 0.25
  const snaps = useMemo(() => snapPoints(plan, floor), [plan, floor])

  const snap = (p: Pt, from?: Pt | null): { p: Pt; joined: boolean } => {
    let best: Pt | null = null
    let bd = SNAP_PX / view.k
    for (const s of snaps) {
      const d = Math.hypot(s[0] - p[0], s[1] - p[1])
      if (d < bd) {
        bd = d
        best = s
      }
    }
    if (chain && Math.hypot(chain.first[0] - p[0], chain.first[1] - p[1]) < SNAP_PX / view.k) best = chain.first
    let q: Pt = best ?? [snapTo(p[0], grid), snapTo(p[1], grid)]
    if (from && !free) q = Math.abs(q[0] - from[0]) >= Math.abs(q[1] - from[1]) ? [q[0], from[1]] : [from[0], q[1]]
    return { p: q, joined: !!best }
  }

  // ── hit test ───────────────────────────────────────────────────────────────
  const hit = (p: Pt): Sel => {
    const tol = 6 / view.k
    const [px0, py0] = toScreen(p[0], p[1])
    const pw = (plan.power ?? []).filter((x) => x.floor === floor).reverse().find((x) => {
      const [sx, sy] = toScreen(x.x, x.y)
      return Math.hypot(sx - px0, sy - py0) <= 13
    })
    if (pw) return { kind: 'power', id: pw.id }
    const labels = plan.labels ?? []
    for (let i = labels.length - 1; i >= 0; i--) {
      const l = labels[i]
      if (l.floor !== floor) continue
      const [sx, sy] = toScreen(l.x, l.y)
      const [px, py] = toScreen(p[0], p[1])
      if (Math.abs(sx - px) < Math.max(24, l.text.length * 5) && Math.abs(sy - py) < 12) return { kind: 'label', i }
    }
    for (let i = plan.columns.length - 1; i >= 0; i--) {
      const c = plan.columns[i]
      if (c.floor === floor && Math.abs(c.x - p[0]) <= c.size / 2 + tol && Math.abs(c.y - p[1]) <= c.size / 2 + tol) return { kind: 'column', i }
    }
    const w = plan.walls.find((x) => x.floor === floor && inWall(x, p, tol))
    if (w) {
      const g = groupOf(w)
      if (sel?.kind === 'run' && sel.group === g) return { kind: 'panel', id: w.id }
      if (sel?.kind === 'panel' && panelsOf(plan, g).some((x) => x.id === sel.id)) return { kind: 'panel', id: w.id }
      return { kind: 'run', group: g }
    }
    const inR = (rect: Rect) => { const r = normRect(rect); return p[0] >= r[0] - tol && p[0] <= r[2] + tol && p[1] >= r[1] - tol && p[1] <= r[3] + tol }
    const st = (plan.stairs ?? []).find((x) => x.floor === floor && inR(x.rect))
    if (st) return { kind: 'stair', id: st.id }
    const pt = [...(plan.parts ?? [])].reverse().find((x) => x.floor === floor && x.kind !== 'ghostbox' && inR(x.rect))
    if (pt) return { kind: 'part', id: pt.id }
    const s = [...plan.slabs].reverse().find((x) => {
      if (x.floor !== floor) return false
      const r = normRect(x.rect)
      return p[0] >= r[0] && p[0] <= r[2] && p[1] >= r[1] && p[1] <= r[3]
    })
    if (s) return { kind: 'slab', id: s.id }
    const rf = isTop ? (plan.roofs ?? []).find((x) => { const r = roofRect(x); return !!r && p[0] >= r[0] && p[0] <= r[2] && p[1] >= r[1] && p[1] <= r[3] }) : null
    if (rf) return { kind: 'roof', id: rf.id }
    const b = (plan.backgrounds ?? []).find((x) => x.floor === floor && p[0] >= x.x && p[0] <= x.x + x.w && p[1] <= x.y && p[1] >= x.y - x.h)
    if (b) return { kind: 'bg', id: b.id }
    return null
  }

  // ── moving a selection ─────────────────────────────────────────────────────
  const moved = (base: PlanData, s: Sel, dx: number, dy: number): PlanData => {
    if (!s) return base
    if (s.kind === 'run' || s.kind === 'panel') {
      const g = s.kind === 'run' ? s.group : groupOf(base.walls.find((w) => w.id === s.id)!)
      const run = runOf(base, g)
      return run ? replaceRun(base, g, moveRun(run, dx, dy)) : base
    }
    if (s.kind === 'slab') {
      const slabs = base.slabs.map((x) => (x.id === s.id ? { ...x, rect: [r3(x.rect[0] + dx), r3(x.rect[1] + dy), r3(x.rect[2] + dx), r3(x.rect[3] + dy)] as Rect } : x))
      const labels = (base.labels ?? []).map((l) => (l.slab === s.id ? { ...l, x: r3(l.x + dx), y: r3(l.y + dy) } : l))
      return { ...base, slabs, labels }
    }
    if (s.kind === 'column') return { ...base, columns: base.columns.map((c, i) => (i === s.i ? { ...c, x: r3(c.x + dx), y: r3(c.y + dy) } : c)) }
    if (s.kind === 'label') return { ...base, labels: (base.labels ?? []).map((l, i) => (i === s.i ? { ...l, x: r3(l.x + dx), y: r3(l.y + dy) } : l)) }
    if (s.kind === 'power') return { ...base, power: (base.power ?? []).map((x) => (x.id === s.id ? { ...x, x: r3(x.x + dx), y: r3(x.y + dy) } : x)) }
    const sh = (r: Rect): Rect => [r3(r[0] + dx), r3(r[1] + dy), r3(r[2] + dx), r3(r[3] + dy)]
    if (s.kind === 'stair') return { ...base, stairs: (base.stairs ?? []).map((x) => (x.id === s.id ? { ...x, rect: sh(x.rect) } : x)) }
    if (s.kind === 'part') return { ...base, parts: (base.parts ?? []).map((x) => (x.id === s.id ? { ...x, rect: sh(x.rect) } : x)) }
    if (s.kind === 'roof') return { ...base, roofs: (base.roofs ?? []).map((x) => (x.id === s.id && x.shape ? { ...x, shape: { ...x.shape, rect: sh(x.shape.rect) } } : x)) }
    if (s.kind === 'bg') return { ...base, backgrounds: (base.backgrounds ?? []).map((b) => (b.id === s.id ? { ...b, x: r3(b.x + dx), y: r3(b.y + dy) } : b)) }
    return base
  }

  // ── drawing helpers ────────────────────────────────────────────────────────
  const addWall = (a: Pt, b: Pt, joinStart: boolean, joinEnd: boolean) => {
    const run = newRun(floor, a, b, thick, fl.height, 'ผนัง', free)
    if (!run) return null
    // a corner needs the half thickness filled: stretch joined ends by thick / 2
    const s = run.segs[0]
    const forward = run.rot ? true : run.axis === 'x' ? b[0] >= a[0] : b[1] >= a[1]
    const half = thick / 2
    if (joinStart) {
      if (forward) s.from = r3(s.from - half)
      else s.to = r3(s.to + half)
    }
    if (joinEnd) {
      if (forward) s.to = r3(s.to + half)
      else s.from = r3(s.from - half)
    }
    run.name = `ผนัง ${plan.walls.length ? new Set(plan.walls.map(groupOf)).size + 1 : 1}`
    return run
  }

  const finishChain = () => {
    setChain(null)
    setLenInput('')
  }

  const placeWallTo = (end: Pt, joined: boolean) => {
    if (!chain) return
    const run = addWall(chain.start, end, chain.n > 0 || chain.joinedStart, joined)
    if (!run) return
    commit({ ...plan, walls: [...plan.walls, ...replaceRun({ ...plan, walls: [] }, run.group, run).walls] })
    const closed = chain.n > 0 && Math.hypot(end[0] - chain.first[0], end[1] - chain.first[1]) < 0.001
    if (closed) finishChain()
    else setChain({ ...chain, start: end, n: chain.n + 1 })
    setLenInput('')
  }

  // ── pointer events ─────────────────────────────────────────────────────────
  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const sp = evPt(e)
    pointers.current.set(e.pointerId, sp)
    svg.current?.setPointerCapture(e.pointerId)
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      pinch.current = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), k: view.k }
      setDrag(null)
      return
    }
    const p = toPlan(sp[0], sp[1])
    if (e.button === 1 || e.button === 2 || space || hand) return setDrag({ mode: 'pan', from: p, screen: sp, base: plan, view, moved: false })
    if (!canEdit || tool === 'select') {
      const h = canEdit ? hit(p) : null
      if (h && canEdit) {
        setSel(h)
        setDrag({ mode: 'move', from: p, screen: sp, base: plan, view, moved: false })
      } else {
        if (!h) setSel(null)
        setDrag({ mode: 'pan', from: p, screen: sp, base: plan, view, moved: false })
      }
      return
    }
    if (tool === 'wall') {
      const { p: q, joined } = snap(p, chain?.start)
      if (!chain) setChain({ start: q, first: q, n: 0, joinedStart: joined })
      else placeWallTo(q, joined)
      return
    }
    if (tool === 'door' || tool === 'window' || tool === 'arch') {
      const h = hit(p)
      const w = h?.kind === 'run' ? panelsOf(plan, h.group)[0] : h?.kind === 'panel' ? plan.walls.find((x) => x.id === h.id) : null
      if (!w) return showToast('แตะบนผนังเพื่อใส่' + KIND_LABEL[tool])
      const run = runOf(plan, groupOf(w))!
      const q = toRunFrame(run, p)
      const at = snapTo(run.axis === 'x' ? q[0] : q[1], 0.05)
      const cut = cutOpening(run, at, openW[tool], tool)
      if (!cut) return showToast('ตรงนี้ใส่ไม่ได้ — ชนช่องเปิดอื่นหรือเลยสุดผนัง ลองขยับหรือลดความกว้าง', 'error')
      commit(replaceRun(plan, run.group, cut))
      setSel({ kind: 'run', group: run.group })
      return
    }
    if (tool === 'column') {
      const { p: q } = snap(p)
      commit({ ...plan, columns: [...plan.columns, { floor, x: q[0], y: q[1], size: 0.2 }] })
      setSel({ kind: 'column', i: plan.columns.length })
      return
    }
    if (tool === 'power') {
      const q: Pt = [snapTo(p[0], 0.05), snapTo(p[1], 0.05)]
      const pt: PowerPoint = { id: `pw-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, floor, x: r3(q[0]), y: r3(q[1]), kind: powerKind, watts: powerWatts[powerKind] }
      commit({ ...plan, power: [...(plan.power ?? []), pt] })
      setSel({ kind: 'power', id: pt.id })
      return
    }
    if (tool === 'label') {
      const labels = [...(plan.labels ?? []), { text: 'ข้อความ', floor, x: r3(p[0]), y: r3(p[1]) }]
      commit({ ...plan, labels })
      setSel({ kind: 'label', i: labels.length - 1 })
      setTool('select')
      return
    }
    if (tool === 'room' || tool === 'stair' || tool === 'roof') {
      const { p: q } = snap(p)
      setDrag({ mode: 'room', from: q, screen: sp, base: plan, view, moved: false })
      return
    }
    if (tool === 'scale') {
      const pts = scalePts.length >= 2 ? [p] : [...scalePts, p]
      setScalePts(pts)
    }
  }

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const sp = evPt(e)
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, sp)
    if (pinch.current && pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      const d = Math.hypot(a[0] - b[0], a[1] - b[1])
      setView((v) => ({ ...v, k: Math.min(600, Math.max(4, (pinch.current!.k * d) / pinch.current!.d)) }))
      return
    }
    const p = toPlan(sp[0], sp[1])
    if (!drag) {
      if (tool === 'wall' || tool === 'column' || tool === 'room' || tool === 'stair' || tool === 'roof') setHover(snap(p, tool === 'wall' ? chain?.start : null).p)
      else setHover(p)
      return
    }
    const far = Math.hypot(sp[0] - drag.screen[0], sp[1] - drag.screen[1]) > 4
    if (drag.mode === 'pan') {
      const dx = (sp[0] - drag.screen[0]) / drag.view.k
      const dy = (sp[1] - drag.screen[1]) / drag.view.k
      setView({ ...drag.view, cx: drag.view.cx - dx, cy: drag.view.cy + dy })
      if (far && !drag.moved) setDrag({ ...drag, moved: true })
    } else if (drag.mode === 'move' && far) {
      const dx = snapTo(p[0] - drag.from[0], grid)
      const dy = snapTo(p[1] - drag.from[1], grid)
      setPlan(moved(drag.base, sel, dx, dy))
      if (!drag.moved) setDrag({ ...drag, moved: true })
    } else if (drag.mode === 'room') {
      setHover(snap(p).p)
      if (!drag.moved && far) setDrag((d) => (d ? { ...d, moved: true } : d))
    }
  }

  const onUp = (e: React.PointerEvent<SVGSVGElement>) => {
    pointers.current.delete(e.pointerId)
    if (pointers.current.size < 2) pinch.current = null
    if (!drag) return
    if (drag.mode === 'move' && drag.moved) commit(plan, drag.base)
    const upAt = evPt(e)
    if (drag.mode === 'room' && (drag.moved || Math.hypot(upAt[0] - drag.screen[0], upAt[1] - drag.screen[1]) > 4)) {
      // read the release point itself: a fast drag can end before the last move event set `hover`
      const sp = upAt
      const end = snap(toPlan(sp[0], sp[1])).p
      const r = normRect([drag.from[0], drag.from[1], end[0], end[1]])
      if (tool === 'stair' && r[2] - r[0] > 0.3 && r[3] - r[1] > 0.3) {
        // goes up along the longer side; ~18 cm a step up to the next floor
        const long = r[3] - r[1] >= r[2] - r[0] ? 'n' : 'e'
        const st: PlanStair = { id: uid('st'), floor, rect: r, dir: long, from: 0, to: fl.height, steps: Math.max(2, Math.round(fl.height / 0.18)), solid: true, name: 'บันได' }
        commit({ ...plan, stairs: [...(plan.stairs ?? []), st] })
        setSel({ kind: 'stair', id: st.id })
        setTool('select')
      } else if (tool === 'roof' && r[2] - r[0] > 0.5 && r[3] - r[1] > 0.5) {
        const base = r3(fl.elevation + fl.height)
        const rf: PlanRoof = { id: uid('rf'), name: 'หลังคา', shape: { kind: 'gable', rect: r, base, ridge: r3(base + Math.min(r[2] - r[0], r[3] - r[1]) * 0.3), axis: r[2] - r[0] >= r[3] - r[1] ? 'x' : 'y', overhang: 0.5 } }
        commit({ ...plan, roofs: [...(plan.roofs ?? []), rf] })
        setSel({ kind: 'roof', id: rf.id })
        setTool('select')
      } else if (tool === 'room' && r[2] - r[0] > 0.2 && r[3] - r[1] > 0.2) {
        const id = uid('s')
        commit({ ...plan, slabs: [...plan.slabs, { id, floor, rect: r }] })
        setSel({ kind: 'slab', id })
        setTool('select')
      }
    }
    setDrag(null)
  }

  const onWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    const sp = evPt(e)
    const before = toPlan(sp[0], sp[1])
    const k = Math.min(600, Math.max(4, view.k * (e.deltaY < 0 ? 1.15 : 1 / 1.15)))
    // keep the point under the mouse still
    setView({ k, cx: before[0] - (sp[0] - size.w / 2) / k, cy: before[1] + (sp[1] - size.h / 2) / k })
  }

  // keyboard: Esc ends a wall chain · Delete removes · Ctrl+Z / Ctrl+Shift+Z
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.closest('input, textarea, [contenteditable]')) return
      if (e.key === 'Escape') {
        finishChain()
        setSel(null)
        setScalePts([])
        setFloorCard(false)
      }
      // same keys as the 3D builder (no modifier)
      if (!e.metaKey && !e.ctrlKey && !e.altKey) {
        const k: Record<string, () => void> = {
          KeyH: () => setHand((h) => !h),
          KeyA: () => setHand(false),
          Equal: () => zoomBy(1.3),
          NumpadAdd: () => zoomBy(1.3),
          Minus: () => zoomBy(1 / 1.3),
          NumpadSubtract: () => zoomBy(1 / 1.3),
          Digit0: fit,
          KeyC: fit,
        }
        if (k[e.code]) {
          e.preventDefault()
          k[e.code]()
        }
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && sel && canEdit) remove()
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        if (dirty && canEdit) onSave()
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
      }
    }
    const onShift = (e: KeyboardEvent) => setShift(e.shiftKey)
    // hold Space + drag = slide the plan (owner 3 Jan 2027)
    const onSpace = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || (e.target as HTMLElement).closest('input, textarea, select, [contenteditable]')) return
      if (e.type === 'keydown') {
        e.preventDefault()
        if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur()
        if (!e.repeat) setSpace(true)
      } else setSpace(false)
    }
    const offSpace = () => setSpace(false)
    window.addEventListener('keydown', onSpace)
    window.addEventListener('keyup', onSpace)
    window.addEventListener('blur', offSpace)
    window.addEventListener('keydown', onKey)
    window.addEventListener('keydown', onShift)
    window.addEventListener('keyup', onShift)
    return () => {
      window.removeEventListener('keydown', onSpace)
      window.removeEventListener('keyup', onSpace)
      window.removeEventListener('blur', offSpace)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keydown', onShift)
      window.removeEventListener('keyup', onShift)
    }
  })

  // ── selection edits ────────────────────────────────────────────────────────
  const selRun: Run | null = sel?.kind === 'run' ? runOf(plan, sel.group) : null
  const selPanel: PlanWall | null = sel?.kind === 'panel' ? (plan.walls.find((w) => w.id === sel.id) ?? null) : null
  const selSlab = sel?.kind === 'slab' ? plan.slabs.find((s) => s.id === sel.id) : null
  const selCol = sel?.kind === 'column' ? plan.columns[sel.i] : null
  const selLabel = sel?.kind === 'label' ? (plan.labels ?? [])[sel.i] : null
  const selBg = sel?.kind === 'bg' ? (plan.backgrounds ?? []).find((b) => b.id === sel.id) : null
  const selStair = sel?.kind === 'stair' ? (plan.stairs ?? []).find((x) => x.id === sel.id) : null
  const selRoof = sel?.kind === 'roof' ? (plan.roofs ?? []).find((x) => x.id === sel.id) : null
  const selPart = sel?.kind === 'part' ? (plan.parts ?? []).find((x) => x.id === sel.id) : null
  const selPower = sel?.kind === 'power' ? (plan.power ?? []).find((x) => x.id === sel.id) : null
  const patchPower = (id: string, patch: Partial<PowerPoint>) => commit({ ...plan, power: (plan.power ?? []).map((x) => (x.id === id ? { ...x, ...patch } : x)) })
  const power = powerTotal(plan)
  const powerLine = `รวม ${power.watts.toLocaleString()} W ≈ ${power.amps.toFixed(1)} A (220 V)`
  const patchStair = (patch: Partial<PlanStair>) => selStair && commit({ ...plan, stairs: (plan.stairs ?? []).map((x) => (x.id === selStair.id ? { ...x, ...patch } : x)) })
  const patchRoof = (patch: Partial<NonNullable<PlanRoof['shape']>>) =>
    selRoof?.shape && commit({ ...plan, roofs: (plan.roofs ?? []).map((x) => (x.id === selRoof.id && x.shape ? { ...x, shape: { ...x.shape, ...patch } } : x)) })

  function remove() {
    if (!sel) return
    if (sel.kind === 'run') commit(replaceRun(plan, sel.group, null))
    if (sel.kind === 'panel') commit({ ...plan, walls: plan.walls.filter((w) => w.id !== sel.id) })
    if (sel.kind === 'slab') commit({ ...plan, slabs: plan.slabs.filter((s) => s.id !== sel.id), labels: (plan.labels ?? []).filter((l) => l.slab !== sel.id) })
    if (sel.kind === 'column') commit({ ...plan, columns: plan.columns.filter((_, i) => i !== sel.i) })
    if (sel.kind === 'label') commit({ ...plan, labels: (plan.labels ?? []).filter((_, i) => i !== sel.i) })
    if (sel.kind === 'bg') commit({ ...plan, backgrounds: (plan.backgrounds ?? []).filter((b) => b.id !== sel.id) })
    if (sel.kind === 'stair') commit({ ...plan, stairs: (plan.stairs ?? []).filter((x) => x.id !== sel.id) })
    if (sel.kind === 'roof') commit({ ...plan, roofs: (plan.roofs ?? []).filter((x) => x.id !== sel.id) })
    if (sel.kind === 'part') commit({ ...plan, parts: (plan.parts ?? []).filter((x) => x.id !== sel.id) })
    if (sel.kind === 'power') commit({ ...plan, power: (plan.power ?? []).filter((x) => x.id !== sel.id) })
    setSel(null)
  }

  const patchRun = (run: Run | null, keepSel = true) => {
    if (!sel || sel.kind !== 'run' || !run) return
    commit(replaceRun(plan, sel.group, run))
    if (!keepSel) setSel(null)
  }
  const patchPanels = (ids: string[], patch: Partial<PlanWall>) => commit({ ...plan, walls: plan.walls.map((w) => (ids.includes(w.id) ? { ...w, ...patch } : w)) })

  const setRunLength = (s: string) => {
    if (!selRun) return
    const len = parseLen(s, unit)
    if (!len) return
    const [ta, tb] = endTrims(plan, selRun)
    const next = resizeRun(selRun, len + ta + tb)
    if (!next) return showToast('สั้นลงจนตัดผ่านประตูหรือหน้าต่าง — ลบช่องเปิดก่อน', 'error')
    patchRun(next)
  }
  const setRunThick = (s: string) => {
    if (!selRun) return
    const t = parseLen(s, unit)
    if (!t || t > 1) return
    const c = (selRun.c0 + selRun.c1) / 2
    patchRun({ ...selRun, c0: r3(c - t / 2), c1: r3(c + t / 2), segs: selRun.segs.map((x) => ({ ...x, ids: [] })) })
  }

  const setSlabName = (name: string) => {
    if (!selSlab) return
    const r = normRect(selSlab.rect)
    const others = (plan.labels ?? []).filter((l) => l.slab !== selSlab.id)
    const labels = name.trim() ? [...others, { text: name.trim(), floor: selSlab.floor, x: r3((r[0] + r[2]) / 2), y: r3((r[1] + r[3]) / 2), slab: selSlab.id }] : others
    commit({ ...plan, slabs: plan.slabs.map((s) => (s.id === selSlab.id ? { ...s, name: name.trim() || undefined } : s)), labels })
  }
  const setSlabSize = (which: 'w' | 'd', s: string) => {
    if (!selSlab) return
    const v = parseLen(s, unit)
    if (!v) return
    const r = normRect(selSlab.rect)
    const rect: Rect = which === 'w' ? [r[0], r[1], r3(r[0] + v), r[3]] : [r[0], r[1], r[2], r3(r[1] + v)]
    commit({ ...plan, slabs: plan.slabs.map((x) => (x.id === selSlab.id ? { ...x, rect } : x)) })
  }

  const addFloor = () => {
    const top = plan.floors[plan.floors.length - 1]
    const level = (top?.level ?? 0) + 1
    commit({ ...plan, floors: [...plan.floors, { level, name: `ชั้น ${level}`, elevation: r3((top?.elevation ?? 0) + (top?.height ?? 3)), height: 3 }] })
    setFloor(level)
    setSel(null)
  }
  const patchFloor = (patch: Partial<(typeof plan.floors)[number]>) => {
    // storeys above move with a changed height
    let elev = 0
    const floors = plan.floors.map((f) => {
      const nf = f.level === floor ? { ...f, ...patch } : { ...f }
      nf.elevation = r3(elev)
      elev += nf.height
      return nf
    })
    commit({ ...plan, floors })
  }

  const addBackground = async (file: File) => {
    try {
      const blob = await resizeImage(file, { maxSide: 3000, quality: 0.85, reencode: true })
      const bmp = await createImageBitmap(blob)
      const aspect = bmp.height / bmp.width
      bmp.close()
      const path = await uploadPlanImage(projectId, blob)
      const b = floorBounds(plan, floor)
      const w = b ? Math.max(b[2] - b[0], 6) : 10
      const bg: PlanBackground = { id: uid('bg'), floor, path, x: b ? b[0] : 0, y: b ? b[1] + w * aspect : w * aspect, w: r3(w), h: r3(w * aspect), opacity: 0.5 }
      commit({ ...plan, backgrounds: [...(plan.backgrounds ?? []), bg] })
      setSel({ kind: 'bg', id: bg.id })
      setTool('scale')
      setScalePts([])
      fitted.current = false
      showToast('วางรูปแล้ว — แตะ 2 จุดบนรูปที่รู้ระยะจริง แล้วใส่ระยะ', 'success')
    } catch (e) {
      showToast((e as Error).message, 'error')
    }
  }
  const applyScale = () => {
    const bg = selBg ?? (plan.backgrounds ?? []).filter((b) => b.floor === floor).slice(-1)[0]
    const real = parseLen(scaleReal, unit)
    if (!bg || scalePts.length < 2 || !real) return
    const [a, b] = scalePts
    const measured = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (measured < 0.001) return
    const f = real / measured
    commit({
      ...plan,
      backgrounds: (plan.backgrounds ?? []).map((x) =>
        x.id === bg.id ? { ...x, x: r3(a[0] + (x.x - a[0]) * f), y: r3(a[1] + (x.y - a[1]) * f), w: r3(x.w * f), h: r3(x.h * f) } : x
      ),
    })
    setScalePts([])
    setScaleReal('')
    setTool('select')
    showToast('ตั้งสเกลแล้ว — วาดผนังทับรูปได้เลย', 'success')
  }

  // ── what is on screen ──────────────────────────────────────────────────────
  const onFloor = <T extends { floor: number }>(xs: T[] | undefined) => (xs ?? []).filter((x) => x.floor === floor)
  const below = plan.walls.filter((w) => w.floor === floor - 1)
  const runs = useMemo(() => {
    const gs = [...new Set(plan.walls.filter((w) => w.floor === floor).map(groupOf))]
    return gs.map((g) => runOf(plan, g)).filter((r): r is Run => !!r)
  }, [plan, floor])
  const bounds = floorBounds({ ...plan, guides: [], backgrounds: [] }, floor)
  const selGroup = sel?.kind === 'run' ? sel.group : selPanel ? groupOf(selPanel) : null
  const matrix = `matrix(${view.k} 0 0 ${-view.k} ${size.w / 2 - view.cx * view.k} ${size.h / 2 + view.cy * view.k})`

  const gridLines = useMemo(() => {
    const step = view.k > 60 ? 0.5 : view.k > 15 ? 1 : 5
    const [x0, y1] = toPlan(0, 0)
    const [x1, y0] = toPlan(size.w, size.h)
    const out: { x?: number; y?: number; major: boolean }[] = []
    for (let x = Math.floor(x0 / step) * step; x <= x1 && out.length < 400; x += step) out.push({ x, major: Math.abs(x % 5) < 1e-6 })
    for (let y = Math.floor(y0 / step) * step; y <= y1 && out.length < 800; y += step) out.push({ y, major: Math.abs(y % 5) < 1e-6 })
    return { out, x0, x1, y0, y1 }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, size])

  const preview: { rect: Rect; len: number; rot?: number; pivot?: Pt } | null = (() => {
    if (tool !== 'wall' || !chain || !hover) return null
    const run = newRun(floor, chain.start, hover, thick, fl.height, 'ผนัง', free)
    if (!run) return null
    return { rect: run.axis === 'x' ? [run.segs[0].from, run.c0, run.segs[0].to, run.c1] : [run.c0, run.segs[0].from, run.c1, run.segs[0].to], len: runLength(run), rot: run.rot, pivot: run.pivot }
  })()

  const typedLength = () => {
    const len = parseLen(lenInput, unit)
    if (!len || !chain) return
    const h = hover ?? [chain.start[0] + 1, chain.start[1]]
    const dx = h[0] - chain.start[0]
    const dy = h[1] - chain.start[1]
    const d = Math.hypot(dx, dy)
    const end: Pt = free && d > 0 ? [r3(chain.start[0] + (dx / d) * len), r3(chain.start[1] + (dy / d) * len)] : Math.abs(dx) >= Math.abs(dy) ? [r3(chain.start[0] + Math.sign(dx || 1) * len), chain.start[1]] : [chain.start[0], r3(chain.start[1] + Math.sign(dy || 1) * len)]
    placeWallTo(end, false)
  }

  // icons in groups, each with a tooltip saying what it does (owner 3 Jan 2027: the word list was confusing)
  const TOOL_INFO: Record<Exclude<Tool, 'scale'>, { label: string; icon: typeof Plus; tip: string }> = {
    select: { label: 'เลือก / ย้าย', icon: MousePointer2, tip: 'แตะของเพื่อเลือกและแก้ ลากเพื่อย้าย' },
    wall: { label: 'ผนัง', icon: PenLine, tip: 'แตะจุดเริ่ม แล้วแตะจุดต่อไปทีละจุด หรือพิมพ์ความยาว' },
    door: { label: 'ประตู', icon: DoorOpen, tip: 'แตะบนผนังตรงที่จะใส่ประตู' },
    window: { label: 'หน้าต่าง', icon: AppWindow, tip: 'แตะบนผนังตรงที่จะใส่หน้าต่าง' },
    arch: { label: 'ช่องทะลุ', icon: Columns2, tip: 'ช่องเปิดบนผนังที่ไม่มีบานประตู เช่น ทางเดินเชื่อมสองห้อง' },
    column: { label: 'เสา', icon: Square, tip: 'เสาโครงสร้าง แตะตรงที่เสาอยู่' },
    room: { label: projectType === 'booth' ? 'โซน' : 'ห้อง', icon: SquareDashed, tip: projectType === 'booth' ? 'ลากเป็นสี่เหลี่ยมแบ่งโซนในบูธ แล้วตั้งชื่อ' : 'ลากเป็นสี่เหลี่ยมเป็นพื้นห้อง แล้วตั้งชื่อ' },
    stair: { label: 'บันได', icon: Footprints, tip: 'ลากสี่เหลี่ยมตรงที่บันไดอยู่ ขึ้นตามด้านยาว' },
    roof: { label: 'หลังคา', icon: House, tip: 'ลากครอบตัวบ้าน แล้วเลือกทรงหลังคา' },
    label: { label: 'ข้อความ', icon: Type, tip: 'แตะตรงที่จะวางป้ายข้อความบนแปลน' },
    power: { label: 'ไฟ / ปลั๊ก', icon: Plug, tip: 'แตะตรงที่จะมีปลั๊ก ไฟ สปอตไลท์ หรือจุดรับไฟจากงาน ระบบรวมวัตต์และแอมป์ให้' },
  }
  const toolGroups = (projectType === 'booth'
    ? [['select'], ['wall', 'column'], ['room', 'label'], ['power']]
    : [['select'], ['wall', 'door', 'window', 'arch'], ['column', 'room', 'stair', 'roof', 'label']]
  ).map((g) => g.map((v) => ({ value: v as Tool, ...TOOL_INFO[v as Exclude<Tool, 'scale'>] })))
  const hint: Record<Tool, string> = {
    select: 'แตะเพื่อเลือก · ลากเพื่อย้าย · ลากพื้นที่ว่างเพื่อเลื่อน · ล้อเมาส์/สองนิ้วเพื่อซูม · แตะผนังซ้ำเพื่อเลือกทีละช่วง',
    wall: (chain ? 'แตะจุดถัดไป หรือพิมพ์ความยาวแล้วกด Enter · กด Esc หรือแตะจุดเริ่มเพื่อจบ' : 'แตะจุดเริ่มผนัง (ดูดเข้าปลายผนังและตาราง)') + (free ? '' : ' · กด Shift ค้างหรือเปิด "ผนังเอียง" เพื่อวาดเอียง'),
    door: 'แตะบนผนังตรงที่จะใส่ประตู',
    window: 'แตะบนผนังตรงที่จะใส่หน้าต่าง',
    arch: 'แตะบนผนังตรงที่จะเปิดช่องโล่ง',
    column: 'แตะตรงที่จะวางเสา',
    room: 'ลากเป็นสี่เหลี่ยมเพื่อวางพื้นห้อง แล้วตั้งชื่อ',
    stair: 'ลากเป็นสี่เหลี่ยมตรงที่บันไดอยู่ — ขึ้นตามด้านยาว แก้ทิศ/จำนวนขั้นได้ด้านขวา',
    roof: 'ลากครอบตัวบ้านเพื่อวางหลังคา แล้วเลือกทรงด้านขวา (ดูได้ในแท็บ 3D)',
    label: 'แตะตรงที่จะวางข้อความ',
    power: 'เลือกชนิดด้านล่าง แล้วแตะตรงที่จะวาง แตะได้หลายจุด · กด เลือก / ย้าย เมื่อวางครบ',
    scale: scalePts.length < 2 ? `แตะจุดที่ ${scalePts.length + 1} บนรูป (2 จุดที่รู้ระยะจริง)` : 'ใส่ระยะจริงของ 2 จุดนี้ด้านขวา',
  }

  const deleteLabel: Record<string, string> = { run: 'ลบผนังเส้นนี้', panel: 'ลบช่วงนี้', slab: projectType === 'booth' ? 'ลบโซน' : 'ลบพื้นห้อง', column: 'ลบเสา', label: 'ลบข้อความ', bg: 'เอารูปออก', stair: 'ลบบันได', roof: 'ลบหลังคา', part: 'ลบชิ้นนี้', power: 'ลบจุดไฟนี้' }
  const info = sel || tool === 'scale'
  const zoomPct = Math.round((view.k / (fitK.current || view.k)) * 100)

  return (
    <div className="aoo-stack-sm">
      {conflict && (
        <Alert tone="warning" title="มีคนแก้แปลนนี้พร้อมกัน">
          การแก้ของคุณยังไม่ได้บันทึก — โหลดหน้าใหม่เพื่อดูแปลนล่าสุด (การแก้ที่ยังไม่บันทึกจะหาย)
          <div className="mt-2">
            <Button size="sm" onClick={() => window.location.reload()}>โหลดใหม่</Button>
          </div>
        </Alert>
      )}

      {/* header: state · one Save · ⋯ (import) — 3D-BUILDER.md */}
      <div className="d3-toolbar">
        <span className="text-xs text-gray-400">{!canEdit ? 'ดูอย่างเดียว' : dirty ? 'มีการแก้ที่ยังไม่บันทึก' : 'บันทึกแล้ว'}</span>
        {canEdit && (
          <span className="ml-auto flex items-center gap-2">
            <Button icon={Save} onClick={onSave} loading={saving} disabled={!dirty || conflict} aria-label="บันทึก (Ctrl/⌘ S)">
              บันทึก
            </Button>
            <input
              ref={sketchPick}
              type="file"
              accept="image/*"
              hidden
              aria-label="รูปแบบเขียนมือ"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void addBackground(f)
                e.target.value = ''
              }}
            />
            <ActionMenu
              label="เมนูอื่น"
              minWidth={240}
              items={[
                { label: 'ใส่รูปแบบเขียนมือเป็นพื้นหลัง', icon: 'ImagePlus', onSelect: () => sketchPick.current?.click() },
                { label: 'นำเข้าแปลนจาก AutoCAD (DXF)', icon: 'FileUp', onSelect: () => setDxfOpen(true) },
              ]}
              trigger={({ onClick }) => <IconTip icon={MoreHorizontal} label="เมนูอื่น" onClick={() => onClick({ currentTarget: wrap.current } as unknown as React.MouseEvent<HTMLElement>)} />}
            />
          </span>
        )}
      </div>

      {/* category row: what you add on the plan = the drawing tools */}
      {canEdit && (
        <div className="d3-catrow" role="group" aria-label="เครื่องมือวาด">
          {toolGroups.map((g, gi) => (
            <Fragment key={gi}>
              {gi > 0 && <span className="d3-catrow__sep" aria-hidden />}
              {g.map((t) => (
                <CatTool key={t.value} icon={t.icon} name={t.label} tip={<><b>{t.label}</b><br />{t.tip}</>} on={(tool === 'scale' ? 'select' : tool) === t.value} onClick={() => (setTool(t.value), finishChain(), setScalePts([]))} />
              ))}
            </Fragment>
          ))}
        </div>
      )}

      <div className="d3-planwrap">
        <div ref={wrap} className="d3-plan">
          <FloorStack
            className="d3-float--corner"
            allowAll={false}
            floors={plan.floors}
            value={`f${floor}`}
            onChange={(v) => (setFloor(Number(v.slice(1))), setSel(null), finishChain())}
            onAdd={canEdit ? addFloor : undefined}
          />
          <svg
            ref={svg}
            width={size.w}
            height={size.h}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onPointerLeave={() => setHover(null)}
            onWheel={onWheel}
            onDoubleClick={() => tool === 'wall' && finishChain()}
            onContextMenu={(e) => (e.preventDefault(), finishChain())}
            data-tool={tool}
            data-pan={space || hand || drag?.mode === 'pan' || undefined}
          >
            <g transform={matrix}>
              {gridLines.out.map((g, i) =>
                g.x != null ? (
                  <line key={i} x1={g.x} x2={g.x} y1={gridLines.y0} y2={gridLines.y1} className="d3-plan__grid" data-major={g.major} vectorEffect="non-scaling-stroke" />
                ) : (
                  <line key={i} y1={g.y} y2={g.y} x1={gridLines.x0} x2={gridLines.x1} className="d3-plan__grid" data-major={g.major} vectorEffect="non-scaling-stroke" />
                )
              )}
              {onFloor(plan.backgrounds).map((b) =>
                bgUrls[b.path] ? (
                  <g key={b.id} transform={`translate(${b.x} ${b.y}) scale(1 -1)`} opacity={b.opacity}>
                    <image href={bgUrls[b.path]} width={b.w} height={b.h} preserveAspectRatio="none" />
                    {sel?.kind === 'bg' && sel.id === b.id && <rect width={b.w} height={b.h} className="d3-plan__selbox" vectorEffect="non-scaling-stroke" />}
                  </g>
                ) : null
              )}
              {onFloor(plan.guides).map((g, gi) => (
                <path key={gi} className="d3-plan__guide" vectorEffect="non-scaling-stroke" d={g.segs.map((s) => `M${s[0]} ${s[1]}L${s[2]} ${s[3]}`).join('')} />
              ))}
              {onFloor(plan.slabs).map((s) => {
                const r = normRect(s.rect)
                return <rect key={s.id} x={r[0]} y={r[1]} width={r[2] - r[0]} height={r[3] - r[1]} className="d3-plan__slab" data-sel={sel?.kind === 'slab' && sel.id === s.id} vectorEffect="non-scaling-stroke" />
              })}
              {below.map((w) => {
                const r = normRect(w.rect)
                return <rect key={w.id} x={r[0]} y={r[1]} width={r[2] - r[0]} height={r[3] - r[1]} className="d3-plan__below" transform={turnAttr(w)} />
              })}
              {onFloor(plan.parts).filter((x) => x.kind !== 'ghostbox').map((x) => {
                const r = normRect(x.rect)
                return <rect key={x.id} x={r[0]} y={r[1]} width={r[2] - r[0]} height={r[3] - r[1]} className="d3-plan__part" data-kind={x.kind} data-sel={sel?.kind === 'part' && sel.id === x.id} vectorEffect="non-scaling-stroke" />
              })}
              {onFloor(plan.stairs).map((st) => {
                const r = normRect(st.rect)
                const c: Pt = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]
                const h = Math.min(r[2] - r[0], r[3] - r[1]) * 0.35
                const v: Pt = st.dir === 'n' ? [0, 1] : st.dir === 's' ? [0, -1] : st.dir === 'e' ? [1, 0] : [-1, 0]
                const len = (st.dir === 'n' || st.dir === 's' ? r[3] - r[1] : r[2] - r[0]) * 0.4
                const tip: Pt = [c[0] + v[0] * len, c[1] + v[1] * len]
                const tail: Pt = [c[0] - v[0] * len, c[1] - v[1] * len]
                const n: Pt = [-v[1] * h * 0.5, v[0] * h * 0.5]
                const back: Pt = [tip[0] - v[0] * h * 0.6, tip[1] - v[1] * h * 0.6]
                return (
                  <g key={st.id}>
                    {stairSteps(st).map((b, i) => (
                      <rect key={i} x={b.rect[0]} y={b.rect[1]} width={b.rect[2] - b.rect[0]} height={b.rect[3] - b.rect[1]} className="d3-plan__stair" data-sel={sel?.kind === 'stair' && sel.id === st.id} vectorEffect="non-scaling-stroke" />
                    ))}
                    <path className="d3-plan__arrow" vectorEffect="non-scaling-stroke" d={`M${tail[0]} ${tail[1]}L${tip[0]} ${tip[1]}M${back[0] + n[0]} ${back[1] + n[1]}L${tip[0]} ${tip[1]}L${back[0] - n[0]} ${back[1] - n[1]}`} />
                  </g>
                )
              })}
              {plan.walls.filter((w) => w.floor === floor).map((w) => {
                const r = normRect(w.rect)
                return (
                  <rect
                    key={w.id}
                    transform={turnAttr(w)}
                    x={r[0]}
                    y={r[1]}
                    width={Math.max(r[2] - r[0], 0.001)}
                    height={Math.max(r[3] - r[1], 0.001)}
                    className="d3-plan__wall"
                    data-type={w.type}
                    data-estimate={!!w.estimate}
                    data-locked={!!w.locked}
                    data-sel={selPanel ? selPanel.id === w.id : selGroup === groupOf(w)}
                    vectorEffect="non-scaling-stroke"
                  />
                )
              })}
              {plan.walls.filter((w) => w.floor === floor && w.type === 'door').map((w) => {
                // plan symbol: leaf + quarter swing on the +side of the wall
                const r = normRect(w.rect)
                const d = axisOf(r) === 'x'
                  ? `M${r[0]} ${r[3]}L${r[0]} ${r[3] + (r[2] - r[0])}A${r[2] - r[0]} ${r[2] - r[0]} 0 0 0 ${r[2]} ${r[3]}`
                  : `M${r[2]} ${r[1]}L${r[2] + (r[3] - r[1])} ${r[1]}A${r[3] - r[1]} ${r[3] - r[1]} 0 0 1 ${r[2]} ${r[3]}`
                return <path key={`sw-${w.id}`} d={d} className="d3-plan__swing" transform={turnAttr(w)} vectorEffect="non-scaling-stroke" />
              })}
              {onFloor(plan.columns).map((c, i) => (
                <rect key={i} x={c.x - c.size / 2} y={c.y - c.size / 2} width={c.size} height={c.size} className="d3-plan__column" data-sel={sel?.kind === 'column' && plan.columns[sel.i] === c} vectorEffect="non-scaling-stroke" />
              ))}
              {isTop && (plan.roofs ?? []).map((rf) => {
                const r = roofRect(rf)
                if (!r) return null
                const sh = rf.shape
                const ir = sh ? normRect(sh.rect) : null
                const ridge = sh && ir && sh.kind !== 'flat' && sh.kind !== 'shed'
                  ? sh.axis === 'x'
                    ? `M${sh.kind === 'hip' ? ir[0] + (ir[3] - ir[1]) / 2 : r[0]} ${(ir[1] + ir[3]) / 2}L${sh.kind === 'hip' ? ir[2] - (ir[3] - ir[1]) / 2 : r[2]} ${(ir[1] + ir[3]) / 2}`
                    : `M${(ir[0] + ir[2]) / 2} ${sh.kind === 'hip' ? ir[1] + (ir[2] - ir[0]) / 2 : r[1]}L${(ir[0] + ir[2]) / 2} ${sh.kind === 'hip' ? ir[3] - (ir[2] - ir[0]) / 2 : r[3]}`
                  : null
                const on = sel?.kind === 'roof' && sel.id === rf.id
                return (
                  <g key={rf.id}>
                    <rect x={r[0]} y={r[1]} width={r[2] - r[0]} height={r[3] - r[1]} className="d3-plan__roof" data-sel={on} vectorEffect="non-scaling-stroke" />
                    {ridge && <path d={ridge} className="d3-plan__roof" data-sel={on} vectorEffect="non-scaling-stroke" />}
                  </g>
                )
              })}
              {preview && <rect x={preview.rect[0]} y={preview.rect[1]} width={preview.rect[2] - preview.rect[0]} height={preview.rect[3] - preview.rect[1]} transform={turnAttr(preview)} className="d3-plan__preview" vectorEffect="non-scaling-stroke" />}
              {drag?.mode === 'room' && hover && (() => {
                const r = normRect([drag.from[0], drag.from[1], hover[0], hover[1]])
                return <rect x={r[0]} y={r[1]} width={r[2] - r[0]} height={r[3] - r[1]} className="d3-plan__preview" vectorEffect="non-scaling-stroke" />
              })()}
              {scalePts.length > 0 && (
                <path className="d3-plan__measure" vectorEffect="non-scaling-stroke" d={`M${scalePts[0][0]} ${scalePts[0][1]}L${(scalePts[1] ?? hover ?? scalePts[0])[0]} ${(scalePts[1] ?? hover ?? scalePts[0])[1]}`} />
              )}
            </g>

            {/* power points in screen space: a dot + the kind's icon */}
            {onFloor(plan.power).map((x) => {
              const [sx, sy] = toScreen(x.x, x.y)
              const Icon = POWER_ICON[x.kind]
              return (
                <g key={x.id} className="d3-plan__power" data-kind={x.kind} data-sel={sel?.kind === 'power' && sel.id === x.id}>
                  <circle cx={sx} cy={sy} r={11} />
                  <Icon x={sx - 7} y={sy - 7} width={14} height={14} />
                </g>
              )
            })}
            {/* text in screen space (the plan group is flipped) */}
            {onFloor(plan.labels).map((l, i) => {
              const [x, y] = toScreen(l.x, l.y)
              const idx = (plan.labels ?? []).indexOf(l)
              return (
                <text key={i} x={x} y={y} className="d3-plan__label" data-sel={sel?.kind === 'label' && sel.i === idx} textAnchor="middle" dominantBaseline="middle">
                  {l.text}
                </text>
              )
            })}
            {showDims &&
              runs.map((run) => {
                const len = centreLength(plan, run)
                if (len * view.k < 44) return null
                const a0 = run.segs[0].from + endTrims(plan, run)[0]
                const mid = a0 + len / 2
                const c = (run.c0 + run.c1) / 2
                if (run.rot) {
                  const [wx, wy] = turn([mid, run.c1 + 0.15], run.pivot ?? [mid, run.c1], run.rot)
                  const [sx, sy] = toScreen(wx, wy)
                  const deg = ((-run.rot % 180) + 270) % 180 - 90 // keep the text upright
                  return (
                    <text key={run.group} x={sx} y={sy} className="d3-plan__dim" data-estimate={est0(run)} textAnchor="middle" transform={`rotate(${deg} ${sx} ${sy})`}>
                      {fmtLen(len, unit)}
                    </text>
                  )
                }
                const [x, y] = run.axis === 'x' ? toScreen(mid, run.c1) : toScreen(run.c0, mid)
                const est = run.segs.some((s) => s.estimate)
                return (
                  <text
                    key={run.group}
                    x={run.axis === 'x' ? x : x - 8}
                    y={run.axis === 'x' ? y - 8 : y}
                    className="d3-plan__dim"
                    data-estimate={est}
                    textAnchor="middle"
                    transform={run.axis === 'y' ? `rotate(-90 ${x - 8} ${y})` : undefined}
                    data-c={c}
                  >
                    {est ? '~' : ''}
                    {fmtLen(len, unit)}
                  </text>
                )
              })}
            {preview && hover && (() => {
              const [x, y] = toScreen(hover[0], hover[1])
              return (
                <text x={x + 12} y={y - 12} className="d3-plan__dim" data-live>
                  {fmtLen(preview.len, unit)}
                </text>
              )
            })()}
            {hover && (tool === 'wall' || tool === 'column' || tool === 'room' || tool === 'stair' || tool === 'roof') && (() => {
              const [x, y] = toScreen(hover[0], hover[1])
              return <circle cx={x} cy={y} r={4} className="d3-plan__cursor" />
            })()}
            {scalePts.map((p, i) => {
              const [x, y] = toScreen(p[0], p[1])
              return <circle key={i} cx={x} cy={y} r={5} className="d3-plan__cursor" />
            })}
          </svg>
          {!plan.walls.length && !plan.slabs.length && !(plan.backgrounds ?? []).length && canEdit && (
            <div className="d3-plan__empty">
              <p>ยังไม่มีแปลน — เลือก &quot;ผนัง&quot; แล้วแตะจุดเริ่ม หรือนำเข้าไฟล์ DXF หรือใส่รูปแบบเขียนมือแล้ววาดทับ</p>
            </div>
          )}

          {/* right rail: card 1 tools · card 2 zoom */}
          <div className="d3-rail">
            <div className="d3-rail__card" role="group" aria-label="เครื่องมือ">
              {canEdit && <RailTool icon={Undo2} name="ย้อน" label="ย้อนกลับ" cap="Ctrl/⌘ Z" onClick={undo} disabled={!past.length} />}
              {canEdit && <RailTool icon={Redo2} name="ทำซ้ำ" label="ทำซ้ำ" cap="Ctrl/⌘ Shift Z" onClick={redo} disabled={!future.length} />}
              <RailTool icon={Hand} name="เลื่อน" label="ลากเพื่อเลื่อนแปลน หรือกด Space ค้าง" cap="H" on={hand || space} onClick={() => setHand((h) => !h)} />
              <RailTool icon={Ruler} name="ระยะ" label={showDims ? 'ซ่อนตัวเลขระยะ' : 'แสดงตัวเลขระยะ'} on={showDims} onClick={() => setShowDims(!showDims)} />
              <RailTool icon={RulerDimensionLine} name={unit === 'm' ? 'เมตร' : 'ซม.'} label={unit === 'm' ? 'กำลังใช้เมตร — แตะเพื่อเปลี่ยนเป็นเซนติเมตร' : 'กำลังใช้เซนติเมตร — แตะเพื่อเปลี่ยนเป็นเมตร'} onClick={() => setUnit(unit === 'm' ? 'cm' : 'm')} />
              {canEdit && projectType === 'booth'
                ? <RailTool icon={Store} name="บูธ" label="ตั้งค่าบูธ: ขนาด ด้านที่เปิด ความสูงที่งานกำหนด" onClick={() => setBoothOpen(true)} />
                : <RailTool icon={Layers} name="ชั้น" label="ชื่อและความสูงของชั้นนี้" on={floorCard && !info} onClick={() => (setSel(null), setFloorCard((f) => !f))} />}
            </div>
            <div className="d3-rail__card" role="group" aria-label="มุมมอง">
              <RailTool icon={Focus} name="กึ่งกลาง" label="จัดแปลนชั้นนี้ให้อยู่กลางจอ" cap="C" onClick={fit} />
              <RailTool icon={ZoomIn} name="ซูมเข้า" label="ซูมเข้า หรือหมุนล้อเมาส์" cap="+" onClick={() => zoomBy(1.3)} />
              <HelpTooltip variant="tooltip" delay={250} triggerStyle={{}} content="ดูทั้งชั้น (0)">
                <button type="button" className="d3-railtool d3-railtool--pct" aria-label="ดูทั้งชั้น" onClick={(e) => (fit(), e.currentTarget.blur())}>{zoomPct}%</button>
              </HelpTooltip>
              <RailTool icon={ZoomOut} name="ซูมออก" label="ซูมออก หรือหมุนล้อเมาส์" cap="−" onClick={() => zoomBy(1 / 1.3)} />
            </div>
          </div>

          {/* beside the rail: facts and settings of what is selected (or of this floor) */}
          {(info || floorCard) && (
            <div className="d3-card--info">
              <div className="d3-actcard">
          {selRun && (
            <>
              <h4 className="font-semibold text-gray-800">{selRun.name || 'ผนัง'}</h4>
              <Field label="ชื่อ">
                <Input key={`n-${selRun.group}`} defaultValue={selRun.name} onBlur={(e) => e.target.value !== selRun.name && patchRun({ ...selRun, name: e.target.value })} readOnly={!canEdit} />
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label={`ยาว (${unit === 'cm' ? 'ซม.' : 'ม.'})`}>
                  <Input key={`l-${selRun.group}-${centreLength(plan, selRun)}-${unit}`} inputMode="decimal" defaultValue={unit === 'cm' ? Math.round(centreLength(plan, selRun) * 100) : centreLength(plan, selRun).toFixed(2)} onBlur={(e) => setRunLength(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && setRunLength((e.target as HTMLInputElement).value)} readOnly={!canEdit} />
                </Field>
                <Field label={`หนา (${unit === 'cm' ? 'ซม.' : 'ม.'})`}>
                  <Input key={`t-${selRun.group}-${selRun.c1 - selRun.c0}-${unit}`} inputMode="decimal" defaultValue={unit === 'cm' ? Math.round((selRun.c1 - selRun.c0) * 100) : r3(selRun.c1 - selRun.c0)} onBlur={(e) => setRunThick(e.target.value)} readOnly={!canEdit} />
                </Field>
              </div>
              <Field label="สูง (ม.)">
                <Input key={`h-${selRun.group}-${selRun.height}`} inputMode="decimal" defaultValue={selRun.height} onBlur={(e) => { const v = Number(e.target.value); if (v > 0 && v < 20 && v !== selRun.height) patchRun({ ...selRun, height: v }) }} readOnly={!canEdit} />
              </Field>
              {selRun.segs.some((s) => s.type !== 'wall') && (
                <div className="aoo-stack-sm">
                  <span className="text-xs text-gray-500">ช่องเปิดในผนังนี้</span>
                  {selRun.segs.map((s, i) =>
                    s.type === 'wall' ? null : (
                      <div key={i} className="d3-toolbar">
                        <span className="text-sm">{KIND_LABEL[s.type]} กว้าง {fmtLen(s.to - s.from, unit)}</span>
                        {canEdit && <Button variant="ghost" size="sm" onClick={() => patchRun(fillOpening(selRun, i))}>ปิดเป็นผนัง</Button>}
                      </div>
                    )
                  )}
                </div>
              )}
              <WallFlags
                locked={selRun.segs.every((s) => s.locked)}
                reason={selRun.segs.find((s) => s.locked)?.lockReason ?? ''}
                estimate={selRun.segs.every((s) => s.estimate)}
                canEdit={canEdit}
                onChange={(p) => patchPanels(panelsOf(plan, selRun.group).map((w) => w.id), p)}
              />
              <p className="text-xs text-gray-400">แตะผนังเส้นนี้อีกครั้งเพื่อแก้ทีละช่วง</p>
            </>
          )}

          {selPanel && (
            <>
              <h4 className="font-semibold text-gray-800">{KIND_LABEL[selPanel.type]} · ช่วงเดียว</h4>
              <p className="text-sm text-gray-600">กว้าง {fmtLen(Math.max(Math.abs(selPanel.rect[2] - selPanel.rect[0]), Math.abs(selPanel.rect[3] - selPanel.rect[1])), unit)}</p>
              {canEdit && (
                <Segmented
                  value={selPanel.type}
                  onChange={(v) => {
                    const t = v as WallKind
                    patchPanels([selPanel.id], t === 'wall' ? { type: t, sill: undefined, head: undefined } : { type: t, sill: t === 'window' ? OPENING_DEFAULT.window.sill : undefined, head: OPENING_DEFAULT[t].head })
                  }}
                  options={(['wall', 'door', 'window', 'arch'] as WallKind[]).map((k) => ({ value: k, label: KIND_LABEL[k] }))}
                />
              )}
              {selPanel.type === 'window' && (
                <div className="grid grid-cols-2 gap-2">
                  <Field label="ขอบล่าง (ม.)">
                    <Input key={`s-${selPanel.id}`} inputMode="decimal" defaultValue={selPanel.sill ?? 0.9} onBlur={(e) => patchPanels([selPanel.id], { sill: Number(e.target.value) || 0 })} readOnly={!canEdit} />
                  </Field>
                  <Field label="ขอบบน (ม.)">
                    <Input key={`hd-${selPanel.id}`} inputMode="decimal" defaultValue={selPanel.head ?? 2.05} onBlur={(e) => patchPanels([selPanel.id], { head: Number(e.target.value) || 2.05 })} readOnly={!canEdit} />
                  </Field>
                </div>
              )}
              <WallFlags locked={!!selPanel.locked} reason={selPanel.lockReason ?? ''} estimate={!!selPanel.estimate} canEdit={canEdit} onChange={(p) => patchPanels([selPanel.id], p)} />
            </>
          )}

          {selSlab && (
            <>
              <h4 className="font-semibold text-gray-800">พื้นห้อง</h4>
              <Field label="ชื่อห้อง (โชว์ใน 3D)">
                <Input key={`sn-${selSlab.id}`} autoFocus={!selSlab.name} defaultValue={selSlab.name ?? ''} placeholder="เช่น ห้องนอน" onBlur={(e) => e.target.value !== (selSlab.name ?? '') && setSlabName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} readOnly={!canEdit} />
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label={`กว้าง (${unit === 'cm' ? 'ซม.' : 'ม.'})`}>
                  <Input key={`sw-${selSlab.id}-${selSlab.rect.join()}-${unit}`} inputMode="decimal" defaultValue={unit === 'cm' ? Math.round(Math.abs(selSlab.rect[2] - selSlab.rect[0]) * 100) : Math.abs(selSlab.rect[2] - selSlab.rect[0]).toFixed(2)} onBlur={(e) => setSlabSize('w', e.target.value)} readOnly={!canEdit} />
                </Field>
                <Field label={`ลึก (${unit === 'cm' ? 'ซม.' : 'ม.'})`}>
                  <Input key={`sd-${selSlab.id}-${selSlab.rect.join()}-${unit}`} inputMode="decimal" defaultValue={unit === 'cm' ? Math.round(Math.abs(selSlab.rect[3] - selSlab.rect[1]) * 100) : Math.abs(selSlab.rect[3] - selSlab.rect[1]).toFixed(2)} onBlur={(e) => setSlabSize('d', e.target.value)} readOnly={!canEdit} />
                </Field>
              </div>
            </>
          )}

          {selCol && sel?.kind === 'column' && (
            <>
              <h4 className="font-semibold text-gray-800">เสา</h4>
              <Field label={`ขนาด (${unit === 'cm' ? 'ซม.' : 'ม.'})`}>
                <Input key={`c-${sel.i}-${selCol.size}-${unit}`} inputMode="decimal" defaultValue={unit === 'cm' ? Math.round(selCol.size * 100) : selCol.size} onBlur={(e) => { const v = parseLen(e.target.value, unit); if (v && v < 2) commit({ ...plan, columns: plan.columns.map((c, i) => (i === sel.i ? { ...c, size: v } : c)) }) }} readOnly={!canEdit} />
              </Field>
            </>
          )}

          {selPower && (
            <>
              <h4 className="font-semibold text-gray-800">{POWER_KINDS.find((k) => k.value === selPower.kind)?.label ?? 'จุดไฟ'}</h4>
              <div className="aoo-chips" role="group" aria-label="ชนิด">
                {POWER_KINDS.map((k) => (
                  <button key={k.value} type="button" className="aoo-chip" aria-pressed={selPower.kind === k.value} disabled={!canEdit} onClick={() => patchPower(selPower.id, { kind: k.value, watts: k.watts })}>
                    {k.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Field label="กินไฟ (วัตต์)">
                  <Input key={`pw-${selPower.id}-${selPower.watts}`} inputMode="numeric" defaultValue={selPower.watts} onBlur={(e) => { const v = Math.max(0, Math.round(Number(e.target.value) || 0)); if (v !== selPower.watts) patchPower(selPower.id, { watts: v }) }} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} readOnly={!canEdit} />
                </Field>
                <Field label="ชื่อเรียก (ไม่ใส่ก็ได้)">
                  <Input key={`pl-${selPower.id}`} defaultValue={selPower.label ?? ''} placeholder="เช่น ปลั๊กทีวี" onBlur={(e) => e.target.value !== (selPower.label ?? '') && patchPower(selPower.id, { label: e.target.value.trim() || undefined })} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} readOnly={!canEdit} />
                </Field>
              </div>
              <p className="text-xs text-gray-500">ทั้งบูธ {(plan.power ?? []).length} จุด · {powerLine}</p>
            </>
          )}

          {selLabel && sel?.kind === 'label' && (
            <>
              <h4 className="font-semibold text-gray-800">ข้อความ</h4>
              <Field label="ข้อความ">
                <Input key={`lb-${sel.i}`} autoFocus defaultValue={selLabel.text} onBlur={(e) => e.target.value.trim() && e.target.value !== selLabel.text && commit({ ...plan, labels: (plan.labels ?? []).map((l, i) => (i === sel.i ? { ...l, text: e.target.value.trim() } : l)) })} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} readOnly={!canEdit} />
              </Field>
            </>
          )}

          {(selBg || tool === 'scale') && (
            <>
              <h4 className="font-semibold text-gray-800">รูปแบบเขียนมือ</h4>
              {selBg && canEdit && (
                <Segmented
                  value={String(selBg.opacity)}
                  onChange={(v) => commit({ ...plan, backgrounds: (plan.backgrounds ?? []).map((b) => (b.id === selBg.id ? { ...b, opacity: Number(v) } : b)) })}
                  options={[{ value: '0.3', label: 'จาง' }, { value: '0.5', label: 'กลาง' }, { value: '0.8', label: 'ชัด' }]}
                />
              )}
              {canEdit && tool !== 'scale' && (
                <Button variant="secondary" size="sm" icon={Ruler} onClick={() => (setTool('scale'), setScalePts([]))}>ตั้งสเกลจากระยะจริง</Button>
              )}
              {tool === 'scale' && scalePts.length === 2 && (
                <>
                  <p className="text-sm">ระยะบนรูปตอนนี้ {fmtLen(Math.hypot(scalePts[1][0] - scalePts[0][0], scalePts[1][1] - scalePts[0][1]), unit)}</p>
                  <Field label={`ระยะจริง (${unit === 'cm' ? 'ซม.' : 'ม.'})`}>
                    <Input autoFocus inputMode="decimal" value={scaleReal} onChange={(e) => setScaleReal(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && applyScale()} />
                  </Field>
                  <Button size="sm" onClick={applyScale}>ตั้งสเกล</Button>
                </>
              )}
            </>
          )}

          {selStair && (
            <>
              <h4 className="font-semibold text-gray-800">{selStair.name || 'บันได'}</h4>
              <Field label="ทิศขึ้น (มองจากบน)">
                <Segmented
                  value={selStair.dir}
                  onChange={(v) => canEdit && patchStair({ dir: v as PlanStair['dir'] })}
                  options={[{ value: 'n', label: 'ขึ้นบน' }, { value: 's', label: 'ลงล่าง' }, { value: 'e', label: 'ไปขวา' }, { value: 'w', label: 'ไปซ้าย' }]}
                />
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="จำนวนขั้น">
                  <Input key={`stn-${selStair.id}-${selStair.steps}`} inputMode="numeric" defaultValue={selStair.steps} onBlur={(e) => { const v = Math.round(Number(e.target.value)); if (v >= 1 && v <= 60 && v !== selStair.steps) patchStair({ steps: v }) }} readOnly={!canEdit} />
                </Field>
                <Field label="สูงถึง (ม.)">
                  <Input key={`stt-${selStair.id}-${selStair.to}`} inputMode="decimal" defaultValue={selStair.to} onBlur={(e) => { const v = Number(e.target.value); if (v > selStair.from && v < 20 && v !== selStair.to) patchStair({ to: v }) }} readOnly={!canEdit} />
                </Field>
                <Field label="เริ่มที่ (ม.)">
                  <Input key={`stf-${selStair.id}-${selStair.from}`} inputMode="decimal" defaultValue={selStair.from} onBlur={(e) => { const v = Number(e.target.value); if (v >= 0 && v < selStair.to && v !== selStair.from) patchStair({ from: v }) }} readOnly={!canEdit} />
                </Field>
                <Field label={`กว้าง × ยาว`}>
                  <span className="text-sm text-gray-600">{fmtLen(Math.abs(selStair.rect[2] - selStair.rect[0]), unit)} × {fmtLen(Math.abs(selStair.rect[3] - selStair.rect[1]), unit)}</span>
                </Field>
              </div>
              <p className="text-xs text-gray-500">ขั้นละ {Math.round(((selStair.to - selStair.from) / Math.max(1, selStair.steps)) * 100)} ซม. (ปกติ 15–18 ซม.) · พักบันไดหรือเลี้ยว = วาดบันไดอีกช่วงต่อกัน ตั้ง &quot;เริ่มที่&quot; ให้เท่ากับความสูงที่ช่วงแรกจบ</p>
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <Toggle checked={selStair.solid !== false} onChange={(v) => canEdit && patchStair({ solid: v })} aria-label="บันไดทึบ" disabled={!canEdit} />
                ทึบถึงพื้น (ปิด = ขั้นลอย)
              </label>
            </>
          )}

          {selRoof && (
            <>
              <h4 className="font-semibold text-gray-800">{selRoof.name || 'หลังคา'}</h4>
              {selRoof.shape ? (
                <>
                  <Field label="ทรง">
                    <Segmented
                      value={selRoof.shape.kind}
                      onChange={(v) => canEdit && patchRoof({ kind: v as NonNullable<PlanRoof['shape']>['kind'] })}
                      options={[{ value: 'gable', label: 'จั่ว' }, { value: 'hip', label: 'ปั้นหยา' }, { value: 'shed', label: 'เพิงหมาแหงน' }, { value: 'flat', label: 'แบน' }]}
                    />
                  </Field>
                  {selRoof.shape.kind !== 'flat' && (
                    <Field label="สันหลังคาวิ่งตาม">
                      <Segmented value={selRoof.shape.axis} onChange={(v) => canEdit && patchRoof({ axis: v as 'x' | 'y' })} options={[{ value: 'x', label: 'แนวนอน' }, { value: 'y', label: 'แนวตั้ง' }]} />
                    </Field>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <Field label="ชายคาสูง (ม.)">
                      <Input key={`rb-${selRoof.id}-${selRoof.shape.base}`} inputMode="decimal" defaultValue={selRoof.shape.base} onBlur={(e) => { const v = Number(e.target.value); if (v > 0 && v < 40 && v !== selRoof.shape!.base) patchRoof({ base: v, ridge: Math.max(v, selRoof.shape!.ridge) }) }} readOnly={!canEdit} />
                    </Field>
                    <Field label="สันสูง (ม.)">
                      <Input key={`rr-${selRoof.id}-${selRoof.shape.ridge}`} inputMode="decimal" defaultValue={selRoof.shape.ridge} onBlur={(e) => { const v = Number(e.target.value); if (v >= selRoof.shape!.base && v < 50 && v !== selRoof.shape!.ridge) patchRoof({ ridge: v }) }} readOnly={!canEdit} />
                    </Field>
                    <Field label={`ชายคายื่น (${unit === 'cm' ? 'ซม.' : 'ม.'})`}>
                      <Input key={`ro-${selRoof.id}-${selRoof.shape.overhang}-${unit}`} inputMode="decimal" defaultValue={unit === 'cm' ? Math.round((selRoof.shape.overhang ?? 0) * 100) : (selRoof.shape.overhang ?? 0)} onBlur={(e) => { const v = e.target.value.trim() === '0' ? 0 : parseLen(e.target.value, unit); if (v != null && v < 3) patchRoof({ overhang: v }) }} readOnly={!canEdit} />
                    </Field>
                  </div>
                </>
              ) : (
                <p className="text-sm text-gray-600">หลังคานี้มาจากแบบเดิม (ทรงอิสระ) — ย้าย/แก้ทรงที่นี่ไม่ได้ ลบแล้ววาดใหม่ได้</p>
              )}
              <p className="text-xs text-gray-500">สีหลังคาเปลี่ยนในแท็บ 3D (แตะที่หลังคา)</p>
            </>
          )}

          {selPart && (
            <>
              <h4 className="font-semibold text-gray-800">{selPart.name || PART_LABEL[selPart.kind]}</h4>
              <p className="text-sm text-gray-600">
                {PART_LABEL[selPart.kind]} · {fmtLen(Math.abs(selPart.rect[2] - selPart.rect[0]), unit)} × {fmtLen(Math.abs(selPart.rect[3] - selPart.rect[1]), unit)} · สูง {r3(selPart.t - selPart.b)} ม.
              </p>
              <Field label="ความสูงด้านบน (ม. จากพื้นชั้นนี้)">
                <Input key={`pt-${selPart.id}-${selPart.t}`} inputMode="decimal" defaultValue={selPart.t} onBlur={(e) => { const v = Number(e.target.value); if (v > selPart.b && v < 20 && v !== selPart.t) commit({ ...plan, parts: (plan.parts ?? []).map((x) => (x.id === selPart.id ? { ...x, t: v } : x)) }) }} readOnly={!canEdit} />
              </Field>
            </>
          )}

                {!info && fl && floorCard && (
            <>
              <h4 className="font-semibold text-gray-800">{fl.name}</h4>
              <div className="grid grid-cols-2 gap-2">
                <Field label="ชื่อชั้น">
                  <Input key={`fn-${fl.level}-${fl.name}`} defaultValue={fl.name} onBlur={(e) => e.target.value.trim() && e.target.value !== fl.name && patchFloor({ name: e.target.value.trim() })} readOnly={!canEdit} />
                </Field>
                <Field label="สูงชั้น (ม.)">
                  <Input key={`fh-${fl.level}-${fl.height}`} inputMode="decimal" defaultValue={fl.height} onBlur={(e) => { const v = Number(e.target.value); if (v > 1 && v < 10 && v !== fl.height) patchFloor({ height: v }) }} readOnly={!canEdit} />
                </Field>
              </div>
              <p className="text-xs text-gray-500">
                ผนัง {runs.length} เส้น · ช่องเปิด {plan.walls.filter((w) => w.floor === floor && w.type !== 'wall').length} · เสา {onFloor(plan.columns).length} · ห้อง {onFloor(plan.slabs).length} · บันได {onFloor(plan.stairs).length}
              </p>
              {bounds && <p className="text-xs text-gray-500">ชั้นนี้กว้าง {fmtLen(bounds[2] - bounds[0], unit)} × ลึก {fmtLen(bounds[3] - bounds[1], unit)}</p>}
              <p className="text-xs text-gray-400">
                <Lock size={12} className="inline" /> สีม่วง = ล็อก (ทุบไม่ได้) · เส้นประ = ขนาดประมาณ ยังไม่ได้วัดจริง
              </p>
            </>
                )}
              </div>
            </div>
          )}

          {/* bottom centre: hint · the drawing tool's options · ONE action bar */}
          <div className="d3-bottom">
            <p className="d3-hintline">{sel && tool === 'select' ? `เลือก${deleteLabel[sel.kind]?.replace(/^(ลบ|เอา)/, '').replace(/ออก$/, '') ?? ''} · ลากเพื่อย้าย · แก้ค่าในการ์ดขวา · Del ลบ · Esc เลิกเลือก` : hint[tool]}</p>
          {canEdit && tool === 'wall' && (
            <div className="d3-bar d3-bar--form">
              <Field label={`ความหนาผนัง (${unit === 'cm' ? 'ซม.' : 'ม.'})`}>
                <Input className="d3-num" inputMode="decimal" defaultValue={unit === 'cm' ? Math.round(thick * 100) : thick} key={`t-${unit}`} onBlur={(e) => { const t = parseLen(e.target.value, unit); if (t && t <= 1) setThick(t) }} />
              </Field>
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <Toggle checked={slant} onChange={setSlant} aria-label="ผนังเอียง" />
                ผนังเอียง (ไม่บังคับแนวตรง)
              </label>
              {chain && (
                <Field label={`ความยาวช่วงนี้ (${unit === 'cm' ? 'ซม.' : 'ม.'})`}>
                  <Input className="d3-num" inputMode="decimal" autoFocus value={lenInput} onChange={(e) => setLenInput(e.target.value)} onKeyDown={(e) => (e.key === 'Enter' ? typedLength() : e.key === 'Escape' && finishChain())} placeholder={preview ? String(unit === 'cm' ? Math.round(preview.len * 100) : preview.len.toFixed(2)) : ''} />
                </Field>
              )}
              {chain && <Button variant="secondary" size="sm" onClick={finishChain}>จบเส้น</Button>}
            </div>
          )}
          {canEdit && tool === 'power' && (
            <div className="d3-bar d3-bar--form">
              <div className="aoo-chips" role="group" aria-label="ชนิดที่จะวาง">
                {POWER_KINDS.map((k) => (
                  <button key={k.value} type="button" className="aoo-chip" aria-pressed={powerKind === k.value} onClick={() => setPowerKind(k.value)}>
                    {k.label}
                  </button>
                ))}
              </div>
              <Field label="วัตต์">
                <Input className="d3-num" inputMode="numeric" key={`w-${powerKind}`} defaultValue={powerWatts[powerKind]} onBlur={(e) => { const v = Math.max(0, Math.round(Number(e.target.value) || 0)); setPowerWatts((o) => ({ ...o, [powerKind]: v })) }} />
              </Field>
              <span className="text-xs text-gray-500">{powerLine}</span>
            </div>
          )}
          {canEdit && (tool === 'door' || tool === 'window' || tool === 'arch') && (
            <div className="d3-bar d3-bar--form">
              <Field label={`ความกว้าง${KIND_LABEL[tool]} (${unit === 'cm' ? 'ซม.' : 'ม.'})`}>
                <Input className="d3-num" inputMode="decimal" key={`${tool}-${unit}`} defaultValue={unit === 'cm' ? Math.round(openW[tool] * 100) : openW[tool]} onBlur={(e) => { const v = parseLen(e.target.value, unit); if (v) setOpenW((o) => ({ ...o, [tool]: v })) }} />
              </Field>
            </div>
          )}


            {sel && canEdit && (
              <div className="d3-bar" role="toolbar" aria-label="คำสั่งของสิ่งที่เลือก">
                <BarTool icon={Trash2} danger label={deleteLabel[sel.kind] ?? 'ลบ'} cap="Del" onClick={remove} />
                <BarTool icon={X} label="เลิกเลือก" cap="Esc" onClick={() => setSel(null)} />
              </div>
            )}
          </div>
        </div>
      </div>

      {boothOpen && (
        <BoothSetupModal
          open
          onClose={() => setBoothOpen(false)}
          initial={plan.booth}
          hasOther={plan.walls.some((x) => !isBoothPart(x.id))}
          onApply={(spec) => {
            commit(buildBooth(plan, spec))
            setSel(null)
          }}
        />
      )}
      {dxfOpen && (
        <DxfImportModal
          open
          onClose={() => setDxfOpen(false)}
          plan={plan}
          floor={floor}
          height={fl.height}
          onImport={(next) => {
            commit(next)
            setDxfOpen(false)
            setSel(null)
            fitted.current = false // the fit effect re-runs with the new plan
          }}
        />
      )}
    </div>
  )
}

/** SVG transform that turns a slanted wall (plan group is y-up, so a positive angle is counter-clockwise) */
const turnAttr = (w: { rot?: number; pivot?: Pt | [number, number]; rect: Rect }) => {
  if (!w.rot) return undefined
  const r = normRect(w.rect)
  const pv = w.pivot ?? [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]
  return `rotate(${w.rot} ${pv[0]} ${pv[1]})`
}
const PART_LABEL: Record<string, string> = { box: 'ชิ้นส่วน', bars: 'ลูกกรง/รั้ว', balusters: 'ราวระเบียง', plant: 'ต้นไม้', ghostbox: 'กล่องแทนชั้น' }
const est0 = (run: Run) => run.segs.some((x) => x.estimate)

function WallFlags({ locked, reason, estimate, canEdit, onChange }: { locked: boolean; reason: string; estimate: boolean; canEdit: boolean; onChange: (p: Partial<PlanWall>) => void }) {
  return (
    <div className="aoo-stack-sm">
      <Segmented
        value={estimate ? 'est' : 'real'}
        onChange={(v) => canEdit && onChange({ estimate: v === 'est' || undefined })}
        options={[{ value: 'real', label: 'วัดจริงแล้ว' }, { value: 'est', label: 'ขนาดประมาณ' }]}
      />
      <label className="flex items-center gap-2 text-sm text-gray-700">
        <Toggle checked={locked} onChange={(v) => canEdit && onChange(v ? { locked: true, lockReason: reason || null } : { locked: undefined, lockReason: undefined })} aria-label="ล็อกผนัง" disabled={!canEdit} />
        ล็อก ทุบไม่ได้
      </label>
      {locked && (
        <Field label="เหตุผล">
          <Input key={reason} defaultValue={reason} placeholder="เช่น มีเสา · ติดหิ้งพระ" onBlur={(e) => e.target.value !== reason && onChange({ locked: true, lockReason: e.target.value || null })} readOnly={!canEdit} />
        </Field>
      )}
    </div>
  )
}
