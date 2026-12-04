#!/usr/bin/env node
// Push a rendered brand book / marketing plan HTML into amgo (table brand_docs) — owner 5 Dec 2569.
// Used by the global /brand-book and /marketing-plan skills on the owner's machine.
//   node scripts/brand-doc-push.mjs <brand-slug> <brand_book|marketing_plan> <file.html> [--status approved] [--source <md path>]
// brand-slug = lib/constants/brands.ts slug (jadore, hape, stokke …). Viewers: /marketing/<brand>/doc/<kind>
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const flag = (name) => {
  const i = args.indexOf(`--${name}`)
  return i >= 0 ? args.splice(i, 2)[1] : undefined
}
const status = flag('status') ?? 'draft'
const source = flag('source') ?? null
const [brand, kind, file] = args
if (!brand || !['brand_book', 'marketing_plan'].includes(kind) || !file || !['draft', 'approved'].includes(status)) {
  console.error('usage: node scripts/brand-doc-push.mjs <brand> <brand_book|marketing_plan> <file.html> [--status draft|approved] [--source <md>]')
  process.exit(1)
}

const txt = await fs.readFile(path.join(ROOT, '.env.local'), 'utf8')
const env = Object.fromEntries(
  txt.split('\n').map((l) => l.match(/^([A-Z_]+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2].replace(/^"|"$/g, '')]),
)
const html = await fs.readFile(path.resolve(file), 'utf8')
// guard: these pages are read by brand managers — never cost / margin words
const bad = html.match(/\b(FOB|landed|margin|GP)\b|ต้นทุน|ราคาทุน|กำไร|มาร์จิ้น/)
if (bad) {
  console.error(`refused: cost word "${bad[0]}" in ${file} — remove it first`)
  process.exit(1)
}
const title = (html.match(/<title>([^<]*)<\/title>/)?.[1] ?? `${brand} ${kind}`).replace(/&amp;/g, '&')

const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })
const { error } = await sb
  .from('brand_docs')
  .upsert({ brand, kind, title, status, html, source_path: source, updated_at: new Date().toISOString() }, { onConflict: 'brand,kind' })
if (error) {
  console.error(error.message)
  process.exit(1)
}
console.log(`pushed ${brand}/${kind} (${status}, ${(html.length / 1024).toFixed(1)} KB) → https://app.amgovenger.com/marketing/${brand}/doc/${kind}`)
