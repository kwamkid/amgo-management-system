// Amgo 3D — booth setup (owner 3 Jan 2027, spec §6 [1]): area, open sides and the height the event
// allows. buildBooth() turns those into the booth floor + thin panels between aluminium posts on the
// closed sides (shell scheme, owner 3 Jan 2027: a booth is posts + an open front, not a room); running it
// again replaces only what it made (ids start with "booth-"), everything else stays.
// Plan axes: x = width (left → right seen from the aisle), y = depth, the front (aisle) at y = 0.

import type { PlanData, PlanWall } from '@/lib/d3/types'

export type BoothSide = 'front' | 'back' | 'left' | 'right'

export interface BoothSpec {
  /** width along the aisle, metres */
  w: number
  /** depth, metres */
  d: number
  /** highest the event allows (walls are built to it), metres */
  h: number
  open: Record<BoothSide, boolean>
  /** narrowest walkway customers need, metres (aisle check) */
  walk?: number
  /** rented as event blocks (e.g. 12 blocks of 3 × 3 m): cols along the aisle × rows deep (owner 3 Jan 2027) */
  blocks?: BoothBlocks
}

export interface BoothBlocks {
  cols: number
  rows: number
  /** one block, metres */
  w: number
  d: number
}

/** usual block counts as cols × rows, longest side along the aisle */
export const BLOCK_PICKS: [number, number][] = [
  [1, 1],
  [2, 1],
  [3, 1],
  [2, 2],
  [3, 2],
  [4, 2],
  [3, 3],
  [4, 3],
]
export const BLOCK_SIZE = 3

/** the booth size a block arrangement makes */
export const blocksSize = (b: BoothBlocks) => ({ w: +(b.cols * b.w).toFixed(3), d: +(b.rows * b.d).toFixed(3) })
export const blockCount = (b?: BoothBlocks) => (b ? b.cols * b.rows : 0)

export const BOOTH_SIDES: { value: BoothSide; label: string }[] = [
  { value: 'back', label: 'หลัง' },
  { value: 'left', label: 'ซ้าย' },
  { value: 'right', label: 'ขวา' },
  { value: 'front', label: 'หน้า' },
]

/** common booth sizes (w × d) */
export const BOOTH_PRESETS: [number, number][] = [
  [3, 3],
  [3, 6],
  [6, 3],
  [6, 6],
  [9, 6],
]

/** the usual layouts, by which sides are open */
export const BOOTH_LAYOUTS: { value: string; label: string; open: Record<BoothSide, boolean> }[] = [
  { value: 'inline', label: 'เปิดด้านหน้า', open: { front: true, back: false, left: false, right: false } },
  { value: 'corner', label: 'หัวมุม', open: { front: true, back: false, left: false, right: true } },
  { value: 'peninsula', label: 'เปิด 3 ด้าน', open: { front: true, back: false, left: true, right: true } },
  { value: 'island', label: 'เกาะ (เปิดรอบ)', open: { front: true, back: true, left: true, right: true } },
]

export const DEFAULT_BOOTH: BoothSpec = { w: 3, d: 3, h: 2.5, open: BOOTH_LAYOUTS[0].open, walk: 0.9 }
export const DEFAULT_WALK = 0.9

/** booth panel thickness */
const T = 0.05
/** aluminium post (shell-scheme booth) and the longest panel between two posts */
const POST = 0.06
const PANEL = 1

/** where the posts stand: along every closed side, at most PANEL apart (plan metres) */
export function boothPosts(spec: BoothSpec): [number, number][] {
  const { w, d, open } = spec
  const at = new Map<string, [number, number]>()
  const put = (x: number, y: number) => at.set(`${r3(x)}|${r3(y)}`, [r3(x), r3(y)])
  const run = (a: [number, number], b: [number, number]) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    const n = Math.max(1, Math.ceil(len / PANEL - 0.001))
    for (let i = 0; i <= n; i++) put(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)
  }
  const h = POST / 2
  if (!open.back) run([h, d - h], [w - h, d - h])
  if (!open.front) run([h, h], [w - h, h])
  if (!open.left) run([h, h], [h, d - h])
  if (!open.right) run([w - h, h], [w - h, d - h])
  // an open front still has its two corner posts when a side panel reaches it
  if (open.front && !open.left) put(h, h)
  if (open.front && !open.right) put(w - h, h)
  return [...at.values()]
}
const r3 = (n: number) => Math.round(n * 1000) / 1000

export const isBoothPart = (id: string) => id.startsWith('booth-')

export function buildBooth(plan: PlanData, spec: BoothSpec): PlanData {
  const { w, d, h, open } = spec
  const fl = plan.floors[0]?.level ?? 1
  const y0 = open.front ? 0 : T
  const y1 = open.back ? d : d - T
  const walls: PlanWall[] = []
  const wall = (side: BoothSide, name: string, rect: [number, number, number, number]) =>
    walls.push({ id: `booth-${side}-1`, group: `booth-${side}`, name, floor: fl, type: 'wall', rect: rect.map(r3) as typeof rect, height: h })
  if (!open.back) wall('back', 'ผนังหลังบูธ', [0, d - T, w, d])
  if (!open.front) wall('front', 'ผนังหน้าบูธ', [0, 0, w, T])
  if (!open.left) wall('left', 'ผนังซ้ายบูธ', [0, y0, T, y1])
  if (!open.right) wall('right', 'ผนังขวาบูธ', [w - T, y0, w, y1])
  return {
    ...plan,
    booth: spec,
    floors: plan.floors.map((f, i) => (i === 0 ? { ...f, height: Math.max(h, 0.5) } : f)),
    walls: [...plan.walls.filter((x) => !isBoothPart(x.id)), ...walls],
    columns: [
      ...plan.columns.filter((c) => !c.id || !isBoothPart(c.id)),
      ...boothPosts(spec).map(([x, y], i) => ({ id: `booth-post-${i + 1}`, floor: fl, x, y, size: POST, height: h })),
    ],
    slabs: [...plan.slabs.filter((x) => !isBoothPart(x.id)), { id: 'booth-floor', floor: fl, rect: [0, 0, r3(w), r3(d)], name: 'พื้นบูธ' }],
    labels: [...(plan.labels ?? []).filter((l) => l.slab !== 'booth-floor'), { text: spec.blocks ? `พื้นบูธ · ${blockCount(spec.blocks)} ก้อน` : 'พื้นบูธ', floor: fl, x: r3(w / 2), y: r3(d / 2), slab: 'booth-floor' }],
  }
}

export const POWER_KINDS: { value: import('@/lib/d3/types').PowerKind; label: string; watts: number }[] = [
  { value: 'socket', label: 'ปลั๊ก', watts: 500 },
  { value: 'light', label: 'ไฟส่องทั่วไป', watts: 20 },
  { value: 'spot', label: 'สปอตไลท์', watts: 50 },
  { value: 'main', label: 'จุดรับไฟจากงาน', watts: 0 },
]

/** total watts, and amps at 220 V (events sell power by amps) */
export function powerTotal(plan: PlanData) {
  const watts = (plan.power ?? []).reduce((t, p) => t + (p.watts || 0), 0)
  return { watts, amps: watts / 220 }
}

/** walls taller than the event allows (furniture is checked where its size is known) */
export const overHeightWalls = (plan: PlanData) => (plan.booth ? plan.walls.filter((x) => x.height > plan.booth!.h + 0.001) : [])
