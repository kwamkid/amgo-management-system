'use client'

// Brand book / marketing plan shown inside the app (no iframe, owner 15 Dec 2569): full-width body + a floating
// contents button (shows the section being read, opens a panel of links — owner 1 Jan 2570).
// The body is the doc's own HTML (written only by scripts/brand-doc-push.mjs, sanitised in parseBrandDoc);
// every class it uses is styled in globals.css under `.aoo-doc`.

import { useEffect, useLayoutEffect, useMemo, useState, type MouseEvent } from 'react'
import { List, X } from 'lucide-react'
import { parseBrandDoc } from '@/lib/marketing/brandDocHtml'
import { useToast } from '@/hooks/useToast'
import LanguageSwitcher, { type UiLang } from '@/components/shared/LanguageSwitcher'
import { DocTrail } from '@/components/marketing/DocTrail'
import { DocVisitor } from '@/components/marketing/DocVisitor'
import { Lightbox, type LightboxItem } from '@/components/aoo'
import { MASCOT_FACE_SVG } from '@/lib/marketing/mascotFace'

export function BrandDocView({
  html,
  brand,
  lang,
  onLangChange,
}: {
  html: string
  brand: string
  /** controlled language — the page shows the TH/EN switch with its actions (owner 2 Jan 2570); the doc then hides its own */
  lang?: string
  onLangChange?: (lang: string) => void
}) {
  const parsed = useMemo(() => parseBrandDoc(html), [html])
  // TH / EN switch when the doc carries more than one language (owner 2 Jan 2570)
  const [ownLang, setLangCode] = useState(parsed.langs[0]?.code)
  const langCode = lang ?? ownLang
  const doc = useMemo(() => {
    const l = parsed.langs.find((x) => x.code === langCode)
    return l ? { ...parsed, body: l.body, toc: l.toc } : parsed
  }, [parsed, langCode])
  // the page's export button follows the language on screen
  useEffect(() => {
    if (langCode) onLangChange?.(langCode)
  }, [langCode]) // eslint-disable-line react-hooks/exhaustive-deps
  const [active, setActive] = useState(doc.toc[0]?.id)
  const [tocOpen, setTocOpen] = useState(false)
  const key = brand.replace(/[^a-z0-9-]/gi, '')
  const { showToast } = useToast()

  // brand colours as --doc-* on this document only
  const themeCss = useMemo(() => {
    const decl = Object.entries(doc.theme).map(([k, v]) => `${k}:${v};`).join('')
    return decl ? `.aoo-doc[data-brand="${key}"]{${decl}}` : ''
  }, [doc.theme, key])

  // highlight the section being read
  useEffect(() => {
    const heads = doc.toc.map((t) => document.getElementById(t.id)).filter((el): el is HTMLElement => !!el)
    if (!heads.length) return
    const io = new IntersectionObserver(
      (entries) => {
        const seen = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (seen[0]) setActive(seen[0].target.id)
      },
      { rootMargin: '-80px 0px -65% 0px' },
    )
    heads.forEach((h) => io.observe(h))
    return () => io.disconnect()
  }, [doc])

  useEffect(() => {
    if (!tocOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setTocOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [tocOpen])

  const go = (id: string) => {
    setActive(id)
    setTocOpen(false)
    // scroll after the panel has closed
    requestAnimationFrame(() =>
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })),
    )
  }

  // "#section" links inside the text scroll here instead of changing the app URL
  // tap a colour swatch = copy its hex (owner 2 Jan 2570)
  // mascots marked class "addface" get the Joolz-style face: the <img> moves into a span that takes its classes,
  // so float/size/animation stay the same and the face squeezes along (owner 2 Jan 2570).
  // Runs after every render: React may write the body's HTML again, which drops the wrappers (only unwrapped ones match).
  useLayoutEffect(() => {
    document.querySelectorAll<HTMLImageElement>('.aoo-doc__body img.mascot.addface').forEach((img) => {
      const wrap = document.createElement('span')
      wrap.className = `${img.className.replace('addface', '')} aoo-doc-mface`
      img.className = 'aoo-doc-mface__img'
      img.replaceWith(wrap)
      wrap.appendChild(img)
      wrap.insertAdjacentHTML('beforeend', MASCOT_FACE_SVG)
    })
  })

  // tap a product/persona picture = central Lightbox, arrows through the pictures of the same block (owner 2 Jan 2570)
  const [zoom, setZoom] = useState<{ media: LightboxItem[]; index: number } | null>(null)

  // caption under the zoomed picture: the persona's name (its <b>) or the figure's short caption
  const caption = (img: HTMLImageElement) => {
    const fc = img.closest('figure')?.querySelector('figcaption')
    return (fc?.querySelector('b') ?? fc)?.textContent?.trim() || undefined
  }

  const onBodyClick = (e: MouseEvent) => {
    const pic = (e.target as HTMLElement).closest<HTMLImageElement>('.gallery img, .persona img')
    const block = pic?.closest('.gallery, .personas')
    if (pic && block) {
      const imgs = [...block.querySelectorAll<HTMLImageElement>('.gallery img, .persona img')]
      setZoom({
        media: imgs.map((i) => ({ url: i.currentSrc || i.src, alt: i.alt, note: caption(i) })),
        index: Math.max(0, imgs.indexOf(pic)),
      })
      return
    }
    const swatch = (e.target as HTMLElement).closest('.swatch')
    const hex = swatch?.textContent?.match(/#[0-9a-f]{6}(?![0-9a-f])/i)?.[0]
    if (swatch && hex) {
      navigator.clipboard?.writeText(hex.toUpperCase()).then(
        () => {
          swatch.classList.add('copied')
          setTimeout(() => swatch.classList.remove('copied'), 1400)
          showToast(`คัดลอก ${hex.toUpperCase()} แล้ว`)
        },
        () => showToast('คัดลอกไม่ได้', 'error'),
      )
      return
    }
    const a = (e.target as HTMLElement).closest('a')
    const href = a?.getAttribute('href')
    if (href?.startsWith('#')) {
      e.preventDefault()
      go(href.slice(1))
    }
  }

  const links = doc.toc.map((t) => (
    <a
      key={t.id}
      href={`#${t.id}`}
      aria-current={active === t.id ? 'true' : undefined}
      onClick={(e) => {
        e.preventDefault()
        go(t.id)
      }}
    >
      {t.label}
    </a>
  ))

  return (
    <div className="aoo-doc" data-brand={key} data-skin={doc.skin ?? undefined}>
      {themeCss && <style>{themeCss}</style>}
      {doc.fonts.map((f) => (
        <link key={f} rel="stylesheet" href={f} />
      ))}
      {lang === undefined && parsed.langs.length > 1 && (
        <div className="aoo-doc__lang">
          <LanguageSwitcher value={(langCode ?? 'th') as UiLang} onChange={setLangCode} langs={parsed.langs.map((l) => l.code as UiLang)} />
        </div>
      )}
      {doc.toc.length > 0 && (
        <nav aria-label="สารบัญ">
          <button type="button" className="aoo-doc__toc-fab" aria-expanded={tocOpen} onClick={() => setTocOpen((o) => !o)}>
            {tocOpen ? <X size={20} /> : <List size={20} />}
            <span>{tocOpen ? 'ปิด' : (doc.toc.find((t) => t.id === active)?.label ?? 'สารบัญ')}</span>
          </button>
          {tocOpen && (
            <>
              <div className="aoo-doc__toc-scrim" onClick={() => setTocOpen(false)} />
              <div className="aoo-doc__toc-panel">
                <b className="aoo-doc__toc-title">
                  <List size={18} /> สารบัญ
                </b>
                <div className="aoo-doc__toc-links">{links}</div>
              </div>
            </>
          )}
        </nav>
      )}
      <div
        className={`aoo-doc__body${doc.sections ? ' aoo-doc__body--sections' : ''}`}
        onClick={onBodyClick}
        dangerouslySetInnerHTML={{ __html: doc.body }}
      />
      {doc.theme['--doc-trail'] === 'on' && <DocTrail html={doc.body} />}
      {doc.theme['--doc-visitor'] === 'on' && <DocVisitor html={doc.body} />}
      <Lightbox
        open={!!zoom}
        onClose={() => setZoom(null)}
        media={zoom?.media ?? []}
        index={zoom?.index ?? 0}
        onIndexChange={(index) => setZoom((z) => (z ? { ...z, index } : z))}
      />
    </div>
  )
}
