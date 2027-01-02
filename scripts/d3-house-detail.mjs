#!/usr/bin/env node
// Amgo 3D — rebuild the plan of "บ้านของผม" with the full detail of the owner's prototype
// (Amgo_3D/prototype/house.html, owner 3 Jan 2027): door frames + open leaves, window panes,
// round arches, tiled floors, stairs, roof, counters, shrines, gate, rails, plants, labels.
// The prototype builds the house in code; this file repeats the same calls but writes plan data.
// Wall panel ids use the prototype's scheme (floor_axis_line_start), the same ids walls.json
// carried, so walls the owner already knocked out stay knocked out.
//
//   node scripts/d3-house-detail.mjs            dry run: counts + ids check
//   node scripts/d3-house-detail.mjs --apply    backs the old plan up to memo/ and writes the new one
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PROJECT = 'b0a09246-5159-4229-98b5-09a701dee747' // บ้านของผม
const APPLY = process.argv.includes('--apply')

const WH = [2.85, 2.7] // storey wall heights (prototype)
const F2 = 3
const fb = (fl) => (fl ? F2 : 0)
const r3 = (n) => Math.round(n * 1000) / 1000
const rect = (x0, y0, x1, y1) => [r3(Math.min(x0, x1)), r3(Math.min(y0, y1)), r3(Math.max(x0, x1)), r3(Math.max(y0, y1))]

const plan = {
  unit: 'm',
  floors: [
    { level: 1, name: 'ชั้นล่าง', elevation: 0, height: 3 },
    { level: 2, name: 'ชั้นบน', elevation: 3, height: 3 },
  ],
  walls: [],
  slabs: [],
  columns: [],
  labels: [],
  stairs: [],
  roofs: [],
  parts: [],
}
let MX = 1
let n = 0
const id = (p) => `${p}${++n}`

// ── the prototype's building blocks, writing data ───────────────────────────
/** box: floor index (0/1), material, plan rect, absolute heights */
const bx = (fl, mat, x0, y0, x1, y1, b, t, extra = {}) =>
  plan.parts.push({ id: id('p'), floor: fl + 1, kind: 'box', mat, rect: rect(x0, y0, x1, y1), b: r3(b - fb(fl)), t: r3(t - fb(fl)), ...extra })
const part = (fl, kind, mat, x0, y0, x1, y1, b, t, extra = {}) =>
  plan.parts.push({ id: id('p'), floor: fl + 1, kind, mat, rect: rect(x0, y0, x1, y1), b: r3(b - fb(fl)), t: r3(t - fb(fl)), ...extra })
/** tiled floor */
const tile = (fl, x0, y0, x1, y1, color, size = 0.33) => plan.slabs.push({ id: id('t'), floor: fl + 1, rect: rect(x0, y0, x1, y1), color, tile: size })
/** structural slab (plain, 15 cm under the floor) */
const slab = (fl, x0, y0, x1, y1) => plan.slabs.push({ id: id('s'), floor: fl + 1, rect: rect(x0, y0, x1, y1), color: '#f1eeea' })
const col = (fl, x, y, s = 0.22, h) => plan.columns.push({ floor: fl + 1, x: r3(x * MX), y: r3(y), size: s, ...(h ? { height: h } : {}) })

const TYPE = { win: 'window', awin: 'window', arch: 'arch', door: 'door', adoor: 'door' }
const wall = (fl, ax, c, a, b, name, ops = [], op = {}) => {
  const th = op.th || 0.1
  const h = op.h || WH[fl]
  const X = ax === 'x'
  const k = MX
  const pid = (u0) => [fl, ax, (X ? c : c * k).toFixed(2), (X ? u0 * k : u0).toFixed(2)].join('_')
  const rc = (u0, u1) => (X ? rect(u0 * k, c - th / 2, u1 * k, c + th / 2) : rect(c * k - th / 2, u0, c * k + th / 2, u1))
  const push = (u0, u1, extra = {}) => plan.walls.push({ id: pid(u0), name, floor: fl + 1, type: 'wall', rect: rc(u0, u1), height: h, ...extra })
  const solid = (u0, u1) => {
    const L = u1 - u0
    if (L < 0.02) return
    const cnt = Math.ceil(L / 1.08 - 1e-6)
    for (let i = 0; i < cnt; i++) push(u0 + (L * i) / cnt, u0 + (L * (i + 1)) / cnt)
  }
  let u = a
  for (const o of ops) {
    solid(u, o.a)
    const type = TYPE[o.t]
    const extra = { type, head: o.hi || 2.1 }
    if (type === 'window') Object.assign(extra, { sill: o.lo || 0, panes: o.n || 1 })
    if (o.t === 'awin' || o.t === 'adoor') extra.archTop = true
    if (type === 'door') {
      // hinge end in plan, swing side across the wall (the prototype mirrors the left house)
      const hg = (o.hb ? o.b - 0.05 : o.a + 0.05) * (X ? k : 1)
      const lo = Math.min(o.a * (X ? k : 1), o.b * (X ? k : 1))
      const hi = Math.max(o.a * (X ? k : 1), o.b * (X ? k : 1))
      extra.hinge = Math.abs(hg - lo) < Math.abs(hg - hi) ? 'a' : 'b'
      extra.swing = (o.s || 1) * (X ? 1 : k) > 0 ? 1 : -1
    }
    push(o.a, o.b, extra)
    u = o.b
  }
  solid(u, b)
}

// ── ground ──────────────────────────────────────────────────────────────────
slab(0, -5, -0.05, 5, 16.22)

const inner = (side) => {
  MX = side
  const k = side
  const L = side < 0
  const bw = L ? 3.93 : 2.85
  tile(0, 0, L ? 0 : 5.42, 3.98 * k, 13.84, '#f4f1ec')
  tile(0, 0, 13.84, bw * k, 16.17, L ? '#efebe5' : '#d9cfc4')
  tile(0, bw * k, 13.84, 4.95 * k, 16.17, '#e6e2dc', 0.2)
  tile(0, 3.98 * k, L ? 0 : 5.42, 4.95 * k, 9.34, '#dcd7cf')
  tile(0, 3.98 * k, 9.34, 4.95 * k, 13.84, '#f4f1ec')
  wall(0, 'y', 3.98, 5.42, 9.34, 'ผนังข้างทางทะลุ', L ? [{ a: 6.9, b: 7.5, lo: 1.25, hi: 1.75, t: 'win', n: 2 }] : [{ a: 6.75, b: 8.35, lo: 0.95, hi: 2.05, t: 'win', n: 2 }])
  wall(0, 'x', 9.34, 4.0, 4.95, 'ผนังใต้บันได', [{ a: 4.1, b: 4.85, t: 'door', s: -1 }])
  wall(0, 'x', 13.84, 0, bw, L ? 'ผนังหน้าห้องซักรีด' : 'ผนังหน้าครัว', L ? [{ a: 0.4, b: 1.25, lo: 0.8, hi: 2.15, t: 'awin', n: 2 }, { a: 1.4, b: 2.2, hi: 2.2, t: 'adoor' }] : [{ a: 0.65, b: 2.16, hi: 2.3, t: 'arch' }])
  wall(0, 'x', 13.84, bw, 4.95, L ? 'ผนังลานซักล้าง' : 'ผนังห้องน้ำ')
  wall(0, 'y', bw, 13.84, 16.17, L ? 'ผนังลานซักล้าง' : 'ผนังห้องน้ำ', [{ a: 14.55, b: 15.3, t: 'door', hi: 2.0, hb: 1 }])
  wall(0, 'x', 16.17, 0, 4.95, 'ผนังหลังบ้าน')
  wall(0, 'y', 4.95, 9.34, 16.17, 'ผนังนอก')
  for (const [x, y] of [[3.98, 5.42], [3.98, 9.34], [4.9, 13.84], [4.9, 16.12], [4.9, 9.34]]) col(0, x, y)
  // stairs: 4 risers, landing, 11 treads up to the hall (17 risers per storey)
  const rs = 3 / 17
  plan.stairs.push({ id: id('st'), floor: 1, rect: rect(2.28 * k, 12.83, 3.82 * k, 13.79), dir: k > 0 ? 'e' : 'w', from: 0, to: r3(rs * 4), steps: 4, solid: true, name: 'บันไดช่วงล่าง' })
  plan.stairs.push({ id: id('st'), floor: 1, rect: rect(3.82 * k, 12.83, 4.9 * k, 13.79), dir: k > 0 ? 'e' : 'w', from: r3(rs * 4), to: r3(rs * 5), steps: 1, solid: true, name: 'ชานพักบันได' })
  plan.stairs.push({ id: id('st'), floor: 1, rect: rect(3.86 * k, 12.83 - 2.41, 4.9 * k, 12.83), dir: 's', from: r3(rs * 5), to: r3(rs * 16), steps: 11, solid: false, name: 'บันไดขึ้นชั้นบน' })
  bx(0, 'frame', 2.24 * k, 12.79, 2.3 * k, 12.85, 0, 1)
  if (L) {
    // laundry room, wash area, shrines
    for (const x of [0.12, 0.78]) {
      bx(0, 'wet', x * k, 15.5, (x + 0.6) * k, 16.1, 0, 0.86)
      bx(0, 'top', (x + 0.3) * k - 0.19, 15.48, (x + 0.3) * k + 0.19, 15.5, 0.26, 0.64)
    }
    bx(0, 'counter', 1.5 * k, 15.6, 3.8 * k, 16.1, 0, 0.84)
    bx(0, 'top', 1.48 * k, 15.57, 3.82 * k, 16.12, 0.84, 0.88)
    bx(0, 'counter', 0.12 * k, 15.75, 3.8 * k, 16.1, 1.5, 1.53)
    for (const y of [14.1, 15.25]) bx(0, 'metal', 0.28 * k, y - 0.015, 0.31 * k, y + 0.015, 0, 1.7)
    bx(0, 'metal', 0.28 * k, 14.1, 0.31 * k, 15.25, 1.68, 1.71)
    for (let i = 0; i < 7; i++) bx(0, i % 3 ? 'wet' : 'counter', 0.12 * k, 14.2 + i * 0.15, 0.48 * k, 14.22 + i * 0.15, 0.85, 1.66)
    bx(0, 'counter', 2.0 * k, 14.75, 3.2 * k, 15.08, 0.82, 0.86)
    bx(0, 'metal', 2.25 * k, 14.9, 2.28 * k, 14.93, 0, 0.82)
    bx(0, 'metal', 2.95 * k, 14.9, 2.98 * k, 14.93, 0, 0.82)
    bx(0, 'wet', 4.3 * k, 15.55, 4.85 * k, 16.1, 0, 0.5)
    bx(0, 'top', 4.37 * k, 15.62, 4.78 * k, 16.03, 0.5, 0.505)
    bx(0, 'metal', 4.56 * k, 16.05, 4.6 * k, 16.1, 0.85, 0.9)
    for (const x of [4.55, 4.67, 4.79]) bx(0, 'frame', x * k, 14.02, (x + 0.02) * k, 14.04, 0.1, 1.45)
    // ตี่จู้เอี๊ยะ (floor shrine) and two หิ้งพระ on the party wall
    bx(0, 'red', -1.15, 13.32, -0.45, 13.76, 0, 0.1, { name: 'ตี่จู้เอี๊ยะ' })
    bx(0, 'red', -1.1, 13.4, -1.02, 13.76, 0.1, 0.55)
    bx(0, 'red', -0.58, 13.4, -0.5, 13.76, 0.1, 0.55)
    bx(0, 'red', -1.1, 13.7, -0.5, 13.76, 0.1, 0.55)
    bx(0, 'gold', -1.17, 13.34, -0.43, 13.76, 0.55, 0.6)
    bx(0, 'red', -1.05, 13.38, -0.55, 13.76, 0.6, 0.68)
    bx(0, 'gold', -0.9, 13.6, -0.7, 13.68, 0.1, 0.38)
    for (const y of [11.82, 12.77]) {
      bx(0, 'frame', -0.43, y, -0.07, y + 0.72, 1.72, 1.76, { name: 'หิ้งพระ' })
      bx(0, 'red', -0.2, y + 0.06, -0.08, y + 0.66, 1.76, 2.25)
      bx(0, 'gold', -0.28, y + 0.28, -0.2, y + 0.44, 1.76, 2.08)
      for (const d of [0.1, 0.58]) bx(0, 'gold', -0.36, y + d, -0.32, y + d + 0.04, 1.76, 1.86)
    }
  } else {
    // kitchen and bathroom
    bx(0, 'counter', 0.05 * k, 14.0, 0.62 * k, 16.12, 0, 0.82, { name: 'เคาน์เตอร์ครัว' })
    bx(0, 'top', 0.05 * k, 13.95, 0.64 * k, 16.12, 0.82, 0.86)
    bx(0, 'counter', 0.62 * k, 15.58, 2.8 * k, 16.12, 0, 0.82)
    bx(0, 'top', 0.62 * k, 15.56, 2.8 * k, 16.12, 0.82, 0.86)
    bx(0, 'metal', 0.15 * k, 14.7, 0.52 * k, 15.3, 0.862, 0.875)
    bx(0, 'wet', 2.5 * k, 14.12, 2.8 * k, 14.45, 0.7, 0.84)
    bx(0, 'wet', 2.95 * k, 13.92, 4.85 * k, 14.5, 0, 0.5)
    bx(0, 'top', 3.03 * k, 14.0, 4.77 * k, 14.42, 0.5, 0.505)
    bx(0, 'wet', 3.9 * k, 15.55, 4.3 * k, 15.95, 0, 0.38)
    bx(0, 'wet', 3.9 * k, 15.92, 4.3 * k, 16.1, 0.3, 0.75)
  }
}
inner(1)
inner(-1)

MX = 1
{
  let p = 0
  for (const y of [3.92, 5.42, 9.34, 13.84, 16.17]) {
    wall(0, 'y', 0, p ? p + 0.11 : 0, y - 0.11, 'กำแพงกลาง', [], { th: 0.14 })
    p = y
  }
  for (const y of [0.12, 3.92, 5.42, 9.34, 13.84, 16.12]) col(0, 0, y, 0.26)
}
// right house front
tile(0, 0, 0, 3.89, 5.42, '#cfd3cb')
tile(0, 3.89, 4.83, 4.95, 5.42, '#cfd3cb')
wall(0, 'x', 5.42, 0, 3.98, 'ผนังหน้าบ้าน หลังขวา', [{ a: 0.14, b: 1.57, hi: 2.15, t: 'door', s: -1 }, { a: 2.38, b: 3.87, lo: 0.9, hi: 2.05, t: 'win', n: 2 }])
wall(0, 'x', 5.42, 4.0, 4.95, 'ซุ้มทางทะลุ', [{ a: 4.05, b: 4.9, hi: 2.45, t: 'arch' }])
wall(0, 'y', 4.95, 0, 9.34, 'รั้วข้างบ้าน', [], { h: 1.6 })
col(0, 3.89, 0.12)
for (const [y0, y1, e] of [[0.1, 1.72, 1], [1.78, 3.36, 0], [3.42, 4.8, 0]]) {
  for (const r of [[3.9, y0, 3.98, y1], [4.82, y0, 4.9, y1], [3.9, y0, 4.9, y0 + 0.08], [3.9, y1 - 0.08, 4.9, y1]]) bx(0, 'wet', ...r, 0, 0.35)
  bx(0, e ? 'soil' : 'top', 3.98, y0 + 0.08, 4.82, y1 - 0.08, 0, e ? 0.3 : 0.12)
}
part(0, 'plant', 'leaf', 4.12, 0.62, 4.68, 1.18, 0.47, 2.31, { name: 'ต้นไม้หน้าบ้าน' })
for (const [a, b] of [[0.26, 1.69], [1.71, 3.13]]) {
  for (const h of [0.12, 0.75, 1.85]) bx(0, 'metal', a, -0.02, b, 0.02, h, h + 0.04)
  part(0, 'bars', 'metal', a, -0.01, b, 0.01, 0.1, 1.95, { step: 0.13, name: 'ประตูรั้ว' })
}
bx(0, 'wall', 3.15, -0.06, 4.95, 0.06, 0, 0.95, { name: 'รั้วหน้าบ้าน' })
part(0, 'bars', 'metal', 3.3, -0.008, 4.9, 0.008, 0.95, 1.7, { step: 0.14 })
bx(0, 'red', 2.75, -0.1, 3.0, -0.02, 1.0, 1.35, { name: 'ตู้จดหมาย' })
// left house extension
MX = -1
wall(0, 'y', 3.98, 0, 5.42, 'ผนังข้าง ส่วนต่อเติม')
wall(0, 'y', 4.95, 0, 9.34, 'ผนังนอก')
wall(0, 'x', 0, 0, 3.98, 'หน้าบ้าน หลังซ้าย', [{ a: 0.5, b: 3.6, lo: 0, hi: 2.5, t: 'win', n: 5 }])
wall(0, 'x', 0, 4.0, 4.95, 'ประตูทางทะลุ', [{ a: 4.1, b: 4.85, t: 'door' }])
for (const [x, y] of [[3.98, 0.1], [4.9, 0.1]]) col(0, x, y)
MX = 1

// upper floor, right house
for (const r of [[0, 9.34, 3.84, 16.17], [3.84, 9.34, 4.95, 10.42], [3.84, 13.84, 4.95, 16.17], [0, 5.42, 3.94, 9.34], [0, 0.2, 4.05, 5.42]]) slab(1, ...r)
tile(1, 0, 5.42, 3.88, 14.77, '#f6f3ef')
tile(1, 3.84, 9.34, 4.95, 10.42, '#f6f3ef')
tile(1, 3.84, 13.84, 4.95, 14.77, '#f6f3ef')
tile(1, 0, 14.77, 4.95, 16.17, '#d8c6a8', 0.25)
tile(1, 0, 4.43, 4, 5.42, '#cfb091', 0.25)
tile(1, 0, 0.3, 4, 4.43, '#e4e4de')
wall(1, 'y', 0, 4.43, 14.77, 'ผนังติดหลังซ้าย ชั้นบน')
wall(1, 'y', 0, 14.77, 16.17, 'ผนังระเบียงหลัง', [], { h: 1.9 })
wall(1, 'x', 5.42, 0, 3.94, 'ผนังหน้าห้องนอนหลัก', [{ a: 0.69, b: 1.45, lo: 0.95, hi: 2.05, t: 'win' }, { a: 1.49, b: 2.29, t: 'door', s: -1 }, { a: 2.33, b: 3.1, lo: 0.95, hi: 2.05, t: 'win' }])
wall(1, 'y', 3.88, 5.42, 9.34, 'ผนังห้องนอนหลัก ฝั่งช่องโล่ง', [{ a: 6.75, b: 8.35, lo: 0.95, hi: 2.05, t: 'win', n: 2 }])
wall(1, 'x', 9.34, 0, 4.95, 'ผนังห้องนอนหลักกับโถง', [{ a: 2.95, b: 3.78, t: 'door', s: -1, hb: 1 }, { a: 4.05, b: 4.8, lo: 0.95, hi: 2.05, t: 'win' }])
wall(1, 'y', 4, 4.43, 5.42, 'ผนังชาน')
wall(1, 'x', 11.42, 0, 3.84, 'ผนังห้องหลัง', [{ a: 3.0, b: 3.78, t: 'door', hb: 1 }])
wall(1, 'y', 3.84, 11.42, 13.84, 'ผนังข้างบันได')
wall(1, 'x', 14.77, 0, 4.95, 'ผนังห้องหลังกับระเบียง', [{ a: 0.15, b: 2.55, lo: 0.95, hi: 2.05, t: 'win', n: 3 }, { a: 4.1, b: 4.9, t: 'door' }])
wall(1, 'y', 4.95, 9.34, 14.77, 'ผนังนอก ชั้นบน')
wall(1, 'y', 4.95, 14.77, 16.17, 'ผนังระเบียงหลัง', [], { h: 1.9 })
wall(1, 'x', 16.17, 0, 4.95, 'ผนังระเบียงหลัง', [], { h: 1.9 })
wall(1, 'y', 4, 0.3, 4.43, 'ขอบดาดฟ้า', [], { h: 0.95 })
wall(1, 'y', 0, 0.3, 4.43, 'ขอบดาดฟ้า', [], { h: 0.95 })
for (const [x, y] of [[0.05, 5.42], [3.9, 5.42], [0.05, 9.34], [3.9, 9.34], [0.05, 13.84], [3.9, 13.84]]) col(1, x, y, 0.2)
for (const x of [0.87, 2.82]) col(1, x, 4.43, 0.17, 2.45)
// deck balustrade + planter
bx(1, 'trim', 0, 0.24, 4, 0.38, 3, 3.16)
bx(1, 'trim', 0, 0.22, 4, 0.4, 3.82, 3.97)
part(1, 'balusters', 'trim', 0.08, 0.3, 3.92, 0.32, 3.16, 3.82, { step: 0.24, name: 'ราวระเบียง' })
for (const r of [[0.75, 3.74, 2.92, 3.84], [0.75, 4.33, 2.92, 4.43], [0.75, 3.74, 0.85, 4.43], [2.82, 3.74, 2.92, 4.43]]) bx(1, 'trim', ...r, 3.3, 3.85)
bx(1, 'soil', 0.85, 3.84, 2.82, 4.33, 3.3, 3.72)
part(1, 'plant', 'leaf', 0.83, 3.91, 2.85, 4.25, 3.69, 4.03, { name: 'กระถางต้นไม้' })
// stair rail
part(1, 'bars', 'frame', 3.83, 10.42, 3.855, 11.4, 3, 3.85, { step: 0.14, name: 'ราวบันได' })
bx(1, 'frame', 3.815, 10.4, 3.87, 11.42, 3.85, 3.9)

// roof (faces as the prototype draws them: [x, height, plan y] → stored [x, y, height])
{
  const faces = []
  const fill = []
  const q = (a, list) => list.push(a.map((p) => [r3(p[0]), r3(p[2]), r3(p[1])]))
  const e = 5.72
  const r = 7.2
  q([[-0.05, e, 4.3], [4.15, e, 4.3], [4.15, r, 9.8], [-0.05, r, 9.8]], faces)
  q([[-0.05, e, 15.3], [5.05, e, 15.3], [5.05, r, 9.8], [-0.05, r, 9.8]], faces)
  q([[4.15, 6.6, 9.34], [5.05, 6.6, 9.34], [5.05, r, 9.8], [4.15, r, 9.8]], faces)
  q([[0, 5.7, 4.5], [0, 5.7, 15], [0, 7.15, 9.8]], fill)
  q([[4.95, 5.7, 9.34], [4.95, 5.7, 15], [4.95, 7.1, 9.8], [4.95, 6.55, 9.34]], fill)
  q([[3.94, 5.7, 4.5], [3.94, 5.7, 9.34], [3.94, 7.0, 9.34]], fill)
  q([[3.94, 5.7, 9.34], [4.95, 5.7, 9.34], [4.95, 6.55, 9.34], [3.94, 6.55, 9.34]], fill)
  q([[0.55, 5.5, 3.55], [1.85, 6.75, 3.45], [1.85, 6.75, 8.2], [0.55, 5.5, 4.3]], faces)
  q([[3.15, 5.5, 3.55], [1.85, 6.75, 3.45], [1.85, 6.75, 8.2], [3.15, 5.5, 4.3]], faces)
  q([[0.68, 5.5, 3.6], [3.02, 5.5, 3.6], [1.85, 6.62, 3.6]], fill)
  q([[0, 5.69, 4.4], [4, 5.69, 4.4], [4, 5.69, 5.42], [0, 5.69, 5.42]], fill)
  // flat boxes under the roof: porch beam and the ceilings (top faces are enough)
  const top = (x0, y0, x1, y1, h) => fill.push([[x0, y0, h], [x1, y0, h], [x1, y1, h], [x0, y1, h]])
  top(0.68, 3.6, 3.02, 4.45, 5.52)
  top(0, 5.42, 3.94, 14.77, 5.74)
  top(3.94, 9.34, 4.95, 14.77, 5.74)
  plan.roofs.push({ id: 'roof_right', name: 'หลังคาหลังขวา', color: '#6b6560', faces, fill })
}
// left house upper floor: no plan yet → slab + see-through box
slab(1, -4.95, 0, -0.08, 16.17)
part(1, 'ghostbox', 'wall', -4.95, 0, -0.08, 16.17, 3.01, 5.7, { name: 'ชั้นบนหลังซ้าย (ยังไม่มีแปลน)' })

// labels (prototype list)
for (const [text, x, y, f] of [['ในบ้าน หลังขวา', 1.9, 8.6, 0], ['ในบ้าน หลังซ้าย', -1.9, 8.6, 0], ['ครัว', 1.6, 15, 0], ['ห้องซักรีด', -2, 15, 0], ['ห้องน้ำ', 3.9, 15, 0], ['ลานซักล้าง', -4.4, 14.5, 0], ['หิ้งพระ', -0.9, 12.3, 0], ['ตี่จู้เอี๊ยะ', -1.1, 13.2, 0], ['ที่จอดรถ', 1.9, 2.4, 0], ['ส่วนต่อเติม', -1.9, 2.4, 0], ['ห้องนอนหลัก', 1.9, 7.4, 1], ['โถงชั้นบน', 1.8, 10.4, 1], ['ห้องหลัง', 1.8, 13, 1], ['ระเบียงหลัง', 2.4, 15.5, 1], ['ดาดฟ้า', 2, 2, 1], ['ช่องโล่ง', 4.5, 7, 1]])
  plan.labels.push({ text, floor: f + 1, x, y })

// locks (prototype rules) + left house = estimate (mirrored, not measured)
for (const w of plan.walls) {
  const [x0, y0, x1, y1] = w.rect
  if (w.floor === 1 && Math.abs(x0 + x1) < 0.01 && y0 > 11.5 && y1 < 13.8) Object.assign(w, { locked: true, lockReason: 'ติดหิ้งพระ จึงทุบไม่ได้' })
  if (w.floor === 1 && y0 > 13.7 && y1 < 13.95 && x0 >= -1.26 && x1 <= 0.001) Object.assign(w, { locked: true, lockReason: 'มีตี่จู้เอี๊ยะวางชิดอยู่ จึงทุบไม่ได้' })
  if (x1 < -0.05) w.estimate = true
}

// ── write ───────────────────────────────────────────────────────────────────
const txt = await fs.readFile(path.join(ROOT, '.env.local'), 'utf8')
const env = Object.fromEntries(txt.split('\n').map((l) => l.match(/^([A-Z_]+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2].replace(/^"|"$/g, '')]))
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })

const { data: rows, error } = await sb.from('d3_plans').select('id, version, data').eq('project_id', PROJECT).order('updated_at', { ascending: false }).limit(1)
if (error) throw error
const cur = rows?.[0]
if (!cur) throw new Error('no plan for บ้านของผม')
const { data: vars } = await sb.from('d3_variants').select('id, name, data').eq('project_id', PROJECT)
// the prototype reuses two ids (same line + start on both houses); later one gets a suffix
{
  const seen = new Set()
  for (const w of plan.walls) {
    if (seen.has(w.id)) { console.log("dup id", w.id, w.name, w.rect); w.id += "_b" }
    seen.add(w.id)
  }
}
const ids = new Set(plan.walls.map((w) => w.id))
const dup = plan.walls.length - ids.size
const oldIds = new Set((cur.data.walls ?? []).map((w) => w.id))
const lost = [...oldIds].filter((x) => !ids.has(x))
const removedLost = (vars ?? []).flatMap((v) => (v.data?.removed ?? []).filter((x) => !ids.has(x)).map((x) => `${v.name}:${x}`))
console.log({
  walls: plan.walls.length,
  duplicateIds: dup,
  slabs: plan.slabs.length,
  columns: plan.columns.length,
  stairs: plan.stairs.length,
  parts: plan.parts.length,
  roofs: plan.roofs.length,
  labels: plan.labels.length,
  oldWalls: oldIds.size,
  oldIdsNotInNew: lost.length,
  knockedOutIdsLost: removedLost,
})
if (dup) throw new Error('duplicate wall ids')
if (!APPLY) process.exit(0)

const backup = path.join(ROOT, 'memo', `d3-house-plan-backup-${cur.id}-v${cur.version}.json`)
await fs.mkdir(path.dirname(backup), { recursive: true })
await fs.writeFile(backup, JSON.stringify(cur.data))
const { error: e2 } = await sb.from('d3_plans').update({ data: plan, version: cur.version + 1, updated_at: new Date().toISOString() }).eq('id', cur.id).eq('version', cur.version)
if (e2) throw e2
console.log('written; backup', backup)
