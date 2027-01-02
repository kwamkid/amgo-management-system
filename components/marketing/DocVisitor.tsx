'use client'

// Squishy visitor for brand docs (owner 2 Jan 2570, J'adore): out of nowhere one of the doc's mascots jumps in at the
// bottom of the screen, gets squeezed flat, springs up and bounces away, then the next one comes. Mascots marked
// class "addface" (no face of their own) get a cartoon face in the Joolz sticker style: thick black lines,
// surprised on landing, >< while squeezed, a big open smile after. Opt-in per brand with `--visitor: on` in its theme.
// Looks live in globals.css (.aoo-doc-visit); only the picture, position and exit direction are set here.

import { useEffect, useState } from 'react'
import { MASCOT_FACE_SVG } from '@/lib/marketing/mascotFace'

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
        // the doc's mascots, read from the page; the ones marked "addface" (already wrapped by BrandDocView) get the face
        const seen = new Map<string, Sprite>()
        document.querySelectorAll<HTMLImageElement>('.aoo-doc__body img.mascot, .aoo-doc__body .aoo-doc-mface__img').forEach((i) => {
          if (!seen.has(i.src)) seen.set(i.src, { src: i.src, face: i.classList.contains('aoo-doc-mface__img') || i.classList.contains('addface') })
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

// the face markup is shared with the doc's own mascots (lib/marketing/mascotFace.ts)
function Face() {
  return <span dangerouslySetInnerHTML={{ __html: MASCOT_FACE_SVG }} />
}
