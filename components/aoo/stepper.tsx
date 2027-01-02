'use client'

// Stepper (owner 3 Jan 2027): − value + for sizes. Hold a button to keep stepping. At the limit the
// button greys out and says why (e.g. "ชนผนังแล้ว"). Look lives in `.aoo-stepper*` (globals.css).

import { useEffect, useRef, type ReactNode } from 'react'
import { Minus, Plus } from 'lucide-react'

export interface StepperProps {
  label: ReactNode
  value: number
  min: number
  max: number
  step?: number
  format?: (v: number) => string
  onChange: (v: number) => void
  disabled?: boolean
  /** shown on the greyed button at the top / bottom limit */
  maxHint?: string
  minHint?: string
}

export function Stepper({ label, value, min, max, step = 0.05, format, onChange, disabled, maxHint = 'สุดแล้ว', minHint = 'สุดแล้ว' }: StepperProps) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const cur = useRef(value)
  // latest onChange, so a held button works on the newest data, not the one from when it was pressed
  const cb = useRef(onChange)
  useEffect(() => {
    cur.current = value
    cb.current = onChange
  })
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), [])
  const round = (v: number) => Math.round(v / step) * step
  const bump = (dir: 1 | -1) => {
    const next = Math.min(max, Math.max(min, round(cur.current + dir * step)))
    if (Math.abs(next - cur.current) < 1e-6) return false
    cur.current = next
    cb.current(Number(next.toFixed(4)))
    return true
  }
  const stop = () => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }
  const hold = (dir: 1 | -1) => {
    if (!bump(dir)) return
    const again = (wait: number) => {
      timer.current = setTimeout(() => bump(dir) && again(Math.max(40, wait * 0.8)), wait)
    }
    again(380)
  }
  const atMin = value <= min + 1e-6
  const atMax = value >= max - 1e-6
  const btn = (dir: 1 | -1) => {
    const end = dir > 0 ? atMax : atMin
    return (
      <button
        type="button"
        className="aoo-stepper__btn"
        disabled={disabled || end}
        title={end ? (dir > 0 ? maxHint : minHint) : dir > 0 ? 'เพิ่ม' : 'ลด'}
        aria-label={dir > 0 ? 'เพิ่ม' : 'ลด'}
        onPointerDown={(e) => (e.preventDefault(), hold(dir))}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), bump(dir))}
      >
        {dir > 0 ? <Plus size={16} /> : <Minus size={16} />}
      </button>
    )
  }
  return (
    <div className="aoo-stepper">
      <span className="aoo-stepper__label">{label}</span>
      <div className="aoo-stepper__row">
        {btn(-1)}
        <b className="aoo-stepper__value">{format ? format(value) : value}</b>
        {btn(1)}
      </div>
    </div>
  )
}
