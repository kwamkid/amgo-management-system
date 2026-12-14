'use client'

// Brand book / marketing plan shown inside the app (no iframe, owner 15 Dec 2569): contents list on the left
// (sticky, highlights the section on screen; folds into "สารบัญ" on phones) + the document body.
// The body is the doc's own HTML (written only by scripts/brand-doc-push.mjs, sanitised in parseBrandDoc);
// every class it uses is styled in globals.css under `.aoo-doc`.

import { useEffect, useMemo, useState, type MouseEvent } from 'react'
import { ChevronDown, List } from 'lucide-react'
import { parseBrandDoc } from '@/lib/marketing/brandDocHtml'

export function BrandDocView({ html, brand }: { html: string; brand: string }) {
  const doc = useMemo(() => parseBrandDoc(html), [html])
  const [active, setActive] = useState(doc.toc[0]?.id)
  const [tocOpen, setTocOpen] = useState(false)
  const key = brand.replace(/[^a-z0-9-]/gi, '')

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

  const go = (id: string) => {
    setActive(id)
    setTocOpen(false)
    // on phones the open list sits in the page flow — scroll only after it has folded, or the jump overshoots
    requestAnimationFrame(() =>
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })),
    )
  }

  // "#section" links inside the text scroll here instead of changing the app URL
  const onBodyClick = (e: MouseEvent) => {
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
    <div className="aoo-doc" data-brand={key}>
      {themeCss && <style>{themeCss}</style>}
      {doc.fonts.map((f) => (
        <link key={f} rel="stylesheet" href={f} />
      ))}
      {doc.toc.length > 0 && (
        <nav className="aoo-doc__toc" aria-label="สารบัญ">
          <button type="button" className="aoo-doc__toc-toggle" aria-expanded={tocOpen} onClick={() => setTocOpen((o) => !o)}>
            <List size={16} /> สารบัญ <ChevronDown size={16} className="aoo-doc__toc-chev" />
          </button>
          <b className="aoo-doc__toc-title">สารบัญ</b>
          <div className="aoo-doc__toc-links" data-open={tocOpen || undefined}>
            {links}
          </div>
        </nav>
      )}
      <div
        className={`aoo-doc__body${doc.sections ? ' aoo-doc__body--sections' : ''}`}
        onClick={onBodyClick}
        dangerouslySetInnerHTML={{ __html: doc.body }}
      />
    </div>
  )
}
