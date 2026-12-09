#!/usr/bin/env node
// Fill Central's "ONE New SKU form" (.xlsm, consignment) from a customer plan JSON (owner 9 Dec 2569).
// The workbook keeps its macros, formulas, dropdowns and checks: we edit the sheet XML in place
// (exceljs would drop the VBA project). Central asks for the file back as .xlsm, one brand per form.
//
//   node scripts/central-sku-form.mjs public/pricelist/data/hape/central/jadore-plan.json
//
// Settings live in the plan JSON under `central_form` (see CentralForm in lib/plans/customerPlans.ts).
// The template is Central's own file: kept in AGD (20-accounts/central/forms/), not in git.
// The published copy has Central's vendor list (personal names) trimmed to our own vendor row.
import fs from 'node:fs'
import path from 'node:path'
import JSZip from 'jszip'

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const planFile = process.argv[2]
if (!planFile) { console.error('usage: central-sku-form.mjs <plan.json>'); process.exit(1) }
const plan = JSON.parse(fs.readFileSync(planFile, 'utf8'))
const cfg = plan.central_form
if (!cfg) { console.error('plan has no central_form'); process.exit(1) }

const FIRST = 13 // first data row of the form (rows 13–15 hold Central's sample rows)
const section = plan.sections.find(s => s.id === (cfg.section ?? 'register')) ?? plan.sections[0]
const items = section.items
const LAST = FIRST + items.length - 1

const zip = await JSZip.loadAsync(fs.readFileSync(cfg.template.replace(/^~/, process.env.HOME)))
const sheetPath = 'xl/worksheets/sheet1.xml' // "Consignment form"
const masterPath = 'xl/worksheets/sheet3.xml' // "Master"
let sheet = await zip.file(sheetPath).async('string')

// ---- names (form limits: English 30, Thai 35) ----
const short = s => s.replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s+/g, ' ').trim()
// model + colour, e.g. "Glow Squish Purple"; the Dino & Unicorn line is named by its animal
function parts(it) {
  const [m, c = ''] = it.name.replace(/^J'adore /, '').split(' - ')
  let mod = m.replace(/ Squishy$/, '')
  let col = c
  const animal = c.match(/^(Unicorn|Dinosaur)\s+(.*)$/)
  if (animal) { mod = `Cloud ${animal[1] === 'Dinosaur' ? 'Dino' : 'Unicorn'}`; col = animal[2] }
  return { mod: short(mod), col }
}
function enName(it) {
  const { mod, col } = parts(it)
  let n = short(`J'adore ${mod} ${col}`)
  if (n.length > 30) n = short(`J'adore ${mod.replace(/ Squish$/, '')} ${col}`)
  if (n.length > 30) n = n.replace(/Green/g, 'Grn')
  return n.slice(0, 30)
}
const model = it => parts(it).mod
const thColour = d => (d ?? '').replace(/^สี(ยูนิคอร์น|ไดโนเสาร์)\s*/, 'สี').trim()
// Thai already says สกุชชี่, so the model drops "Squish": สกุชชี่ Glow สีม่วง
const thName = it => short(`${cfg.th_prefix ?? ''} ${model(it).replace(/ Squish$/, '')} ${thColour(it.detail)}`).slice(0, 35)
const COLOURS = { clear: 'CLEAR', orange: 'ORANGE', purple: 'PURPLE', blue: 'BLUE', pink: 'PINK', green: 'GREEN', yellow: 'YELLOW', golden: 'GOLD', 'teal green': 'TEAL GREEN' }
function colour(it) {
  const tail = (it.name.split(' - ')[1] ?? '').toLowerCase().replace(/^(unicorn|dinosaur)\s+/, '')
  return COLOURS[tail] ?? (it.name.includes(' - ') ? '' : 'MULTI COLOR')
}

// ---- cells ----
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const sample = sheet.match(new RegExp(`<row r="${FIRST}"[^>]*>.*?</row>`, 's'))[0]
const rowAttrs = sample.match(/<row r="\d+"([^>]*)>/)[1]
const style = {}
for (const m of sample.matchAll(/<c r="([A-Z]+)\d+" s="(\d+)"/g)) style[m[1]] = m[2]
const FORMULAS = {
  K: r => `IF(J${r}="","",VLOOKUP($J${r},Master!$I$2:$J$8044,2,0))`,
  Q: r => `IF(P${r}="","",IFERROR(VLOOKUP(P${r},Master!$K$2:$L$4000,2,0),"Incorrect"))`,
  S: r => `IF(R${r}="","",IFERROR(VLOOKUP($P${r}&$R${r},Master!$A$2:$N$4000,14,0),"Incorrect"))`,
  U: r => `IF(T${r}="","",IFERROR(VLOOKUP($P${r}&$R${r}&$T${r},Master!$B$2:$P$4000,15,0),"Incorrect"))`,
  W: r => `IF(V${r}="","",IFERROR(VLOOKUP($P${r}&$R${r}&$T${r}&$V${r},Master!$C$2:$R$4000,16,0),"Incorrect"))`,
  AI: r => `IF(AH${r}="","",VLOOKUP(AH${r},Master!$AA$7:$AB$12,2,0))`,
  AJ: r => `IF(Y${r}="",0,IF(Z${r}="",0,IF(Z${r}>Y${r},2,IF(Z${r}<Y${r},1,0))))`,
}
const NUMERIC_F = new Set(['AJ'])

function rowXml(it, i) {
  const r = FIRST + i
  const v = {
    A: i + 1, B: Number(it.barcode) || it.barcode, E: enName(it), F: thName(it),
    G: cfg.buyer ?? '', H: '02', I: cfg.staff_disc ?? 'C', J: cfg.vendor,
    L: cfg.brand6 ?? '', M: cfg.brand2 ?? '', N: it.sku,
    P: cfg.dept, R: cfg.sub_dept, T: cfg.class, V: cfg.sub_class, X: cfg.gp ?? '',
    Y: it.price, Z: it.price, AB: colour(it),
    AE: 'Non Seasonal', AF: 0, AG: 3, AH: 6,
  }
  const cols = [...new Set([...Object.keys(style), ...Object.keys(v)])]
    .sort((a, b) => a.length - b.length || a.localeCompare(b))
  const cells = cols.map(c => {
    const s = style[c] ? ` s="${style[c]}"` : ''
    const ref = `${c}${r}`
    if (FORMULAS[c]) return `<c r="${ref}"${s}${NUMERIC_F.has(c) ? '' : ' t="str"'}><f>${esc(FORMULAS[c](r))}</f></c>`
    const val = v[c]
    if (val === undefined || val === '' || val === null) return `<c r="${ref}"${s}/>`
    if (typeof val === 'number') return `<c r="${ref}"${s}><v>${val}</v></c>`
    return `<c r="${ref}"${s} t="inlineStr"><is><t>${esc(val)}</t></is></c>`
  })
  return `<row r="${r}"${rowAttrs}>${cells.join('')}</row>`
}

// replace Central's sample rows 13–15 with ours
sheet = sheet.replace(new RegExp(`<row r="${FIRST}"[^>]*>.*<row r="15"[^>]*>.*?</row>`, 's'), items.map(rowXml).join(''))
// stretch every check / dropdown range that covered the sample rows
sheet = sheet.replace(/(\$?[A-Z]{1,3}\$?)13:(\$?[A-Z]{1,3}\$?)15\b/g, `$113:$2${LAST}`)
sheet = sheet.replace(/<dimension ref="[^"]*"\/>/, `<dimension ref="A1:AK${Math.max(LAST, 15)}"/>`)
zip.file(sheetPath, sheet)

// Excel recalculates on open; the old calc chain points at the removed sample cells
zip.remove('xl/calcChain.xml')
zip.file('xl/_rels/workbook.xml.rels', (await zip.file('xl/_rels/workbook.xml.rels').async('string'))
  .replace(/<Relationship [^>]*Target="calcChain\.xml"\/>/, ''))
zip.file('[Content_Types].xml', (await zip.file('[Content_Types].xml').async('string'))
  .replace(/<Override [^>]*PartName="\/xl\/calcChain\.xml"[^>]*\/>/, ''))
zip.file('xl/workbook.xml', (await zip.file('xl/workbook.xml').async('string'))
  .replace(/<calcPr([^>]*?)\s*\/>/, (m, a) => `<calcPr${a.replace(/\s*fullCalcOnLoad="\d"/, '')} fullCalcOnLoad="1"/>`))

// trim Central's vendor list (columns I:J of Master) to our own vendor row — it names private people
let master = await zip.file(masterPath).async('string')
let vendorRow = null
for (const m of master.matchAll(/<c r="I(\d+)"[^>]*?>(?:<v>(\d+)<\/v>)?/g)) if (m[2] === String(cfg.vendor)) vendorRow = m[1]
if (!vendorRow) { console.error(`vendor ${cfg.vendor} not in Master`); process.exit(1) }
master = master.replace(/<c r="([IJ])(\d+)"[^>]*?(?:\/>|>.*?<\/c>)/g, (m, col, r) => (r === vendorRow || Number(r) < 3 ? m : ''))
zip.file(masterPath, master)

const out = path.join(ROOT, 'public/pricelist', cfg.out)
fs.mkdirSync(path.dirname(out), { recursive: true })
fs.writeFileSync(out, await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }))
console.log(`wrote ${path.relative(ROOT, out)} · ${items.length} rows (${FIRST}–${LAST}) · vendor row ${vendorRow}`)
