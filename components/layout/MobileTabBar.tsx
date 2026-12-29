// components/layout/MobileTabBar.tsx
//
// Phone/tablet bottom bar (below 1024px) — Home · Check-in · + · Work · Menu (brand book v2 §10, owner 29 Dec 69).
// "+" opens the "จะทำอะไร?" sheet: quick actions everyone can start + approvals with pending counts.
// Menu data lives in navConfig.tsx (same source as the desktop Sidebar). Styles: .aoo-tabbar / .aoo-action-* in globals.css.

'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Clock, Home, Menu, Plus } from 'lucide-react'
import type { UserData } from '@/hooks/useAuth'
import { hasCheckedInToday } from '@/lib/services/checkinService'
import { fetchHrInbox } from '@/lib/services/hrInboxService'
import { countPending as countExpenses } from '@/lib/services/expenseService'
import { NEW_ACTION_EVENT } from '@/lib/ui/useNewAction'
import {
  approvalActions,
  quickActions,
  visibleActions,
  workTab,
  type ActionItem,
  type PendingKey,
} from './navConfig'

type Counts = Partial<Record<PendingKey, number>>

export default function MobileTabBar({ userData }: { userData?: UserData | null }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [notCheckedIn, setNotCheckedIn] = useState(false)
  const [counts, setCounts] = useState<Counts>({})

  const work = workTab(userData)
  const actions = visibleActions(quickActions, userData)
  const approvals = visibleActions(approvalActions, userData)

  // close the sheet whenever the page changes
  useEffect(() => setOpen(false), [pathname])

  // red dot on Check-in until today's check-in exists — re-checked on page change, stops once checked in
  const checkedIn = useRef(false)
  useEffect(() => {
    if (!userData?.id || checkedIn.current) return
    let alive = true
    hasCheckedInToday(userData.id)
      .then((done) => {
        if (done) checkedIn.current = true
        if (alive) setNotCheckedIn(!done)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [userData?.id, pathname])

  // pending counts load when the sheet opens (no polling)
  useEffect(() => {
    if (!open || !approvals.length || !userData) return
    const isHr = ['hr', 'admin'].includes(userData.role)
    if (isHr) {
      fetchHrInbox()
        .then((d) => setCounts((c) => ({ ...c, leave: d.leave_pending, swap: d.swap_pending, forgot: d.forgot.length })))
        .catch(() => {})
    }
    if (approvals.some((a) => a.count === 'expense')) {
      countExpenses()
        .then((e) => setCounts((c) => ({ ...c, expense: e.manager + e.finance + e.toPay })))
        .catch(() => {})
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // sheet open: lock page scroll, Esc closes
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  const isOn = (href: string) => pathname === href || pathname.startsWith(`${href}/`)

  // already on the target page → a push would not remount it, so ask the page to open its form
  const onTile = (e: React.MouseEvent, href: string) => {
    const url = new URL(href, window.location.origin)
    if (url.pathname === pathname && url.searchParams.get('new') === '1') {
      e.preventDefault()
      window.dispatchEvent(new Event(NEW_ACTION_EVENT))
    }
    setOpen(false)
  }

  const tile = (a: ActionItem) => {
    const n = a.count ? counts[a.count] : undefined
    return (
      <Link key={a.href} href={a.href} onClick={(e) => onTile(e, a.href)} data-tone={a.tone} className="aoo-action-tile">
        {n ? <span className="aoo-action-tile__count">{n}</span> : null}
        {a.icon}
        {a.label}
      </Link>
    )
  }

  return (
    <>
      {open && (
        <>
          <div className="aoo-action-scrim" onClick={() => setOpen(false)} aria-hidden />
          <div className="aoo-action-sheet" role="dialog" aria-modal="true" aria-label="จะทำอะไร">
            <div className="aoo-action-sheet__grip" />
            <p className="aoo-action-sheet__title">จะทำอะไร?</p>
            <div className="aoo-action-grid">{actions.map(tile)}</div>
            {approvals.length > 0 && (
              <>
                <p className="aoo-action-sheet__group">อนุมัติ</p>
                <div className="aoo-action-grid">{approvals.map(tile)}</div>
              </>
            )}
          </div>
        </>
      )}

      <nav className="aoo-tabbar" aria-label="เมนูหลัก">
        <Link href="/dashboard" className="aoo-tabbar__item" aria-current={isOn('/dashboard') ? 'page' : undefined}>
          <Home size={22} />
          หน้าแรก
        </Link>
        <Link href="/checkin" className="aoo-tabbar__item" aria-current={pathname === '/checkin' ? 'page' : undefined}>
          <span className="aoo-tabbar__icon">
            <Clock size={22} />
            {notCheckedIn && <span className="aoo-tabbar__dot" aria-label="ยังไม่เช็คอินวันนี้" />}
          </span>
          เช็คอิน
        </Link>
        <button
          type="button"
          className="aoo-tabbar__plus"
          aria-label="จะทำอะไร"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <span>
            <Plus size={26} />
          </span>
        </button>
        <Link href={work.href} className="aoo-tabbar__item" aria-current={isOn(work.href) ? 'page' : undefined}>
          <work.icon size={22} />
          {work.label}
        </Link>
        <Link href="/menu" className="aoo-tabbar__item" aria-current={pathname === '/menu' ? 'page' : undefined}>
          <Menu size={22} />
          เมนู
        </Link>
      </nav>
    </>
  )
}
