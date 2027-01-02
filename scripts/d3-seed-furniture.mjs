#!/usr/bin/env node
// Amgo 3D — put the office furniture list from the Amgo_3D handoff into the company library (owner 2 Jan 2027).
//   node scripts/d3-seed-furniture.mjs <Amgo_3D folder>            dry run
//   node scripts/d3-seed-furniture.mjs <Amgo_3D folder> --apply    writes d3_assets (library) + skips names already there
// Sizes in the list are text ("160 × 80 × ปรับได้", "โป๊ะ 31.5 สูง 181"); the table below turns them into
// W × D × H cm for the 3D box, keeping the original text as size_note when it carries more.
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OWNER = '31e03073-e7c4-44bd-a473-e2fedc1b20e5' // แอม
const args = process.argv.slice(2)
const APPLY = args.includes('--apply')
const SRC = args.find((a) => !a.startsWith('--'))
if (!SRC) {
  console.error('usage: node scripts/d3-seed-furniture.mjs <Amgo_3D folder> [--apply]')
  process.exit(1)
}

const txt = await fs.readFile(path.join(ROOT, '.env.local'), 'utf8')
const env = Object.fromEntries(
  txt.split('\n').map((l) => l.match(/^([A-Z_]+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2].replace(/^"|"$/g, '')]),
)
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })

// id → [category, w, d, h, colour, size note] (cm). Round things: diameter as W and D.
const MAP = {
  shelf: ['cabinet', 80, 30, 202, '#f4f2ee', ''],
  desk: ['table', 160, 80, 75, '#f4f2ee', 'สูงปรับได้ (เลือกตอนประกอบ)'],
  draw: ['cabinet', 40, 47, 56, '#f4f2ee', ''],
  boss: ['chair', 62, 60, 129, '#2f2c29', 'สูง 129–140 ปรับได้'],
  g1: ['chair', 58, 50, 76, '#b88a5a', ''],
  cred: ['cabinet', 180, 42, 38, '#f4f2ee', ''],
  lounge: ['sofa', 68, 82, 100, '#d9b98f', 'ขนาดประมาณ'],
  lamp: ['lamp', 31.5, 31.5, 181, '#2f2c29', 'โป๊ะ 31.5 สูง 181'],
  pend: ['lamp', 22, 22, 25, '#2f2c29', 'โป๊ะ 22 (ความสูงโป๊ะประมาณ)'],
  rug: ['decor', 240, 170, 1, '#d6d2cb', ''],
  plant: ['decor', 21, 21, 180, '#a9b69a', 'กระถาง 21 สูง 180'],
  tv: ['appliance', 123, 6, 71, '#2f2c29', '55 นิ้ว'],
}

const list = JSON.parse(await fs.readFile(path.join(SRC, 'data', 'furniture_office.json'), 'utf8'))
const { data: existing, error } = await sb.from('d3_assets').select('name').is('project_id', null)
if (error) throw new Error(`d3_assets: ${error.message} — run migration 20270102200000_d3_library.sql first`)
const have = new Set(existing.map((r) => r.name))

const rows = list
  .filter((x) => !have.has(x.name))
  .map((x) => {
    const [category, w, d, h, color, sizeNote] = MAP[x.id] ?? ['other', null, null, null, '#f4f2ee', x.size_cm]
    let vendor = ''
    try {
      vendor = new URL(x.url).hostname.includes('ikea') ? 'IKEA' : ''
    } catch {}
    const qty = x.qty > 1 ? ` · ห้องทำงานใช้ ${x.qty} ชิ้น` : ''
    return {
      name: x.name,
      category,
      width_cm: w,
      depth_cm: d,
      height_cm: h,
      size_note: sizeNote,
      color,
      price: x.price_thb ?? null,
      vendor,
      url: x.url ?? null,
      note: `${x.note ?? ''}${qty}${x.price_checked ? ` · ราคาเช็ค ${x.price_checked}` : ''}`.trim(),
      owner_id: OWNER,
    }
  })

console.log(`${list.length} in file · ${have.size} already in library · ${rows.length} to add`)
for (const r of rows) console.log(`  ${r.category.padEnd(10)} ${r.name} · ${r.width_cm}×${r.depth_cm}×${r.height_cm} · ${r.price ?? '-'} ฿`)
if (!APPLY) {
  console.log('dry run — add --apply to write')
  process.exit(0)
}
if (rows.length) {
  const { error: e } = await sb.from('d3_assets').insert(rows)
  if (e) throw new Error(e.message)
}
console.log('done')
