// Amgo 3D — shapes stored in d3_plans.data and d3_variants.data (owner 2 Jan 2027).
// Plan = what exists (walls, openings, floors). Variant = a design choice on top of it
// (walls removed, colours). The 3D view is built from plan + active variant, nothing else.
//
// Axes (metres): x across the lot, y from the front (0) to the back. Height is up.
// A wall / opening is a rectangle in plan [x0, y0, x1, y1] (turned by `rot` about `pivot` when
// slanted), split into panels about 1 m wide so single panels can be knocked out.

export type Rect = [number, number, number, number]

export type WallKind = 'wall' | 'window' | 'door' | 'arch'

export interface PlanWall {
  id: string
  name: string
  /** floor number, 1 = ground */
  floor: number
  type: WallKind
  rect: Rect
  height: number
  locked?: boolean
  lockReason?: string | null
  /** window sill / bottom of the opening (m above the floor) */
  sill?: number
  /** top of the opening (m above the floor) */
  head?: number
  /** the size is an estimate, not measured */
  estimate?: boolean
  /** panels drawn as one wall line share a group (plan editor selects / resizes them together) */
  group?: string
  /** window: glass panes side by side (frame bars between them) */
  panes?: number
  /** window / door with a round top */
  archTop?: boolean
  /** door leaf: hinge at the low ('a') or high ('b') end of the rect, opening to the + or − side across the wall */
  hinge?: 'a' | 'b'
  swing?: 1 | -1
  /**
   * slanted wall: `rect` is drawn in a frame turned `rot` degrees counter-clockwise (plan view,
   * y up) about `pivot`. Axis-aligned walls leave both out.
   */
  rot?: number
  pivot?: [number, number]
}

export interface PlanSlab {
  id: string
  floor: number
  rect: Rect
  /** surface colour before any variant override */
  color?: string
  name?: string
  /** tiled floor: tile size in metres (drawn as a thin tiled surface, not a slab) */
  tile?: number
}

/** a straight flight of steps; a landing is a flight of one step */
export interface PlanStair {
  id: string
  floor: number
  rect: Rect
  /** direction going up, plan view: n = +y, s = −y, e = +x, w = −x */
  dir: 'n' | 's' | 'e' | 'w'
  /** heights above the floor at the bottom and top of the flight */
  from: number
  to: number
  steps: number
  /** steps are solid down to the floor; otherwise treads hang as a 0.36 m slab */
  solid?: boolean
  name?: string
}

/** roof: a simple shape the editor draws, or raw faces (imported) */
export interface PlanRoof {
  id: string
  name?: string
  color?: string
  shape?: {
    kind: 'gable' | 'hip' | 'shed' | 'flat'
    rect: Rect
    /** eave and ridge heights above ground (m) */
    base: number
    ridge: number
    /** ridge runs along x or y (shed: slopes down toward −axis) */
    axis: 'x' | 'y'
    overhang?: number
  }
  /** roof-coloured faces, points [x, y, height above ground] */
  faces?: [number, number, number][][]
  /** wall-coloured faces (gable ends) */
  fill?: [number, number, number][][]
}

export type PartMat = 'wall' | 'frame' | 'door' | 'glass' | 'metal' | 'counter' | 'top' | 'wet' | 'soil' | 'leaf' | 'trim' | 'red' | 'gold' | 'slab' | 'stair' | 'column'

/** fixed things that are not walls: counters, rails, gate bars, plants, planters, a box for a floor with no plan yet */
export interface PlanPart {
  id: string
  floor: number
  kind: 'box' | 'bars' | 'balusters' | 'plant' | 'ghostbox'
  rect: Rect
  /** heights above the floor */
  b: number
  t: number
  mat?: PartMat
  color?: string
  /** bars / balusters: spacing along the long side */
  step?: number
  name?: string
}

export interface PlanColumn {
  /** set on generated posts (booth-post-N) so a rebuild replaces only them */
  id?: string
  floor: number
  x: number
  y: number
  size: number
  height?: number
}

export interface PlanFloor {
  level: number
  name: string
  /** height of the floor surface above ground */
  elevation: number
  /** storey height (floor to floor) */
  height: number
}

export interface PlanLabel {
  text: string
  floor: number
  x: number
  y: number
  /** room name label that follows a slab (plan editor) */
  slab?: string
}

/** hand sketch / photo under the plan, placed in metres (plan editor, spec §3) */
export interface PlanBackground {
  id: string
  floor: number
  /** path in the private d3-media bucket */
  path: string
  /** top-left corner + size in plan metres */
  x: number
  y: number
  w: number
  h: number
  opacity: number
}

/** lines kept from a DXF that are not walls (furniture, hatch, notes) — drawn faint as a guide */
export interface PlanGuide {
  floor: number
  /** [x0, y0, x1, y1] segments in metres */
  segs: [number, number, number, number][]
}

export interface PlanData {
  unit: 'm'
  floors: PlanFloor[]
  walls: PlanWall[]
  slabs: PlanSlab[]
  columns: PlanColumn[]
  labels?: PlanLabel[]
  backgrounds?: PlanBackground[]
  guides?: PlanGuide[]
  stairs?: PlanStair[]
  roofs?: PlanRoof[]
  parts?: PlanPart[]
  /** booth projects: the setup the booth walls were built from (lib/d3/booth.ts) */
  booth?: import('@/lib/d3/booth').BoothSpec
  /** light / socket points with their power (spec §6 [2]) */
  power?: PowerPoint[]
}

export type PowerKind = 'socket' | 'light' | 'spot' | 'main'

export interface PowerPoint {
  id: string
  floor: number
  x: number
  y: number
  kind: PowerKind
  /** what it draws, watts */
  watts: number
  label?: string
}

/**
 * a picture (logo, backdrop artwork) stuck on a wall panel or a furniture piece (spec §6 [2]).
 * Lives in the design option, so each option can carry its own graphics.
 */
export interface PlanGraphic {
  id: string
  /** d3-media storage path */
  path: string
  /** height ÷ width of the picture */
  aspect: number
  on: 'wall' | 'piece'
  /** wall panel id or placement id */
  target: string
  /** which face: +1 / -1 */
  side: 1 | -1
  /** width in metres */
  w: number
  /** offset of its centre along the face from the face centre, metres */
  u: number
  /** height of its centre above the floor, metres */
  v: number
}

export interface VariantData {
  /** ids of wall panels knocked out */
  removed: string[]
  /** base colours */
  wallColor: string
  floorColor: string
  /** per element overrides: wall panel id or slab id → colour */
  colors: Record<string, string>
  graphics?: PlanGraphic[]
}

export const EMPTY_PLAN: PlanData = { unit: 'm', floors: [{ level: 1, name: 'ชั้น 1', elevation: 0, height: 3 }], walls: [], slabs: [], columns: [] }

export function normalizeVariant(v: Partial<VariantData> | null | undefined): VariantData {
  return {
    removed: v?.removed ?? [],
    wallColor: v?.wallColor ?? '#f6f4f0',
    floorColor: v?.floorColor ?? '#efebe5',
    colors: v?.colors ?? {},
    graphics: v?.graphics ?? [],
  }
}

export function normalizePlan(p: Partial<PlanData> | null | undefined): PlanData {
  return {
    unit: 'm',
    floors: p?.floors?.length ? p.floors : EMPTY_PLAN.floors,
    walls: p?.walls ?? [],
    slabs: p?.slabs ?? [],
    columns: p?.columns ?? [],
    labels: p?.labels ?? [],
    backgrounds: p?.backgrounds ?? [],
    guides: p?.guides ?? [],
    stairs: p?.stairs ?? [],
    roofs: p?.roofs ?? [],
    parts: p?.parts ?? [],
    ...(p?.booth ? { booth: p.booth } : {}),
    ...(p?.power?.length ? { power: p.power } : {}),
  }
}

export const wallWidth = (w: PlanWall) => Math.max(Math.abs(w.rect[2] - w.rect[0]), Math.abs(w.rect[3] - w.rect[1]))
