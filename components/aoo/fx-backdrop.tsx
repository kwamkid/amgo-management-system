'use client'

// Moving backdrop for a page header (owner 9 Dec 2569: "ไม่เอาแถบแดงเรียบ — อยากได้โบเก้ / เอฟเฟกต์").
// Inside a `position: relative` box it fills that box; `cover="page"` = fixed behind the whole page. CSS only (`.aoo-fx*`),
// stops moving for people who ask for less motion, sizes follow the box width so phones get it too.
//   bokeh   — big soft out-of-focus lights drifting
//   bubbles — round bubbles rising (squishy toys)
//   blobs   — three large colour blobs slowly morphing
export type FxKind = 'bokeh' | 'bubbles' | 'blobs' | 'none'

/** Fixed layouts (no Math.random) so server and browser draw the same thing */
const LIGHTS: { x: number; y: number; s: number; c: number; d: number; t: number }[] = [
  { x: 6, y: 20, s: 22, c: 0, d: 0, t: 14 },
  { x: 22, y: 70, s: 14, c: 1, d: 2, t: 11 },
  { x: 35, y: 10, s: 10, c: 2, d: 4, t: 13 },
  { x: 48, y: 60, s: 26, c: 3, d: 1, t: 16 },
  { x: 62, y: 18, s: 12, c: 0, d: 3, t: 12 },
  { x: 74, y: 75, s: 18, c: 1, d: 5, t: 15 },
  { x: 86, y: 30, s: 24, c: 2, d: 2, t: 17 },
  { x: 95, y: 80, s: 9, c: 3, d: 6, t: 10 },
  { x: 14, y: 45, s: 8, c: 2, d: 7, t: 9 },
  { x: 56, y: 92, s: 11, c: 0, d: 8, t: 12 },
]

/** cover: 'box' = fills the nearest `position: relative` box · 'page' = fixed behind the whole page */
export function FxBackdrop({ fx, cover = 'box' }: { fx: FxKind; cover?: 'box' | 'page' }) {
  if (fx === 'none') return null
  const page = cover === 'page' ? ' aoo-fx--page' : ''
  if (fx === 'blobs') {
    return (
      <div className={`aoo-fx aoo-fx--blobs${page}`} aria-hidden="true">
        {[0, 1, 2].map(i => <span key={i} data-c={i} />)}
      </div>
    )
  }
  return (
    <div className={`aoo-fx aoo-fx--${fx}${page}`} aria-hidden="true">
      {LIGHTS.map((l, i) => (
        <span
          key={i}
          data-c={l.c}
          // per-light position / size / timing are data, not styling — the look is in globals.css
          style={{ '--x': `${l.x}%`, '--y': `${l.y}%`, '--s': l.s, '--d': `${-l.d}s`, '--t': `${l.t}s` } as React.CSSProperties}
        />
      ))}
    </div>
  )
}
