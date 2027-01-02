'use client'

import { Logo, Pill, type LogoSize, type SelectOption } from '@/components/aoo'
import { BRANDS, brandLabel, brandLogo } from '@/lib/constants/brands'

/** Brand logo (central <Logo>) — badges, menu icons, cards, page headers · no logo file = nothing.
 *  Big sizes carry the brand name as alt/title. */
export function BrandLogo({ brand, size = 'sm' }: { brand: string; size?: LogoSize }) {
  const named = size !== 'xs' && size !== 'sm'
  return <Logo src={brandLogo(brand)} size={size} alt={named ? brandLabel(brand) : ''} title={named ? brandLabel(brand) : undefined} />
}

/** ป้ายแบรนด์ = โลโก้ + ชื่อ · สีม่วงเดียวทั้งระบบ แยกจากป้ายสถานะ */
export default function BrandBadge({ brand }: { brand: string }) {
  return (
    <Pill tone="grape">
      <BrandLogo brand={brand} />
      {brandLabel(brand)}
    </Pill>
  )
}

/**
 * Options for a brand SelectMenu — company brands first (with logo), then any typed-in brands
 * from `extra`, sorted. One list for every brand picker (tasks board, voice drafts, …).
 */
export function brandSelectOptions(extra: (string | null | undefined)[] = []): SelectOption[] {
  const more = [...new Set(extra.filter((b): b is string => !!b))].filter((b) => !BRANDS.some((x) => x.slug === b)).sort()
  return [...BRANDS.map((b) => b.slug), ...more].map((b) => ({ value: b, label: brandLabel(b), icon: <BrandLogo brand={b} /> }))
}
