// Amgo 3D — material colours for the 3D model (data, not UI styling).
// One list so the colour picker, the import script and the viewer agree.
// The house brief says "white and plain, no blue" — no blue swatches here on purpose.

export interface Swatch {
  name: string
  hex: string
}

export const WALL_SWATCHES: Swatch[] = [
  { name: 'ขาวนวล', hex: '#f6f4f0' },
  { name: 'ขาวบริสุทธิ์', hex: '#ffffff' },
  { name: 'ครีม', hex: '#efe6d6' },
  { name: 'เทาอ่อน', hex: '#dedad4' },
  { name: 'เทาควันบุหรี่', hex: '#b9b3ab' },
  { name: 'เขียวเซจ', hex: '#c9d1bd' },
  { name: 'ชมพูฝุ่น', hex: '#e8d3cc' },
  { name: 'ดินเผา', hex: '#c98b6b' },
  { name: 'เทาเข้ม', hex: '#5f5a55' },
]

export const FLOOR_SWATCHES: Swatch[] = [
  { name: 'กระเบื้องขาว', hex: '#efebe5' },
  { name: 'หินขัดเทา', hex: '#cfcac3' },
  { name: 'ไม้โอ๊ค', hex: '#cfa97c' },
  { name: 'ไม้วอลนัท', hex: '#8a6a50' },
  { name: 'ปูนเปลือย', hex: '#a9a39c' },
  { name: 'เทอร์ราคอตต้า', hex: '#c27c5a' },
]

/** furniture / booth item colours (box shapes, STL, per-piece override) */
export const FURNITURE_SWATCHES: Swatch[] = [
  { name: 'ขาว', hex: '#f4f2ee' },
  { name: 'เทาอ่อน', hex: '#d6d2cb' },
  { name: 'ดำ', hex: '#2f2c29' },
  { name: 'ไม้อ่อน', hex: '#d9b98f' },
  { name: 'ไม้โอ๊ค', hex: '#b88a5a' },
  { name: 'ไม้วอลนัท', hex: '#7a5a42' },
  { name: 'เขียวเซจ', hex: '#a9b69a' },
  { name: 'ดินเผา', hex: '#c27c5a' },
  { name: 'เหลืองมัสตาร์ด', hex: '#d6a94a' },
  { name: 'ส้ม amgo', hex: '#f03d0e' },
]

/** scene colours that are not user choices */
export const SCENE = {
  background: '#cfc8bf',
  ground: '#a39b91',
  roof: '#6b6560',
  door: '#c9a67c',
  column: '#a9a39c',
  frame: '#8a6a50',
  glass: '#dcdfdc',
  cutCap: '#57504a',
  highlight: '#c2461c',
  removed: '#c2461c',
  locked: '#7a4b9c',
  /** light / socket markers (booth power) */
  power: '#ffd000',
  powerMain: '#3d2e00',
}

/** fixed parts (counters, rails, plants …) by material — PlanPart.mat */
export const PART_COLORS: Record<string, string> = {
  wall: '#f6f4f0',
  frame: '#8a6a50',
  door: '#c9a67c',
  glass: '#dfe8e6',
  metal: '#c3c6c8',
  counter: '#e9e3da',
  top: '#b9afa3',
  wet: '#fbfaf8',
  soil: '#5a4636',
  leaf: '#5b7a4a',
  trim: '#efece6',
  red: '#b3261e',
  gold: '#c9a24b',
  slab: '#f1eeea',
  stair: '#dcd5cc',
  column: '#a9a39c',
}
