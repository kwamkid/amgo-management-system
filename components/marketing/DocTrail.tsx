'use client'

// Mascot trail for brand docs (owner 2 Jan 2570, J'adore): the doc's own mascot pictures pop out behind the mouse,
// float up with a squish and fade. Taps on phones drop a small burst. Opt-in per brand with `--trail: on` in its theme.
// Looks live in globals.css (.aoo-doc-trail); only the position and the random drift are set here.

import { useEffect } from 'react'

const MAX_ALIVE = 14
const MIN_GAP_MS = 90
const MIN_DIST = 44

export function DocTrail({ html }: { html: string }) {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const srcs = [...new Set([...document.querySelectorAll<HTMLImageElement>('.aoo-doc__body img.mascot')].map((i) => i.src))]
    if (!srcs.length) return

    const layer = document.createElement('div')
    layer.className = 'aoo-doc-trail'
    layer.setAttribute('aria-hidden', 'true')
    document.body.appendChild(layer)

    let last = 0
    let lx = -999
    let ly = -999
    const rnd = (a: number, b: number) => a + Math.random() * (b - a)

    const spawn = (x: number, y: number) => {
      if (layer.childElementCount >= MAX_ALIVE) layer.firstElementChild?.remove()
      const img = document.createElement('img')
      img.src = srcs[Math.floor(Math.random() * srcs.length)]
      img.alt = ''
      img.className = 'aoo-doc-trail__item'
      img.style.setProperty('--x', `${x}px`)
      img.style.setProperty('--y', `${y}px`)
      img.style.setProperty('--dx', `${rnd(-50, 50)}px`)
      img.style.setProperty('--rot', `${rnd(-25, 25)}deg`)
      img.addEventListener('animationend', () => img.remove(), { once: true })
      layer.appendChild(img)
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      const now = performance.now()
      if (now - last < MIN_GAP_MS || Math.hypot(e.clientX - lx, e.clientY - ly) < MIN_DIST) return
      last = now
      lx = e.clientX
      ly = e.clientY
      spawn(e.clientX, e.clientY)
    }
    const onTap = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return
      for (let i = 0; i < 3; i++) setTimeout(() => spawn(e.clientX + rnd(-20, 20), e.clientY + rnd(-20, 20)), i * 80)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onTap, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onTap)
      layer.remove()
    }
  }, [html])

  return null
}
