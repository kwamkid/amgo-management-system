// Brand doc HTML → Markdown + picture list (owner 1 Jan 2570): the "ส่งออก" button on /marketing/<brand>/doc/<kind>
// and the MCP tool brand_doc_get both use this, so content tools (Claude in aoosocial/aoosite, bots) read the
// same brand book text and can fetch its pictures as references. Pure string work — runs in the browser and on
// the server (no DOMParser). Pictures are already public URLs (scripts/brand-doc-push.mjs rewrites them).

export interface BrandDocImage {
  url: string
  caption: string
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" }
const decode = (s: string) =>
  s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)
      return Number.isFinite(n) ? String.fromCodePoint(n) : m
    }
    return ENTITIES[e.toLowerCase()] ?? m
  })
const attr = (tag: string, name: string) => decode(tag.match(new RegExp(`\\s${name}="([^"]*)"`, 'i'))?.[1] ?? '')
const plain = (html: string) => decode(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()

/** Languages a doc carries (`<div data-lang="th">…</div><div data-lang="en" hidden>…</div>` from render.mjs). */
export const brandDocLangs = (html: string) => [...html.matchAll(/<div data-lang="([a-z]{2})"/g)].map((m) => m[1])

/** Only one language of a two-language doc (the blocks are siblings, so cut between their start tags). */
function pickLang(s: string, lang: string) {
  const starts = [...s.matchAll(/<div data-lang="([a-z]{2})"[^>]*>/g)]
  const i = starts.findIndex((m) => m[1] === lang)
  if (i < 0) return s
  const from = starts[i].index! + starts[i][0].length
  const to = i + 1 < starts.length ? starts[i + 1].index! : s.length
  return s.slice(from, to)
}

export function brandDocToMarkdown(html: string, lang = 'th'): { markdown: string; images: BrandDocImage[] } {
  let s = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1] ?? html
  s = pickLang(s, lang)
  s = s.replace(/<(script|style|template|nav)\b[\s\S]*?<\/\1>/gi, '').replace(/<!--[\s\S]*?-->/g, '')

  const images: BrandDocImage[] = []
  const seen = new Set<string>()
  const add = (url: string, caption: string) => {
    if (!/^https?:/.test(url) || seen.has(url)) return
    seen.add(url)
    images.push({ url, caption })
  }
  const imgMd = (tag: string, caption = '') => {
    const url = attr(tag, 'src') || attr(tag, 'poster')
    const cap = caption || attr(tag, 'alt')
    add(url, cap)
    return url ? `\n![${cap.replace(/[[\]]/g, '')}](${url})\n` : ''
  }

  // figures first, so a picture keeps its caption
  s = s.replace(/<figure\b[^>]*>([\s\S]*?)<\/figure>/gi, (_, inner: string) => {
    const caption = plain(inner.match(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/i)?.[1] ?? '')
    const media = inner.match(/<(img|video)\b[^>]*>/gi) ?? []
    return media.map((t) => imgMd(t, caption)).join('') + (caption ? `\n*${caption}*\n` : '')
  })
  s = s.replace(/<(img|video)\b[^>]*>/gi, (t) => imgMd(t))
  // inline background photos (e.g. photo logo tiles)
  s = s.replace(/url\(&quot;([^&]+)&quot;\)|url\('([^']+)'\)|url\("?([^)"]+)"?\)/g, (m, a, b, c) => (add(a || b || c, ''), m))

  s = s
    .replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (_, n: string, t: string) => `\n\n${'#'.repeat(Number(n))} ${plain(t)}\n\n`)
    .replace(/<a\b[^>]*href="(https?:[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (_, href: string, t: string) => `[${plain(t)}](${decode(href)})`)
    // a card title in bold is a block in the page: text glued right after it goes on the next line
    .replace(/<(b|strong)\b[^>]*>([\s\S]*?)<\/\1>(?=(.?))/gi, (_, __, t: string, next: string) =>
      plain(t) ? `**${plain(t)}**${next && !/[\s<:,.)|]/.test(next) ? '\n' : ''}` : '')
    // header row of a table + the |---| line Markdown needs
    .replace(/<thead\b[^>]*>([\s\S]*?)<\/thead>/gi, (_, h: string) => {
      const cells = [...h.matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((c) => plain(c[1]))
      return `\n| ${cells.join(' | ')} |\n|${cells.map(() => ' --- |').join('')}`
    })
    .replace(/<li\b[^>]*>/gi, '\n- ')
    .replace(/<\/t[dh]>\s*<t[dh]\b[^>]*>/gi, ' | ')
    .replace(/<tr\b[^>]*>/gi, '\n| ')
    .replace(/<\/tr>/gi, ' |')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?(p|div|section|ul|ol|table|blockquote|hr)\b[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, '')
  const markdown = decode(s)
    .split('\n')
    .map((l) => l.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  return { markdown, images }
}

/** The file the export button downloads: title, source line, text, then the picture list. */
export function brandDocExport(doc: { brand: string; kind: string; title: string; status: string; updatedAt: string; html: string }, url: string, lang = 'th') {
  const { markdown, images } = brandDocToMarkdown(doc.html, lang)
  const head = `# ${doc.title}\n\n> ${doc.brand} · ${doc.kind} · ${doc.status} · updated ${doc.updatedAt.slice(0, 10)} · ${url}\n\n`
  const pics = images.length ? `\n\n## Reference pictures\n\n${images.map((i) => `- ${i.url}${i.caption ? ` — ${i.caption}` : ''}`).join('\n')}\n` : ''
  return head + markdown + pics
}
