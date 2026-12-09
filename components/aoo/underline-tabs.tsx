'use client'

// Underline tabs (owner 4 Dec 2569 — "ชอบ tab แบบนี้"): plain labels on one thin baseline, active tab =
// brand text + thick bar under it. Logo/icon and the count sit on the SAME line as the label (owner 9 Dec).
// Look lives in `.aoo-utabs*` (globals.css). Segmented choices that are settings stay `Segmented`.
import type { ReactNode } from 'react'

export interface UnderlineTab {
  value: string
  label: ReactNode
  /** logo / icon before the label (owner rule: show logos, not text only) */
  icon?: ReactNode
  /** small number after the label, same line */
  count?: number | string
}

export interface UnderlineTabsProps {
  tabs: UnderlineTab[]
  value: string
  onChange: (value: string) => void
  ariaLabel?: string
  /** right-side slot (e.g. Export button) */
  right?: ReactNode
  /** underline (default) · boxed = each tab its own tinted box, active one solid (owner 9 Dec, plan pages) */
  variant?: 'underline' | 'boxed'
}

export function UnderlineTabs({ tabs, value, onChange, ariaLabel, right, variant = 'underline' }: UnderlineTabsProps) {
  return (
    <div className="aoo-utabs" data-variant={variant}>
      <div className="aoo-utabs__list" role="tablist" aria-label={ariaLabel}>
        {tabs.map(t => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={t.value === value}
            className="aoo-utabs__tab"
            onClick={() => onChange(t.value)}
          >
            {t.icon}
            <span>{t.label}</span>
            {t.count != null && <span className="aoo-utabs__count">({t.count})</span>}
          </button>
        ))}
      </div>
      {right && <div className="aoo-utabs__right">{right}</div>}
    </div>
  )
}
