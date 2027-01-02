// Amgo 3D — shape maths shared by the 3D view and the plan editor (owner 3 Jan 2027).
// Pure functions, plan metres (x across, y from the front, heights above ground).

import type { PlanRoof, PlanStair, PlanWall, Rect } from '@/lib/d3/types'

export type Pt = [number, number]
export type P3 = [number, number, number]

export const normRect = (r: Rect): Rect => [Math.min(r[0], r[2]), Math.min(r[1], r[3]), Math.max(r[0], r[2]), Math.max(r[1], r[3])]

const rad = (deg: number) => (deg * Math.PI) / 180

/** turn a point by `deg` counter-clockwise (plan view, y up) about `c` */
export function turn(p: Pt, c: Pt, deg: number): Pt {
  if (!deg) return p
  const a = rad(deg)
  const dx = p[0] - c[0]
  const dy = p[1] - c[1]
  return [c[0] + dx * Math.cos(a) - dy * Math.sin(a), c[1] + dx * Math.sin(a) + dy * Math.cos(a)]
}

/** where a wall panel sits: centre (plan), along length, thickness, and its turn (radians, plan CCW) */
export function wallFrame(w: Pick<PlanWall, 'rect' | 'rot' | 'pivot'>) {
  const r = normRect(w.rect)
  const alongY = r[3] - r[1] > r[2] - r[0]
  const local: Pt = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]
  const c = w.rot ? turn(local, w.pivot ?? local, w.rot) : local
  return {
    c,
    len: alongY ? r[3] - r[1] : r[2] - r[0],
    thick: alongY ? r[2] - r[0] : r[3] - r[1],
    alongY,
    /** turn of the panel's own "along" direction from plan +x, radians CCW */
    angle: rad(w.rot ?? 0) + (alongY ? Math.PI / 2 : 0),
  }
}

/** the 4 corners of a wall panel in plan (for drawing / hit tests of slanted walls) */
export function wallCorners(w: Pick<PlanWall, 'rect' | 'rot' | 'pivot'>): Pt[] {
  const r = normRect(w.rect)
  const pts: Pt[] = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]]
  if (!w.rot) return pts
  const pv = w.pivot ?? [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]
  return pts.map((p) => turn(p, pv, w.rot!))
}

/** point inside a (possibly turned) wall panel, with a tolerance in metres */
export function inWall(w: Pick<PlanWall, 'rect' | 'rot' | 'pivot'>, p: Pt, tol = 0): boolean {
  const r = normRect(w.rect)
  const q = w.rot ? turn(p, w.pivot ?? [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], -w.rot) : p
  return q[0] >= r[0] - tol && q[0] <= r[2] + tol && q[1] >= r[1] - tol && q[1] <= r[3] + tol
}

/** the boxes of a flight of stairs: plan rect + bottom/top height above the floor */
export function stairSteps(s: PlanStair): { rect: Rect; b: number; t: number }[] {
  const r = normRect(s.rect)
  const n = Math.max(1, Math.round(s.steps))
  const out: { rect: Rect; b: number; t: number }[] = []
  for (let i = 0; i < n; i++) {
    const t = s.from + ((s.to - s.from) * (i + 1)) / n
    const b = s.solid === false ? Math.max(0, t - 0.36) : 0
    const f0 = i / n
    const f1 = (i + 1) / n
    const w = r[2] - r[0]
    const d = r[3] - r[1]
    const rect: Rect =
      s.dir === 'n' ? [r[0], r[1] + d * f0, r[2], r[1] + d * f1]
      : s.dir === 's' ? [r[0], r[3] - d * f1, r[2], r[3] - d * f0]
      : s.dir === 'e' ? [r[0] + w * f0, r[1], r[0] + w * f1, r[3]]
      : [r[2] - w * f1, r[1], r[2] - w * f0, r[3]]
    out.push({ rect, b, t })
  }
  return out
}

/** roof shape → faces (roof colour) + fill (wall colour gable ends) */
export function roofFaces(roof: PlanRoof): { faces: P3[][]; fill: P3[][] } {
  if (!roof.shape) return { faces: roof.faces ?? [], fill: roof.fill ?? [] }
  const { kind, base: B, ridge: R, axis, overhang = 0 } = roof.shape
  const ir = normRect(roof.shape.rect)
  const o = overhang
  const [x0, y0, x1, y1] = [ir[0] - o, ir[1] - o, ir[2] + o, ir[3] + o]
  // work as if the ridge runs along x; swap back for axis y
  const sw = axis === 'y'
  const P = (a: number, b: number, h: number): P3 => (sw ? [b, a, h] : [a, b, h])
  const [a0, b0, a1, b1] = sw ? [y0, x0, y1, x1] : [x0, y0, x1, y1]
  const [ia0, ib0, ia1, ib1] = sw ? [ir[1], ir[0], ir[3], ir[2]] : [ir[0], ir[1], ir[2], ir[3]]
  const bm = (b0 + b1) / 2
  if (kind === 'flat') return { faces: [[P(a0, b0, B), P(a1, b0, B), P(a1, b1, B), P(a0, b1, B)]], fill: [] }
  if (kind === 'shed') {
    // high along b1, low along b0
    return {
      faces: [[P(a0, b0, B), P(a1, b0, B), P(a1, b1, R), P(a0, b1, R)]],
      fill: [
        [P(ia0, ib0, B), P(ia0, ib1, B), P(ia0, ib1, R)],
        [P(ia1, ib0, B), P(ia1, ib1, B), P(ia1, ib1, R)],
        [P(ia0, ib1, B), P(ia1, ib1, B), P(ia1, ib1, R), P(ia0, ib1, R)],
      ],
    }
  }
  if (kind === 'gable') {
    return {
      faces: [
        [P(a0, b0, B), P(a1, b0, B), P(a1, bm, R), P(a0, bm, R)],
        [P(a0, b1, B), P(a1, b1, B), P(a1, bm, R), P(a0, bm, R)],
      ],
      fill: [
        [P(ia0, ib0, B), P(ia0, ib1, B), P(ia0, bm, R)],
        [P(ia1, ib0, B), P(ia1, ib1, B), P(ia1, bm, R)],
      ],
    }
  }
  // hip: ridge shortened by half the depth at each end (a pyramid when square)
  const h = (b1 - b0) / 2
  const ra0 = Math.min(a0 + h, (a0 + a1) / 2)
  const ra1 = Math.max(a1 - h, (a0 + a1) / 2)
  return {
    faces: [
      [P(a0, b0, B), P(a1, b0, B), P(ra1, bm, R), P(ra0, bm, R)],
      [P(a0, b1, B), P(a1, b1, B), P(ra1, bm, R), P(ra0, bm, R)],
      [P(a0, b0, B), P(a0, b1, B), P(ra0, bm, R)],
      [P(a1, b0, B), P(a1, b1, B), P(ra1, bm, R)],
    ],
    fill: [],
  }
}

/** outline of a roof in plan (editor) */
export function roofRect(roof: PlanRoof): Rect | null {
  if (roof.shape) {
    const o = roof.shape.overhang ?? 0
    const r = normRect(roof.shape.rect)
    return [r[0] - o, r[1] - o, r[2] + o, r[3] + o]
  }
  const pts = (roof.faces ?? []).flat()
  if (!pts.length) return null
  return [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))]
}
