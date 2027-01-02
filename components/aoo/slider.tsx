'use client'

// Slider (owner 2 Jan 2027): a labelled range with its value shown — faster than typing a number.
// `onChange` fires while dragging (live preview), `onCommit` once on release / key up.
// Look lives in `.aoo-slider*` (globals.css).

import type { ReactNode } from 'react'

export interface SliderProps {
  label: ReactNode
  value: number
  min: number
  max: number
  step?: number
  /** what to print beside the label, e.g. v => `${v.toFixed(2)} ม.` */
  format?: (v: number) => string
  onChange: (v: number) => void
  onCommit?: (v: number) => void
  disabled?: boolean
  /** up-down track (e.g. a height) — value grows upward; label + value sit above it */
  vertical?: boolean
}

export function Slider({ label, value, min, max, step = 0.01, format, onChange, onCommit, disabled, vertical }: SliderProps) {
  const commit = (e: { currentTarget: HTMLInputElement }) => onCommit?.(Number(e.currentTarget.value))
  return (
    <label className={vertical ? 'aoo-slider aoo-slider--vertical' : 'aoo-slider'}>
      <span className="aoo-slider__head">
        <span>{label}</span>
        <b>{format ? format(value) : value}</b>
      </span>
      <input
        type="range"
        className="aoo-slider__input"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, value))}
        disabled={disabled}
        aria-orientation={vertical ? 'vertical' : undefined}
        onChange={(e) => onChange(Number(e.target.value))}
        onPointerUp={commit}
        onKeyUp={commit}
      />
    </label>
  )
}
