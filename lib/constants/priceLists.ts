// Price lists and other brand pages sent to customers (owner 2 Dec 2569) — ONE list, shown at /pricelists.
// The files are static pages under public/ (built from the AGD workspace) and open to anyone with the link;
// only this index page is limited to admin + brand managers. New file in public/ → add one row here.

export interface PriceListLink {
  /** brands inside the file — slugs from lib/constants/brands.ts (logo + name badge) */
  brands: string[]
  title: string
  /** who it is for, e.g. "B2S · แผนกของเล่น" */
  audience: string
  /** page path under public/ */
  href: string
  /** Excel copy, if any */
  xlsx?: string
  kind: 'pricelist' | 'other'
}

export const PRICE_LISTS: PriceListLink[] = [
  {
    brands: ['jadore'],
    title: "J'adore FUN — Presentation (ไทย/EN · รูป · คลิป · ผลทดสอบ)",
    audience: 'Influencer · ครีเอเตอร์',
    href: '/hape/influencer/jadore.html',
    kind: 'other',
  },
  {
    brands: ['jadore', 'hape', 'flower-monaco'],
    title: "Hape Catalogue & Price List — Hape · J'adore · Flower Monaco",
    audience: 'ทุกที่ (ห้าง · คิดส์คาเฟ่ · Play Area)',
    href: '/hape/all/pricelist.html',
    xlsx: '/hape/all/pricelist.xlsx',
    kind: 'pricelist',
  },
  {
    brands: ['hape'],
    title: 'Hape Catalogue 2027 (เล่มแคตตาล็อกออนไลน์ พลิกหน้าได้)',
    audience: 'ทุกที่ (ห้าง · คิดส์คาเฟ่ · โรงแรม)',
    href: '/hape/all/catalogue-2027.html',
    kind: 'other',
  },
  {
    brands: ['hape'],
    title: 'Hape Family Room (เสนอขายห้องพักครอบครัว 7 ธีม · ซื้อขาด)',
    audience: 'โรงแรม · รีสอร์ต',
    href: '/hape/hotel/family-room.html',
    kind: 'other',
  },
  {
    brands: ['jadore', 'hape'],
    title: "J'adore และ Hape Pocket Money",
    audience: 'B2S · แผนกของเล่น',
    href: '/hape/b2s/pricelist-toys.html',
    xlsx: '/hape/b2s/pricelist-toys.xlsx',
    kind: 'pricelist',
  },
  {
    brands: ['flower-monaco'],
    title: 'Flower Monaco',
    audience: 'B2S · แผนกเครื่องเขียน',
    href: '/hape/b2s/pricelist-stationery.html',
    xlsx: '/hape/b2s/pricelist-stationery.xlsx',
    kind: 'pricelist',
  },
  {
    brands: ['hape', 'jadore'],
    title: 'สินค้าใหม่ ตู้ Hape #5 — ราคา + ข้อมูลที่ขาด',
    audience: 'ทีมงาน',
    href: '/hape/team/new-items-c5/',
    xlsx: '/hape/team/new-items-c5/jadore-pricelist-c1.xlsx',
    kind: 'pricelist',
  },
  {
    brands: ['jadore', 'hape'],
    title: "Forecast ยอดขาย J'adore + Pocket Money",
    audience: 'Central · 20 สาขา',
    href: '/hape/central/forecast-2026-12.html',
    kind: 'other',
  },
  {
    brands: ['jadore'],
    title: "แผนวางสินค้า J'adore ล็อตแรก (แยกเทียร์ · จำนวนต่อสาขา)",
    audience: 'Central · 26 สาขา',
    href: '/p/hape/central/jadore-plan',
    xlsx: '/hape/central/jadore-plan.xlsx',
    kind: 'pricelist',
  },
  {
    brands: ['jadore'],
    title: "แผนวางสินค้า J'adore ล็อตแรก (แยกเทียร์ · จำนวนต่อสาขา)",
    audience: 'B2S · 20 สาขา',
    href: '/p/hape/b2s/jadore-plan',
    xlsx: '/hape/b2s/jadore-plan.xlsx',
    kind: 'pricelist',
  },
]
