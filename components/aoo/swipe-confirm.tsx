'use client'

// Swipe to confirm (brand book v2 §07, owner 29 Dec 2569): drag the thumb to the end to run the action —
// stops accidental taps on things like check-out. Keyboard: focus + Enter/Space also confirms.
// Look lives in `.aoo-swipe*` (globals.css); only the drag offset is an inline transform.
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { ChevronRight, Loader2 } from 'lucide-react'

export interface SwipeConfirmProps {
  label: string
  onConfirm: () => void
  loading?: boolean
  disabled?: boolean
  className?: string
}

const DONE_AT = 0.85

export function SwipeConfirm({ label, onConfirm, loading, disabled, className }: SwipeConfirmProps) {
  const track = useRef<HTMLDivElement>(null)
  const start = useRef(0)
  const [x, setX] = useState(0)
  const [dragging, setDragging] = useState(false)

  const max = () => (track.current ? track.current.clientWidth - 48 : 0)

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (disabled || loading) return
    e.currentTarget.setPointerCapture(e.pointerId)
    start.current = e.clientX - x
    setDragging(true)
  }
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    if (!dragging) return
    setX(Math.max(0, Math.min(max(), e.clientX - start.current)))
  }
  const up = () => {
    if (!dragging) return
    setDragging(false)
    if (x >= max() * DONE_AT) {
      setX(max())
      onConfirm()
      window.setTimeout(() => setX(0), 900)
    } else setX(0)
  }
  const key = (e: KeyboardEvent<HTMLButtonElement>) => {
    if ((e.key === 'Enter' || e.key === ' ') && !disabled && !loading) {
      e.preventDefault()
      onConfirm()
    }
  }

  return (
    <div ref={track} className={className ? `aoo-swipe ${className}` : 'aoo-swipe'} data-disabled={disabled || undefined}>
      <span className="aoo-swipe__label">{loading ? 'กำลังบันทึก…' : label}</span>
      <button
        type="button"
        className="aoo-swipe__thumb"
        data-dragging={dragging || undefined}
        style={{ transform: `translateX(${x}px)` }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onKeyDown={key}
        aria-label={label}
        disabled={disabled}
      >
        {loading ? <Loader2 size={20} className="animate-spin" /> : <ChevronRight size={22} />}
      </button>
    </div>
  )
}
