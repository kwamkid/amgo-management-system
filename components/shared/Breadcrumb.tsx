'use client'

// Breadcrumb (owner 26 Dec 2569): where a drill-down is, and the way back — every step but the last is a button.
// Use on any page where a click opens a deeper level in place (e.g. /retail: ทุกแบรนด์ › J'adore › เติมรายสาขา › PATTAYA).

import { Fragment, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export interface Crumb {
  label: ReactNode
  icon?: ReactNode
  /** missing on the last (current) step */
  onClick?: () => void
}

export default function Breadcrumb({ items }: { items: Crumb[] }) {
  if (items.length < 2) return null
  const back = [...items].reverse().find((c, i) => i > 0 && c.onClick)
  return (
    <nav className="aoo-breadcrumb" aria-label="ตำแหน่งที่ดูอยู่">
      {back && (
        <button type="button" className="aoo-breadcrumb__back" onClick={back.onClick} aria-label="ย้อนกลับ">
          <ChevronLeft size={16} />
        </button>
      )}
      {items.map((c, i) => (
        <Fragment key={i}>
          {i > 0 && <ChevronRight size={14} className="aoo-breadcrumb__sep" aria-hidden />}
          {c.onClick && i < items.length - 1 ? (
            <button type="button" className="aoo-breadcrumb__item" onClick={c.onClick}>{c.icon}{c.label}</button>
          ) : (
            <span className="aoo-breadcrumb__item" aria-current={i === items.length - 1 ? 'page' : undefined}>{c.icon}{c.label}</span>
          )}
        </Fragment>
      ))}
    </nav>
  )
}
