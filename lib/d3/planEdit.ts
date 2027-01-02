// Amgo 3D — plan editing maths (owner 2 Jan 2027, spec §3). Pure functions on PlanData, no React.
//
// A wall line ("run") is stored as panels ≤ ~1 m wide sharing `group`, so the 3D tab can knock out
// single panels. The editor works on runs: draw, resize, cut a door/window into it, move it.
// A slanted wall is the same run drawn along x in a frame turned `rot` degrees about `pivot`.

import type { PlanData, PlanWall, Rect, WallKind } from '@/lib/d3/types'
import { turn, wallCorners, type Pt } from '@/lib/d3/geom'

export const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 9)}`
export const r3 = (n: number) => Math.round(n * 1000) / 1000
export const snapTo = (n: number, step: number) => r3(Math.round(n / step) * step)

export const PANEL_MAX = 1.0
export const OPENING_DEFAULT: Record<Exclude<WallKind, 'wall'>, { width: number; sill?: number; head: number }> = {
  door: { width: 0.8, head: 2.1 },
  window: { width: 1.2, sill: 0.9, head: 2.05 },
  arch: { width: 0.9, head: 2.3 },
}
export const KIND_LABEL: Record<WallKind, string> = { wall: 'ผนัง', door: 'ประตู', window: 'หน้าต่าง', arch: 'ช่องทะลุ' }

export type Axis = 'x' | 'y'

/** a wall line flattened: position along its axis + thickness across */
export interface Run {
  group: string
  floor: number
  axis: Axis
  /** across the wall (thickness) */
  c0: number
  c1: number
  height: number
  name: string
  segs: Seg[]
  /** how far the run moved along its axis since it was read (moveRun), for matching old panels */
  shift?: number
  /** slanted wall: degrees CCW about `pivot` (spec: walls.json rot) */
  rot?: number
  pivot?: [number, number]
}
export interface Seg {
  from: number
  to: number
  type: WallKind
  sill?: number
  head?: number
  locked?: boolean
  lockReason?: string | null
  estimate?: boolean
  /** panel ids this segment came from (kept when the geometry did not change) */
  ids: string[]
}

export const axisOf = (r: Rect): Axis => (Math.abs(r[2] - r[0]) >= Math.abs(r[3] - r[1]) ? 'x' : 'y')
export const groupOf = (w: PlanWall) => w.group ?? w.id
export const panelsOf = (plan: PlanData, group: string) => plan.walls.filter((w) => groupOf(w) === group)

export function runOf(plan: PlanData, group: string): Run | null {
  const ps = panelsOf(plan, group)
  if (!ps.length) return null
  const axis = axisOf(unionRect(ps.map((p) => p.rect)))
  const along = (r: Rect): [number, number] => (axis === 'x' ? [Math.min(r[0], r[2]), Math.max(r[0], r[2])] : [Math.min(r[1], r[3]), Math.max(r[1], r[3])])
  const across = (r: Rect): [number, number] => (axis === 'x' ? [Math.min(r[1], r[3]), Math.max(r[1], r[3])] : [Math.min(r[0], r[2]), Math.max(r[0], r[2])])
  const c = across(ps[0].rect)
  const sorted = [...ps].sort((a, b) => along(a.rect)[0] - along(b.rect)[0])
  // merge neighbouring wall panels into one segment; openings stay single
  const segs: Seg[] = []
  for (const p of sorted) {
    const [from, to] = along(p.rect)
    const last = segs[segs.length - 1]
    if (last && p.type === 'wall' && last.type === 'wall' && Math.abs(last.to - from) < 0.002 && !!last.locked === !!p.locked && !!last.estimate === !!p.estimate) {
      last.to = to
      last.ids.push(p.id)
    } else {
      segs.push({ from, to, type: p.type, sill: p.sill, head: p.head, locked: p.locked, lockReason: p.lockReason, estimate: p.estimate, ids: [p.id] })
    }
  }
  const slant = ps[0].rot ? { rot: ps[0].rot, pivot: ps[0].pivot } : {}
  return { group, floor: ps[0].floor, axis, c0: c[0], c1: c[1], height: ps[0].height, name: ps[0].name, segs, ...slant }
}

/** run → panels (wall segments split into ≤ 1 m equal panels; untouched segments keep their ids) */
export function panelsFromRun(run: Run, old: PlanWall[] = []): PlanWall[] {
  const oldById = new Map(old.map((w) => [w.id, w]))
  const used = new Set<string>()
  const alongOf = (r: Rect): [number, number] => (run.axis === 'x' ? [Math.min(r[0], r[2]), Math.max(r[0], r[2])] : [Math.min(r[1], r[3]), Math.max(r[1], r[3])])
  // geometry changed (resized, moved, opening cut) → reuse the old panel that overlaps most, so
  // knock-outs and colours set in the 3D tab survive a length edit (owner 2 Jan 2027)
  const reuse = (type: WallKind, a0: number, a1: number, shift: number): string => {
    let best: string | null = null
    let bestOv = (a1 - a0) * 0.3
    for (const w of old) {
      if (used.has(w.id) || w.type !== type) continue
      const [b0, b1] = alongOf(w.rect)
      const ov = Math.min(a1, b1 + shift) - Math.max(a0, b0 + shift)
      if (ov > bestOv) {
        bestOv = ov
        best = w.id
      }
    }
    if (best) used.add(best)
    return best ?? uid('w')
  }
  const out: PlanWall[] = []
  const rectOf = (a0: number, a1: number): Rect => (run.axis === 'x' ? [r3(a0), run.c0, r3(a1), run.c1] : [run.c0, r3(a0), run.c1, r3(a1)])
  for (const s of run.segs) {
    const len = s.to - s.from
    if (len < 0.01) continue
    const n = s.type === 'wall' ? Math.max(1, Math.ceil(len / PANEL_MAX - 1e-6)) : 1
    // same geometry as before → keep ids, so knocked-out panels in the 3D tab stay knocked out
    const keep = s.ids.length === n && s.ids.every((id) => oldById.has(id)) && sameSpan(s.ids.map((id) => oldById.get(id)!), run, s)
    if (keep) s.ids.forEach((id) => used.add(id))
    for (let i = 0; i < n; i++) {
      const a0 = s.from + (len * i) / n
      const a1 = s.from + (len * (i + 1)) / n
      out.push({
        id: keep ? s.ids[i] : reuse(s.type, a0, a1, run.shift ?? 0),
        name: run.name,
        floor: run.floor,
        type: s.type,
        rect: rectOf(a0, a1),
        height: run.height,
        group: run.group,
        ...(run.rot ? { rot: run.rot, pivot: run.pivot } : {}),
        ...(s.type === 'window' ? { sill: s.sill ?? OPENING_DEFAULT.window.sill } : {}),
        ...(s.type !== 'wall' ? { head: s.head ?? OPENING_DEFAULT[s.type].head } : {}),
        ...(s.locked ? { locked: true, lockReason: s.lockReason ?? null } : {}),
        ...(s.estimate ? { estimate: true } : {}),
      })
    }
  }
  return out
}

function sameSpan(ws: PlanWall[], run: Run, s: Seg) {
  const u = unionRect(ws.map((w) => w.rect))
  const [a0, a1] = run.axis === 'x' ? [u[0], u[2]] : [u[1], u[3]]
  const [c0, c1] = run.axis === 'x' ? [u[1], u[3]] : [u[0], u[2]]
  return Math.abs(a0 - s.from) < 0.002 && Math.abs(a1 - s.to) < 0.002 && Math.abs(c0 - run.c0) < 0.002 && Math.abs(c1 - run.c1) < 0.002
}

export function replaceRun(plan: PlanData, group: string, run: Run | null): PlanData {
  const old = panelsOf(plan, group)
  const rest = plan.walls.filter((w) => groupOf(w) !== group)
  return { ...plan, walls: run ? [...rest, ...panelsFromRun(run, old)] : rest }
}

/**
 * a new wall line from a to b, centred on the line. Straight by default (the longer direction
 * wins); `slant` keeps the real angle (a slanted wall, turned about a).
 */
export function newRun(floor: number, a: [number, number], b: [number, number], thick: number, height: number, name = 'ผนัง', slant = false): Run | null {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const deg = (Math.atan2(dy, dx) * 180) / Math.PI
  const off = Math.abs(((deg % 90) + 90) % 90)
  if (slant && off > 0.5 && off < 89.5) {
    const len = Math.hypot(dx, dy)
    if (len < 0.05) return null
    return {
      group: uid('g'), floor, axis: 'x', c0: r3(a[1] - thick / 2), c1: r3(a[1] + thick / 2), height, name,
      rot: Math.round(deg * 100) / 100, pivot: [r3(a[0]), r3(a[1])],
      segs: [{ from: r3(a[0]), to: r3(a[0] + len), type: 'wall', ids: [] }],
    }
  }
  const axis: Axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y'
  const from = axis === 'x' ? Math.min(a[0], b[0]) : Math.min(a[1], b[1])
  const to = axis === 'x' ? Math.max(a[0], b[0]) : Math.max(a[1], b[1])
  if (to - from < 0.05) return null
  const c = axis === 'x' ? a[1] : a[0]
  return { group: uid('g'), floor, axis, c0: r3(c - thick / 2), c1: r3(c + thick / 2), height, name, segs: [{ from: r3(from), to: r3(to), type: 'wall', ids: [] }] }
}

export const runLength = (run: Run) => (run.segs.length ? run.segs[run.segs.length - 1].to - run.segs[0].from : 0)

/**
 * How far each end of a run sticks past the centre line of a crossing wall (the corner fill).
 * Dimensions are read centre line to centre line, so a closed rectangle reads the same on
 * opposite sides whichever wall owns the corner.
 */
export function endTrims(plan: PlanData, run: Run): [number, number] {
  if (!run.segs.length || run.rot) return [0, 0]
  const from = run.segs[0].from
  const to = run.segs[run.segs.length - 1].to
  const mid = (run.c0 + run.c1) / 2
  const thick = run.c1 - run.c0
  // start/end trims: + when the end runs past the crossing wall's centre (it owns the corner),
  // − when it stops at the crossing wall's face (the other wall owns the corner)
  let a = 0
  let b = 0
  let da = Infinity
  let db = Infinity
  for (const w of plan.walls) {
    if (w.floor !== run.floor || groupOf(w) === run.group || w.rot) continue
    const r = normRect(w.rect)
    // the other wall in this run's axes: oc = its centre along our axis, s0..s1 = its span across ours
    const [oc, s0, s1] = run.axis === 'x' ? [(r[0] + r[2]) / 2, r[1], r[3]] : [(r[1] + r[3]) / 2, r[0], r[2]]
    const perpendicular = run.axis === 'x' ? r[2] - r[0] < r[3] - r[1] : r[3] - r[1] < r[2] - r[0]
    const tol = thick / 2 + 0.002
    if (!perpendicular || mid < s0 - tol || mid > s1 + tol) continue
    const ea = oc - from
    const eb = to - oc
    if (Math.abs(ea) <= thick + 0.001 && Math.abs(ea) < da) {
      a = ea
      da = Math.abs(ea)
    }
    if (Math.abs(eb) <= thick + 0.001 && Math.abs(eb) < db) {
      b = eb
      db = Math.abs(eb)
    }
  }
  return [r3(a), r3(b)]
}

/** centre-line length of a run (see endTrims) */
export const centreLength = (plan: PlanData, run: Run) => {
  const [a, b] = endTrims(plan, run)
  return r3(runLength(run) - a - b)
}

/** change total length, keeping the start; the last wall segment absorbs the change */
/** which point stays put when a width changes: the run's start (`from`), its centre, or its end */
export type Anchor = 'from' | 'mid' | 'to'

/** slide a run along its own axis (works for slanted runs: segs are in the run frame) */
export function shiftAlong(run: Run, d: number): Run {
  if (!d) return run
  return { ...run, shift: r3((run.shift ?? 0) + d), segs: run.segs.map((s) => ({ ...s, from: r3(s.from + d), to: r3(s.to + d), ids: [] })) }
}

/** resizeRun, keeping the start, centre or end of the line in place */
export function resizeRunAt(run: Run, len: number, anchor: Anchor): Run | null {
  const a0 = run.segs[0].from
  const a1 = run.segs[run.segs.length - 1].to
  const out = resizeRun(run, len)
  if (!out || anchor === 'from') return out
  const grow = len - (a1 - a0)
  return shiftAlong(out, anchor === 'to' ? -grow : -grow / 2)
}

/** plan point at `a` along a run's axis, on its centre line (slanted runs turned about the pivot) */
export function runPoint(run: Run, a: number): Pt {
  const c = (run.c0 + run.c1) / 2
  const p: Pt = run.axis === 'x' ? [a, c] : [c, a]
  return run.rot && run.pivot ? turn(p, run.pivot, run.rot) : p
}

export function resizeRun(run: Run, len: number): Run | null {
  const start = run.segs[0].from
  const segs = run.segs.map((s) => ({ ...s, ids: [...s.ids] }))
  const end = start + len
  // drop segments beyond the new end, trim the one it falls in
  const kept = segs.filter((s) => s.from < end - 0.01)
  if (!kept.length) return null
  const last = kept[kept.length - 1]
  if (last.type === 'wall') {
    last.to = r3(end)
    last.ids = []
  } else if (end < last.to - 0.001) return null // would cut through an opening
  else kept.push({ from: last.to, to: r3(end), type: 'wall', ids: [] })
  return { ...run, segs: kept.filter((s) => s.to - s.from >= 0.01) }
}

/**
 * change the width of an opening (door / window / arch), keeping its start, centre or end in place; the plain wall on each
 * side gives or takes the difference. null when it would not fit (needs ≥ 5 cm of wall left each side).
 */
export function setOpeningWidth(run: Run, index: number, width: number, anchor: Anchor = 'mid'): Run | null {
  const seg = run.segs[index]
  if (!seg || seg.type === 'wall' || width < 0.2) return null
  const mid = (seg.from + seg.to) / 2
  const from = r3(anchor === 'from' ? seg.from : anchor === 'to' ? seg.to - width : mid - width / 2)
  const to = r3(anchor === 'from' ? seg.from + width : anchor === 'to' ? seg.to : mid + width / 2)
  const prev = run.segs[index - 1]
  const next = run.segs[index + 1]
  const lo = prev ? (prev.type === 'wall' ? prev.from + 0.05 : seg.from) : seg.from
  const hi = next ? (next.type === 'wall' ? next.to - 0.05 : seg.to) : seg.to
  if (from < lo - 0.001 || to > hi + 0.001) return null
  const segs = run.segs.map((x, i) =>
    i === index ? { ...x, from, to, ids: [] }
    : i === index - 1 && prev ? { ...x, to: from, ids: [] }
    : i === index + 1 && next ? { ...x, from: to, ids: [] }
    : x
  )
  return { ...run, segs }
}

/** cut an opening into a run at `at` (along the axis), width w; false if it does not fit on plain wall */
export function cutOpening(run: Run, at: number, width: number, type: Exclude<WallKind, 'wall'>): Run | null {
  const from = r3(at - width / 2)
  const to = r3(at + width / 2)
  const seg = run.segs.find((s) => s.type === 'wall' && s.from <= from + 0.001 && s.to >= to - 0.001)
  if (!seg) return null
  const d = OPENING_DEFAULT[type]
  const parts: Seg[] = [
    { ...seg, to: from, ids: [] },
    { from, to, type, sill: d.sill, head: d.head, ids: [] },
    { ...seg, from: to, ids: [] },
  ].filter((s) => s.to - s.from >= 0.01)
  const segs = run.segs.flatMap((s) => (s === seg ? parts : [s]))
  return { ...run, segs }
}

/** a segment back to plain wall (merging with its neighbours happens in runOf next time) */
export function fillOpening(run: Run, index: number): Run {
  return { ...run, segs: run.segs.map((s, i) => (i === index ? { from: s.from, to: s.to, type: 'wall', ids: [] } : s)) }
}

export function moveRun(run: Run, dx: number, dy: number): Run {
  const da = run.axis === 'x' ? dx : dy
  const dc = run.axis === 'x' ? dy : dx
  return {
    ...run,
    c0: r3(run.c0 + dc),
    c1: r3(run.c1 + dc),
    shift: r3((run.shift ?? 0) + da),
    ...(run.pivot ? { pivot: [r3(run.pivot[0] + dx), r3(run.pivot[1] + dy)] as [number, number] } : {}),
    segs: run.segs.map((s) => ({ ...s, from: r3(s.from + da), to: r3(s.to + da), ids: [] })),
  }
}

export function unionRect(rs: Rect[]): Rect {
  return [
    Math.min(...rs.map((r) => Math.min(r[0], r[2]))),
    Math.min(...rs.map((r) => Math.min(r[1], r[3]))),
    Math.max(...rs.map((r) => Math.max(r[0], r[2]))),
    Math.max(...rs.map((r) => Math.max(r[1], r[3]))),
  ]
}

export const normRect = (r: Rect): Rect => [Math.min(r[0], r[2]), Math.min(r[1], r[3]), Math.max(r[0], r[2]), Math.max(r[1], r[3])]

/** points walls can snap to on a floor: run ends on the centre line + rectangle corners */
export function snapPoints(plan: PlanData, floor: number): [number, number][] {
  const pts: [number, number][] = []
  const groups = new Set(plan.walls.filter((w) => w.floor === floor).map(groupOf))
  for (const g of groups) {
    const run = runOf(plan, g)
    if (!run || !run.segs.length) continue
    const c = (run.c0 + run.c1) / 2
    const a0 = run.segs[0].from
    const a1 = run.segs[run.segs.length - 1].to
    const ends: Pt[] = run.axis === 'x' ? [[a0, c], [a1, c]] : [[c, a0], [c, a1]]
    pts.push(...ends.map((p) => (run.rot ? turn(p, run.pivot ?? p, run.rot) : p)))
  }
  for (const s of plan.slabs.filter((x) => x.floor === floor)) {
    const r = normRect(s.rect)
    pts.push([r[0], r[1]], [r[2], r[1]], [r[0], r[3]], [r[2], r[3]])
  }
  return pts
}

/** bounding box of everything on a floor (for the overall size and "fit to screen") */
export function floorBounds(plan: PlanData, floor: number | null): Rect | null {
  const rs: Rect[] = [
    ...plan.walls.filter((w) => floor == null || w.floor === floor).map((w): Rect => (w.rot ? boundsOf(wallCorners(w)) : w.rect)),
    ...plan.slabs.filter((s) => floor == null || s.floor === floor).map((s) => s.rect),
    ...(plan.backgrounds ?? []).filter((b) => floor == null || b.floor === floor).map((b): Rect => [b.x, b.y - b.h, b.x + b.w, b.y]),
    ...(plan.guides ?? []).filter((g) => floor == null || g.floor === floor).flatMap((g) => g.segs.slice(0, 2000)),
  ]
  return rs.length ? unionRect(rs) : null
}

/** metres as the person wants to read them */
export const fmtLen = (m: number, unit: 'm' | 'cm') => (unit === 'cm' ? `${Math.round(m * 100)} ซม.` : `${(Math.round(m * 100) / 100).toFixed(2)} ม.`)
export const parseLen = (s: string, unit: 'm' | 'cm') => {
  const n = Number(s.replace(/,/g, '').trim())
  if (!Number.isFinite(n) || n <= 0) return null
  return unit === 'cm' ? n / 100 : n
}

const boundsOf = (pts: Pt[]): Rect => [
  Math.min(...pts.map((p) => p[0])),
  Math.min(...pts.map((p) => p[1])),
  Math.max(...pts.map((p) => p[0])),
  Math.max(...pts.map((p) => p[1])),
]

/** a plan point → the run's own (unturned) frame, where `from/to/c0/c1` live */
export const toRunFrame = (run: Run, p: Pt): Pt => (run.rot ? turn(p, run.pivot ?? p, -run.rot) : p)
