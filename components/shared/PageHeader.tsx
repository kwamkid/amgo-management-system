'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

/**
 * หัวข้อหน้า — ของเดิมเขียนซ้ำอยู่ 38 หน้า แต่ละหน้าเยื้องไม่เท่ากัน
 *
 * <PageHeader title="จัดการสถานที่" description="..." icon={Building}
 *   actions={<Button>เพิ่มสถานที่</Button>} />
 *
 * Back button, icon and actions sit on the TITLE line, not centred against title + description
 * (owner 2 Jan 2570). One icon only: `iconNode` (e.g. a brand logo) replaces the lucide `icon`.
 * `meta` = short note after the title (e.g. "อัปเดต 2 ม.ค. 70"); `description` = longer line below.
 * Look lives in globals.css `.aoo-page-header*`.
 */
export default function PageHeader({
  title,
  description,
  icon: Icon,
  iconNode,
  meta,
  actions,
  backHref,
  onBack,
}: {
  title: ReactNode
  description?: ReactNode
  icon?: LucideIcon
  /** custom icon (brand logo…) — replaces `icon` */
  iconNode?: ReactNode
  /** short note shown right after the title, muted */
  meta?: ReactNode
  actions?: ReactNode
  /** ใส่แล้วจะมีปุ่มย้อนกลับด้านซ้าย */
  backHref?: string
  /** ถ้าอยากคุมการย้อนกลับเอง (เช่น เตือนก่อนทิ้งฟอร์ม) */
  onBack?: () => void
}) {
  const router = useRouter()
  const showBack = !!backHref || !!onBack

  const back = (
    <button
      onClick={onBack ?? (() => router.push(backHref!))}
      aria-label="ย้อนกลับ"
      data-button-fx="ghost"
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gray-500"
    >
      <ArrowLeft size={18} />
    </button>
  )

  return (
    // มือถือ: แถวเดียว ไม่มีคำอธิบาย/ไอคอน ปุ่มเหลือแค่ไอคอน — เดิมหัวหน้ากินจอแรกไปครึ่งจอ (เจ้าของทัก 28 ต.ค. 69)
    <div className="aoo-page-header">
      <div className="aoo-page-header__main">
        {showBack && (
          <div className="aoo-page-header__lead">{backHref && !onBack ? <Link href={backHref}>{back}</Link> : back}</div>
        )}
        {(iconNode || Icon) && (
          <div className="aoo-page-header__lead aoo-page-header__icon">
            {iconNode ?? (Icon && <span className="aoo-title-icon" data-tone="accent"><Icon size={22} strokeWidth={1.75} /></span>)}
          </div>
        )}
        <div className="aoo-page-header__text">
          <div className="aoo-page-header__titlerow">
            <h1 className="aoo-page-header__title">{title}</h1>
            {meta && <span className="aoo-page-header__meta">{meta}</span>}
          </div>
          {description && <p className="aoo-page-header__desc">{description}</p>}
        </div>
      </div>

      {actions && <div className="aoo-page-header__actions">{actions}</div>}
    </div>
  )
}
