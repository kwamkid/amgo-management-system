'use client'

// Card for one piece of sales material (price list · catalogue · presentation · plan) — brand logos on top,
// title, who it is for, a sentence on what it is, then actions (owner 14 Dec 2569: every item shows its logos
// and words; made for one customer chain → that chain's logo too). Look lives in `.aoo-mcard*` (globals.css). Whole card opens the page; buttons stop the click.
import type { ReactNode } from 'react'
import { Card } from '@/components/aoo'
import { customerOf } from '@/lib/constants/customers'
import { BrandLogo } from './BrandBadge'

export interface MaterialCardProps {
  brands: string[]
  /** customer chains it was made for — their logos sit after the brand logos */
  customers?: string[]
  title: string
  audience?: string
  description?: string
  onOpen?: () => void
  actions?: ReactNode
}

export default function MaterialCard({ brands, customers = [], title, audience, description, onOpen, actions }: MaterialCardProps) {
  return (
    <Card hoverable={!!onOpen} onClick={onOpen}>
      <div className="aoo-mcard">
        <div className="aoo-mcard__logos">
          {brands.map((b) => <BrandLogo key={b} brand={b} size="lg" />)}
          {customers.length > 0 && <span className="aoo-mcard__sep" aria-hidden />}
          {customers.map((c) => {
            const cu = customerOf(c)
            // eslint-disable-next-line @next/next/no-img-element -- small logo files in public/customers
            return cu ? <img key={c} src={cu.logo} alt={cu.label} title={cu.label} className="aoo-cust-logo" /> : null
          })}
        </div>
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
