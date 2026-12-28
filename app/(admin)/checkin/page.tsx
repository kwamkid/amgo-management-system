// app/(admin)/checkin/page.tsx

'use client'

import { logUiEvent } from '@/lib/ui/logUiEvent'

import CheckInButton from '@/components/checkin/CheckInButton'
import { Clock } from 'lucide-react'
import Link from 'next/link'
import { PageHeader } from '@/components/shared'
import { Button as AooButton } from '@/components/aoo'

// มือถือ: ทุกอย่างต้องอยู่ใน 1 จอ (เจ้าของขอ 4 ก.ย. 69) — หัวหน้าแบบเต็มของ PageHeader
// กินไป ~150px (ไอคอน+ชื่อ+วันที่+ปุ่มซ้อนกันเป็น 3 บรรทัด) จึงใช้หัวแถวเดียวบนจอเล็ก
// และคง PageHeader ไว้บนจอใหญ่ให้เหมือนหน้าอื่น
export default function CheckInPage() {
  // ไม่เรียก useCheckIn() ที่นี่ — CheckInButton ข้างล่างเรียกเองอยู่แล้ว
  // เดิมเรียกซ้อน 2 ชุด = ดึงสาขา/กะ + เปิด GPS 2 รอบทุกครั้งที่เข้าหน้า (30 ก.ย. 69)

  return (
    <div className="aoo-stack">
      <div className="flex items-center justify-between gap-3 sm:hidden">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="aoo-title-icon" data-tone="accent"><Clock size={20} strokeWidth={1.75} /></span>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold leading-tight text-gray-900">เช็คอิน/เอาท์</h1>
          </div>
        </div>
        <Link href="/checkin/history" className="shrink-0">
          <AooButton variant="secondary" size="sm" icon="Calendar">
            ประวัติ
          </AooButton>
        </Link>
      </div>

      <div className="hidden sm:block">
        <PageHeader
          title="เช็คอิน/เอาท์"
          icon={Clock}
          actions={
            <Link href="/checkin/history">
              <AooButton variant="secondary" size="sm" icon="Calendar">
                ดูประวัติ
              </AooButton>
            </Link>
          }
        />
      </div>

      <CheckInButton />
      <a href="/camera-help" className="aoo-help-link" onClick={() => logUiEvent('camera_help_click', 'checkin_page')}>
        กล้องไม่ขึ้น? เปิด Chrome / ดูวิธีตั้งค่ากล้อง
      </a>
    </div>
  )
}
