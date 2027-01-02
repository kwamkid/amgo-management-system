'use client'

// Amgo 3D — floors stacked like a condo building (owner 3 Jan 2027): one small numbered block per floor
// under a roof (reads as a building icon), floor 1 at the bottom, the top floor on top. "ทั้งหลัง" = every block lit; tap a block to see that floor,
// tap it again to go back to the whole building. Used by ModelPanel and PublicModel.

import type { PlanFloor } from '@/lib/d3/types'

export function FloorStack({ floors, value, onChange, allowAll = true, className = '', onAdd }: {
  floors: PlanFloor[]
  value: string
  onChange: (v: string) => void
  /** false = one floor at a time (plan editor): tapping the lit floor does nothing */
  allowAll?: boolean
  className?: string
  /** shows a + under the stack to add a floor on top */
  onAdd?: () => void
}) {
  const stack = [...floors].sort((a, b) => b.level - a.level)
  return (
    <div className={`d3-float d3-float--floors ${className}`}>
      <div className="d3-floors" role="group" aria-label="เลือกชั้น">
        <span className="d3-floors__roof" aria-hidden />
        {stack.map((f) => {
          const key = `f${f.level}`
          const on = value === 'all' || value === key
          return (
            <button
              key={key}
              type="button"
              className="d3-floors__lvl"
              aria-pressed={on}
              data-all={value === 'all' || undefined}
              title={value === key ? (allowAll ? `${f.name} · แตะอีกครั้งเพื่อดูทั้งหลัง` : f.name) : `ดู${f.name}`}
              aria-label={f.name}
              onClick={() => (value === key ? allowAll && onChange('all') : onChange(key))}
            >
              {f.level}
            </button>
          )
        })}
      </div>
      {onAdd && (
        <button type="button" className="d3-floors__add" onClick={onAdd} title="เพิ่มชั้นด้านบน" aria-label="เพิ่มชั้น">
          +
        </button>
      )}
    </div>
  )
}
