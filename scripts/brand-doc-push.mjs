#!/usr/bin/env node
// Push a rendered brand book / marketing plan HTML into amgo (table brand_docs) — owner 5 Dec 2569.
// Used by the global /brand-book and /marketing-plan skills on the owner's machine.
//   node scripts/brand-doc-push.mjs <brand-slug> <brand_book|marketing_plan> <file.html> [--status approved] [--source <md path>]
// brand-slug = lib/constants/brands.ts slug (jadore, hape, stokke …). Viewers: /marketing/<brand>/doc/<kind>
import crypto from 'node:crypto'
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
let html = await fs.readFile(path.resolve(file), 'utf8')
// guard: these pages are read by brand managers — never cost / margin words
const text = html.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ')
const bad = text.match(/\b(FOB|landed|margin|GP)\b|ต้นทุน|ราคาทุน|กำไร|มาร์จิ้น/)
if (bad) {
  console.error(`refused: cost word "${bad[0]}" in ${file} — remove it first`)
  process.exit(1)
}
const title = (html.match(/<title>([^<]*)<\/title>/)?.[1] ?? `${brand} ${kind}`).replace(/&amp;/g, '&')

const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })

// local images/videos (src= / poster= "relative/path") → public bucket brand-docs/<brand>/<sha1>.<ext>, path rewritten.
// Public on purpose: plain <img>/<video> URLs inside the doc, no signed links; files are marketing media only.
const BUCKET = 'brand-docs'
const TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', mp4: 'video/mp4', webm: 'video/webm' }
const { data: buckets } = await sb.storage.listBuckets()
if (!buckets?.some((b) => b.name === BUCKET)) {
  const { error: be } = await sb.storage.createBucket(BUCKET, { public: true, fileSizeLimit: '50MB' })
  if (be) throw new Error(`bucket: ${be.message}`)
}
const base = path.dirname(path.resolve(file))
// href too: <a href="assets/x.png" download> = a download link for a local file (character stickers, owner 2 Jan 2570)
const srcs = [...new Set([...html.matchAll(/(?:src|poster|href)="([^"]+)"/g)].map((m) => m[1]).filter((s) => !/^(https?:|data:|\/)/.test(s)))]
let uploaded = 0
for (const rel of srcs) {
  const abs = path.resolve(base, decodeURIComponent(rel))
  const ext = path.extname(abs).slice(1).toLowerCase()
  if (!TYPES[ext]) continue
  const buf = await fs.readFile(abs)
  const key = `${brand}/${crypto.createHash('sha1').update(buf).digest('hex').slice(0, 16)}.${ext}`
  const { error: ue } = await sb.storage.from(BUCKET).upload(key, buf, { contentType: TYPES[ext], upsert: true, cacheControl: '31536000' })
  if (ue) throw new Error(`${rel}: ${ue.message}`)
  const url = sb.storage.from(BUCKET).getPublicUrl(key).data.publicUrl
  html = html.split(`="${rel}"`).join(`="${url}"`)
  uploaded++
}
// cross-origin <a download> is ignored by browsers → ask Supabase to send it as an attachment
html = html.replace(/<a ([^>]*?)href="([^"?]+\/storage\/v1\/object\/public\/[^"?]+)"([^>]*?\bdownload="([^"]+)"[^>]*)>/g, (m, pre, url, post, name) => `<a ${pre}href="${url}?download=${encodeURIComponent(name)}"${post}>`)
console.log(`media: ${uploaded} file(s) in bucket ${BUCKET}`)

const { error } = await sb
  .from('brand_docs')
  .upsert({ brand, kind, title, status, html, source_path: source, updated_at: new Date().toISOString() }, { onConflict: 'brand,kind' })
if (error) {
  console.error(error.message)
  process.exit(1)
}
console.log(`pushed ${brand}/${kind} (${status}, ${(html.length / 1024).toFixed(1)} KB) → https://app.amgovenger.com/marketing/${brand}/doc/${kind}`)
