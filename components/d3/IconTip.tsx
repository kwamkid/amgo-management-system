'use client'

// Amgo 3D — square icon button with a tooltip (owner 2–3 Jan 2027: icons, not words; a tooltip says
// what each does). One source for the 3D stage and the plan editor; size comes from `--d3-ctl`.

import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Button, HelpTooltip } from '@/components/aoo'

export function IconTip({ icon, label, tip, onClick, on, disabled, ghost, danger, children }: {
  icon?: LucideIcon
  /** short name (aria-label) */
  label: string
  /** longer explanation in the tooltip; defaults to the label */
  tip?: ReactNode
  onClick: () => void
  on?: boolean
  disabled?: boolean
  ghost?: boolean
  danger?: boolean
  /** text instead of an icon, e.g. "ซม." */
  children?: ReactNode
}) {
  return (
    <HelpTooltip variant="tooltip" delay={250} triggerStyle={{}} content={tip ?? label}>
      <Button
        className="d3-sq"
        variant={danger ? 'danger' : ghost ? 'ghost' : 'secondary'}
        size="md"
        icon={icon}
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        aria-pressed={on}
        data-on={on}
      >
        {children}
      </Button>
    </HelpTooltip>
  )
}
