// app/(admin)/menu/page.tsx
//
// Phone "Menu" tab (brand book v2 §10, owner 29 Dec 69): every page the user may open, as an icon grid
// per group — replaces the slide-out sidebar on phones. Same data and rights as the desktop Sidebar
// (components/layout/navConfig.tsx). On desktop the sidebar is always there, so this page just mirrors it.

'use client'

import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { Card } from '@/components/aoo'
import UserAvatar from '@/components/shared/UserAvatar'
import { Skeleton } from '@/components/shared'
import { ROLE_LABEL, menuGroups } from '@/components/layout/navConfig'

export default function MenuPage() {
  const { userData, loading } = useAuth()
  if (loading || !userData) return <Skeleton rows={6} />

  const name = userData.fullName || userData.lineDisplayName || 'ผู้ใช้'
  const groups = menuGroups(userData)

  return (
    <div className="aoo-stack">
      <Link href="/profile">
        <Card>
          <div className="aoo-menu-me">
            <UserAvatar userId={userData.id} name={name} imageUrl={userData.linePictureUrl} size="lg" />
            <div className="aoo-menu-me__main">
              <p className="truncate font-semibold text-gray-900">{name}</p>
              <p className="truncate text-xs text-gray-500">{ROLE_LABEL[userData.role] ?? 'พนักงาน'}</p>
            </div>
            <ChevronRight size={18} className="text-gray-400" />
          </div>
        </Card>
      </Link>

      {groups.map((g) => (
        <Card key={g.title}>
          <p className="aoo-menu-group">{g.title}</p>
          <div className="aoo-menu-grid">
            {g.items.map((it) => (
              <Link key={it.href} href={it.href} data-tone={it.tone} className="aoo-menu-tile">
                {it.icon}
                {it.label}
              </Link>
            ))}
          </div>
        </Card>
      ))}
    </div>
  )
}
