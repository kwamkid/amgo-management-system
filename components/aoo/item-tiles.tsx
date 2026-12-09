'use client'

// Picture view of a list (the "รูป" side of a table | picture switch): one tile per item —
// picture, title, small lines, a number on the right of the title line. Look: `.aoo-tiles*` (globals.css).
import type { ReactNode } from 'react'

export interface ItemTile {
  id: string
  img?: string
  title: ReactNode
  /** small grey lines under the title */
  lines?: ReactNode[]
  /** big number / badge on the title line */
  value?: ReactNode
  onImageClick?: () => void
}

export function ItemTiles({ items, empty = 'ไม่พบข้อมูล' }: { items: ItemTile[]; empty?: string }) {
  if (!items.length) return <p className="aoo-tiles__empty">{empty}</p>
  return (
    <div className="aoo-tiles">
      {items.map(it => (
        <div key={it.id} className="aoo-tiles__tile">
          {it.img && (
            <button type="button" className="aoo-tiles__img" onClick={it.onImageClick} disabled={!it.onImageClick}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={it.img} alt="" loading="lazy" />
            </button>
          )}
          <div className="aoo-tiles__head">
            <span className="aoo-tiles__title">{it.title}</span>
            {it.value != null && <span className="aoo-tiles__value">{it.value}</span>}
          </div>
          {it.lines?.map((l, i) => <div key={i} className="aoo-tiles__line">{l}</div>)}
        </div>
      ))}
    </div>
  )
}
