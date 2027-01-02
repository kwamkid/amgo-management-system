#!/usr/bin/env node
// Amgo 3D — import the owner's house ("บ้านของผม") from the Amgo_3D handoff folder (owner 2 Jan 2027).
//   node scripts/d3-import-house.mjs <path to extracted Amgo_3D folder>            dry run (prints what it would do)
//   node scripts/d3-import-house.mjs <path> --apply                                 writes
// Creates folders บ้าน + ออกบูธ, projects บ้านของผม (rooms, tasks, decisions, plan from walls.json,
// option A, photos → private bucket d3-media) + an empty ออกบูธ ครั้งที่ 1. Owner = Amp.
// The photos show family, house number and plates: they are uploaded to the private bucket only,
// never committed. Refuses to run twice (project name already there for the owner).
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'
import sharp from 'sharp'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OWNER = '31e03073-e7c4-44bd-a473-e2fedc1b20e5' // แอม
const args = process.argv.slice(2)
const APPLY = args.includes('--apply')
const SRC = args.find((a) => !a.startsWith('--'))
if (!SRC) {
  console.error('usage: node scripts/d3-import-house.mjs <Amgo_3D folder> [--apply]')
  process.exit(1)
}
const readJson = async (f) => JSON.parse(await fs.readFile(path.join(SRC, 'data', f), 'utf8'))

const txt = await fs.readFile(path.join(ROOT, '.env.local'), 'utf8')
const env = Object.fromEntries(
  txt.split('\n').map((l) => l.match(/^([A-Z_]+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2].replace(/^"|"$/g, '')]),
)
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })
const must = ({ data, error }, what) => {
  if (error) throw new Error(`${what}: ${error.message}`)
  return data
}

const house = await readJson('project_house.json')
const walls = await readJson('walls.json')
const images = await readJson('images.json')

// ── plan (metres; x = 0 party wall, right house +x, left house −x; y = 0 front fence) ──
const HEAD = { window: 2.05, door: 2.1, arch: 2.3 }
const plan = {
  unit: 'm',
  floors: [
    { level: 1, name: 'ชั้นล่าง', elevation: 0, height: 3 },
    { level: 2, name: 'ชั้นบน', elevation: 3, height: 3 },
  ],
  walls: walls.walls.map((w) => ({
    id: w.id,
    name: w.name,
    floor: w.floor,
    type: w.type,
    rect: w.rect_m,
    height: w.height_m,
    locked: !!w.locked,
    lockReason: w.lock_reason ?? null,
    ...(w.type === 'window' ? { sill: 0.95 } : {}),
    ...(HEAD[w.type] ? { head: HEAD[w.type] } : {}),
    // left house was mirrored from the right one, not measured
    ...(w.rect_m[0] < -0.05 ? { estimate: true } : {}),
  })),
  slabs: [
    { id: 's1_right_front', floor: 1, rect: [0, 0, 4.95, 5.42], color: '#cfd3cb', name: 'ที่จอดรถ' },
    { id: 's1_right_in', floor: 1, rect: [0, 5.42, 4.95, 16.17], name: 'ในบ้าน หลังขวา' },
    { id: 's1_left_front', floor: 1, rect: [-4.95, 0, 0, 5.42], name: 'ส่วนต่อเติม หลังซ้าย' },
    { id: 's1_left_in', floor: 1, rect: [-4.95, 5.42, 0, 16.17], name: 'ในบ้าน หลังซ้าย' },
    { id: 's2_master', floor: 2, rect: [0, 5.42, 3.94, 9.34], name: 'ห้องนอนหลัก' },
    { id: 's2_back', floor: 2, rect: [0, 9.34, 3.84, 16.17], name: 'โถงและห้องหลัง' },
    { id: 's2_stair', floor: 2, rect: [3.84, 9.34, 4.95, 10.42] },
    { id: 's2_terrace', floor: 2, rect: [3.84, 13.84, 4.95, 16.17] },
    { id: 's2_deck', floor: 2, rect: [0, 0.2, 4.05, 5.42], color: '#cfb091', name: 'ดาดฟ้า' },
  ],
  columns: [
    ...[1, -1].flatMap((k) => [[3.98, 5.42], [3.98, 9.34], [4.9, 13.84], [4.9, 16.12], [4.9, 9.34]].map(([x, y]) => ({ floor: 1, x: x * k, y, size: 0.22 }))),
    ...[0.12, 3.92, 5.42, 9.34, 13.84, 16.12].map((y) => ({ floor: 1, x: 0, y, size: 0.26 })),
    { floor: 1, x: 3.89, y: 0.12, size: 0.22 },
    ...[[0.05, 5.42], [3.9, 5.42], [0.05, 9.34], [3.9, 9.34], [0.05, 13.84], [3.9, 13.84]].map(([x, y]) => ({ floor: 2, x, y, size: 0.2, height: 2.7 })),
  ],
  labels: [
    { text: 'ที่จอดรถ', floor: 1, x: 2.2, y: 2.7 },
    { text: 'ส่วนต่อเติม', floor: 1, x: -2.2, y: 2.7 },
    { text: 'ในบ้าน หลังขวา', floor: 1, x: 1.9, y: 8.6 },
    { text: 'ในบ้าน หลังซ้าย', floor: 1, x: -1.9, y: 8.6 },
    { text: 'ครัว', floor: 1, x: 1.4, y: 15 },
    { text: 'ห้องน้ำ', floor: 1, x: 3.9, y: 15 },
    { text: 'ห้องซักรีด', floor: 1, x: -1.4, y: 15 },
    { text: 'ลานซักล้าง', floor: 1, x: -4.2, y: 15 },
    { text: 'ห้องนอนหลัก', floor: 2, x: 1.9, y: 7.4 },
    { text: 'โถงชั้นบน', floor: 2, x: 1.9, y: 10.4 },
    { text: 'ห้องหลัง', floor: 2, x: 1.9, y: 13.1 },
    { text: 'ระเบียงหลัง', floor: 2, x: 2.4, y: 15.5 },
    { text: 'ดาดฟ้า', floor: 2, x: 2, y: 2.3 },
  ],
}

// ── rooms: building → floor → room ────────────────────────────────────────────
const zones = [...new Set(house.rooms.map((r) => r.zone))] // "หลังขวา ชั้นล่าง" …
const size = (s) => {
  const m = String(s ?? '').match(/([\d.]+)\s*×\s*([\d.]+)/)
  return m ? [Number(m[1]), Number(m[2])] : [null, null]
}

const summary = {
  folders: ['บ้าน', 'ออกบูธ'],
  projects: ['บ้านของผม', 'ออกบูธ ครั้งที่ 1'],
  rooms: house.rooms.length,
  zones,
  tasks: house.tasks.length,
  walls: plan.walls.length,
  locked: plan.walls.filter((w) => w.locked).length,
  slabs: plan.slabs.length,
  images: images.length,
  withPeople: images.filter((i) => i.has_people).length,
  withPrivate: images.filter((i) => i.has_address_or_plate).length,
}
console.log(summary)
if (!APPLY) {
  console.log('dry run — add --apply to write')
  process.exit(0)
}

const exists = must(await sb.from('d3_projects').select('id').eq('owner_id', OWNER).eq('name', 'บ้านของผม'), 'check')
if (exists.length) {
  console.error('บ้านของผม already exists for the owner — nothing written')
  process.exit(1)
}

const fHome = must(await sb.from('d3_folders').insert({ name: 'บ้าน', color: 'success', owner_id: OWNER }).select('id').single(), 'folder บ้าน')
const fBooth = must(await sb.from('d3_folders').insert({ name: 'ออกบูธ', color: 'accent', owner_id: OWNER }).select('id').single(), 'folder ออกบูธ')

const proj = must(
  await sb
    .from('d3_projects')
    .insert({
      folder_id: fHome.id,
      name: 'บ้านของผม',
      type: 'house',
      status: 'model',
      owner_id: OWNER,
      description: 'ทาวน์เฮาส์สองชั้นติดกัน กว้างหลังละ 4.95 ม. ลึก 16.17 ม. หลังขวาวัดจริงจากแบบเขียนมือ',
      details: { decisions: house.decisions, estimates: house.estimates, style: house.project.style },
    })
    .select('id')
    .single(),
  'project house',
)
const booth = must(
  await sb.from('d3_projects').insert({ folder_id: fBooth.id, name: 'ออกบูธ ครั้งที่ 1', type: 'booth', status: 'idea', owner_id: OWNER }).select('id').single(),
  'project booth',
)
must(await sb.from('d3_plans').insert([{ project_id: proj.id, name: 'แปลนหลัก', data: plan }, { project_id: booth.id, name: 'แปลนหลัก', data: {} }]), 'plans')
must(
  await sb.from('d3_variants').insert([
    { project_id: proj.id, name: 'แบบ A', data: { removed: [], wallColor: '#f6f4f0', floorColor: '#efebe5', colors: {} } },
    { project_id: booth.id, name: 'แบบ A', data: {} },
  ]),
  'variants',
)

// buildings → floors → rooms
const spaceIds = {}
let order = 0
for (const building of ['หลังขวา', 'หลังซ้าย']) {
  const b = must(await sb.from('d3_spaces').insert({ project_id: proj.id, kind: 'building', name: building, sort_order: order++, status: 'decided' }).select('id').single(), building)
  for (const zone of zones.filter((z) => z.startsWith(building))) {
    const fl = must(
      await sb.from('d3_spaces').insert({ project_id: proj.id, parent_id: b.id, kind: 'floor', name: zone.replace(`${building} `, ''), sort_order: order++, status: 'decided' }).select('id').single(),
      zone,
    )
    for (const r of house.rooms.filter((x) => x.zone === zone)) {
      const [w, d] = size(r.size)
      const row = must(
        await sb
          .from('d3_spaces')
          .insert({
            project_id: proj.id,
            parent_id: fl.id,
            kind: 'room',
            name: r.name,
            width_m: w,
            depth_m: d,
            is_estimate: building === 'หลังซ้าย' || w == null,
            usage: r.use ?? '',
            idea: w == null ? String(r.size ?? '') : '',
            status: r.status === 'agreed' ? 'decided' : 'thinking',
            sort_order: order++,
          })
          .select('id')
          .single(),
        r.name,
      )
      spaceIds[r.id] = row.id
    }
  }
}

must(
  await sb.from('d3_tasks').insert(
    house.tasks.map((t, i) => ({
      project_id: proj.id,
      kind: t.group === 'ตัวเลขที่ต้องวัด' ? 'measure' : 'task',
      title: t.title,
      note: t.hint ?? '',
      status: t.done ? 'done' : 'todo',
      sort_order: i,
      created_by: OWNER,
    })),
  ),
  'tasks',
)

// photos: re-encode (drops EXIF / GPS) → private bucket
const KIND = { photo: 'image', video_frame: 'image', plan: 'plan', sketch: 'sketch', render: 'render' }
let cover = null
let n = 0
for (const [i, img] of images.entries()) {
  const buf = await sharp(await fs.readFile(path.join(SRC, img.file))).rotate().jpeg({ quality: 84 }).toBuffer()
  const p = `${proj.id}/${path.basename(img.file)}`
  must(await sb.storage.from('d3-media').upload(p, buf, { contentType: 'image/jpeg', upsert: true }), `upload ${img.file}`)
  must(
    await sb.from('d3_media').insert({
      project_id: proj.id,
      path: p,
      kind: KIND[img.kind] ?? 'image',
      caption: img.caption ?? '',
      has_people: !!img.has_people,
      has_private: !!img.has_address_or_plate,
      width: img.width ?? null,
      height: img.height ?? null,
      sort_order: i,
      uploaded_by: OWNER,
    }),
    `media ${img.file}`,
  )
  if (img.file.endsWith('3d_01_outside.jpg')) cover = p
  n++
  process.stdout.write(`\rphotos ${n}/${images.length}`)
}
console.log()
if (cover) must(await sb.from('d3_projects').update({ cover_path: cover }).eq('id', proj.id), 'cover')

console.log(`done · http://localhost:3002/3d/${proj.id}`)
