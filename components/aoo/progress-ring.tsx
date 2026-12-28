'use client'

// Ring that fills to `value` (0–1) on first show (brand book v2 §07 "วงแหวนเติม", owner 29 Dec 2569).
// Colour = `tone` via [data-tone] → --tone; size/stroke in `.aoo-ring` (globals.css). Centre = children.
import { useEffect, useState, type ReactNode } from 'react'

const R = 26
const C = 2 * Math.PI * R

export function ProgressRing({ value, tone = 'accent', children, label }: {
  value: number
  tone?: string
  children?: ReactNode
  /** screen-reader text */
  label?: string
}) {
  const [shown, setShown] = useState(0)
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(Math.max(0, Math.min(1, value))))
    return () => cancelAnimationFrame(id)
  }, [value])
  return (
    <span className="aoo-ring" data-tone={tone} role="img" aria-label={label}>
      <svg viewBox="0 0 60 60" aria-hidden>
        <circle className="aoo-ring__bg" cx="30" cy="30" r={R} />
        <circle className="aoo-ring__fg" cx="30" cy="30" r={R} strokeDasharray={C} strokeDashoffset={C * (1 - shown)} />
      </svg>
      {children != null && <span className="aoo-ring__centre">{children}</span>}
    </span>
  )
}
