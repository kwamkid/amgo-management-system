// Customer chains we send material to (owner 14 Dec 2569: a material made for one customer shows that customer's
// logo). Logos live in public/customers/<slug>.<ext>. New chain = one row here + its logo file.

export interface Customer {
  slug: string
  label: string
  logo: string
}

export const CUSTOMERS: Customer[] = [
  { slug: 'central', label: 'Central', logo: '/customers/central.svg' },
  { slug: 'b2s', label: 'B2S', logo: '/customers/b2s.png' },
  { slug: 'themall', label: 'The Mall Group', logo: '/customers/themall.svg' },
  { slug: 'paragon', label: 'Siam Paragon', logo: '/customers/paragon.svg' },
  { slug: 'emporium', label: 'Emporium', logo: '/customers/emporium.webp' },
  { slug: 'betrend', label: 'Be Trend', logo: '/customers/betrend.png' },
]

const BY_SLUG = new Map(CUSTOMERS.map((c) => [c.slug, c]))
export const customerOf = (slug: string) => BY_SLUG.get(slug) ?? null
