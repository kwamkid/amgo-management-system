// components/layout/Sidebar.tsx
//
// เมนูข้าง — แบบเดียวกับ aoocommerce (เจ้าของสั่ง 9 ธ.ค. 69)
//   · แถว = ไอคอนสีล้วน (ไม่มีชิป) + ชื่อสีเทา · หน้าที่เปิดอยู่ = พื้นสีหลัก ตัวหนังสือขาว
//   · เมนูที่มีหลายหน้า = "ชุดเมนู" (มีลูกศร ›) กดแล้วแถบข้างสลับเป็นเมนูของชุดนั้นทั้งแผง
//     แถวบนสุดเป็นปุ่มกลับ + ชื่อชุด · เข้าหน้าของชุดไหน แถบข้างสลับไปชุดนั้นเอง
//   · ตั้งค่า (เดิมหัวข้อ "จัดการ": พนักงาน · ตั้งค่าระบบ · รหัสบัญชี) = ปุ่มเฟืองแถวล่างสุด → ชุดเมนูตั้งค่า
//   · เว็บไซต์ / ฉลาก สคบ. แยกหัวข้อของตัวเอง ไม่อยู่ใต้ "แบรนด์" แล้ว
//   · ย่อเป็นแถบไอคอน 68px ได้ (เดสก์ท็อป · จำใน localStorage) — ชี้ไอคอนแล้วชื่อลอยออกมา (.aoo-nav-tip)
//   · สไตล์ทั้งหมดอยู่ที่ .aoo-nav-* / .aoo-sidebar* ใน globals.css · ไม่มีเงา
//
// ⚠️ สิทธิ์ (roles) ของทุกหน้าคงเดิม — ชุดเมนูมี roles ของชุด (ด่านแรก) แล้วแต่ละแถวกรองด้วย roles ของตัวเอง
//    ชุดที่ไม่เหลือแถวให้เห็นสักแถว = ไม่โชว์ทางเข้าเลย

'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState, useEffect, useMemo } from 'react'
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
  PanelLeftClose,
  PanelLeftOpen,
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
  ArrowLeft,
  ChevronRight,
  Warehouse,
  BellRing,
  Package,
  Percent,
  Barcode,
} from 'lucide-react'
import { UserData } from '@/hooks/useAuth'
import type { StatTone } from '@/components/shared'
import { useSidebarCollapsed } from '@/lib/use-sidebar-collapsed'

type SetKey =
  | 'approvals'
  | 'checkin'
  | 'leaves'
  | 'expenses'
  | 'delivery'
  | 'retail'
  | 'websites'
  | 'reports'
  | 'settings'

/** แถวในเมนูหลัก — ลิงก์ตรง (href) หรือทางเข้าชุดเมนู (set) */
interface NavEntry {
  label: string
  icon: React.ReactNode
  tone: StatTone
  href?: string
  set?: SetKey
  roles?: string[]
}

interface NavSection {
  title?: string
  items: NavEntry[]
}

/** แถวในชุดเมนู */
interface SetItem {
  label: string
  href: string
  icon: React.ReactNode
  roles?: string[]
}

interface NavSet {
  title: string
  icon: React.ReactNode
  /** ด่านของทั้งชุด — แถวที่ไม่ใส่ roles ใช้ด่านนี้อย่างเดียว */
  roles?: string[]
  blocks: { title?: string; items: SetItem[] }[]
}

interface SidebarProps {
  userData?: UserData | null
  onNavigate?: () => void
  /** ย่อเป็นแถบไอคอนได้ — ตัวบนเดสก์ท็อปเท่านั้น (ลิ้นชักมือถือเต็มความกว้างเสมอ) */
  collapsible?: boolean
}

const icon = (I: typeof Clock) => <I size={20} strokeWidth={2} />

/** แถวในชุดเมนูไล่สีไอคอนตามลำดับ — แถวติดกันไม่ซ้ำสี (แบบ NAV_TONE_CYCLE ของ aoo) */
const SET_TONE_CYCLE: StatTone[] = ['accent', 'success', 'grape', 'sky', 'danger', 'plum', 'pink', 'warning']

// ⚠️ ทุก href ต้องมีหน้าอยู่จริง — Next.js prefetch ลิงก์ในเมนู ลิงก์ตายยิง 404 รัวตั้งแต่เปิดหน้า
const navSets: Record<SetKey, NavSet> = {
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

const navSections: NavSection[] = [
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
    title: 'รายงาน',
    items: [{ label: 'รายงาน', set: 'reports', icon: icon(FileText), tone: 'plum' }],
  },
]

const setKeys = Object.keys(navSets) as SetKey[]

/** ลิงก์ทุกตัว (เมนูหลัก + ทุกชุด) — ใช้หาว่าหน้าไหนกำลังเปิดอยู่ */
const allHrefs = [
  ...navSections.flatMap((s) => s.items.map((it) => it.href)),
  ...setKeys.flatMap((k) => navSets[k].blocks.flatMap((b) => b.items.map((i) => i.href))),
].filter((h): h is string => !!h)

/**
 * ลิงก์ที่ตรงกับหน้าปัจจุบัน — ตัวที่ยาวที่สุดที่ pathname ขึ้นต้นด้วย
 * หน้าลูกที่ไม่มีในเมนู (/seo/settings, /employees/123) ยังไฮไลต์แถวแม่ได้
 * และ /websites ไม่ไปติดไฮไลต์ตอนอยู่ /websites/jobs
 */
function matchHref(pathname: string) {
  return (
    allHrefs
      .filter((h) => pathname === h || pathname.startsWith(`${h}/`))
      .sort((a, b) => b.length - a.length)[0] ?? null
  )
}

export default function Sidebar({ userData, onNavigate, collapsible = false }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const current = useMemo(() => matchHref(pathname), [pathname])
  const { collapsed, toggleCollapsed } = useSidebarCollapsed()
  const rail = collapsible && collapsed
  // ชื่อเมนูที่ลอยออกมาตอนชี้ไอคอนในโหมดย่อ — position: fixed จึงไม่โดน overflow ของ <nav> ตัด
  const [tip, setTip] = useState<{ label: string; top: number; left: number } | null>(null)

  const userRole = userData?.role || 'employee'
  // นอกจาก role แล้ว บางตำแหน่งได้สิทธิ์พิเศษ — แทนเป็น key เสมือนในลิสต์เดียวกัน
  const roleKeys = [
    userRole,
    ...(userData?.seesDelivery ? ['delivery'] : []),
    ...(userData?.jobFunctionCode === 'production' ? ['production'] : []),
    ...(userData?.jobFunctionCode === 'accountant' ? ['finance'] : []),
    ...(userData?.hasSrpAccess ? ['srp'] : []),
    ...(userData?.hasWebAccess ? ['website'] : []),
    ...(userData?.importAccess ? ['import'] : []),
    ...(userData?.hasLabelAccess ? ['labels'] : []),
    ...(userData?.hasDevAccess ? ['dev'] : []),
    ...(userData?.hasVaultAccess ? ['vault'] : []),
  ]
  const allowed = (roles?: string[]) => !roles || roles.some((r) => roleKeys.includes(r))

  /** แถวของชุดที่ผู้ใช้เห็นได้ — ชุดที่ไม่ผ่านด่านของชุด = ว่าง */
  const visibleBlocks = (key: SetKey) => {
    const set = navSets[key]
    if (!allowed(set.roles)) return []
    return set.blocks
      .map((b) => ({ ...b, items: b.items.filter((i) => allowed(i.roles)) }))
      .filter((b) => b.items.length > 0)
  }
  const setVisible = (key: SetKey) => visibleBlocks(key).length > 0

  // ชุดของหน้าที่เปิดอยู่ — เข้าหน้าของชุดไหน แถบข้างสลับไปชุดนั้นเอง
  const routeView: SetKey | null =
    setKeys.find((k) => navSets[k].blocks.some((b) => b.items.some((i) => i.href === current))) ?? null
  const [navView, setNavView] = useState<SetKey | 'main'>(routeView ?? 'main')
  useEffect(() => setNavView(routeView ?? 'main'), [routeView])

  // เปลี่ยนหน้า/สลับโหมด/สลับชุดแล้วเก็บป้ายชื่อที่ลอยอยู่
  useEffect(() => setTip(null), [pathname, rail, navView])

  // คลิกปกติ = ปิดลิ้นชักบนมือถือ · คลิกพร้อมปุ่ม (เปิดแท็บใหม่) ไม่ต้องปิด
  const onLinkClick = (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
    onNavigate?.()
  }

  // โหมดย่อ: ชี้/โฟกัสไอคอน → โชว์ชื่อด้านขวา
  const showTip = (label: string, el: HTMLElement) => {
    const r = el.getBoundingClientRect()
    setTip({ label, top: r.top + r.height / 2, left: r.right + 10 })
  }
  const tipProps = (label: string) =>
    rail
      ? {
          'aria-label': label,
          onMouseEnter: (e: React.MouseEvent<HTMLElement>) => showTip(label, e.currentTarget),
          onFocus: (e: React.FocusEvent<HTMLElement>) => showTip(label, e.currentTarget),
          onMouseLeave: () => setTip(null),
          onBlur: () => setTip(null),
        }
      : {}

  const renderEntry = (item: NavEntry) => {
    if (item.set) {
      return (
        <button
          key={item.label}
          type="button"
          onClick={() => setNavView(item.set!)}
          data-tone={item.tone}
          data-open={routeView === item.set || undefined}
          className="aoo-nav-item"
          {...tipProps(item.label)}
        >
          {item.icon}
          <span className="aoo-nav-item__label">{item.label}</span>
          <ChevronRight size={16} className="aoo-nav-item__arrow" aria-hidden />
        </button>
      )
    }
    return (
      <Link
        key={item.href}
        href={item.href!}
        onClick={onLinkClick}
        aria-current={item.href === current ? 'page' : undefined}
        data-tone={item.tone}
        className="aoo-nav-item"
        {...tipProps(item.label)}
      >
        {item.icon}
        <span className="aoo-nav-item__label">{item.label}</span>
      </Link>
    )
  }

  const renderMain = () => (
    <div key="main" className="aoo-nav-view" data-from="left">
      {navSections.map((section, i) => {
        const items = section.items.filter((it) =>
          it.set ? allowed(it.roles) && setVisible(it.set) : allowed(it.roles)
        )
        if (!items.length) return null
        return (
          <div key={section.title ?? i} className="aoo-nav-group">
            {section.title && <p className="aoo-nav-section">{section.title}</p>}
            {items.map(renderEntry)}
          </div>
        )
      })}
    </div>
  )

  const renderSet = (key: SetKey) => {
    const set = navSets[key]
    let n = 0 // ลำดับแถวทั้งชุด → สีไอคอน
    return (
      <div key={key} className="aoo-nav-view" data-from="right">
        <button
          type="button"
          onClick={() => setNavView('main')}
          className="aoo-nav-mode"
          aria-label="กลับเมนูหลัก"
          {...tipProps(`กลับ · ${set.title}`)}
        >
          <ArrowLeft size={16} className="aoo-nav-mode__back" aria-hidden />
          <span className="aoo-nav-mode__icon">{set.icon}</span>
          <span className="aoo-nav-mode__title">{set.title}</span>
        </button>
        {visibleBlocks(key).map((block, i) => (
          <div key={block.title ?? i} className="aoo-nav-group">
            {block.title && <p className="aoo-nav-section">{block.title}</p>}
            {block.items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={onLinkClick}
                aria-current={item.href === current ? 'page' : undefined}
                data-tone={SET_TONE_CYCLE[n++ % SET_TONE_CYCLE.length]}
                className="aoo-nav-item"
                {...tipProps(item.label)}
              >
                {item.icon}
                <span className="aoo-nav-item__label">{item.label}</span>
              </Link>
            ))}
          </div>
        ))}
      </div>
    )
  }

  // ชุดที่เปิดอยู่แต่ผู้ใช้ไม่มีสิทธิ์สักแถว (เช่นพิมพ์ URL เข้ามาเอง) → เมนูหลัก
  const view = navView !== 'main' && setVisible(navView) ? navView : 'main'

  return (
    <aside className="aoo-sidebar" data-collapsed={rail || undefined} data-nav-view={view}>
      <div className="aoo-sidebar__head">
        {!rail && (
          <button
            onClick={() => {
              router.push('/dashboard')
              onNavigate?.()
            }}
            className="flex min-w-0 flex-1 items-center gap-2"
          >
            <img src="/amgo-logo.svg" alt="AMGO" className="h-7 w-auto" />
            <span className="truncate text-sm font-bold tracking-[0.12em] text-gray-700">AMGO HR</span>
          </button>
        )}
        {/* ย่อ/ขยายเมนู — เฉพาะตัวบนเดสก์ท็อป */}
        {collapsible && (
          <button
            onClick={toggleCollapsed}
            className="aoo-sidebar__toggle"
            aria-label={rail ? 'ขยายเมนู' : 'ย่อเมนู'}
            title={rail ? 'ขยายเมนู' : 'ย่อเมนู'}
          >
            {rail ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        )}
      </div>

      <nav className="aoo-sidebar__nav" onScroll={() => tip && setTip(null)}>
        {view === 'main' ? renderMain() : renderSet(view)}
      </nav>

      {/* แถวล่างสุด — ปุ่มเฟือง = ชุดเมนูตั้งค่า (กดอีกทีกลับเมนูหลัก) แบบ aoo */}
      {setVisible('settings') && (
        <div className="aoo-sidebar__foot">
          <button
            type="button"
            onClick={() => setNavView(view === 'settings' ? 'main' : 'settings')}
            aria-label="ตั้งค่า"
            aria-pressed={view === 'settings'}
            title={rail ? undefined : 'ตั้งค่า'}
            className="aoo-sidebar__foot-btn"
            {...tipProps('ตั้งค่า')}
          >
            <Settings size={20} />
          </button>
        </div>
      )}

      {tip && (
        // ตำแหน่งคำนวณจากไอคอนที่ชี้อยู่ (ค่าไดนามิกจริง จึงต้องเป็น inline style)
        <div className="aoo-nav-tip" role="tooltip" style={{ top: tip.top, left: tip.left }}>
          {tip.label}
        </div>
      )}
    </aside>
  )
}
