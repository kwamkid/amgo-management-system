// Store barcode book (owner 26 Dec 2569): one Excel, one tab per chain, kept in the AGD Dropbox.
//   node scripts/retail-barcodes.mjs [--out <file.xlsx>]
// The Mall = GROUP barcodes (one article per brand × price step) from retail_products + lib/constants/retailArticles.json
// Central  = real product barcodes (one per item) from retail_products · B2S = no data yet.
// Read-only on the DB (service key from .env.local). Re-run after new articles or products appear.
import fs from 'node:fs'
import ExcelJS from 'exceljs'

const OUT_DEFAULT = '/Users/ampstark/Dropbox/99.1-CoWork-Project/01-AGD/20-accounts/store-barcodes.xlsx'
const out = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : OUT_DEFAULT
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]))
const U = env.NEXT_PUBLIC_SUPABASE_URL
const K = env.SUPABASE_SECRET_KEY
async function all(q) {
  const rows = []
  for (let f = 0; ; f += 1000) {
    const r = await fetch(`${U}/rest/v1/${q}`, { headers: { apikey: K, Authorization: `Bearer ${K}`, Range: `${f}-${f + 999}` } })
    const j = await r.json()
    if (!Array.isArray(j)) throw new Error(JSON.stringify(j))
    rows.push(...j)
    if (j.length < 1000) break
  }
  return rows
}

const LABEL = { gb: 'GB', hape: 'Hape', jadore: "J'adore", 'flower-monaco': 'Flower Monaco', stokke: 'Stokke', taftoys: 'Taf Toys', tommeetippee: 'Tommee Tippee' }
const products = await all('retail_products?select=chain,brand,sku,barcode,name,model,color,size,price&order=chain,brand,sku')
const known = JSON.parse(fs.readFileSync('lib/constants/retailArticles.json', 'utf8')).articles

/** price step of a The Mall article name: _NOR / _N / _NORMAL = ปกติ · _10 / _10% = ลด 10% · _P110 = promotion code */
const step = (name) => {
  const n = String(name ?? '').toUpperCase()
  if (/(_N|_NOR|_NORMAL|0NORMAL|EQUIPMENT_N)$/.test(n) || /_NORMAL/.test(n)) return 'ราคาปกติ'
  const d = /_(\d{2})%?$/.exec(n)
  if (d) return `ลด ${d[1]}%`
  // _P110 / _P140-50 / _SPECIAL_P1 = The Mall promotion codes, meaning not published → show the code as is
  const p = /_(?:SPECIAL_)?(P\d+(?:-\d+)?)$/.exec(n)
  if (p) return `โปร ${p[1]}${/SPECIAL/.test(n) ? ' (พิเศษ)' : ''}`
  return ''
}

const mall = new Map()
for (const p of products.filter((x) => x.chain === 'themall')) mall.set(p.sku, { brand: p.brand, sku: p.sku, barcode: p.barcode, name: p.name, seen: 'มี' , since: '' })
for (const a of known.filter((x) => x.chain === 'themall')) {
  const m = mall.get(a.sku)
  if (m) m.since = a.since
  else mall.set(a.sku, { brand: a.brand, sku: a.sku, barcode: a.barcode, name: a.name, seen: 'ยังไม่มี', since: a.since })
}
const mallRows = [...mall.values()].sort((a, b) => (LABEL[a.brand] ?? a.brand).localeCompare(LABEL[b.brand] ?? b.brand) || a.name.localeCompare(b.name))
const centralRows = products.filter((x) => x.chain === 'central')

const wb = new ExcelJS.Workbook()
const head = (ws) => { ws.getRow(1).font = { bold: true }; ws.views = [{ state: 'frozen', ySplit: 1 }]; ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: ws.columnCount } } }
const text = (ws, keys) => { for (const k of keys) ws.getColumn(k).numFmt = '@' }

const info = wb.addWorksheet('อ่านก่อน')
info.columns = [{ width: 110 }]
;[
  'บาร์โค้ดสินค้าที่ห้าง — AG Dragon (อัปเดต ' + new Date().toISOString().slice(0, 10) + ')',
  '',
  'The Mall = บาร์โค้ดกลุ่ม: 1 บาร์โค้ดต่อแบรนด์ต่อขั้นราคา (ปกติ · ลด 10 · 15 · 20 · 30) ทุกชิ้นของแบรนด์นั้นสแกนบาร์โค้ดเดียวกัน',
  '   ระบบ The Mall (M-SIS) จึงไม่มียอดขายหรือสต็อกรายชิ้น · ขายของแบรนด์ไหนต้องสแกนบาร์โค้ดของแบรนด์นั้น (เช่น J\'adore ไม่ใช้บาร์โค้ด Hape)',
  'Central = บาร์โค้ดสินค้าจริงรายชิ้น (บาร์โค้ดบนกล่อง) · Item Number = รหัสสินค้าของ Central',
  'B2S = ยังไม่มีข้อมูลของ AG Dragon ในระบบ B2S',
  '',
  'ที่มา: ระบบ amgo /retail (ดึงจากพอร์ทัลห้างทุกเช้า) + ไฟล์บาร์โค้ดที่ห้างส่งมา · สร้างใหม่: node scripts/retail-barcodes.mjs ใน amgo-management-system',
].forEach((t, i) => { info.getCell(i + 1, 1).value = t })
info.getRow(1).font = { bold: true, size: 14 }

const wm = wb.addWorksheet('The Mall')
wm.columns = [
  { header: 'แบรนด์', key: 'brand', width: 16 },
  { header: 'รหัสสินค้า (Article)', key: 'sku', width: 20 },
  { header: 'บาร์โค้ด', key: 'barcode', width: 18 },
  { header: 'ชื่อกลุ่ม', key: 'name', width: 36 },
  { header: 'ขั้นราคา', key: 'step', width: 14 },
  { header: 'มียอด/สต็อกใน M-SIS', key: 'seen', width: 20 },
  { header: 'ห้างเปิดรหัส', key: 'since', width: 14 },
]
for (const r of mallRows) wm.addRow({ ...r, brand: LABEL[r.brand] ?? r.brand, step: step(r.name) })
text(wm, ['sku', 'barcode'])
head(wm)

const wc = wb.addWorksheet('Central')
wc.columns = [
  { header: 'แบรนด์', key: 'brand', width: 16 },
  { header: 'Item Number', key: 'sku', width: 14 },
  { header: 'บาร์โค้ด', key: 'barcode', width: 18 },
  { header: 'ชื่อสินค้า', key: 'name', width: 48 },
  { header: 'รุ่น', key: 'model', width: 16 },
  { header: 'สี', key: 'color', width: 14 },
  { header: 'ขนาด', key: 'size', width: 10 },
  { header: 'ราคาป้าย', key: 'price', width: 12 },
]
for (const r of centralRows) wc.addRow({ ...r, brand: LABEL[r.brand] ?? r.brand, price: r.price == null ? null : Number(r.price) })
text(wc, ['sku', 'barcode'])
wc.getColumn('price').numFmt = '#,##0'
head(wc)

const wbs = wb.addWorksheet('B2S')
wbs.getCell('A1').value = 'ยังไม่มีข้อมูลของ AG Dragon (company 8399) ในระบบ B2S — ตรวจ 25 ธ.ค. 2569'

await wb.xlsx.writeFile(out)
console.log(`saved ${out} · The Mall ${mallRows.length} articles · Central ${centralRows.length} items`)
