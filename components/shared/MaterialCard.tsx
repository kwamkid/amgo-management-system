'use client'

// Card for one piece of sales material (price list · catalogue · presentation · plan) — brand logos on top,
// title, who it is for, a sentence on what it is, then actions (owner 14 Dec 2569: every item shows its logos
// and words). Look lives in `.aoo-mcard*` (globals.css). Whole card opens the page; buttons stop the click.
import type { ReactNode } from 'react'
import { Card } from '@/components/aoo'
import { BrandLogo } from './BrandBadge'

export interface MaterialCardProps {
  brands: string[]
  title: string
  audience?: string
  description?: string
  onOpen?: () => void
  actions?: ReactNode
}

export default function MaterialCard({ brands, title, audience, description, onOpen, actions }: MaterialCardProps) {
  return (
    <Card hoverable={!!onOpen} onClick={onOpen}>
      <div className="aoo-mcard">
        <div className="aoo-mcard__logos">{brands.map((b) => <BrandLogo key={b} brand={b} size="lg" />)}</div>
        <div>
          <div className="aoo-mcard__title">{title}</div>
          {audience && <div className="aoo-mcard__audience">{audience}</div>}
        </div>
        {description && <p className="aoo-mcard__desc">{description}</p>}
        {actions && <div className="aoo-mcard__actions" onClick={(e) => e.stopPropagation()}>{actions}</div>}
      </div>
    </Card>
  )
}
