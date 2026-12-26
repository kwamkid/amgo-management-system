// Sales material (owner 2 Dec 2569, menu "สื่อการขาย" 14 Dec 2569) — ONE list, shown at /materials in tabs:
// ใบราคา (price lists + catalogues) · Presentation (decks) · แผน/Forecast — a new kind = one MATERIAL_KINDS row = a new tab. Every row carries its brand logos + a line
// saying what it is. The files are static pages under public/ (built from the AGD workspace) and open to anyone with
// the link; only the index page is limited to admin + brand managers. New file in public/ → add one row here.

export type MaterialKind = 'pricelist' | 'presentation' | 'plan'
export type MessageLang = 'th' | 'en' | 'zh' | 'ja'
export const MESSAGE_LANGS: { value: MessageLang; label: string }[] = [
  { value: 'th', label: 'ไทย' },
  { value: 'en', label: 'English' },
  { value: 'zh', label: '中文' },
  { value: 'ja', label: '日本語' },
]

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
  /** ready-to-send texts (owner 14 Dec 2569): `chat` = 3–4 short Thai lines, blank line between paragraphs, copied
   *  with the link on the last line · `email` = subject + body per language, picked in a dialog. Write `{link}` in an
   *  email body where the link goes; for decks with `langLink` it gets `?lang=<xx>` so the page opens in that language. */
  messages?: { chat?: string; email?: Partial<Record<MessageLang, { subject: string; body: string }>> }
  /** the page understands ?lang=th|en|zh|ja (deck engine) */
  langLink?: boolean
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
    messages: {
      chat: "สวัสดีครับ 🙏\n\nส่งใบราคาสินค้า Hape · J'adore · Flower Monaco ให้ครับ รวมไว้ในหน้าเดียว มีรูปทุกตัว แยกหมวด และกรองได้ รวมถึงชุด Play Area สำหรับคิดส์คาเฟ่\n\nเลือกสินค้าที่สนใจในหน้านั้นแล้วกดคัดลอกรายการส่งกลับมาได้เลยครับ 👇",
      email: {
        th: {
          subject: "ใบราคาสินค้า Hape · J'adore · Flower Monaco",
          body: "เรียน คุณ…\n\nส่งใบราคาสินค้า Hape · J'adore · Flower Monaco ทั้งหมดมาให้ครับ รวมไว้ในหน้าเดียว มีรูปสินค้าทุกตัว แยกหมวด และกรองตามหมวดได้ รวมถึงชุด Play Area สำหรับคิดส์คาเฟ่และโซนเด็ก\n\nดูใบราคาได้ที่ลิงก์นี้ครับ\n{link}\n\nเลือกสินค้าที่สนใจในหน้านั้นแล้วกดคัดลอกรายการส่งกลับมาได้เลย เราจะทำใบเสนอราคาให้ครับ\n\nขอบคุณครับ\n…\nAG Dragon (ผู้นำเข้าและจัดจำหน่าย Hape ในประเทศไทย)",
        },
        en: {
          subject: "Price list: Hape · J'adore · Flower Monaco",
          body: "Dear …,\n\nPlease find our full price list for Hape, J'adore and Flower Monaco. Everything is on one page with a photo of every item, sorted by category with filters, including our Play Area range for kids' cafés and play zones.\n\nYou can view it here:\n{link}\n\nJust pick the items you are interested in, copy the list from the page and send it back to us, and we will prepare a quotation.\n\nBest regards,\n…\nAG Dragon (Hape importer and distributor, Thailand)",
        },
      },
    },
    xlsx: '/hape/all/pricelist.xlsx',
    kind: 'pricelist',
  },
  {
    brands: ['hape'],
    title: 'Hape Catalogue 2027',
    description: 'แคตตาล็อก Hape 2027 แบบพลิกหน้าเหมือนเล่มจริง กดที่สินค้าเพื่อดูรูป สเปก ราคา แล้วเลือกใส่รายการได้',
    audience: 'ทุกที่ (ห้าง · คิดส์คาเฟ่ · โรงแรม)',
    href: '/hape/all/catalogue-2027.html',
    messages: {
      chat: 'สวัสดีครับ 🙏\n\nส่งแคตตาล็อก Hape 2027 ให้ครับ เปิดดูแบบพลิกหน้าเหมือนเล่มจริง กดที่สินค้าเพื่อดูรูป สเปก และราคาได้เลย\n\nถูกใจตัวไหนเลือกใส่รายการแล้วส่งกลับมาได้เลยครับ 👇',
      email: {
        th: {
          subject: 'แคตตาล็อก Hape 2027',
          body: 'เรียน คุณ…\n\nส่งแคตตาล็อก Hape 2027 มาให้ครับ เปิดดูแบบพลิกหน้าเหมือนเล่มจริง กดที่สินค้าเพื่อดูรูป สเปก และราคาได้ทันที\n\nดูแคตตาล็อกได้ที่ลิงก์นี้ครับ\n{link}\n\nถูกใจสินค้าตัวไหน เลือกใส่รายการในหน้านั้นแล้วส่งกลับมาได้เลย เราจะทำใบเสนอราคาให้ครับ\n\nขอบคุณครับ\n…\nAG Dragon (ผู้นำเข้าและจัดจำหน่าย Hape ในประเทศไทย)',
        },
        en: {
          subject: 'Hape Catalogue 2027',
          body: 'Dear …,\n\nPlease find the Hape Catalogue 2027. It opens like a real book you can flip through, and you can tap any product to see its photos, specs and price.\n\nYou can view it here:\n{link}\n\nAdd the items you like to the list on the page and send it back to us, and we will prepare a quotation.\n\nBest regards,\n…\nAG Dragon (Hape importer and distributor, Thailand)',
        },
      },
    },
    kind: 'pricelist',
  },
  {
    brands: ['jadore', 'hape'],
    title: "J'adore และ Hape Pocket Money",
    description: "ใบราคา J'adore กับของเล่นราคาเล็ก Pocket Money สำหรับวางขายในแผนกของเล่น",
    customers: ['b2s'],
    audience: 'B2S · แผนกของเล่น',
    href: '/hape/b2s/pricelist-toys.html',
    messages: {
      chat: "สวัสดีครับ 🙏\n\nส่งใบราคา J'adore และของเล่นราคาเล็ก Hape Pocket Money สำหรับแผนกของเล่นให้ครับ มีรูปสินค้าทุกตัว\n\nดูรายละเอียดได้ที่ลิงก์นี้ และมีไฟล์ Excel ให้ด้วยครับ 👇",
      email: {
        th: {
          subject: "ใบราคา J'adore และ Hape Pocket Money สำหรับแผนกของเล่น",
          body: "เรียน คุณ…\n\nส่งใบราคา J'adore และของเล่นราคาเล็ก Hape Pocket Money สำหรับวางขายในแผนกของเล่นมาให้ครับ มีรูปสินค้าทุกตัว\n\nดูใบราคาได้ที่ลิงก์นี้ครับ (ในหน้ามีปุ่มดาวน์โหลด Excel)\n{link}\n\nหากต้องการปรับรายการหรือสอบถามเพิ่มเติม ตอบกลับอีเมลนี้ได้เลยครับ\n\nขอบคุณครับ\n…\nAG Dragon (ผู้นำเข้าและจัดจำหน่าย Hape ในประเทศไทย)",
        },
      },
    },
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
    messages: {
      chat: 'สวัสดีครับ 🙏\n\nส่งใบราคาเครื่องเขียน Flower Monaco ที่เลือกไว้ให้ครับ แยกเป็นของพร้อมส่ง · ของที่จะเข้า ก.พ. · และตัวที่ยังไม่ได้เลือก\n\nดูรายละเอียดได้ที่ลิงก์นี้ครับ 👇',
      email: {
        th: {
          subject: 'ใบราคาเครื่องเขียน Flower Monaco',
          body: 'เรียน คุณ…\n\nส่งใบราคาเครื่องเขียน Flower Monaco ที่เลือกไว้มาให้ครับ ในหน้าแยกเป็น 3 ส่วน คือของพร้อมส่ง · ของที่จะเข้าเดือน ก.พ. · และตัวที่ยังไม่ได้เลือก เผื่อพิจารณาเพิ่มครับ\n\nดูใบราคาได้ที่ลิงก์นี้ครับ (ในหน้ามีปุ่มดาวน์โหลด Excel)\n{link}\n\nหากต้องการปรับรายการหรือสอบถามเพิ่มเติม ตอบกลับอีเมลนี้ได้เลยครับ\n\nขอบคุณครับ\n…\nAG Dragon',
        },
      },
    },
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
    langLink: true,
    messages: {
      chat: 'สวัสดีครับ 🙏\n\nขอแนะนำ Hape Family Room ครับ เป็นโปรเจกต์ที่ Hape ทำร่วมกับโรงแรมทั่วโลก เปลี่ยนห้องพักให้เป็นห้องครอบครัวตามธีม มีให้เลือก 7 ธีม พร้อมของเล่น Hape ของจริงในห้อง\n\nตอนนี้เปิดให้บริการแล้วกว่า 15,000 แห่งครับ ดูตัวอย่างห้องและรายละเอียดได้ที่ลิงก์นี้เลยครับ 👇',
      email: {
        th: {
          subject: 'แนะนำ Hape Family Room ห้องพักครอบครัวธีมของเล่นสำหรับโรงแรม',
          body: 'เรียน คุณ…\n\nขอแนะนำ Hape Family Room ครับ เป็นโปรเจกต์ที่ Hape ทำร่วมกับโรงแรมทั่วโลก เปลี่ยนห้องพักให้เป็นห้องครอบครัวตามธีม มีให้เลือก 7 ธีม พร้อมของเล่น Hape ของจริง ชุดผ้า และของตกแต่งครบทั้งห้อง ตอนนี้เปิดให้บริการแล้วกว่า 15,000 แห่ง\n\nโรงแรมที่เปิดห้องแบบนี้มียอดจองห้องครอบครัวโตขึ้นชัดเจน และเราจัดโซนเล่นในล็อบบี้หรือ Kids Club ให้ได้ด้วย\n\nดูตัวอย่างห้องและรายละเอียดได้ที่ลิงก์นี้ครับ\n{link}\n\nหากสนใจ ยินดีนัดคุยและทำใบเสนอราคาตามจำนวนห้องครับ\n\nขอแสดงความนับถือ\n…\nAG Dragon (ผู้จัดจำหน่าย Hape ในประเทศไทย)',
        },
        en: {
          subject: 'Hape Family Room: themed family rooms for your hotel',
          body: 'Dear …,\n\nI would like to introduce Hape Family Room, a programme Hape runs with hotels around the world. We turn a guest room into a themed family room, with 7 themes to choose from and real Hape toys, linen and décor throughout. It is already open in more than 15,000 locations.\n\nHotels that offer these rooms see a clear rise in family-room bookings, and we can also set up a play area in your lobby or Kids Club.\n\nYou can see the rooms and all the details here:\n{link}\n\nIf this is of interest, I would be happy to arrange a call and prepare a quotation for your number of rooms.\n\nBest regards,\n…\nAG Dragon (Hape distributor, Thailand)',
        },
        zh: {
          subject: 'Hape 亲子主题客房：为酒店打造的家庭房',
          body: '尊敬的…：\n\n您好！向您介绍 Hape Family Room 亲子主题客房。这是 Hape 与全球酒店合作的项目，把客房打造成主题家庭房，共有 7 个主题可选，房内配有真正的 Hape 玩具、布草和装饰。目前已在超过 15,000 处开设。\n\n开设这类客房的酒店，家庭房预订明显增长；我们也可以为大堂或儿童俱乐部打造游乐区。\n\n客房实景和详细介绍请看：\n{link}\n\n如您有兴趣，我们很乐意安排沟通，并按房间数量为您报价。\n\n此致\n敬礼\n…\nAG Dragon（Hape 泰国经销商）',
        },
        ja: {
          subject: 'Hape Family Room：ホテル向けテーマ型ファミリールーム',
          body: '…様\n\nいつもお世話になっております。Hape Family Room のご案内です。Hape が世界中のホテルと取り組んでいるプロジェクトで、客室を 7 つのテーマから選べるファミリールームに仕上げ、本物の Hape のおもちゃ・リネン・装飾をお部屋いっぱいにご用意します。現在 15,000 か所以上で導入されています。\n\n導入したホテルではファミリールームの予約が大きく伸びており、ロビーやキッズクラブのプレイエリアづくりもお手伝いできます。\n\nお部屋の様子と詳細はこちらからご覧いただけます。\n{link}\n\nご興味がございましたら、お打ち合わせと客室数に合わせたお見積りをご用意いたします。\n\nよろしくお願いいたします。\n…\nAG Dragon（タイ Hape 正規販売代理店）',
        },
      },
    },
    kind: 'presentation',
  },
  {
    brands: ['jadore'],
    title: "J'adore FUN",
    description: "แนะนำ J'adore FUN ให้ครีเอเตอร์ จุดเด่นสินค้า รูป คลิป ผลทดสอบความปลอดภัย และการร่วมขายแบบ affiliate (ไทย · EN)",
    audience: 'Influencer · ครีเอเตอร์',
    href: '/hape/influencer/jadore.html',
    langLink: true,
    messages: {
      chat: "สวัสดีครับ 🙌\n\nขอแนะนำ J'adore FUN สกุชชี่ของแท้จาก Hape ครับ มี 7 รุ่น บีบนิ่มติดมือ มีทั้งเรืองแสง กากเพชร เจลใส ถ่ายคลิป ASMR สวยทุกตัว และผ่านการทดสอบความปลอดภัยจาก Bureau Veritas และ SGS ทุกรุ่น\n\nเรากำลังชวนครีเอเตอร์มาร่วมรีวิวและรับค่าคอมผ่าน Shopee Affiliate ครับ ดูสินค้า ไอเดียคอนเทนต์ และวิธีร่วมได้ที่ลิงก์นี้เลยครับ 👇",
      email: {
        th: {
          subject: "ชวนร่วมรีวิว J'adore FUN สกุชชี่ของแท้จาก Hape",
          body: "สวัสดีครับ คุณ…\n\nขอแนะนำ J'adore FUN คอลเลกชันสกุชชี่ใหม่จาก J'adore แบรนด์ดีไซเนอร์ในเครือ Hape ครับ มีทั้งหมด 7 รุ่น ทำจาก TPR นิ่ม บีบแล้วคืนรูป มีทั้งรุ่นเรืองแสง กากเพชร และเจลใส ถ่ายคลิป ASMR ได้สวยทุกตัว ทุกรุ่นผ่านการทดสอบความปลอดภัยจาก Bureau Veritas และ SGS\n\nเราอยากชวนคุณมาร่วมรีวิว และรับค่าคอมมิชชันจากทุกออเดอร์ที่ขายผ่านลิงก์ Shopee Affiliate ของคุณครับ\n\nดูสินค้า ผลทดสอบ ไอเดียคอนเทนต์ และวิธีร่วมได้ที่ลิงก์นี้ครับ\n{link}\n\nหากสนใจ ตอบกลับอีเมลนี้ได้เลย เราจะส่งสินค้าตัวอย่างและรายละเอียดเพิ่มเติมให้ครับ\n\nขอบคุณครับ\n…\nAG Dragon (ผู้นำเข้าและจัดจำหน่าย J'adore ในประเทศไทย)",
        },
        en: {
          subject: "Invitation to review J'adore FUN: genuine squishies by Hape",
          body: "Hi …,\n\nI would like to introduce J'adore FUN, the new squishy collection from J'adore, a designer brand of the Hape group. There are 7 designs in soft TPR that bounce back after every squeeze, including glow-in-the-dark, glitter and clear gel styles, and every one films beautifully for ASMR. All designs have passed safety tests by Bureau Veritas and SGS.\n\nWe would love you to review them and earn commission on every order sold through your Shopee Affiliate link.\n\nYou can see the products, test results, content ideas and how to join here:\n{link}\n\nIf you are interested, just reply to this email and we will send samples and more details.\n\nBest regards,\n…\nAG Dragon (J'adore importer and distributor, Thailand)",
        },
      },
    },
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
    messages: {
      chat: "สวัสดีครับ 🙏\n\nส่งประมาณการยอดขาย J'adore และ Hape Pocket Money สำหรับ Central 20 สาขาให้ครับ แยกเป็นยอดต่อวันต่อสาขาตามเทียร์ A · B · C พร้อมรูปสินค้าและคลิป\n\nดูรายละเอียดได้ที่ลิงก์นี้เลยครับ 👇",
      email: {
        th: {
          subject: "ประมาณการยอดขาย J'adore + Hape Pocket Money (Central 20 สาขา)",
          body: "เรียน คุณ…\n\nส่งประมาณการยอดขาย J'adore และ Hape Pocket Money สำหรับ Central 20 สาขามาให้ครับ ในหน้าแยกเป็นยอดต่อวันต่อสาขาตามเทียร์ A · B · C พร้อมรูปสินค้าและคลิปของแต่ละตัว\n\nดูรายละเอียดได้ที่ลิงก์นี้ครับ\n{link}\n\nหากมีข้อสงสัยหรืออยากปรับตัวเลขสาขาไหน ตอบกลับอีเมลนี้ได้เลยครับ\n\nขอบคุณครับ\n…\nAG Dragon (ผู้นำเข้าและจัดจำหน่าย Hape ในประเทศไทย)",
        },
      },
    },
    kind: 'plan',
  },
  {
    brands: ['jadore'],
    title: "แผนเติมของ J'adore (ภายใน)",
    description: 'ยอดขาย ของที่ส่งไปแล้ว ของที่คาดว่าเหลือ และจำนวนที่ควรเติมรายสาขา เฉพาะสาขาเร่งด่วน พร้อมใบจัดของ',
    customers: ['central'],
    audience: 'ทีมภายใน · ไม่ส่งให้ห้าง',
    href: '/hape/central/jadore-refill.html',
    xlsx: '/hape/central/jadore-refill.xlsx',
    kind: 'plan',
  },
  {
    brands: ['jadore'],
    title: "แผนวางสินค้า J'adore ล็อตแรก",
    description: 'จำนวนที่วางในแต่ละสาขา แยกเทียร์ พร้อมไฟล์ Excel ให้ห้างลงทะเบียนสินค้าครบทุกรายการ',
    customers: ['central'],
    audience: 'Central · 26 สาขา',
    href: '/p/hape/central/jadore-plan',
    messages: {
      chat: "สวัสดีครับ 🙏\n\nส่งแผนวางสินค้า J'adore ล็อตแรกของ Central ให้ครับ มีจำนวนที่วางในแต่ละสาขา แยกตามเทียร์ ครบ 26 สาขา\n\nทุกสาขาใช้รายการชุดเดียวกัน 30 รายการ รบกวนลงทะเบียนสินค้าให้ครบทุกรายการด้วยนะครับ มีไฟล์ Excel สำหรับลงทะเบียนในหน้านี้เลยครับ 👇",
      email: {
        th: {
          subject: "แผนวางสินค้า J'adore ล็อตแรก (Central 26 สาขา)",
          body: "เรียน คุณ…\n\nส่งแผนวางสินค้า J'adore ล็อตแรกของ Central มาให้ครับ ในหน้ามีจำนวนสินค้าที่วางในแต่ละสาขา แยกตามเทียร์ ครบ 26 สาขา ทุกสาขาใช้รายการสินค้าชุดเดียวกัน 30 รายการ\n\nดูแผนได้ที่ลิงก์นี้ครับ\n{link}\n\nรบกวนลงทะเบียนสินค้าให้ครบทั้ง 30 รายการ แม้บางสาขาจะได้รับเพียง 1 ชิ้นหรือยังไม่ได้รับในล็อตแรก ในหน้ามีไฟล์ Excel รายการลงทะเบียนสินค้าและ Price List ให้ดาวน์โหลดครับ หากต้องการปรับจำนวนสาขาไหน แจ้งกลับมาได้เลยครับ\n\nขอบคุณครับ\n…\nAG Dragon (ผู้นำเข้าและจัดจำหน่าย Hape ในประเทศไทย)",
        },
      },
    },
    xlsx: '/hape/central/jadore-plan.xlsx',
    kind: 'plan',
  },
  {
    brands: ['jadore'],
    title: "แผนวางสินค้า J'adore ล็อตแรก",
    description: '25 สาขาในห้างที่ขายดี ส่งประมาณ 10 ม.ค. สาขาละ 2 กล่อง PDQ (4 สาขาขายดีได้มากกว่า) จัดรุ่นตามยอดขายจริงที่ Central พร้อมไฟล์ Excel ให้ห้างลงทะเบียนสินค้าครบทุกรายการ',
    customers: ['b2s'],
    audience: 'B2S · 25 สาขา',
    href: '/p/hape/b2s/jadore-plan',
    messages: {
      chat: "สวัสดีครับ 🙏\n\nส่งแผนวางสินค้า J'adore ล็อตแรกของ B2S ให้ครับ วาง 25 สาขาในห้าง Central / CPN ที่ขายดี ส่งประมาณวันที่ 10 ม.ค. สาขาละ 2 กล่อง PDQ และ 4 สาขาขายดีได้มากกว่านั้น จัดรุ่นตามยอดขายจริงที่ Central\n\nทุกสาขาใช้รายการชุดเดียวกัน 30 รายการ รบกวนลงทะเบียนสินค้าให้ครบทุกรายการด้วยนะครับ มีไฟล์ Excel สำหรับลงทะเบียนในหน้านี้เลยครับ 👇",
      email: {
        th: {
          subject: "แผนวางสินค้า J'adore ล็อตแรก (B2S 25 สาขา)",
          body: "เรียน คุณ…\n\nส่งแผนวางสินค้า J'adore ล็อตแรกของ B2S มาให้ครับ วาง 25 สาขาที่อยู่ในห้าง Central / CPN ที่ J'adore ขายดี ส่งล็อตแรกประมาณวันที่ 10 ม.ค. สาขามาตรฐานได้ 2 กล่อง PDQ (46 ชิ้น) และ 4 สาขาที่ขายดีมากได้ของสำรองเพิ่ม รวม 1,359 ชิ้น จำนวนแต่ละรุ่นจัดตามยอดขายจริงของ J'adore ที่ Central เดือนแรกเราจะเติมของสัปดาห์ละ 2 ครั้ง หลังจากนั้นสัปดาห์ละครั้ง ทุกสาขาใช้รายการสินค้าชุดเดียวกัน 30 รายการ\n\nดูแผนได้ที่ลิงก์นี้ครับ\n{link}\n\nรบกวนลงทะเบียนสินค้าให้ครบทั้ง 30 รายการ รวมถึงรุ่นที่ของหมดและจะส่งตามมาภายหลัง ในหน้ามีไฟล์ Excel รายการลงทะเบียนสินค้าและ Price List ให้ดาวน์โหลดครับ หากต้องการปรับจำนวนสาขาไหน แจ้งกลับมาได้เลยครับ\n\nขอบคุณครับ\n…\nAG Dragon (ผู้นำเข้าและจัดจำหน่าย Hape ในประเทศไทย)",
        },
      },
    },
    xlsx: '/hape/b2s/jadore-plan.xlsx',
    kind: 'plan',
  },
]
