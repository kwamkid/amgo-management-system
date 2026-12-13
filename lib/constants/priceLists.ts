// Sales material (owner 2 Dec 2569, menu "สื่อการขาย" 14 Dec 2569) — ONE list, shown at /materials in tabs:
// ใบราคา (price lists + catalogues) · Presentation (decks) · แผน/Forecast — a new kind = one MATERIAL_KINDS row = a new tab. Every row carries its brand logos + a line
// saying what it is. The files are static pages under public/ (built from the AGD workspace) and open to anyone with
// the link; only the index page is limited to admin + brand managers. New file in public/ → add one row here.

export type MaterialKind = 'pricelist' | 'presentation' | 'plan'

export interface PriceListLink {
  /** brands inside the file — slugs from lib/constants/brands.ts (logos + names) */
  brands: string[]
  title: string
  /** one or two sentences: what it is / what the customer sees (owner: every card has words, not just a title) */
  description: string
  /** made for one customer chain → its logo on the card (slugs from lib/constants/customers.ts) */
  customers?: string[]
  /** who it is for, e.g. "B2S · แผนกของเล่น" */
  audience: string
  /** page path under public/ */
  href: string
  /** ready-to-paste chat message (3–4 short lines, blank line between paragraphs); the card's "คัดลอกข้อความ"
   *  button copies it with the link on the last line (owner 14 Dec 2569) */
  share?: string
  /** Excel copy, if any */
  xlsx?: string
  kind: MaterialKind
}

/** Tab order + labels on /materials */
export const MATERIAL_KINDS: { kind: MaterialKind; label: string }[] = [
  { kind: 'pricelist', label: 'ใบราคา · แคตตาล็อก' },
  { kind: 'presentation', label: 'Presentation' },
  { kind: 'plan', label: 'แผน · Forecast' },
]

export const PRICE_LISTS: PriceListLink[] = [
  // ---------- ใบราคา · แคตตาล็อก ----------
  {
    brands: ['hape', 'jadore', 'flower-monaco'],
    title: 'Hape Catalogue & Price List',
    description: "ราคาสินค้า Hape · J'adore · Flower Monaco ทั้งหมดในที่เดียว มีรูป แยกหมวด กรองได้ ลูกค้าเลือกสินค้าแล้วคัดลอกรายการส่งกลับได้",
    audience: 'ทุกที่ (ห้าง · คิดส์คาเฟ่ · Play Area)',
    href: '/hape/all/pricelist.html',
    xlsx: '/hape/all/pricelist.xlsx',
    kind: 'pricelist',
  },
  {
    brands: ['hape'],
    title: 'Hape Catalogue 2027',
    description: 'แคตตาล็อก Hape 2027 แบบพลิกหน้าเหมือนเล่มจริง กดที่สินค้าเพื่อดูรูป สเปก ราคา แล้วเลือกใส่รายการได้',
    audience: 'ทุกที่ (ห้าง · คิดส์คาเฟ่ · โรงแรม)',
    href: '/hape/all/catalogue-2027.html',
    kind: 'pricelist',
  },
  {
    brands: ['jadore', 'hape'],
    title: "J'adore และ Hape Pocket Money",
    description: "ใบราคา J'adore กับของเล่นราคาเล็ก Pocket Money สำหรับวางขายในแผนกของเล่น",
    customers: ['b2s'],
    audience: 'B2S · แผนกของเล่น',
    href: '/hape/b2s/pricelist-toys.html',
    xlsx: '/hape/b2s/pricelist-toys.xlsx',
    kind: 'pricelist',
  },
  {
    brands: ['flower-monaco'],
    title: 'Flower Monaco',
    description: 'ใบราคาเครื่องเขียน Flower Monaco ที่ B2S เลือก แยกเป็นของพร้อมส่ง · ของเข้า ก.พ. · ตัวที่ยังไม่ได้เลือก',
    customers: ['b2s'],
    audience: 'B2S · แผนกเครื่องเขียน',
    href: '/hape/b2s/pricelist-stationery.html',
    xlsx: '/hape/b2s/pricelist-stationery.xlsx',
    kind: 'pricelist',
  },
  {
    brands: ['hape', 'jadore'],
    title: 'สินค้าใหม่ ตู้ Hape #5',
    description: 'ราคาสินค้าใหม่ที่มากับตู้ #5 และข้อมูลที่ยังขาด (บาร์โค้ด · ราคา) ให้ทีมเติม',
    audience: 'ทีมงาน',
    href: '/hape/team/new-items-c5/',
    xlsx: '/hape/team/new-items-c5/jadore-pricelist-c1.xlsx',
    kind: 'pricelist',
  },

  // ---------- Presentation ----------
  {
    brands: ['hape'],
    title: 'Hape Family Room',
    description: 'เสนอขายห้องพักครอบครัวธีม Hape 7 ธีมให้โรงแรม มีผลงานจริง ของเล่นในแต่ละธีม และของเล่นสำหรับ Play Area · 4 ภาษา (ไทย · EN · 中文 · 日本語)',
    audience: 'โรงแรม · รีสอร์ต',
    href: '/hape/hotel/family-room.html',
    share: 'สวัสดีครับ 🙏\n\nขอแนะนำ Hape Family Room ครับ เป็นโปรเจกต์ที่ Hape ทำร่วมกับโรงแรมทั่วโลก เปลี่ยนห้องพักให้เป็นห้องครอบครัวตามธีม มีให้เลือก 7 ธีม พร้อมของเล่น Hape ของจริงในห้อง\n\nตอนนี้เปิดให้บริการแล้วกว่า 15,000 แห่งครับ ดูตัวอย่างห้องและรายละเอียดได้ที่ลิงก์นี้เลยครับ 👇',
    kind: 'presentation',
  },
  {
    brands: ['jadore'],
    title: "J'adore FUN",
    description: "แนะนำ J'adore FUN ให้ครีเอเตอร์ จุดเด่นสินค้า รูป คลิป ผลทดสอบความปลอดภัย และการร่วมขายแบบ affiliate (ไทย · EN)",
    audience: 'Influencer · ครีเอเตอร์',
    href: '/hape/influencer/jadore.html',
    kind: 'presentation',
  },

  // ---------- แผน · Forecast ----------
  {
    brands: ['jadore', 'hape'],
    title: "Forecast ยอดขาย J'adore + Pocket Money",
    description: 'คาดการณ์ยอดขายต่อวันต่อสาขาแยกเทียร์ A · B · C พร้อมรูปสินค้าและคลิป',
    customers: ['central'],
    audience: 'Central · 20 สาขา',
    href: '/hape/central/forecast-2026-12.html',
    kind: 'plan',
  },
  {
    brands: ['jadore'],
    title: "แผนวางสินค้า J'adore ล็อตแรก",
    description: 'จำนวนที่วางในแต่ละสาขา แยกเทียร์ ให้ห้างกรอกยืนยันได้',
    customers: ['central'],
    audience: 'Central · 26 สาขา',
    href: '/p/hape/central/jadore-plan',
    xlsx: '/hape/central/jadore-plan.xlsx',
    kind: 'plan',
  },
  {
    brands: ['jadore'],
    title: "แผนวางสินค้า J'adore ล็อตแรก",
    description: 'จำนวนที่วางในแต่ละสาขา แยกเทียร์ ให้ห้างกรอกยืนยันได้',
    customers: ['b2s'],
    audience: 'B2S · 20 สาขา',
    href: '/p/hape/b2s/jadore-plan',
    xlsx: '/hape/b2s/jadore-plan.xlsx',
    kind: 'plan',
  },
]
