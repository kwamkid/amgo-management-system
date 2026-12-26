// Retail chains we feed stock/sales from (owner 25 Dec 2569) — one row per chain, one map of the
// chain's own brand codes → our brand slug (lib/constants/brands.ts). New chain = one row here +
// its exporter on the Hermes VPS (/root/central_connect.py has a BRANDS/CHAIN registry too).
// srpName = srp_brands.name (lower-cased) → brand managers see only their brands (srp_brand_access).

import articles from './retailArticles.json'

export type RetailChain = 'central' | 'themall' | 'b2s'

export interface RetailChainInfo {
  key: RetailChain
  label: string
  logo: string
  live: boolean
  /** chain brand code → our brand slug */
  brandCodes: Record<string, string>
  /** some chain reports carry a brand name/id instead of the code ("HAPE   HA", "TOMMEETI") — prefix → slug */
  brandNames?: Record<string, string>
  /** product = real barcode per item (Central) · group = one barcode per brand × price step (The Mall) */
  barcodes?: 'product' | 'group'
}

export const RETAIL_CHAINS: RetailChainInfo[] = [
  {
    key: 'central',
    label: 'Central',
    logo: '/customers/central.svg',
    live: true,
    barcodes: 'product',
    brandCodes: {
      '17035': 'tommeetippee',
      '20242': 'gb',
      '21541': 'hape',
      '26123': 'stokke',
      '26598': 'stokke',
      '26789': 'stokke',
      '26790': 'stokke',
      '28405': 'jadore',
      '90569': 'taftoys',
    },
    brandNames: { HAPE: 'hape', TOMMEE: 'tommeetippee', GOODBA: 'gb', GB: 'gb', STOKKE: 'stokke', JADORE: 'jadore', TAF: 'taftoys' },
  },
  {
    // The Mall (M-SIS, local exporter ~/.local/retail-feed — email OTP): reports carry the brand name
    // ("TOMMEE TIPPEE", "taf toys™", "GOOD BABY", "HAPE", "STOKKE®"); "SKU" = The Mall GP article group
    key: 'themall',
    label: 'The Mall',
    logo: '/customers/themall.svg',
    live: true,
    barcodes: 'group',
    brandCodes: {},
    brandNames: { TOMMEE: 'tommeetippee', TAF: 'taftoys', GOODBABY: 'gb', HAPE: 'hape', STOKKE: 'stokke', JADORE: 'jadore' },
  },
  { key: 'b2s', label: 'B2S', logo: '/customers/b2s.png', live: false, brandCodes: {} },
]

/** our brand slug → srp_brands.name lower-cased (brand-manager access) */
export const RETAIL_SRP_NAME: Record<string, string> = {
  gb: 'gb',
  hape: 'hape',
  jadore: "j'adore",
  stokke: 'stokke',
  taftoys: 'taf toys',
  tommeetippee: 'tommee tippee',
}

export const retailChain = (key: string) => RETAIL_CHAINS.find((c) => c.key === key)
export const isRetailChain = (key: string): key is RetailChain => RETAIL_CHAINS.some((c) => c.key === key)

/** chain articles known up front (The Mall group barcodes: one per brand × price step) — lib/constants/retailArticles.json */
export const RETAIL_ARTICLES = articles.articles as { chain: RetailChain; sku: string; barcode: string; brand: string; name: string; since: string }[]

/** "21541-HAPE" / "21541" / "HAPE   HA" → our slug, or null · a known article (sku) wins over the brand name */
export function retailBrandFromCode(chain: RetailChain, code: string, sku?: string): string | null {
  const c = retailChain(chain)
  if (!c) return null
  const art = sku ? RETAIL_ARTICLES.find((a) => a.chain === chain && a.sku === sku.trim()) : undefined
  if (art) return art.brand
  const m = /^\s*(\d+)/.exec(code)
  if (m) return c.brandCodes[m[1]] ?? null
  const key = code.toUpperCase().replace(/[^A-Z]/g, '')
  const hit = Object.entries(c.brandNames ?? {}).sort((a, b) => b[0].length - a[0].length).find(([k]) => key.startsWith(k))
  return hit?.[1] ?? null
}

/** Our own PCs (sales staff in store) and the brands each one covers — estimated profit takes this cost out
 *  (owner 26 Dec 2569). Split inside a group by each brand's billed list-price sales of the same billing period.
 *  Brands without our PC (Hape · Taf Toys · J'adore) are charged Central's 7% PC fee at some stores instead —
 *  that is already in the billing as special GP, so nothing is added for them here. */
export const RETAIL_PC: { chain: RetailChain; monthly: number; brands: string[]; since: string }[] = [
  { chain: 'central', monthly: 15000, brands: ['gb', 'stokke', 'tommeetippee'], since: '2026-01-01' },
]
