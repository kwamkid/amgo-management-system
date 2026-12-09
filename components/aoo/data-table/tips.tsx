'use client'

// Small wrappers so the ported DataTable keeps aoocommerce's call shapes while using amgo's central HelpTooltip.
import type { ReactNode } from 'react'
import { HelpCircle } from 'lucide-react'
import type { CSSProperties } from 'react'
import { HelpTooltip } from '../help-tooltip'

/** HelpTooltip's default trigger is a dotted underline for help text — icon buttons must not get it */
const BARE: CSSProperties = { borderBottom: 'none', cursor: 'inherit', display: 'inline-flex' }

/** Short dark label on an icon button (aoocommerce `Tooltip`). */
export function Tip({ text, children }: { text: string; box?: string; children: ReactNode }) {
  return (
    <HelpTooltip content={text} variant="tooltip" delay={400} triggerStyle={BARE}>
      {children}
    </HelpTooltip>
  )
}

/** "?" after a column label with its explanation (aoocommerce `HelpHint`) — never triggers the header's sort. */
export function HelpHint({ children, align }: { children: ReactNode; leading?: boolean; align?: 'left' | 'right' }) {
  return (
    <span className="dt-hint" onClick={(e) => e.stopPropagation()}>
      <HelpTooltip content={children} align={align === 'right' ? 'end' : 'start'} delay={0} triggerStyle={BARE}>
        <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
      </HelpTooltip>
    </span>
  )
}
