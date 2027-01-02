// Amgo 3D — DXF plan import (owner 2 Jan 2027, spec §3: unit choice, check one real length,
// map AutoCAD layers to wall / door / window / column, remember the mapping).
// Browser side: the file never goes to a server. Reads LINE, LWPOLYLINE, POLYLINE, ARC, CIRCLE,
// TEXT, MTEXT and INSERT (blocks expanded). Walls drawn as two parallel lines are paired into one
// thick wall; a single line becomes a wall of the chosen thickness. Only horizontal/vertical lines
// can become walls (the 3D builder knows axis-aligned walls only) — slanted ones stay as guides.

import DxfParser from 'dxf-parser'
import type { PlanColumn, PlanData, PlanLabel, PlanSlab, PlanWall } from '@/lib/d3/types'
import { OPENING_DEFAULT, cutOpening, panelsFromRun, r3, uid, unionRect, type Run } from '@/lib/d3/planEdit'

export type LayerRole = 'wall' | 'door' | 'window' | 'column' | 'text' | 'guide' | 'ignore'
export const LAYER_ROLES: { value: LayerRole; label: string }[] = [
  { value: 'wall', label: 'ผนัง' },
  { value: 'door', label: 'ประตู' },
  { value: 'window', label: 'หน้าต่าง' },
  { value: 'column', label: 'เสา' },
  { value: 'text', label: 'ชื่อห้อง / ข้อความ' },
  { value: 'guide', label: 'เส้นอ้างอิง (เฟอร์นิเจอร์ ฯลฯ)' },
  { value: 'ignore', label: 'ไม่ใช้' },
]

type Seg = [number, number, number, number]
export interface DxfItem {
  layer: string
  segs: Seg[]
  text?: string
  pos?: [number, number]
}
export interface DxfRead {
  items: DxfItem[]
  layers: { name: string; count: number }[]
  unit: 'mm' | 'cm' | 'm' | 'in'
  /** raw extent in file units */
  bounds: [number, number, number, number]
}

const UNIT_M = { mm: 0.001, cm: 0.01, m: 1, in: 0.0254 } as const
export const unitToM = (u: keyof typeof UNIT_M) => UNIT_M[u]

// ── read ─────────────────────────────────────────────────────────────────────
type P = { x: number; y: number }
type Ent = { type: string; layer?: string; [k: string]: unknown }
interface Xf {
  a: number
  b: number
  c: number
  d: number
  e: number
  f: number
} // x' = a x + c y + e · y' = b x + d y + f
const ID: Xf = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }
const apply = (t: Xf, x: number, y: number): [number, number] => [t.a * x + t.c * y + t.e, t.b * x + t.d * y + t.f]
const mul = (p: Xf, q: Xf): Xf => ({
  a: p.a * q.a + p.c * q.b,
  b: p.b * q.a + p.d * q.b,
  c: p.a * q.c + p.c * q.d,
  d: p.b * q.c + p.d * q.d,
  e: p.a * q.e + p.c * q.f + p.e,
  f: p.b * q.e + p.d * q.f + p.f,
})

export function readDxf(text: string): DxfRead {
  const dxf = new DxfParser().parseSync(text)
  if (!dxf) throw new Error('อ่านไฟล์ DXF ไม่ได้')
  const blocks = dxf.blocks ?? {}
  const items: DxfItem[] = []

  const arcSegs = (c: P, r: number, a0: number, a1: number, t: Xf): Seg[] => {
    let end = a1
    while (end <= a0) end += Math.PI * 2
    const n = Math.max(4, Math.ceil(((end - a0) / (Math.PI * 2)) * 24))
    const out: Seg[] = []
    let prev = apply(t, c.x + r * Math.cos(a0), c.y + r * Math.sin(a0))
    for (let i = 1; i <= n; i++) {
      const a = a0 + ((end - a0) * i) / n
      const p = apply(t, c.x + r * Math.cos(a), c.y + r * Math.sin(a))
      out.push([prev[0], prev[1], p[0], p[1]])
      prev = p
    }
    return out
  }

  const walk = (ents: Ent[], t: Xf, inherit: string | null, into: DxfItem | null, depth: number) => {
    for (const e of ents) {
      const layer = !e.layer || e.layer === '0' ? (inherit ?? e.layer ?? '0') : e.layer
      const target = into ?? { layer, segs: [] as Seg[] }
      const push = () => {
        if (!into && (target.segs.length || target.text)) items.push(target)
      }
      switch (e.type) {
        case 'LINE': {
          const v = e.vertices as P[]
          if (v?.length >= 2) {
            const a = apply(t, v[0].x, v[0].y)
            const b = apply(t, v[1].x, v[1].y)
            target.segs.push([a[0], a[1], b[0], b[1]])
          }
          push()
          break
        }
        case 'LWPOLYLINE':
        case 'POLYLINE': {
          const v = (e.vertices as P[]) ?? []
          const closed = !!e.shape
          for (let i = 0; i < v.length - (closed ? 0 : 1); i++) {
            const p = v[i]
            const q = v[(i + 1) % v.length]
            const a = apply(t, p.x, p.y)
            const b = apply(t, q.x, q.y)
            target.segs.push([a[0], a[1], b[0], b[1]])
          }
          push()
          break
        }
        case 'ARC':
          target.segs.push(...arcSegs(e.center as P, e.radius as number, e.startAngle as number, e.endAngle as number, t))
          push()
          break
        case 'CIRCLE':
          target.segs.push(...arcSegs(e.center as P, e.radius as number, 0, Math.PI * 2, t))
          push()
          break
        case 'TEXT':
        case 'MTEXT': {
          const p = (e.startPoint ?? e.position) as P | undefined
          const raw = String(e.text ?? '')
            .replace(/\\P/g, ' ')
            .replace(/\\[A-Za-z][^;]*;/g, '')
            .replace(/[{}]/g, '')
            .trim()
          if (p && raw && !into) items.push({ layer, segs: [], text: raw, pos: apply(t, p.x, p.y) })
          break
        }
        case 'INSERT': {
          const b = blocks[e.name as string]
          if (!b || depth > 6) break
          const rot = (((e.rotation as number) ?? 0) * Math.PI) / 180
          const sx = (e.xScale as number) ?? 1
          const sy = (e.yScale as number) ?? 1
          const pos = e.position as P
          const base = b.position ?? { x: 0, y: 0 }
          // insert = translate(pos) · rotate · scale · translate(-base)
          const local: Xf = mul(
            { a: Math.cos(rot), b: Math.sin(rot), c: -Math.sin(rot), d: Math.cos(rot), e: pos.x, f: pos.y },
            mul({ a: sx, b: 0, c: 0, d: sy, e: 0, f: 0 }, { ...ID, e: -base.x, f: -base.y })
          )
          // one block insert = one item (a door block stays one door)
          const item: DxfItem = into ?? { layer, segs: [] }
          walk((b.entities ?? []) as unknown as Ent[], mul(t, local), layer, item, depth + 1)
          if (!into && item.segs.length) items.push(item)
          break
        }
      }
    }
  }
  walk((dxf.entities ?? []) as unknown as Ent[], ID, null, null, 0)
  if (!items.length) throw new Error('ไม่พบเส้นในไฟล์ — ลองส่งออกเป็น DXF อีกครั้ง (Model space)')

  const xs: number[] = []
  const ys: number[] = []
  for (const it of items) {
    for (const s of it.segs) {
      xs.push(s[0], s[2])
      ys.push(s[1], s[3])
    }
    if (it.pos) {
      xs.push(it.pos[0])
      ys.push(it.pos[1])
    }
  }
  const bounds: [number, number, number, number] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
  const counts = new Map<string, number>()
  for (const it of items) counts.set(it.layer, (counts.get(it.layer) ?? 0) + 1)
  const ins = Number(dxf.header?.$INSUNITS)
  const span = Math.max(bounds[2] - bounds[0], bounds[3] - bounds[1])
  const unit: DxfRead['unit'] = ins === 4 ? 'mm' : ins === 5 ? 'cm' : ins === 6 ? 'm' : ins === 1 ? 'in' : span > 1000 ? 'mm' : span > 100 ? 'cm' : 'm'
  return {
    items,
    bounds,
    unit,
    layers: [...counts.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name)),
  }
}

/** first guess from the layer name (AutoCAD habits: A-WALL, DOOR, WIN, COL, TEXT, DIM, HATCH) */
export function guessRole(layer: string): LayerRole {
  const n = layer.toLowerCase()
  if (/wall|ผนัง|กำแพง/.test(n)) return 'wall'
  if (/door|ประตู/.test(n)) return 'door'
  if (/win|glaz|หน้าต่าง/.test(n)) return 'window'
  if (/col|เสา/.test(n)) return 'column'
  if (/text|txt|anno|room|name|ชื่อ|ห้อง/.test(n)) return 'text'
  if (/dim|hatch|defpoint|axis|grid|viewport/.test(n)) return 'ignore'
  return 'guide'
}

const ROLE_KEY = 'd3.dxfLayerRoles'
export function rememberedRoles(): Record<string, LayerRole> {
  try {
    return JSON.parse(localStorage.getItem(ROLE_KEY) ?? '{}')
  } catch {
    return {}
  }
}
export function rememberRoles(roles: Record<string, LayerRole>) {
  try {
    localStorage.setItem(ROLE_KEY, JSON.stringify({ ...rememberedRoles(), ...roles }))
  } catch {
    // private mode: nothing to remember
  }
}

// ── build ────────────────────────────────────────────────────────────────────
export interface BuildOpts {
  roles: Record<string, LayerRole>
  /** metres per file unit (after the "check one real length" step) */
  k: number
  floor: number
  thick: number
  height: number
}
export interface BuildResult {
  walls: PlanWall[]
  columns: PlanColumn[]
  labels: PlanLabel[]
  guides: Seg[]
  /** one floor surface under all the walls, so the 3D has a floor */
  slab: PlanSlab | null
  stats: { walls: number; openings: number; columns: number; labels: number; slanted: number; openingsMissed: number }
}

const TOL_ANGLE = Math.sin((1.5 * Math.PI) / 180)

export function buildPlan(read: DxfRead, o: BuildOpts): BuildResult {
  const [bx, by] = [read.bounds[0], read.bounds[1]]
  const tx = (x: number) => r3((x - bx) * o.k)
  const ty = (y: number) => r3((y - by) * o.k)
  const conv = (s: Seg): Seg => [tx(s[0]), ty(s[1]), tx(s[2]), ty(s[3])]
  const role = (l: string) => o.roles[l] ?? 'guide'
  const stats = { walls: 0, openings: 0, columns: 0, labels: 0, slanted: 0, openingsMissed: 0 }
  const guides: Seg[] = []

  // wall lines → horizontal / vertical pieces
  type Ln = { axis: 'x' | 'y'; c: number; a0: number; a1: number; used: boolean }
  const lines: Ln[] = []
  for (const it of read.items.filter((i) => role(i.layer) === 'wall')) {
    for (const raw of it.segs) {
      const s = conv(raw)
      const dx = s[2] - s[0]
      const dy = s[3] - s[1]
      const len = Math.hypot(dx, dy)
      if (len < 0.03) continue
      if (Math.abs(dy) / len < TOL_ANGLE) lines.push({ axis: 'x', c: (s[1] + s[3]) / 2, a0: Math.min(s[0], s[2]), a1: Math.max(s[0], s[2]), used: false })
      else if (Math.abs(dx) / len < TOL_ANGLE) lines.push({ axis: 'y', c: (s[0] + s[2]) / 2, a0: Math.min(s[1], s[3]), a1: Math.max(s[1], s[3]), used: false })
      else {
        stats.slanted++
        guides.push(s)
      }
    }
  }

  // pair parallel lines 4–45 cm apart that overlap → one thick wall over the overlap
  const runs: Run[] = []
  const mk = (axis: 'x' | 'y', c0: number, c1: number, a0: number, a1: number): Run => ({
    group: uid('g'),
    floor: o.floor,
    axis,
    c0: r3(c0),
    c1: r3(c1),
    height: o.height,
    name: 'ผนัง',
    segs: [{ from: r3(a0), to: r3(a1), type: 'wall', ids: [] }],
  })
  const sorted = [...lines].sort((p, q) => q.a1 - q.a0 - (p.a1 - p.a0))
  for (const l of sorted) {
    if (l.used) continue
    let best: Ln | null = null
    let bestOv = 0
    for (const m of sorted) {
      if (m === l || m.used || m.axis !== l.axis) continue
      const gap = Math.abs(m.c - l.c)
      if (gap < 0.04 || gap > 0.45) continue
      const ov = Math.min(l.a1, m.a1) - Math.max(l.a0, m.a0)
      if (ov > bestOv && ov >= 0.5 * Math.min(l.a1 - l.a0, m.a1 - m.a0)) {
        best = m
        bestOv = ov
      }
    }
    if (best) {
      l.used = best.used = true
      runs.push(mk(l.axis, Math.min(l.c, best.c), Math.max(l.c, best.c), Math.max(l.a0, best.a0), Math.min(l.a1, best.a1)))
    }
  }
  // single lines → centre-line walls, unless they are the end cap of a wall already made
  const inside = (l: Ln) =>
    runs.some((r) => {
      const other = l.axis === 'x' ? 'y' : 'x'
      if (r.axis === l.axis) return Math.abs(l.c - (r.c0 + r.c1) / 2) < (r.c1 - r.c0) / 2 + 0.02 && l.a0 >= r.segs[0].from - 0.02 && l.a1 <= r.segs[0].to + 0.02
      // perpendicular cap: its span sits within the wall thickness, at one end
      return r.axis === other && l.a0 >= r.c0 - 0.02 && l.a1 <= r.c1 + 0.02 && (Math.abs(l.c - r.segs[0].from) < 0.02 || Math.abs(l.c - r.segs[0].to) < 0.02)
    })
  for (const l of lines) {
    if (l.used || inside(l) || l.a1 - l.a0 < 0.1) continue
    runs.push(mk(l.axis, l.c - o.thick / 2, l.c + o.thick / 2, l.a0, l.a1))
  }

  // doors / windows: bridge the gap between two wall ends, or cut into a wall they sit on
  const placed: [number, number, number, number][] = []
  const area = (it: DxfItem) => {
    const xs = it.segs.flatMap((q) => [q[0], q[2]])
    const ys = it.segs.flatMap((q) => [q[1], q[3]])
    return xs.length ? (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)) : 0
  }
  const openingItems = read.items.filter((i) => role(i.layer) === 'door' || role(i.layer) === 'window').sort((p, q) => area(q) - area(p))
  for (const it of openingItems) {
    const r = role(it.layer) as 'door' | 'window'
    const ss = it.segs.map(conv)
    if (!ss.length) continue
    const bx0 = Math.min(...ss.map((s) => Math.min(s[0], s[2])))
    const bx1 = Math.max(...ss.map((s) => Math.max(s[0], s[2])))
    const by0 = Math.min(...ss.map((s) => Math.min(s[1], s[3])))
    const by1 = Math.max(...ss.map((s) => Math.max(s[1], s[3])))
    // a door drawn as leaf line + swing arc = two items: the second one falls inside the first
    if (placed.some((p) => bx0 >= p[0] - 0.1 && by0 >= p[1] - 0.1 && bx1 <= p[2] + 0.1 && by1 <= p[3] + 0.1)) continue
    if (placeOpening(runs, r, bx0, by0, bx1, by1)) {
      stats.openings++
      placed.push([bx0, by0, bx1, by1])
    } else {
      stats.openingsMissed++
      guides.push(...ss)
    }
  }

  const walls = runs.flatMap((run) => panelsFromRun(run))
  stats.walls = runs.length

  const columns: PlanColumn[] = []
  for (const it of read.items.filter((i) => role(i.layer) === 'column' && i.segs.length)) {
    const ss = it.segs.map(conv)
    const x0 = Math.min(...ss.map((s) => Math.min(s[0], s[2])))
    const x1 = Math.max(...ss.map((s) => Math.max(s[0], s[2])))
    const y0 = Math.min(...ss.map((s) => Math.min(s[1], s[3])))
    const y1 = Math.max(...ss.map((s) => Math.max(s[1], s[3])))
    const size = Math.min(Math.max(x1 - x0, y1 - y0), 1.2)
    if (size < 0.05) continue
    columns.push({ floor: o.floor, x: r3((x0 + x1) / 2), y: r3((y0 + y1) / 2), size: r3(size) })
  }
  stats.columns = columns.length

  const labels: PlanLabel[] = read.items
    .filter((i) => role(i.layer) === 'text' && i.text && i.pos)
    .map((i) => ({ text: i.text!.slice(0, 60), floor: o.floor, x: tx(i.pos![0]), y: ty(i.pos![1]) }))
  stats.labels = labels.length

  for (const it of read.items.filter((i) => role(i.layer) === 'guide')) guides.push(...it.segs.map(conv))
  const slab: PlanSlab | null = walls.length ? { id: uid('s'), floor: o.floor, rect: unionRect(walls.map((w) => w.rect)) } : null
  return { walls, columns, labels, guides: guides.slice(0, 12000), slab, stats }
}

function placeOpening(runs: Run[], type: 'door' | 'window', x0: number, y0: number, x1: number, y1: number) {
  const touch = (r: Run) => {
    const [a0, a1, c0, c1] = r.axis === 'x' ? [x0, x1, y0, y1] : [y0, y1, x0, x1]
    const across = c1 >= r.c0 - 0.05 && c0 <= r.c1 + 0.05
    const along = a1 >= r.segs[0].from - 0.05 && a0 <= r.segs[r.segs.length - 1].to + 0.05
    return across && along
  }
  for (const axis of ['x', 'y'] as const) {
    const [a0, a1] = axis === 'x' ? [x0, x1] : [y0, y1]
    const cand = runs.filter((r) => r.axis === axis && touch(r))
    // gap between two collinear walls
    for (const p of cand) {
      for (const q of cand) {
        if (p === q || Math.abs(p.c0 - q.c0) > 0.03 || Math.abs(p.c1 - q.c1) > 0.03) continue
        const pEnd = p.segs[p.segs.length - 1].to
        const qStart = q.segs[0].from
        const gap = qStart - pEnd
        if (gap < 0.4 || gap > 3.5 || pEnd < a0 - 0.15 || qStart > a1 + 0.15) continue
        const d = OPENING_DEFAULT[type]
        p.segs = [...p.segs, { from: pEnd, to: qStart, type, sill: d.sill, head: d.head, ids: [] }, ...q.segs]
        runs.splice(runs.indexOf(q), 1)
        return true
      }
    }
    // drawn over a continuous wall
    for (const p of cand) {
      const from = Math.max(a0, p.segs[0].from)
      const to = Math.min(a1, p.segs[p.segs.length - 1].to)
      if (to - from < 0.4 || to - from > 3.5) continue
      const cut = cutOpening(p, (from + to) / 2, to - from, type)
      if (cut) {
        p.segs = cut.segs
        return true
      }
    }
  }
  return false
}

/** the walls/columns/labels/guides of one floor replaced by an import */
export function applyImport(plan: PlanData, floor: number, res: BuildResult, replace: boolean): PlanData {
  const keep = <T extends { floor: number }>(xs: T[] | undefined) => (xs ?? []).filter((x) => !replace || x.floor !== floor)
  return {
    ...plan,
    walls: [...keep(plan.walls), ...res.walls],
    columns: [...keep(plan.columns), ...res.columns],
    labels: [...keep(plan.labels), ...res.labels],
    guides: [...keep(plan.guides), ...(res.guides.length ? [{ floor, segs: res.guides }] : [])],
    slabs: [...(replace ? plan.slabs.filter((s) => s.floor !== floor) : plan.slabs), ...(res.slab ? [res.slab] : [])],
  }
}

