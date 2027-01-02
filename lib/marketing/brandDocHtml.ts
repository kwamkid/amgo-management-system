// Brand book / marketing plan HTML (from scripts/brand-doc-push.mjs, rendered by the /brand-book skill's
// render.mjs) → pieces the app renders natively, without an iframe (owner 15 Dec 2569).
// Client-only (DOMParser). The look lives in globals.css under `.aoo-doc`; this file only extracts:
//   body  — the <main> content, sanitised, ids prefixed so they can't clash with the app's
//   toc   — one entry per <h2>
//   theme — the brand's colour variables (from the doc's :root blocks) as `--doc-*`
//   fonts — the brand's Google Fonts @import URLs (type samples in the brand book need them)
//   skin  — optional look from render.mjs `<!-- skin: playful -->` (<main data-skin>), styled in globals.css

export type BrandDocToc = { id: string; label: string }
export type BrandDocLang = { code: string; body: string; toc: BrandDocToc[] }
export type ParsedBrandDoc = {
  body: string
  toc: BrandDocToc[]
  theme: Record<string, string>
  fonts: string[]
  sections: boolean
  skin: string | null
  // a doc rendered with a `<slug>.en.md` carries each language in <div data-lang> (owner 2 Jan 2570)
  langs: BrandDocLang[]
}

export const DOC_ID_PREFIX = 'doc-'

// colour variables the brand theme may set (page.css names → --doc-<name> in globals.css)
const THEME_VARS = new Set([
  'brand', 'brand-ink', 'accent', 'accent-ink', 'ink', 'muted', 'soft', 'line', 'ok', 'no',
  'p1', 'p2', 'p3', 'p4', 'p5', 'p1-ink', 'p2-ink', 'p3-ink', 'p4-ink', 'p5-ink',
  'brand-pure', 'head-ls', 'head-lh', 'toc', 'toc-ink',
  // --trail: on = the doc's mascot pictures float after the mouse (DocTrail)
  'trail',
  // --visitor: on = a mascot jumps in, gets squeezed, bounces away (DocVisitor)
  'visitor',
])
const SAFE_VALUE = /^[#a-zA-Z0-9(),.%\s-]+$/
const COLOUR_ONLY = new Set(['toc', 'toc-ink'])
const DROP_TAGS = 'script,style,link,meta,base,iframe,frame,object,embed,form,input,button,textarea,select,template'

function readTheme(doc: Document): { theme: Record<string, string>; fonts: string[] } {
  const css = [...doc.querySelectorAll('style')].map((s) => s.textContent ?? '').join('\n')
  const theme: Record<string, string> = {}
  // later :root blocks win — the brand's theme.css is appended after the shared page.css
  for (const block of css.matchAll(/:root\s*\{([^}]*)\}/g)) {
    for (const m of block[1].matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)) {
      const value = m[2].replace(/\/\*.*?\*\//g, '').trim()
      // page.css also has --toc: 220px (its sidebar width) — a colour var that starts with a digit is not a colour
      if (COLOUR_ONLY.has(m[1]) && /^[\d.]/.test(value)) continue
      if (THEME_VARS.has(m[1]) && SAFE_VALUE.test(value)) theme[`--doc-${m[1]}`] = value
    }
  }
  const fonts = [...css.matchAll(/@import\s+url\(['"]?(https:\/\/fonts\.googleapis\.com\/[^'")]+)['"]?\)/g)].map((m) => m[1])
  return { theme, fonts }
}

function sanitize(root: Element) {
  root.querySelectorAll(DROP_TAGS).forEach((el) => el.remove())
  root.querySelectorAll('*').forEach((el) => {
    for (const attr of [...el.attributes]) {
      const name = attr.name.toLowerCase()
      if (name.startsWith('on') || name === 'srcdoc') el.removeAttribute(attr.name)
      else if ((name === 'href' || name === 'src' || name === 'poster') && /^\s*(javascript|data:text)/i.test(attr.value)) el.removeAttribute(attr.name)
    }
  })
}

export function parseBrandDoc(html: string): ParsedBrandDoc {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const { theme, fonts } = readTheme(doc)
  const main = doc.querySelector('main') ?? doc.body
  sanitize(main)
  // the page header already shows the title — every language block has its own h1 (owner 2 Jan 2570)
  main.querySelectorAll('h1').forEach((h) => h.remove())

  main.querySelectorAll('[id]').forEach((el) => (el.id = DOC_ID_PREFIX + el.id))
  main.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.setAttribute('href', '#' + DOC_ID_PREFIX + decodeURIComponent(a.getAttribute('href')!.slice(1)))
    a.removeAttribute('target')
  })
  main.querySelectorAll('a[target="_blank"]').forEach((a) => a.setAttribute('rel', 'noopener noreferrer'))
  // phones show each table row as a card: every cell carries its column name (owner 2 Jan 2570)
  main.querySelectorAll('table').forEach((t) => {
    const heads = [...t.querySelectorAll('thead th')].map((th) => (th.textContent ?? '').trim())
    t.querySelectorAll('tbody tr').forEach((tr) => [...tr.children].forEach((td, i) => heads[i] && td.setAttribute('data-label', heads[i])))
  })

  const tocOf = (root: Element) => [...root.querySelectorAll('h2[id]')].map((h) => ({ id: h.id, label: (h.textContent ?? '').trim() }))
  const langs = [...main.querySelectorAll(':scope > div[data-lang]')].map((el) => {
    el.removeAttribute('hidden')
    return { code: (el.getAttribute('data-lang') ?? '').replace(/[^a-z-]/gi, ''), body: el.innerHTML, toc: tocOf(el) }
  })
  const toc = langs[0]?.toc ?? tocOf(main)
  const skin = main.getAttribute('data-skin')
  return {
    langs,
    body: langs[0]?.body ?? main.innerHTML, toc, theme, fonts,
    sections: !!main.querySelector(':scope > section.sec'),
    skin: skin && /^[a-z-]+$/.test(skin) ? skin : null,
  }
}
