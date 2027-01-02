// Amgo 3D — shapes stored in d3_plans.data and d3_variants.data (owner 2 Jan 2027).
// Plan = what exists (walls, openings, floors). Variant = a design choice on top of it
// (walls removed, colours). The 3D view is built from plan + active variant, nothing else.
//
// Axes (metres): x across the lot, y from the front (0) to the back. Height is up.
// A wall / opening is an axis-aligned rectangle in plan [x0, y0, x1, y1], split into panels
// about 1 m wide so single panels can be knocked out.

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
}

export interface PlanSlab {
  id: string
  floor: number
  rect: Rect
  /** surface colour before any variant override */
  color?: string
  name?: string
}

export interface PlanColumn {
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
}

export interface VariantData {
  /** ids of wall panels knocked out */
  removed: string[]
  /** base colours */
  wallColor: string
  floorColor: string
  /** per element overrides: wall panel id or slab id → colour */
  colors: Record<string, string>
}

export const EMPTY_PLAN: PlanData = { unit: 'm', floors: [{ level: 1, name: 'ชั้น 1', elevation: 0, height: 3 }], walls: [], slabs: [], columns: [] }

export function normalizeVariant(v: Partial<VariantData> | null | undefined): VariantData {
  return {
    removed: v?.removed ?? [],
    wallColor: v?.wallColor ?? '#f6f4f0',
    floorColor: v?.floorColor ?? '#efebe5',
    colors: v?.colors ?? {},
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
  }
}

export const wallWidth = (w: PlanWall) => Math.max(Math.abs(w.rect[2] - w.rect[0]), Math.abs(w.rect[3] - w.rect[1]))
