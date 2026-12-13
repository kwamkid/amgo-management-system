#!/usr/bin/env node
// Product photos (every angle) from aoo, for decks / price lists. Read-only key AOO_MCP_KEY in ./.env.local.
//
//   node scripts/aoo-images.mjs --codes E3153,E3152 --out public/hape/hotel/family-room/img/toys [--max 6] [--width 720]
//   node scripts/aoo-images.mjs --codes E3153 --out <dir> --urls   → only <dir>/urls.json = { code: [aoo picture URLs] }, no download
//
// For each item code: aoo `stock` (include_images) → that model's pictures in display order → <out>/<code>-<n>.webp
// (cwebp, resized to --width). Writes <out>/index.json = { code: number of pictures } so a page knows what exists.
// Codes aoo doesn't know, or that have no pictures, are listed at the end and left out of index.json.

import fs from 'node:fs/promises'
import path from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const run = promisify(execFile)
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const MCP = process.env.AOO_MCP_URL || 'https://app.aoocommerce.com/api/mcp'
const args = process.argv.slice(2)
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d)
const codes = (opt('--codes', '') || '').split(',').map((s) => s.trim()).filter(Boolean)
const out = opt('--out')
const MAX = +opt('--max', 6)
const WIDTH = +opt('--width', 720)
const URLS_ONLY = args.includes('--urls')
if (!codes.length || !out) {
  console.error('usage: node scripts/aoo-images.mjs --codes A,B --out <dir> [--max 6] [--width 720]')
  process.exit(1)
}

const env = Object.fromEntries(
  (await fs.readFile(path.join(ROOT, '.env.local'), 'utf8')).split('\n').map((l) => l.match(/^([A-Z_]+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2].replace(/^"|"$/g, '')])
)
const key = process.env.AOO_MCP_KEY || env.AOO_MCP_KEY
if (!key) throw new Error('AOO_MCP_KEY missing in .env.local')

let id = 0
async function tool(name, a) {
  const res = await fetch(MCP, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, Accept: 'application/json, text/event-stream', 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method: 'tools/call', params: { name, arguments: a } }),
  })
  if (!res.ok) throw new Error(`aoo MCP ${name}: HTTP ${res.status}`)
  const r = (await res.json()).result
  const text = r?.content?.[0]?.text
  if (!text || r.isError) throw new Error(`aoo MCP ${name}: ${text ?? 'no answer'}`)
  return JSON.parse(text)
}

const dir = path.resolve(out)
if (URLS_ONLY) {
  await fs.mkdir(dir, { recursive: true })
  const f = path.join(dir, 'urls.json')
  const all = JSON.parse(await fs.readFile(f, 'utf8').catch(() => '{}'))
  for (const code of codes) {
    const rows = await tool('stock', { q: code, include_zero: true, include_images: true, limit: 20 })
    const up = code.toUpperCase()
    const row = rows.find((r) => (r.code || '').toUpperCase() === up) || rows.find((r) => (r.sku || '').toUpperCase().startsWith(up))
    const urls = [...new Set(row?.images || [])].slice(0, MAX)
    if (urls.length) all[code] = urls
    console.log(code, urls.length)
  }
  await fs.writeFile(f, JSON.stringify(all, null, 1) + '\n')
  process.exit(0)
}
const tmp = path.join(dir, '.src')
await fs.mkdir(tmp, { recursive: true })
const indexFile = path.join(dir, 'index.json')
const index = JSON.parse(await fs.readFile(indexFile, 'utf8').catch(() => '{}'))
const missing = []

for (const code of codes) {
  const rows = await tool('stock', { q: code, include_zero: true, include_images: true, limit: 20 })
  const up = code.toUpperCase()
  const row = rows.find((r) => (r.code || '').toUpperCase() === up) || rows.find((r) => (r.sku || '').toUpperCase().startsWith(up))
  const urls = [...new Set(row?.images || [])].slice(0, MAX)
  if (!urls.length) { missing.push(code); continue }
  let n = 0
  for (const url of urls) {
    const res = await fetch(url)
    if (!res.ok) continue
    const src = path.join(tmp, `${code}-${n + 1}${path.extname(new URL(url).pathname) || '.jpg'}`)
    await fs.writeFile(src, Buffer.from(await res.arrayBuffer()))
    await run('cwebp', ['-quiet', '-q', '74', '-resize', String(WIDTH), '0', src, '-o', path.join(dir, `${code}-${n + 1}.webp`)])
    n++
  }
  if (n) index[code] = n
  else missing.push(code)
  console.log(code, n)
}
await fs.rm(tmp, { recursive: true, force: true })
await fs.writeFile(indexFile, JSON.stringify(index, null, 1) + '\n')
if (missing.length) console.log('no pictures in aoo:', missing.join(' '))
