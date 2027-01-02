// components/layout/navConfig.tsx
//
// Single source of the app menu — the desktop Sidebar, the phone bottom bar's "+" sheet
// and the phone /menu page all read from here (owner 29 Dec 69: app-style phone nav).
// Roles per row are unchanged from the old Sidebar.

import type React from 'react'
import {
  LayoutDashboard,
  Users,
  Calendar,
  FileText,
  Settings,
  Clock,
  Truck,
  Calculator,
  Globe,
  TrendingUp,
  ListChecks,
  Ship,
  Sticker,
  ClipboardCheck,
  FlaskConical,
  Bug,
  Rocket,
  Receipt,
  Sun,
  KeyRound,
  AudioLines,
  Megaphone,
  FolderOpen,
  Brain,
  MapPin,
  CalendarDays,
  Repeat,
  UserPlus,
  History,
  Map,
  CalendarPlus,
  Wallet,
  ClipboardList,
  Radio,
  Layers,
  Server,
  FileCheck,
  GraduationCap,
  Activity,
  Gauge,
  Camera,
  CalendarRange,
  Link2,
  Banknote,
  Building2,
  MessageSquare,
  CalendarOff,
  UserCog,
  Warehouse,
  BellRing,
  Package,
  Percent,
  Barcode,
  Box,
  FolderPlus,
  Upload,
  Share2,
  Sofa,
} from 'lucide-react'
import type { UserData } from '@/hooks/useAuth'
import type { StatTone } from '@/components/shared'

export type SetKey =
  | 'approvals'
  | 'checkin'
  | 'leaves'
  | 'expenses'
  | 'delivery'
  | 'retail'
  | 'websites'
  | 'reports'
  | 'settings'
  | 'design3d'

/** แถวในเมนูหลัก — ลิงก์ตรง (href) หรือทางเข้าชุดเมนู (set) */
export interface NavEntry {
  label: string
  icon: React.ReactNode
  tone: StatTone
  href?: string
  set?: SetKey
  roles?: string[]
}

export interface NavSection {
  title?: string
  items: NavEntry[]
}

/** แถวในชุดเมนู */
export interface SetItem {
  label: string
  href: string
  icon: React.ReactNode
  roles?: string[]
}

export interface NavSet {
  title: string
  icon: React.ReactNode
  /** ด่านของทั้งชุด — แถวที่ไม่ใส่ roles ใช้ด่านนี้อย่างเดียว */
  roles?: string[]
  blocks: { title?: string; items: SetItem[] }[]
}


export const icon = (I: typeof Clock) => <I size={20} strokeWidth={2} />

/** แถวในชุดเมนูไล่สีไอคอนตามลำดับ — แถวติดกันไม่ซ้ำสี (แบบ NAV_TONE_CYCLE ของ aoo) */
export const SET_TONE_CYCLE: StatTone[] = ['accent', 'success', 'grape', 'sky', 'danger', 'plum', 'pink', 'warning']

// ⚠️ ทุก href ต้องมีหน้าอยู่จริง — Next.js prefetch ลิงก์ในเมนู ลิงก์ตายยิง 404 รัวตั้งแต่เปิดหน้า
export const navSets: Record<SetKey, NavSet> = {
  design3d: {
    // Amgo 3D (owner 2 Jan 2027): admins + position "ออกแบบภาพ 3D" create · everyone else only what is shared
    title: 'ออกแบบ 3D',
    icon: icon(Box),
    roles: ['3d'],
    blocks: [
      {
        items: [
          { label: 'โฟลเดอร์และโปรเจกต์', href: '/3d', icon: icon(FolderOpen) },
          { label: 'สร้างโปรเจกต์ใหม่', href: '/3d/new', icon: icon(FolderPlus), roles: ['3d_create'] },
          { label: 'คลังเฟอร์นิเจอร์', href: '/3d/library', icon: icon(Sofa) },
          { label: 'นำเข้าไฟล์', href: '/3d/import', icon: icon(Upload), roles: ['3d_create'] },
          { label: 'แชร์กับฉัน', href: '/3d/shared', icon: icon(Share2) },
        ],
      },
    ],
  },
  approvals: {
    // ใบอนุมัติทุกชนิดรวมชุดเดียว · พนักงานทั่วไปไม่เห็นเลย
    title: 'รออนุมัติ',
    icon: icon(ClipboardCheck),
    blocks: [
      {
        items: [
          { label: 'เช็คอินรอตรวจ', href: '/checkin/pending', icon: icon(MapPin), roles: ['hr', 'admin'] },
          { label: 'คำขอลา', href: '/leaves/management', icon: icon(CalendarDays), roles: ['hr', 'admin', 'manager'] },
          { label: 'ใบสลับวันหยุด', href: '/leaves/swap/management', icon: icon(Repeat), roles: ['hr', 'admin', 'manager'] },
          { label: 'พนักงานใหม่', href: '/employees/pending', icon: icon(UserPlus), roles: ['hr', 'admin', 'manager'] },
        ],
      },
    ],
  },
  checkin: {
    title: 'เช็คอิน/เอาท์',
    icon: icon(Clock),
    blocks: [
      {
        items: [
          { label: 'เช็คอิน/เอาท์', href: '/checkin', icon: icon(Clock) },
          { label: 'ประวัติการเช็คอิน', href: '/checkin/history', icon: icon(History) },
          { label: 'แผนที่เช็คอิน', href: '/checkin/map', icon: icon(Map), roles: ['admin'] },
        ],
      },
    ],
  },
  leaves: {
    title: 'การลา',
    icon: icon(Calendar),
    blocks: [
      {
        items: [
          { label: 'ข้อมูลการลา', href: '/leaves', icon: icon(CalendarDays) },
          { label: 'ขอลา', href: '/leaves/request', icon: icon(CalendarPlus) },
          { label: 'ประวัติการลา', href: '/leaves/history', icon: icon(History) },
          { label: 'สลับวันหยุด', href: '/leaves/swap', icon: icon(Repeat) },
        ],
      },
    ],
  },
  expenses: {
    // เรื่องเบิกทั้งหมดอยู่ชุดเดียว (เจ้าของ 3 พ.ย. 69) · 'finance' = ตำแหน่งบัญชี (role employee)
    title: 'เบิกค่าใช้จ่าย',
    icon: icon(Receipt),
    blocks: [
      {
        items: [
          { label: 'ใบเบิกของฉัน', href: '/expenses', icon: icon(Receipt) },
          { label: 'อนุมัติ / โอนจ่าย', href: '/expenses/manage', icon: icon(Wallet), roles: ['hr', 'admin', 'finance'] },
        ],
      },
    ],
  },
  retail: {
    // สต็อกที่ห้าง (owner 26 Dec 2569): views as a set instead of tab rows · one shell (app/(admin)/retail/layout.tsx)
    title: 'ห้างสรรพสินค้า',
    icon: icon(Warehouse),
    roles: ['admin', 'manager', 'srp'],
    blocks: [
      {
        items: [
          { label: 'แจ้งเตือน', href: '/retail', icon: icon(BellRing) },
          { label: 'ยอดขาย', href: '/retail/sales', icon: icon(TrendingUp) },
          { label: 'สต็อก', href: '/retail/stock', icon: icon(Package) },
          { label: 'เติมของ', href: '/retail/refill', icon: icon(Truck) },
          // GP = admin + brand managers of their own brands (the page says so when a brand is not theirs)
          { label: 'GP และส่วนลด', href: '/retail/gp', icon: icon(Percent), roles: ['admin', 'manager'] },
          { label: 'บาร์โค้ด', href: '/retail/barcodes', icon: icon(Barcode) },
        ],
      },
    ],
  },
  delivery: {
    // 'delivery' = ตำแหน่งที่ติดธง sees_delivery (Call Center)
    title: 'ส่งของ',
    icon: icon(Truck),
    roles: ['driver', 'admin', 'hr', 'delivery'],
    blocks: [
      {
        items: [
          { label: 'สรุปประจำวัน', href: '/delivery', icon: icon(ClipboardList) },
          { label: 'เช็คอินจุดส่ง', href: '/delivery/checkin', icon: icon(MapPin) },
          { label: 'แผนที่การส่งของ', href: '/delivery/map', icon: icon(Map) },
          // ตำแหน่งสดจากเครื่องประจำรถ — HR/แอดมินเท่านั้น (ข้อมูลส่วนตัว)
          { label: 'คนขับตอนนี้ (สด)', href: '/delivery/live', icon: icon(Radio), roles: ['admin', 'hr'] },
        ],
      },
    ],
  },
  websites: {
    // งานส่วนตัวของเจ้าของ — ไม่มี 'admin' โดยตั้งใจ ต้องมีชื่อใน web_owners เท่านั้น
    title: 'เว็บไซต์',
    icon: icon(Globe),
    roles: ['website'],
    blocks: [
      {
        items: [
          { label: 'รายการเว็บ', href: '/websites', icon: icon(Globe) },
          { label: 'สั่งงานทั้งฟลีต', href: '/websites/jobs', icon: icon(Layers) },
          { label: 'โฮสต์', href: '/websites/hosts', icon: icon(Server) },
          { label: 'สลิปรอตรวจ', href: '/websites/slips', icon: icon(FileCheck) },
          { label: 'รุ่น/คอร์ส', href: '/websites/courses', icon: icon(GraduationCap) },
        ],
      },
    ],
  },
  reports: {
    // ใส่เฉพาะรายงานที่มีหน้าจริง · ชุดเปิดกว้างถึงสายส่ง — สิทธิ์จริงกรองรายแถว
    title: 'รายงาน',
    icon: icon(FileText),
    blocks: [
      {
        title: 'การทำงาน',
        items: [
          { label: 'การเข้างาน', href: '/reports/checkin', icon: icon(Clock), roles: ['hr', 'admin', 'manager'] },
          { label: 'Performance การมาทำงาน', href: '/reports/performance', icon: icon(Activity), roles: ['hr', 'admin', 'manager'] },
        ],
      },
      {
        title: 'ส่งของ',
        items: [
          { label: 'การส่งของ', href: '/delivery/report', icon: icon(Truck), roles: ['hr', 'admin', 'manager', 'driver', 'delivery'] },
          { label: 'Performance การส่งของ', href: '/reports/delivery-performance', icon: icon(Gauge), roles: ['hr', 'admin', 'manager'] },
          { label: 'รูปสต็อก/หน้าร้าน', href: '/reports/stock-photos', icon: icon(Camera), roles: ['hr', 'admin', 'manager'] },
        ],
      },
    ],
  },
  settings: {
    // เดิมหัวข้อ "จัดการ" (เจ้าของ 9 ธ.ค. 69: แยกเป็นเมนูตั้งค่าแบบ aoo) — เข้าจากปุ่มเฟืองแถวล่างสุด
    title: 'ตั้งค่า',
    icon: icon(Settings),
    blocks: [
      {
        title: 'พนักงาน',
        items: [
          { label: 'รายการพนักงาน', href: '/employees', icon: icon(Users), roles: ['hr', 'admin', 'manager'] },
          { label: 'โควต้าวันลา', href: '/leaves/quota', icon: icon(CalendarRange), roles: ['hr', 'admin'] },
          { label: 'เชิญพนักงานใหม่', href: '/employees/invite-links', icon: icon(Link2), roles: ['hr', 'admin', 'manager'] },
          { label: 'สรุปเงินเดือน', href: '/payroll', icon: icon(Banknote), roles: ['hr', 'admin'] },
          // จดหมาย/ประกาศจากแม่แบบกลาง — หน้าเดียวใช้ได้ทั้ง 3 บริษัท
          { label: 'เอกสารบริษัท', href: '/documents', icon: icon(FileText), roles: ['hr', 'admin', 'manager'] },
        ],
      },
      {
        title: 'ระบบ',
        items: [
          { label: 'สถานที่ทำงาน', href: '/settings/locations', icon: icon(MapPin), roles: ['hr', 'admin'] },
          { label: 'บริษัท', href: '/settings/companies', icon: icon(Building2), roles: ['hr', 'admin'] },
          { label: 'Discord', href: '/settings/discord', icon: icon(MessageSquare), roles: ['hr', 'admin'] },
          { label: 'วันหยุด', href: '/settings/holidays', icon: icon(CalendarOff), roles: ['hr', 'admin'] },
          { label: 'ผู้ใช้ระบบ', href: '/settings/users', icon: icon(UserCog), roles: ['admin'] },
          { label: 'สถานะงานระบบ', href: '/settings/system', icon: icon(Activity), roles: ['admin'] },
        ],
      },
      {
        // รหัสบัญชีร้านค้า (5 พ.ย. 69) — เฉพาะคนที่ได้สิทธิ์อย่างน้อย 1 บัญชี
        title: 'บัญชีร้านค้า',
        items: [{ label: 'รหัสบัญชี', href: '/vault', icon: icon(KeyRound), roles: ['vault'] }],
      },
    ],
  },
}

export const navSections: NavSection[] = [
  {
    items: [
      { label: 'Dashboard', href: '/dashboard', icon: icon(LayoutDashboard), tone: 'accent' },
      // สรุปเช้าของ Jarvis (4 พ.ย. 69)
      { label: 'สรุปเช้า', href: '/brief', icon: icon(Sun), tone: 'warning', roles: ['admin'] },
      // ความจำของบอท (4 ธ.ค. 69) — สรุปรายคนรายวันที่บอทคุย
      { label: 'ความจำของบอท', href: '/bot-memory', icon: icon(Brain), tone: 'grape', roles: ['admin'] },
      // บอร์ดงาน (27 ต.ค. 69) — ทุกคนเห็นงานของทุกคน
      { label: 'งานของทีม', href: '/tasks', icon: icon(ListChecks), tone: 'success' },
      // เสียงประชุม → งาน (17 พ.ย. 69)
      { label: 'เสียงประชุม', href: '/tasks/voice', icon: icon(AudioLines), tone: 'danger', roles: ['admin'] },
      { label: 'รออนุมัติ', set: 'approvals', icon: icon(ClipboardCheck), tone: 'danger', roles: ['hr', 'admin', 'manager'] },
    ],
  },
  {
    title: 'ของฉัน',
    items: [
      { label: 'เช็คอิน/เอาท์', set: 'checkin', icon: icon(Clock), tone: 'warning' },
      { label: 'การลา', set: 'leaves', icon: icon(Calendar), tone: 'grape' },
      { label: 'เบิกค่าใช้จ่าย', set: 'expenses', icon: icon(Receipt), tone: 'success' },
    ],
  },
  {
    title: 'งาน',
    items: [{ label: 'ส่งของ', set: 'delivery', icon: icon(Truck), tone: 'sky' }],
  },
  {
    // งานแบรนด์ — เจ้าของ + brand manager (สิทธิ์รายเมนู srp / import)
    title: 'แบรนด์',
    items: [
      // 'srp' = ได้รับสิทธิ์อย่างน้อย 1 แบรนด์ (แอดมินเห็นเสมอ)
      { label: 'SRP Calculator', href: '/srp', icon: icon(Calculator), tone: 'plum', roles: ['admin', 'srp'] },
      // แผนการตลาดรายแบรนด์ (21 พ.ย. 69)
      { label: 'แผนการตลาด', href: '/marketing', icon: icon(Megaphone), tone: 'pink', roles: ['admin', 'srp'] },
      // สื่อการขาย: ใบราคา · แคตตาล็อก · Presentation · แผน รวมที่เดียว (2 ธ.ค. 69 · ขยาย 14 ธ.ค. 69)
      // สต็อก + ยอดขายที่ห้าง (Central · The Mall · B2S) ทุกแบรนด์ — ข้อมูลจาก Hermes VPS ทุกเช้า (25 ธ.ค. 69)
      { label: 'ห้างสรรพสินค้า', set: 'retail', icon: icon(Warehouse), tone: 'success', roles: ['admin', 'manager', 'srp'] },
      { label: 'สื่อการขาย', href: '/materials', icon: icon(FolderOpen), tone: 'grape', roles: ['admin', 'manager', 'srp'] },
      // แผนสั่งของนำเข้าตามตู้ — ต้องมีชื่อใน import_access
      { label: 'แพลนสั่งของ', href: '/import', icon: icon(Ship), tone: 'sky', roles: ['import'] },
    ],
  },
  {
    // แยกจากแบรนด์ (เจ้าของ 9 ธ.ค. 69) — ผู้จัดการทุกคน + แอดมิน ดู/แก้ได้ · ไม่มีราคาทุน
    title: 'สคบ.',
    items: [
      { label: 'ฉลาก สคบ.', href: '/import/labels', icon: icon(Sticker), tone: 'warning', roles: ['import', 'labels', 'admin', 'manager'] },
    ],
  },
  {
    // แยกจากแบรนด์ (เจ้าของ 9 ธ.ค. 69) · SEO/AEO เป็นอีกโปรเจกต์ (6 ต.ค. 69) ตั้งค่าเข้าจากปุ่มบนหน้า /seo
    title: 'เว็บไซต์',
    items: [
      { label: 'เว็บไซต์', set: 'websites', icon: icon(Globe), tone: 'sky' },
      { label: 'SEO / AEO', href: '/seo', icon: icon(TrendingUp), tone: 'success', roles: ['website'] },
    ],
  },
  {
    // Dev tracker (3 พ.ย. 69) — แอดมินและคนที่ถูกเพิ่มในโปรเจกต์
    title: 'Dev Management',
    items: [
      { label: 'UAT', href: '/dev/uat', icon: icon(FlaskConical), tone: 'grape', roles: ['dev'] },
      { label: 'Bug report', href: '/dev/bugs', icon: icon(Bug), tone: 'danger', roles: ['dev'] },
      { label: 'Releases', href: '/dev/releases', icon: icon(Rocket), tone: 'success', roles: ['dev'] },
    ],
  },
  {
    // Amgo 3D (2 Jan 2027) — own section, owner asked for a separate menu
    title: 'ออกแบบ',
    items: [{ label: 'ออกแบบ 3D', set: 'design3d', icon: icon(Box), tone: 'grape', roles: ['3d'] }],
  },
  {
    title: 'รายงาน',
    items: [{ label: 'รายงาน', set: 'reports', icon: icon(FileText), tone: 'plum' }],
  },
]

export const setKeys = Object.keys(navSets) as SetKey[]

/** ลิงก์ทุกตัว (เมนูหลัก + ทุกชุด) — ใช้หาว่าหน้าไหนกำลังเปิดอยู่ */
export const allHrefs = [
  ...navSections.flatMap((s) => s.items.map((it) => it.href)),
  ...setKeys.flatMap((k) => navSets[k].blocks.flatMap((b) => b.items.map((i) => i.href))),
].filter((h): h is string => !!h)

/**
 * ลิงก์ที่ตรงกับหน้าปัจจุบัน — ตัวที่ยาวที่สุดที่ pathname ขึ้นต้นด้วย
 * หน้าลูกที่ไม่มีในเมนู (/seo/settings, /employees/123) ยังไฮไลต์แถวแม่ได้
 * และ /websites ไม่ไปติดไฮไลต์ตอนอยู่ /websites/jobs
 */
export function matchHref(pathname: string) {
  return (
    allHrefs
      .filter((h) => pathname === h || pathname.startsWith(`${h}/`))
      .sort((a, b) => b.length - a.length)[0] ?? null
  )
}


/** Role keys of a user: role + extra per-menu rights, as one list (same as the old Sidebar). */
export function navRoleKeys(userData?: UserData | null): string[] {
  return [
    userData?.role || 'employee',
    ...(userData?.seesDelivery ? ['delivery'] : []),
    ...(userData?.jobFunctionCode === 'production' ? ['production'] : []),
    ...(userData?.jobFunctionCode === 'accountant' ? ['finance'] : []),
    ...(userData?.hasSrpAccess ? ['srp'] : []),
    ...(userData?.hasWebAccess ? ['website'] : []),
    ...(userData?.importAccess ? ['import'] : []),
    ...(userData?.hasLabelAccess ? ['labels'] : []),
    ...(userData?.has3dAccess ? ['3d'] : []),
    ...(userData?.canCreate3d ? ['3d_create'] : []),
    ...(userData?.hasDevAccess ? ['dev'] : []),
    ...(userData?.hasVaultAccess ? ['vault'] : []),
  ]
}

/** Menu access for one user: allowed(roles), the visible blocks of a set, whether a set shows. */
export function navAccess(userData?: UserData | null) {
  const keys = navRoleKeys(userData)
  const allowed = (roles?: string[]) => !roles || roles.some((r) => keys.includes(r))
  const visibleBlocks = (key: SetKey) => {
    const set = navSets[key]
    if (!allowed(set.roles)) return []
    return set.blocks
      .map((b) => ({ ...b, items: b.items.filter((i) => allowed(i.roles)) }))
      .filter((b) => b.items.length > 0)
  }
  const setVisible = (key: SetKey) => visibleBlocks(key).length > 0
  return { allowed, visibleBlocks, setVisible }
}

/* ------------------------------------------------------------------ *
 *  Phone navigation (brand book v2 §10, owner 29 Dec 69)
 *  bottom bar: Home · Check-in · + · Work · Menu — below 1024px only
 * ------------------------------------------------------------------ */

/** A tile in the "+" sheet or the /menu page. `count` = key into the pending counts. */
export interface ActionItem {
  label: string
  href: string
  icon: React.ReactNode
  tone: StatTone
  roles?: string[]
  count?: PendingKey
}

export type PendingKey = 'leave' | 'swap' | 'forgot' | 'expense'

/** "จะทำอะไร?" — things people start from anywhere. `?new=1` opens the page's create form (useNewAction). */
export const quickActions: ActionItem[] = [
  { label: 'ขอลา', href: '/leaves/request', icon: icon(CalendarPlus), tone: 'grape' },
  { label: 'เบิกค่าใช้จ่าย', href: '/expenses?new=1', icon: icon(Receipt), tone: 'success' },
  { label: 'สลับวันหยุด', href: '/leaves/swap?new=1', icon: icon(Repeat), tone: 'warning' },
  { label: 'สร้างงาน', href: '/tasks?new=1', icon: icon(ListChecks), tone: 'accent' },
  { label: 'เช็คอินจุดส่ง', href: '/delivery/checkin', icon: icon(MapPin), tone: 'sky', roles: ['driver', 'admin', 'hr', 'delivery'] },
]

/** Second group of the sheet — only for people who approve. Counts come from the HR inbox. */
export const approvalActions: ActionItem[] = [
  { label: 'คำขอลา', href: '/leaves/management', icon: icon(CalendarDays), tone: 'grape', roles: ['hr', 'admin', 'manager'], count: 'leave' },
  { label: 'ใบเบิก', href: '/expenses/manage', icon: icon(Wallet), tone: 'success', roles: ['hr', 'admin', 'finance'], count: 'expense' },
  { label: 'ใบสลับวันหยุด', href: '/leaves/swap/management', icon: icon(Repeat), tone: 'warning', roles: ['hr', 'admin', 'manager'], count: 'swap' },
  { label: 'เช็คอินรอตรวจ', href: '/checkin/pending', icon: icon(MapPin), tone: 'accent', roles: ['hr', 'admin'], count: 'forgot' },
  { label: 'พนักงานใหม่', href: '/employees/pending', icon: icon(UserPlus), tone: 'sky', roles: ['hr', 'admin', 'manager'] },
]

/** Work tab: drivers go to today's deliveries, everyone else to the team task board. */
export function workTab(userData?: UserData | null) {
  return userData?.role === 'driver'
    ? { label: 'ส่งของ', href: '/delivery', icon: Truck }
    : { label: 'งาน', href: '/tasks', icon: ListChecks }
}

/** /menu page groups: each sidebar section, with its sets opened into tiles; sets with
 *  several blocks (reports, settings) become their own group. */
export function menuGroups(userData?: UserData | null): { title: string; items: { label: string; href: string; icon: React.ReactNode; tone: StatTone }[] }[] {
  const { allowed, visibleBlocks, setVisible } = navAccess(userData)
  const groups: { title: string; items: { label: string; href: string; icon: React.ReactNode; tone: StatTone }[] }[] = []
  const own = (key: SetKey) => navSets[key].blocks.length > 1 || key === 'approvals'
  const ownKeys: SetKey[] = []
  for (const section of navSections) {
    const items: { label: string; href: string; icon: React.ReactNode; tone: StatTone }[] = []
    for (const entry of section.items) {
      if (!allowed(entry.roles)) continue
      if (entry.href) {
        items.push({ label: entry.label, href: entry.href, icon: entry.icon, tone: entry.tone })
        continue
      }
      const key = entry.set!
      if (!setVisible(key)) continue
      if (own(key)) {
        ownKeys.push(key)
        continue
      }
      visibleBlocks(key).forEach((b) => b.items.forEach((i) => items.push({ label: i.label, href: i.href, icon: i.icon, tone: entry.tone })))
    }
    if (items.length) groups.push({ title: section.title ?? 'หลัก', items })
  }
  for (const key of [...ownKeys, 'settings'] as SetKey[]) {
    if (!setVisible(key)) continue
    let n = 0
    groups.push({
      title: navSets[key].title,
      items: visibleBlocks(key).flatMap((b) => b.items.map((i) => ({ label: i.label, href: i.href, icon: i.icon, tone: SET_TONE_CYCLE[n++ % SET_TONE_CYCLE.length] }))),
    })
  }
  return groups
}

/** Filter action tiles by the user's rights. */
export function visibleActions(list: ActionItem[], userData?: UserData | null) {
  const { allowed } = navAccess(userData)
  return list.filter((a) => allowed(a.roles))
}

/** Role names shown under the user's name (top bar profile menu, /menu). */
export const ROLE_LABEL: Record<string, string> = {
  admin: 'ผู้ดูแลระบบ',
  hr: 'ฝ่ายบุคคล',
  manager: 'ผู้จัดการ',
  driver: 'พนักงานขับรถ',
  marketing: 'การตลาด',
  employee: 'พนักงาน',
}
