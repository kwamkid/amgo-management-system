'use client'

// Squishy visitor for brand docs (owner 2 Jan 2570, J'adore): out of nowhere one of the doc's mascots jumps in at the
// bottom of the screen, gets squeezed flat, springs up and bounces away, then the next one comes. Mascots without a
// face of their own (no class "face" on the <img>) get a cartoon face in the Joolz sticker style: thick black lines,
// surprised on landing, >< while squeezed, a big open smile after. Opt-in per brand with `--visitor: on` in its theme.
// Looks live in globals.css (.aoo-doc-visit); only the picture, position and exit direction are set here.

import { useEffect, useState } from 'react'

type Sprite = { src: string; face: boolean }
type Visit = Sprite & { key: number; x: number; out: number; sx: number }

const rnd = (a: number, b: number) => a + Math.random() * (b - a)

export function DocVisitor({ html }: { html: string }) {
  const [visit, setVisit] = useState<Visit | null>(null)

  // first visitor after a short wait, then one after another with a pause in between
  useEffect(() => {
    if (visit || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setTimeout(
      () => {
        // the doc's mascots, read from the page (a face of their own = class "face")
        const seen = new Map<string, Sprite>()
        document.querySelectorAll<HTMLImageElement>('.aoo-doc__body img.mascot').forEach((i) => {
          if (!seen.has(i.src)) seen.set(i.src, { src: i.src, face: !i.classList.contains('face') })
        })
        const sprites = [...seen.values()]
        if (!sprites.length) return
        const s = sprites[Math.floor(Math.random() * sprites.length)]
        const out = Math.random() < 0.5 ? -1 : 1
        // half of them leap in from the side of the screen, the rest pop up from below
        const sx = Math.random() < 0.5 ? 0 : -out * rnd(30, 50)
        setVisit({ ...s, key: Date.now(), x: rnd(12, 62), out, sx })
      },
      // random: sometimes right after the last one, sometimes a longer wait
      Math.random() < 0.3 ? rnd(300, 1200) : rnd(2500, 9000),
    )
    return () => clearTimeout(t)
  }, [html, visit])

  if (!visit) return null
  return (
    <div
      key={visit.key}
      className="aoo-doc-visit"
      aria-hidden="true"
      ref={(el) => {
        el?.style.setProperty('--vx', `${visit.x}vw`)
        el?.style.setProperty('--out', String(visit.out))
        el?.style.setProperty('--sx', `${visit.sx}vw`)
      }}
      onAnimationEnd={(e) => e.target === e.currentTarget && setVisit(null)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- doc pictures come from the brand-docs bucket */}
      <img src={visit.src} alt="" className="aoo-doc-visit__img" />
      {visit.face && <Face />}
    </div>
  )
}

// three faces swapped by CSS along the same timeline as the jump (surprised → squeezed → happy)
function Face() {
  return (
    <svg className="aoo-doc-visit__face" viewBox="0 0 100 60" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
      <g className="aoo-doc-visit__f aoo-doc-visit__f--wow">
        <circle cx="30" cy="20" r="6" fill="currentColor" stroke="none" />
        <circle cx="70" cy="20" r="6" fill="currentColor" stroke="none" />
        <circle cx="32" cy="18" r="2" className="aoo-doc-visit__shine" stroke="none" />
        <circle cx="72" cy="18" r="2" className="aoo-doc-visit__shine" stroke="none" />
        <ellipse cx="50" cy="42" rx="6" ry="8" fill="currentColor" stroke="none" />
      </g>
      <g className="aoo-doc-visit__f aoo-doc-visit__f--squeeze">
        <path d="M22 13 L34 20 L22 27" />
        <path d="M78 13 L66 20 L78 27" />
        <path d="M38 44 q4 -5 8 0 q4 5 8 0 q4 -5 8 0" />
      </g>
      <g className="aoo-doc-visit__f aoo-doc-visit__f--happy">
        <path d="M22 24 q8 -12 16 0" />
        <path d="M62 24 q8 -12 16 0" />
        <path d="M36 36 h28 q0 18 -14 18 q-14 0 -14 -18 z" fill="currentColor" />
        <path d="M40 38 h20 v4 h-20 z" className="aoo-doc-visit__shine" stroke="none" />
      </g>
    </svg>
  )
}
