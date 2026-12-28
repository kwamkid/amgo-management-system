'use client'

// Number that runs up to its value (brand book v2 §07 "ตัวเลขวิ่ง", owner 29 Dec 2569).
// From 0 on first show, from the old value when it changes. ~600ms ease-out, tabular digits.
// Strings like "1,234" or "12.5" are parsed; anything else (JSX, "—") renders as is.
import { useEffect, useRef, useState, type ReactNode } from 'react'

const DURATION = 600

function parse(v: ReactNode): { n: number; decimals: number; grouped: boolean } | null {
  if (typeof v === 'number' && Number.isFinite(v)) {
    const s = String(v)
    return { n: v, decimals: s.includes('.') ? s.split('.')[1].length : 0, grouped: Math.abs(v) >= 1000 }
  }
  if (typeof v === 'string' && /^-?[\d,]+(\.\d+)?$/.test(v.trim())) {
    const t = v.trim()
    return { n: Number(t.replace(/,/g, '')), decimals: t.includes('.') ? t.split('.')[1].length : 0, grouped: t.includes(',') }
  }
  return null
}

export function CountUp({ value }: { value: ReactNode }) {
  const target = parse(value)
  const [shown, setShown] = useState(0)
  const from = useRef(0)

  useEffect(() => {
    if (!target) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) { setShown(target.n); from.current = target.n; return }
    const start = performance.now()
    const a = from.current
    const b = target.n
    let raf = 0
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / DURATION)
      const eased = 1 - Math.pow(1 - p, 3)
      setShown(a + (b - a) * eased)
      if (p < 1) raf = requestAnimationFrame(tick)
      else from.current = b
    }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); from.current = b }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target?.n])

  if (!target) return <>{value}</>
  const text = shown.toLocaleString('en-US', {
    minimumFractionDigits: target.decimals,
    maximumFractionDigits: target.decimals,
    useGrouping: target.grouped,
  })
  return <>{text}</>
}
