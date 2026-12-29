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
import { ArrowLeft, ChevronRight, PanelLeftClose, PanelLeftOpen, Settings } from 'lucide-react'
import { UserData } from '@/hooks/useAuth'
import { useSidebarCollapsed } from '@/lib/use-sidebar-collapsed'
import {
  SET_TONE_CYCLE,
  matchHref,
  navAccess,
  navSets,
  navSections,
  type NavEntry,
  type SetKey,
} from './navConfig'

interface SidebarProps {
  userData?: UserData | null
  onNavigate?: () => void
  /** ย่อเป็นแถบไอคอนได้ — ตัวบนเดสก์ท็อปเท่านั้น (ลิ้นชักมือถือเต็มความกว้างเสมอ) */
  collapsible?: boolean
}

export default function Sidebar({ userData, onNavigate, collapsible = false }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const current = useMemo(() => matchHref(pathname), [pathname])
  const { collapsed, toggleCollapsed } = useSidebarCollapsed()
  const rail = collapsible && collapsed
  // ชื่อเมนูที่ลอยออกมาตอนชี้ไอคอนในโหมดย่อ — position: fixed จึงไม่โดน overflow ของ <nav> ตัด
  const [tip, setTip] = useState<{ label: string; top: number; left: number } | null>(null)

  const { allowed, visibleBlocks, setVisible } = navAccess(userData)

  // ชุดของหน้าที่เปิดอยู่ — เข้าหน้าของชุดไหน แถบข้างสลับไปชุดนั้นเอง
  const routeView: SetKey | null =
    (Object.keys(navSets) as SetKey[]).find((k) => navSets[k].blocks.some((b) => b.items.some((i) => i.href === current))) ?? null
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
            <img src="/amgo-logo.svg" alt="amgo" className="h-7 w-auto" />
            <span className="aoo-sidebar__name">amgo</span>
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
